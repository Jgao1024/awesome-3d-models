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

// Angkor Wat central precinct, five lotus-shaped towers on ascending Khmer sandstone galleries.
const stone=0x837b68,trim=0x9a8e76,dark=0x454236;
function lotusTower(b,x,z,y,R,H){const n=12;profilePoly(b.stone,C(stone,.93),x,z,[[R,y],[R,y+H*.14],[R*.91,y+H*.20]],4,PI/4);
for(const A of[0,PI/2,PI,PI*1.5]){const p=V(x,0,z).applyAxisAngle(Y,-A),xx=p.x,Z0=p.z+R*.707;block(b.dark,C(dark,.78),A,xx,y+H*.10,Z0+.04,R*.50,H*.16,.12);for(const s of[-1,1]){block(b.trim,C(trim,.9),A,xx+s*R*.34,y+H*.105,Z0+.10,R*.09,H*.20,.25);block(b.trim,C(trim,.92),A,xx+s*R*.55,y+H*.10,Z0+.13,R*.13,H*.22,.28);}}
const tiers=9;for(let k=0;k<tiers;k++){let t=k/tiers,q=(k+1)/tiers,r=R*.92*Math.pow(1-t,.73)+.20,R0=R*.92*Math.pow(1-q,.73)+.19,Y0=y+H*(.20+.8*t),Y1=y+H*(.20+.8*q);
profilePoly(b.stone,C(stone,.81+.18*hash(k)),x,z,[[r,Y0],[r*.98,Y0+(Y1-Y0)*.17],[r*.83,Y0+(Y1-Y0)*.55],[R0,Y1]],n,PI/n);
for(let s=0;s<n;s++){const a=PI/n+TAU*s/n,xx=x+r*.88*cos(a),zz=z+r*.88*sin(a);sphereMesh(b.trim,trim,xx,Y0+(Y1-Y0)*.22,zz,.24+.20*(1-t),.53+.34*(1-t),.21+.20*(1-t),9,7,s+k,.16);const a2=a+PI/n, p=V(x+r*.96*cos(a),Y0+.14,z+r*.96*sin(a)),q0=V(x+r*.88*cos(a2),Y0+(Y1-Y0)*.60,z+r*.88*sin(a2)),p1=V(x+r*.96*cos(a+TAU/n),Y0+.14,z+r*.96*sin(a+TAU/n));tube(b.trim,C(trim,.89+.14*hash(s,k)),[p,q0,p1],.105+.035*(1-t),6);}}}
function gallery(b,W,D,Y0,H){for(const A of[0,PI/2,PI,PI*1.5]){const w=abs(cos(A))>.5?W:D,d=abs(cos(A))>.5?D:W,z=d/2;block(b.stone,C(stone,.87),A,0,Y0+H*.48,z-2.0,w,H*.96,3.4);const N=Math.ceil(w/3.2);
for(let j=0;j<N;j++){const x=-w/2+(j+.5)*w/N;
block(b.trim,C(trim,.93),A,x-w/N*.44,Y0+H*.48,z,.36,H*.96,.48);block(b.dark,C(dark,.85),A,x,Y0+H*.44,z-.08,w/N-.71,H*.73,.07);for(let k=0;k<4;k++)block(b.trim,C(trim,.87+.1*hash(k,j)),A,x+(k-1.5)*(w/N-.7)/4,Y0+H*.45,z+.07,.12,H*.72,.13);}
for(const y of[.18,H-.23,H+.10])block(b.trim,C(trim,.95),A,0,Y0+y,z,w+.22,.30,1.0);
for(let j=0;j<Math.ceil(w/2.1);j++){const x=-w/2+(j+.5)*w/Math.ceil(w/2.1);block(b.trim,C(trim,.86+.18*hash(j,A)),A,x,Y0+H-.62,z+.16,w/Math.ceil(w/2.1)-.04,.22,.25);}
const f=(u,v)=>yaw(u,v,z+.43,A);const pts=[f(-5,Y0+H+.24),f(-3.0,Y0+H+2.3),f(0,Y0+H+4.1),f(3.0,Y0+H+2.3),f(5,Y0+H+.24)];tube(b.trim,C(trim,.91),pts,.26,7);for(let j=0;j<4;j++)tube(b.trim,C(stone,.95),[f(-4.0+j*.58,Y0+H+.42+j*.22),f(0,Y0+H+3.22-j*.56),f(4.0-j*.58,Y0+H+.42+j*.22)],.19,6);

for(let k=0;k<6;k++){const h=Y0+H+.15+k*.45,depth=5.0-k*.63;block(b.stone,C(stone,.87+.17*hash(k,A)),A,0,h,z-1.75,w+.45, .50,depth);}
}}
function stairs(b,x,z,y,H,w,A=0){for(let j=0;j<26;j++){const t=(j+.5)/26;block(b.trim,C(trim,.88+.14*hash(j)),A,x,y+H*t,z+8.8*(1-t),w,.44,.40);}}
export function createModel(){return build('Angkor_Wat_Central_Five_Towers',.027,{stone:['Weathered Khmer sandstone blocks',.98,0],trim:['Carved mouldings and baluster columns',.94,0],dark:['Dark sanctuary recesses',.98,0],ground:['Earthen precinct',.98,0],green:['Tropical woodland',.98,0],wood:['Tree trunks',.97,0],water:['Reflecting pond',.31,.06]},b=>{
floorMat(b.ground,0x858768,172,181,0,0,8,5.1);for(const [Y0,W,D,H] of[[.13,132,144,2.2],[2.33,104,112,3.3],[5.63,76,82,4.8],[10.43,52,58,5.0]]){box(b.stone,C(stone,.94),0,Y0+H/2,0,W,H,D);for(const A of[0,PI/2,PI,PI*1.5]){const w=abs(cos(A))>.5?W:D,d=abs(cos(A))>.5?D:W;for(let j=0;j<Math.ceil(H/.54);j++)for(let i=0;i<Math.ceil(w/1.4);i++){const X=-w/2+(i+.5)*w/Math.ceil(w/1.4);block(b.stone,C(stone,.81+.25*hash(i,j+A)),A,X,Y0+(j+.5)*H/Math.ceil(H/.54),d/2+.024,w/Math.ceil(w/1.4)-.025,H/Math.ceil(H/.54)-.018,.06);}block(b.trim,C(trim,.93),A,0,Y0+H-.10,d*.5+.10,w+.24,.32,.35);}
}
gallery(b,132,144,2.4,5.2);gallery(b,100,109,5.7,5.4);gallery(b,75,82,10.5,6.2);gallery(b,51,57,15.43,6.7);
for(const s of[-1,1])for(const t of[-1,1])lotusTower(b,s*20,t*23,22,8.2,24.2);lotusTower(b,0,0,20.2,10.5,43.8);
for(const A of[0,PI/2,PI,PI*1.5]){stairs(b,0,71,0,2.2,9.8,A);stairs(b,0,54,2.4,3.3,8.7,A);stairs(b,0,40,5.7,4.8,7.4,A);stairs(b,0,28,10.5,5.0,6.9,A);}
for(const s of[-1,1]){box(b.water,C(0x668b80,.95),s*45,.08,77,25,.12,15);for(let j=0;j<11;j++){const x=s*(70+5*hash(j)),z=-71+j*14;forestTree(b,x,0,z,4.6+3.7*hash(j,s),j);}}
});}
