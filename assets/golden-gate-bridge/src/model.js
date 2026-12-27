import * as T from 'three';
// All local dimensions in metres before display scaling.
const {sin,cos,PI,abs,sqrt}=Math, TAU=PI*2, V=(x,y,z)=>new T.Vector3(x,y,z);
const lerp=(a,b,t)=>a+(b-a)*t, C=(hex,k=1)=>new T.Color(hex).multiplyScalar(k);
const Y=V(0,1,0), Z=V(0,0,1);
const yaw=(x,y,z,a)=>V(x*cos(a)+z*sin(a),y,z*cos(a)-x*sin(a));
const mix=(a,b,t)=>a.clone().lerp(b,t);
const hash=(i,j=0)=>{const v=sin(i*127.1+j*311.7)*43758.5453;return v-Math.floor(v)};
const P={
  plaster:0x8c2a22, red:0xa4261c, darkRed:0x6f201e, wood:0x4e2421, shadow:0x32251f,
  marble:0xdfd8c6, marbleDark:0xa59b8c, granite:0x9b9990, pavement:0xb4afa2,
  glaze:0xc08319, ochre:0x9c5b10, gold:0xdca126, orange:0xce8330,
  blue:0x264e6b, teal:0x3c7768, leaf:0x80a271, indigo:0x263c53, glass:0x303f37,
  lamp:0xc73527, lampDark:0x8d231c, sign:0xb42823, ivory:0xf2e7cf,
};
class Batch{
  p=[]; c=[]; idx=[];
  v(p,color){const i=this.p.length/3;this.p.push(p.x,p.y,p.z);this.c.push(color.r,color.g,color.b);return i;}
  face(color,points,normal){
    const n=points[1].clone().sub(points[0]).cross(points[2].clone().sub(points[0]));
    if(n.lengthSq()<1e-14)throw Error('degenerate polygon');
    if(normal && n.dot(normal)<0)points=[...points].reverse();
    const ids=points.map(p=>this.v(p,color));
    if(ids.length===3)this.idx.push(...ids);
    else if(ids.length===4)this.idx.push(ids[0],ids[1],ids[2],ids[0],ids[2],ids[3]);
    else throw Error('face needs 3 or 4 points');
  }
  surface(cols,rows,point,colour,normal){
    const base=this.p.length/3;
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++)this.v(point(i/cols,j/rows),typeof colour==='function'?colour(i,j):colour);
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const a=base+j*(cols+1)+i,b=a+1,c=b+cols+1,d=c-1;
      this.idx.push(a,b,c,a,c,d);
    }
    if(normal) {
      const i0=this.idx.length-rows*cols*6;const vec=i=>V(...this.p.slice(i*3,i*3+3));
      const a=vec(this.idx[i0]),b=vec(this.idx[i0+1]),c=vec(this.idx[i0+2]);
      if(b.sub(a).cross(c.sub(a)).dot(normal)<0)for(let i=i0;i<this.idx.length;i+=3)[this.idx[i+1],this.idx[i+2]]=[this.idx[i+2],this.idx[i+1]];
    }
  }
  mesh(name,m){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('color',new T.Uint8BufferAttribute(this.c.map(v=>Math.round(255*Math.min(1,Math.max(0,v)))),3,true));g.setIndex(this.idx);g.computeVertexNormals();
    const mesh=new T.Mesh(g,m);mesh.name=name;mesh.castShadow=true;return mesh;
  }
}
function box(b,c,x,y,z,w,h,d,a=0){
  const pp=[];
  for(const k of [-.5,.5])for(const j of [-.5,.5])for(const i of [-.5,.5]){
    const p=yaw(i*w,j*h,k*d,a);p.add(V(x,y,z));pp.push(p);
  }
  for(const ids of [[4,5,7,6],[1,0,2,3],[0,4,6,2],[5,1,3,7],[6,7,3,2],[0,1,5,4]])b.face(c,ids.map(i=>pp[i]));
}
const block=(b,c,a,x,y,z,w,h,d)=>{const p=yaw(x,y,z,a);box(b,c,p.x,p.y,p.z,w,h,d,a)};
function lathe(b,c,x,z,profile,n=16,cap=true){
  for(let j=0;j<profile.length-1;j++){
    const [r,y]=profile[j],[R,Y]=profile[j+1];
    const point=(u,t)=>V(x+lerp(r,R,t)*cos(u*TAU),lerp(y,Y,t),z+lerp(r,R,t)*sin(u*TAU));
    b.surface(n,1,(u,t)=>point(1-u,t),c);
  }
  if(cap)for(const j of [0,profile.length-1]){
    const [r,y]=profile[j],p=V(x,y,z);
    for(let i=0;i<n;i++){const a=TAU*i/n,d=TAU*(i+1)/n;b.face(c,[p,V(x+r*cos(a),y,z+r*sin(a)),V(x+r*cos(d),y,z+r*sin(d))],j===0?V(0,-1,0):Y);}
  }
}
function tube(b,c,pts,r,n=6,frameRef=null){
  const L=pts.length, base=b.p.length/3;
  for(let j=0;j<L;j++){
    const dir=pts[Math.min(L-1,j+1)].clone().sub(pts[Math.max(0,j-1)]).normalize();
    const ref=frameRef ? frameRef.clone() : abs(dir.y)<.9?Y.clone():Z.clone(),u=ref.cross(dir).normalize(),v=dir.clone().cross(u);
    const rad=Array.isArray(r)?r[j]:r;
    for(let i=0;i<n;i++){const a=TAU*i/n;b.v(pts[j].clone().addScaledVector(u,rad*cos(a)).addScaledVector(v,rad*sin(a)),c);}
  }
  for(let j=0;j<L-1;j++)for(let i=0;i<n;i++){
    const a=base+j*n+i,b0=base+j*n+(i+1)%n,c0=b0+n,d=a+n;
    b.idx.push(a,b0,c0,a,c0,d);
  }
}
const rail=(b,c,p,q,r=.08,n=6)=>tube(b,c,[p,q],r,n);
function polygon(b,c,pts,normal=Z){
  const v2=pts.map(p=>new T.Vector2(p.x,p.y)),tris=T.ShapeUtils.triangulateShape(v2,[]);
  for(const f of tris)b.face(c,f.map(i=>pts[i]),normal);
}
function ellipseFace(b,c,x,y,rx,ry,z,n=32){
  for(let i=0;i<n;i++){const a=TAU*i/n,k=TAU*(i+1)/n;b.face(c,[V(x,y,z),V(x+rx*cos(a),y+ry*sin(a),z),V(x+rx*cos(k),y+ry*sin(k),z)],Z);}
}

// Generic procedural modeling primitives. No external textures/scan meshes.
function palette(def){return Object.fromEntries(Object.entries(def).map(([k,[name,roughness,metalness]])=>[k,new T.MeshStandardMaterial({name,roughness,metalness,vertexColors:true})]));}
function build(name,scale,def,fn){const root=new T.Group();root.name=name;const m=palette(def),b=Object.fromEntries(Object.keys(m).map(k=>[k,new Batch()]));fn(b,root,m);for(const k in b)if(b[k].idx.length){const mesh=b[k].mesh(name+'_'+k,m[k]);mesh.receiveShadow=true;root.add(mesh);}root.scale.setScalar(scale);return {root};}
function slab(b,c,x,y,z,w,h,d,a=0){box(b,c,x,y,z,w,h,d,a);}
function ringPts(x,z,y,r,n=8,rot=0){return Array.from({length:n},(_,i)=>V(x+r*cos(rot+TAU*i/n),y,z+r*sin(rot+TAU*i/n)));}
function bridgeRings(b,c,A,B){for(let i=0;i<A.length;i++){const n=(i+1)%A.length;const p=A[i],q=A[n],r=B[n],t=B[i];const normal=p.clone().add(q).multiplyScalar(.5).sub(A.reduce((s,v)=>s.add(v),V(0,0,0)).multiplyScalar(1/A.length));b.face(typeof c==='function'?c(i):c,[p,q,r,t],normal);}}
function capRing(b,c,A,up=true){const center=A.reduce((s,v)=>s.add(v),V(0,0,0)).multiplyScalar(1/A.length);for(let i=0;i<A.length;i++){const j=(i+1)%A.length;b.face(c,[center,A[i],A[j]],V(0,up?1:-1,0));}}
function profilePoly(b,c,x,z,profile,n=8,rot=PI/n,cap=true){let A=ringPts(x,z,profile[0][1],profile[0][0],n,rot);if(cap)capRing(b,c,A,false);for(let i=1;i<profile.length;i++){const B=ringPts(x,z,profile[i][1],profile[i][0],n,rot);bridgeRings(b,typeof c==='function'?j=>c(i,j):c,A,B);A=B;}if(cap)capRing(b,typeof c==='function'?c(profile.length,0):c,A);}
function orientBox(b,c,p,q,w,d){const mid=p.clone().lerp(q,.5),v=q.clone().sub(p),len=v.length();if(len<1e-8)return;const u=v.clone().normalize(),r=(abs(u.y)<.94?Y:Z).clone().cross(u).normalize(),t=u.clone().cross(r);const a=[];for(const k of [-.5,.5])for(const j of [-.5,.5])for(const i of [-.5,.5])a.push(mid.clone().addScaledVector(r,w*i).addScaledVector(u,len*j).addScaledVector(t,d*k));for(const ids of [[4,5,7,6],[1,0,2,3],[0,4,6,2],[5,1,3,7],[6,7,3,2],[0,1,5,4]]){const q=ids.map(i=>a[i]);b.face(c,q,q.reduce((s,v)=>s.add(v),V(0,0,0)).multiplyScalar(.25).sub(mid));}}
function sphereMesh(b,c,x,y,z,rx,ry,rz,n=12,m=8,seed=0,variation=.08){const pt=(u,v)=>{const a=u*TAU,b0=v*PI;const k=1+variation*sin(a*5+seed)*sin(b0*3)+variation*.5*cos(a*9+b0*6+seed);return V(x+rx*sin(b0)*cos(a)*k,y+ry*cos(b0)*k,z+rz*sin(b0)*sin(a)*k);};for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=pt(i/n,j/m),q=pt((i+1)/n,j/m),r=pt((i+1)/n,(j+1)/m),t=pt(i/n,(j+1)/m),cc=C(c,.86+.26*hash(i+seed,j));if(j===0)b.face(cc,[a,r,t],a.clone().sub(V(x,y,z)));else if(j===m-1)b.face(cc,[a,q,r],r.clone().sub(V(x,y,z)));else b.face(cc,[a,q,r,t],a.clone().sub(V(x,y,z)));}}
function floorMat(b,c,W,D,y=0,x=0,z=0,step=2){box(b,C(c,.88),x,y-.12,z,W,.24,D);const N=Math.ceil(W/step),M=Math.ceil(D/step);for(let i=0;i<N;i++)for(let j=0;j<M;j++){const w=W/N,d=D/M,xx=x-W/2+(i+.5)*w,zz=z-D/2+(j+.5)*d;box(b,C(c,.85+.18*hash(i,j)),xx,y+.01,zz,w-.02,.018,d-.02);}}
function terrainMesh(b,w,d,n,m,height,color,offset=0){b.surface(n,m,(u,v)=>V((u-.5)*w,height((u-.5)*w,(v-.5)*d), (v-.5)*d),(i,j)=>C(color(i,j),.93+.14*hash(i,j)),Y);const xs=Array.from({length:n+1},(_,i)=>(i/n-.5)*w),zs=Array.from({length:m+1},(_,i)=>(i/m-.5)*d);for(const side of[-1,1]){for(let i=0;i<n;i++){const z=side*d/2,a=V(xs[i],height(xs[i],z),z),c=V(xs[i+1],height(xs[i+1],z),z);b.face(C(0x70654c,.8+.16*hash(i,side)),[a,c,c.clone().setY(offset),a.clone().setY(offset)],V(0,0,side));}for(let i=0;i<m;i++){const x=side*w/2,a=V(x,height(x,zs[i]),zs[i]),c=V(x,height(x,zs[i+1]),zs[i+1]);b.face(C(0x70654c,.8+.16*hash(i,side)),[a,c,c.clone().setY(offset),a.clone().setY(offset)],V(side,0,0));}}}
function forestTree(b,x,y,z,h,seed,autumn=false){const trunk=V(x,y,z),end=V(x+.12*h*sin(seed),y+h*.67,z+.11*h*cos(seed));rail(b.wood,C(0x584a35,.88),trunk,end,.068*h,6);const green=autumn?[0x5e6631,0x927443,0xb37a42,0xa99d54,0x526d43]:[0x365741,0x4c6e40,0x426940,0x607247,0x324d38];for(let i=0;i<4;i++){const q=i/4,a=seed+i*2.4,xx=x+cos(a)*h*.17,zz=z+sin(a)*h*.17,yy=y+h*(.45+.125*i);sphereMesh(b.green,green[(seed+i)%green.length],xx,yy,zz,h*(.245-.025*i),h*.20,h*(.24-.02*i),7,5,seed, .18);}}
function masonryFace(b,baseCol,shade,x0,x1,y0,y1,z,A=0,spacing=1.1,h=.38){const n=Math.max(1,Math.ceil((y1-y0)/h)),X=x1-x0,P=(u,v)=>yaw(u,v,z,A);for(let j=0;j<n;j++){const ya=lerp(y0,y1,j/n)+.008,yb=lerp(y0,y1,(j+1)/n)-.008;const ct=Math.ceil(X/spacing)+1;for(let i=0;i<ct;i++){const a=Math.max(x0,x0+(i-(j%2)*.5)*spacing),q=Math.min(x1,x0+(i+1-(j%2)*.5)*spacing);if(q-a<.028)continue;const col=C(baseCol,shade*(.84+.24*hash(i,j+Math.floor(z))));b.face(col,[P(a+.012,ya),P(q-.012,ya),P(q-.012,yb),P(a+.012,yb)],yaw(0,0,1,A));}}}

// Golden Gate suspension span, representative contemporary exterior.
// Official landmark proportions used; not surveyed engineering detail.
const cg={red:0xb64526,redDark:0x953821,bright:0xcf5b37,road:0x555958,mark:0xdedbd1,water:0x60929c,rock:0x887c60,land:0x737a4e,concrete:0xb9b4a4};
const towerX=640,L=983,deck=67,W=25,top=227;
function cableY(x){const a=abs(x);if(a<=towerX)return 76+(top-76)*(a/towerX)**2;
 const u=(a-towerX)/(L-towerX);return top-(top-72)*(1.20*u-.20*u*u);}
function tower(b,x){
 for(const s of[-1,1]){const z=s*12.25;
  box(b.stone,C(cg.concrete,.95),x,8,z,30,16,20);box(b.stone,C(cg.concrete,.99),x,16,z,22,3,17);
  const heights=[17,65,103,141,185,225],widths=[9.0,8.3,7.7,6.9,6.2,5.6];
  for(let j=0;j<heights.length-1;j++){const y=heights[j],Y0=heights[j+1],w=widths[j],W0=widths[j+1],A=V(x,y,z),B=V(x,Y0,z);
  orientBox(b.metal,C(cg.red,.99),A,B,(w+W0)*.5,5.5);
  for(const ss of[-1,1]){const x0=x+ss*(w/2+.06);orientBox(b.trim,C(cg.bright,.9),V(x0,y,z-2.32),V(x+ss*(W0/2+.06),Y0,z-2.32),.33,.37);
   orientBox(b.trim,C(cg.redDark,.97),V(x0,y,z+2.34),V(x+ss*(W0/2+.06),Y0,z+2.34),.30,.35);}
  }
  box(b.trim,C(cg.bright,.88),x,224,z,7.0,5.4,8.0);box(b.metal,C(cg.red,.88),x,227,z,6.2,1.25,7.2);
 }
 for(const [y,h] of [[62,5.0],[94,5.4],[130,4.6],[169,4.3],[205,3.9]]){box(b.metal,C(cg.red,.94),x,y,0,6.4,h,20.3);
  for(const s of[-1,1])for(let k=0;k<9;k++)box(b.trim,C(cg.bright,.92),x+s*3.26,y,-9+k*2.25,.23,h*.84,.62);}
 for(const s of[-1,1])box(b.metal,C(cg.redDark,.89),x,deck-5,s*10.4,19,4.2,7);
}
export function createModel(){return build('GoldenGateBridge_SuspensionSpan',.0017,{metal:['International Orange painted steel',.55,.29],trim:['Sunlit steel and steel fittings',.48,.44],dark:['Road deck',.90,0],stone:['Concrete approach and foundations',.90,0],water:['Bay water',.30,.1],ground:['Coastal rocks and hills',.97,0],green:['Foliage',.98,0],wood:['Trees',.92,0]},(b)=>{
 // Main suspension and side spans, bridge deck truss and road lane geometry.
 const h=6.4,U=1966;
 box(b.dark,C(cg.road,.98),0,deck-.52,0,U,1.1,W);
 for(const s of[-1,1]){const z=s*12.0;
  box(b.trim,C(cg.redDark,.93),0,deck-6.8,z,U,1.05,.76);box(b.trim,C(cg.bright,.9),0,deck-.95,z,U,.85,.73);
  for(let x=-L;x<L-8;x+=16){const q=Math.min(L,x+16),a=V(x,deck-6.3,z),p=V(q,deck-.95,z);orientBox(b.metal,C(cg.red,.92),a,p,.62,.55);
   orientBox(b.metal,C(cg.red,.93),V(x,deck-.95,z),V(q,deck-6.3,z),.51,.50);
   orientBox(b.metal,C(cg.redDark,.89),V(x,deck-.8,z),a,.46,.42);
   orientBox(b.metal,C(cg.redDark,.91),V(x,deck-6.3,-z),a,.67,.54);
   box(b.dark,C(0x777470),x+8,deck+.06,s*11.7,15.9,.10,2.4);
   const p0=V(x,deck+.15,z);orientBox(b.trim,C(cg.red,.93),p0,p0.clone().add(V(0,1.55,0)),.17,.19);}
  rail(b.trim,C(cg.bright,.96),V(-L,deck+1.56,z),V(L,deck+1.56,z),.10,5);
  const z0=s*12.25,pts=Array.from({length:257},(_,i)=>{const x=lerp(-L,L,i/256);return V(x,cableY(x),z0);});tube(b.metal,C(cg.red,.98),pts,.68,10);
  for(let x=-L+7.6;x<L;x+=15.24){if(abs(abs(x)-towerX)<5)continue;rail(b.metal,C(cg.redDark,.93),V(x,deck+.18,z0),V(x,cableY(x),z0),.20,6);}
 }
 for(const x of[-towerX,towerX])tower(b,x);
 // Road lane striping at representative scale; sidewalks separated.
 for(let x=-L+4;x<L;x+=16)for(const z of[-6.95,-3.35,3.35,6.95])box(b.dark,C(cg.mark,.95),x,deck+.045,z,7.2,.018,.13);
 for(const z of[-.24,.24])box(b.dark,C(0xe2b64f),0,deck+.046,z,U,.020,.14);
 for(const s of[-1,1]){box(b.stone,C(cg.concrete,.94),s*(L+13),deck-15.2,0,45,31,34);box(b.dark,C(cg.road,.95),s*(L+102),deck-.55,0,205,1.1,W);
  for(let i=0;i<4;i++){const x=s*(L+42+i*42);box(b.stone,C(cg.concrete,.83),x,deck/2,0,4,deck,18);}}
 // Stylized coastal ends and a bounded water slab; avoid pretending a survey.
 terrainMesh(b.water,2440,460,76,16,(x,z)=>-.5+.26*sin(x*.061+z*.14)+.1*sin(z*.26),(i,j)=>[0x5d8e98,0x63939f,0x6c9da4][Math.floor(hash(i,j)*3)],-9);
 for(const s of[-1,1]){
 for(let k=0;k<24;k++){const x=s*(1085+85*hash(k,s)),z=(hash(k,7)-.5)*420,rx=90+45*hash(k,5),h=20+34*hash(k,8);sphereMesh(b.ground,k%3?cg.land:cg.rock,x,-1,z,rx,h,52+30*hash(k,9),8,5,k,.21);}
 }
});}
