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

// Closed Tower Bridge in London, ornamental masonry towers, blue girders, high-level walkways.
const stone=0xa79f89,edge=0xc2b8a1,slate=0x536579,blue=0x5c90b4,road=0x575e61;
function turret(b,x,z,y,h,R){profilePoly(b.stone,C(stone,.93),x,z,[[R,y],[R*1.03,y+h-.9],[R*1.16,y+h-.6],[R*1.16,y+h]],8,PI/8);
for(let i=0;i<8;i++){const a=TAU*i/8+PI/8,xx=x+R*cos(a),zz=z+R*sin(a);rail(b.trim,C(edge,.95),V(xx,y+.2,zz),V(xx,y+h-.8,zz),.12,5);}
profilePoly(b.roof,C(slate,.91),x,z,[[R*1.16,y+h],[R*1.03,y+h+1.0],[R*.66,y+h+3],[R*.28,y+h+5.1],[.04,y+h+6.2]],8,PI/8);
lathe(b.trim,C(0x87918f),x,z,[[.13,y+h+6.0],[.10,y+h+6.5],[.04,y+h+7.1]],8);}
function tower(b,x){const W=17.5,D=18.7,y0=10,H=47;
box(b.stone,C(stone,.85),x,4.4,0,27,8.8,29);box(b.trim,C(edge,.85),x,9.0,0,22,1.1,23);
box(b.stone,C(stone,.93),x,37,0,W,40,D);for(const s of[-1,1])box(b.stone,C(stone,.93),x,13.5,s*7.65,W,7.0,3.45);
for(const a of[0,PI/2,PI,PI*1.5]){const p=V(x,0,0).applyAxisAngle(Y,-a),w=abs(cos(a))>.5?W:D,d=abs(cos(a))>.5?D:W,n=5;
for(let k=0;k<Math.ceil(H/1);k++){const y=y0+k;for(let j=0;j<Math.ceil(w/1.6);j++){const x0=p.x-w/2+j*1.6,w0=Math.min(1.6,p.x+w/2-x0);if(w0<.04)continue;if(abs(cos(a))<.5&&y<17.0&&abs(x0+w0*.5-p.x)<6.4)continue;block(b.trim,C(stone,.88+.19*hash(j,k)),a,x0+w0*.5,y+.5,p.z+d/2+.015,w0-.019,.972,.05);}}
for(const Y0 of[12,17,36,42,51,55]){if(abs(cos(a))<.5&&Y0<17.1)continue;block(b.trim,C(edge,.95),a,p.x,Y0,p.z+d/2+.25,w+.65,.42,.65);}if(abs(cos(a))<.5){const F=(u,v)=>yaw(p.x+u,v,p.z+d/2+.31,a);for(let j=0;j<14;j++){const α=PI*j/14,q=PI*(j+1)/14;rail(b.trim,C(edge,.94),F(6.35*cos(α),14.4+2.25*sin(α)),F(6.35*cos(q),14.4+2.25*sin(q)),.23,7);}}
for(let j=0;j<n;j++){const xx=p.x-w/2+1.7+j*(w-3.4)/(n-1);
for(const [y,h,R] of[[22,8.1,.69],[34,8.5,.72],[46,6.0,.70]]){block(b.dark,C(0x3d484d,.90),a,xx,y,p.z+d/2+.08,R*1.52,h,.10);const F=(x0,y0)=>yaw(xx+x0,y0,p.z+d/2+.22,a);for(let k=0;k<10;k++){const A=PI*k/10,q=PI*(k+1)/10;rail(b.trim,C(edge,.93),F(R*cos(A),y+h/2+R*sin(A)),F(R*cos(q),y+h/2+R*sin(q)),.10,5);}for(const s of[-1,1])rail(b.trim,C(edge,.96),F(s*R,y-h/2),F(s*R,y+h/2),.10,6);block(b.trim,C(edge),a,xx,y,p.z+d/2+.18,R*1.75,.12,.10);}}
}
for(const s of[-1,1])for(const t of[-1,1])turret(b,x+s*W*.49,t*D*.49,19,39,2.15);
const r=9.6;profilePoly(b.roof,C(slate,.95),x,0,[[r,56],[r*.91,57],[r*.55,61.5],[.55,64.8]],4,PI/4);for(const a of[PI/4,3*PI/4,5*PI/4,7*PI/4])rail(b.trim,C(0xb0aa91,.94),V(x+r*cos(a),56, r*sin(a)),V(x+.5*cos(a),64.8,.5*sin(a)),.14,6);for(const s of[-1,1]){box(b.trim,C(edge,.95),x,53.8,s*D/2+.16*s,9.4,.65,.70);for(let k=0;k<11;k++)box(b.trim,C(edge,.95),x-4.5+k*.90,54.6,s*D/2+.24*s,.48,1.1,.64);}
for(const s of[-1,1]){box(b.trim,C(edge),x+s*W*.49,57,0,1.0,2.1,12);for(let k=0;k<6;k++)box(b.trim,C(edge),x+s*W*.49,58.7,-5+k*2,1.0,.8,.9);}
}
export function createModel(){return build('Tower_Bridge_London_Closed_Exterior',.018,{stone:['Weathered Cornish granite and Portland stone',.91,0],trim:['Stone quoins and ornament',.88,0],roof:['Slate dark grey roof',.82,0],blue:['Painted blue steel suspension and walkway',.55,.26],dark:['Windows and road',.90,0],water:['River Thames',.28,.07],ground:['Riverbanks',.97,0]},b=>{
const L=132,T=40.0,deck=11.6,W=13.4;
terrainMesh(b.water,294,91,52,24,(x,z)=>-.18+.055*sin(x*.45+z*.7),(i,j)=>[0x809b9f,0x789297,0x819da1][Math.floor(3*hash(i,j))],-1.9);
box(b.dark,C(road,.97),0,deck,0,L*2,1.15,W);
for(const x of[-T,T])tower(b,x);for(let j=0;j<46;j++){const x=-129+j*5.7;box(b.dark,C(0xe5dbc1,.92),x,deck+.585,0,2.65,.018,.10);}
for(const s of[-1,1]){const z=s*6.7;box(b.blue,C(blue,.94),0,deck-.95,z,L*2,1.2,.5);box(b.blue,C(blue,.97),0,deck+1.0,z,L*2,.23,.29);for(let x=-L;x<L;x+=2.8)box(b.blue,C(blue,.93),x,deck+.53,z,.13,1.25,.20);
for(const t of[-1,1]){const pts=Array.from({length:49},(_,i)=>{const u=i/48,x=t*lerp(T+7,L,u);return V(x,18+31*(1-u)**2,z);});tube(b.blue,C(blue,.98),pts,.38,8);for(let i=0;i<30;i++){const u=(i+.4)/30,x=t*lerp(T+8,L,u);rail(b.blue,C(blue,.92),V(x,deck+.45,z),V(x,18+31*(1-u)**2,z),.09,6);}
box(b.stone,C(stone,.94),t*L,7.1,0,17,14.2,20);}
const high=45;box(b.blue,C(blue,.93),0,high,z,70,3.5,3.5);for(const side of[-1,1])box(b.dark,C(0x577077),0,high+.65,z+side*1.775,67.6,2.4,.06);
for(let j=0;j<19;j++){const x=-33.25+j*3.69;box(b.blue,C(blue,.93),x,high+.67,z,.18,2.5,3.7);orientBox(b.blue,C(blue,.99),V(x,high-1.8,z+s*1.83),V(x+3.45,high+2.0,z+s*1.83),.13,.16);} }
for(const s of[-1,1])box(b.ground,C(0x8f927d),s*142,1.8,0,10,3.4,91);
});}
