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

// Chengdu Anshun covered bridge, contemporary reconstructed Ming-Qing inspired landscape architecture.
const stone=0xa4a39b,gray=0x62635d,red=0x8c3526,wood=0x704a33;
function roof(b,x,y,z,w,d,h){const F=(u,v,s)=>V(x+(u-.5)*w,y+h*v*v+.52*abs(2*u-1)**5*(1-v),z+s*(1-v)*d/2);
for(const s of[-1,1]){b.roof.surface(40,15,(u,v)=>F(u,v,s),(i,j)=>C(gray,.86+.19*hash(i,j)),Y);for(let j=0;j<=40;j++)tube(b.roof,C(gray,.91+.10*hash(j)),Array.from({length:14},(_,i)=>F(j/40,i/13,s).add(V(0,.035,0))),.055,5);tube(b.trim,C(0x8d8873),Array.from({length:41},(_,j)=>F(j/40,0,s)),.09,6);}
tube(b.trim,C(0x9a916f),Array.from({length:41},(_,i)=>F(i/40,1,1).add(V(0,.1+.55*abs(i/20-1)**7,0))),.105,8);}
function hall(b,x,y,z,w,d,h,L=1){for(let j=0;j<L;j++){const Y0=y+j*h,W=w*(1-j*.18),D=d*(1-j*.11);box(b.wood,C(wood,.91),x,Y0+.12,z,W,.24,D);box(b.dark,C(0x493229,.93),x,Y0+h*.45,z,W-.4,h*.90,D-.42);
for(const side of[-1,1]){const zz=z+side*D/2,n=Math.ceil(W/2.10);for(let k=0;k<=n;k++){const xx=x-W/2+W*k/n;lathe(b.wood,C(red,.94),xx,zz,[[.13,Y0],[.13,Y0+h-.20]],10);if(k<n){const w0=W/n;box(b.wood,C(wood,.96),xx+w0/2,Y0+.40,zz,w0-.29,.56,.11);for(let q=1;q<5;q++)box(b.wood,C(red,.92),xx+q*w0/5,Y0+h*.63,zz,.052,h*.59,.05);for(let q=0;q<3;q++)box(b.wood,C(red,.93),xx+w0/2,Y0+h*(.38+q*.2),zz,w0-.25,.058,.06);}}
box(b.trim,C(0x366556,.95),x,Y0+h-.20,zz,W+.15,.18,.16);}
for(const side of[-1,1]){const X=x+side*W/2;for(const Z of[-D/2,0,D/2])lathe(b.wood,C(red,.91),X,z+Z,[[.13,Y0],[.13,Y0+h-.2]],8);}
roof(b,x,Y0+h-.12,z,W+.85,D+.85,h*.68);}}
export function createModel(){return build('Anshun_Covered_Bridge_Chengdu',.042,{stone:['Grey carved stone bridge masonry',.95,0],roof:['Dark grey Chinese roof tiles',.87,0],wood:['Red lacquered wooden gallery',.82,0],trim:['Roof ridge and blue green accents',.79,0],dark:['Shaded covered walkway',.96,0],water:['Jin River water',.30,.1],ground:['Riverside walkway and soil',.96,0],green:['Trees',.97,0]},b=>{
terrainMesh(b.water,112,36,56,28,(x,z)=>-.1+.052*sin(x*.6+z*.8),(i,j)=>[0x628b87,0x72978e,0x6e928b][Math.floor(3*hash(i,j))],-1.15);
const L=81,D=7.5,y=6.0;box(b.stone,C(stone,.92),0,y-.27,0,L,.54,D);
for(const x of[-27,0,27]){const R=11.6,ys=.90,H=4.90;for(const s of[-1,1]){const z=s*D/2,N=V(0,0,s),P=(u,v,o=0)=>V(x+u,v,z+s*o);
for(let j=0;j<30;j++){const a=PI*j/30,q=PI*(j+1)/30;const A=P(R*cos(a),ys+H*sin(a),.00),B=P(R*cos(q),ys+H*sin(q),.00),C0=P((R+.68)*cos(q),ys+(H+.45)*sin(q),.10),D0=P((R+.68)*cos(a),ys+(H+.45)*sin(a),.10);b.stone.face(C(stone,.87+.18*hash(j,s)),[A,B,C0,D0],N);b.stone.face(C(stone,.93),[D0,C0,C0.clone().setY(y-.5),D0.clone().setY(y-.5)],N);}
for(let j=0;j<10;j++){let X=x-13.4+j*2.68;box(b.stone,C(stone,.87+.16*hash(j,x)),X,y-.48,z,.20,.42,.19);}}
for(let j=0;j<30;j++){const a=PI*j/30,q=PI*(j+1)/30,p=V(x+R*cos(a),ys+H*sin(a),-D/2),P0=V(x+R*cos(q),ys+H*sin(q),-D/2);b.stone.face(C(stone,.73),[p,P0,P0.clone().setZ(D/2),p.clone().setZ(D/2)],V(0,-1,0));}}
for(const x of[-40.5,-13.5,13.5,40.5]){box(b.stone,C(stone,.88),x,2.75,0,3.0,5.5,D+.80);for(const side of[-1,1])sphereMesh(b.stone,stone,x,1.95,side*(D/2+.55),1.56,1.1,.70,8,6,x,.12);}
for(const s of[-1,1]){const z=s*D/2;for(let i=0;i<41;i++){const x=-40+i*2.0;box(b.stone,C(stone,.98),x,y+.55,z,.24,1.1,.27);box(b.stone,C(stone,.94),x+.91,y+.48,z,1.56,.54,.11);}box(b.stone,C(stone,.98),0,y+1.11,z,81,.17,.29);}
hall(b,0,y+.27,0,19,6.1,3.45,2);for(const s of[-1,1]){const x=s*9.25,z=0;roof(b,x,y+7.8,z,5.0,5.2,1.85);for(const z0 of[-2.15,2.15])lathe(b.wood,C(0x913827),x,z0,[[.11,y+4.1],[.11,y+7.8]],10);}for(const x of[-24,24])hall(b,x,y+.27,0,27.7,5.8,3.05,1);
for(const side of[-1,1]){const x=side*39.4;for(const z of[-2.6,2.6])lathe(b.wood,C(red,.94),x,z,[[.23,y],[.23,y+4.5]],12);roof(b,x,y+4.5,0,3.3,7.9,2.15);box(b.trim,C(0x426861),x,y+3.4,0,.26,.95,4.8);}
for(const s of[-1,1]){box(b.ground,C(0xb2a994),s*49.4,1.15,0,14,2.3,36);for(let j=0;j<7;j++)forestTree(b,s*(47+4*hash(j)),2.3,-15+j*5,3.4+2*hash(j,s),j);}
});}
