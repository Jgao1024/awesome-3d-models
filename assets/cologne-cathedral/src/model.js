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

function gothicWindow(b,x,y,z,w,h,c,fc,A=0,n=14){const R=w*.5,ys=y+h*.62,top=y+h,F=(u,v,o=0)=>yaw(x+u,v,z+o,A),normal=yaw(0,0,1,A);const pts=[];pts.push(F(-R,y,0),F(R,y,0),F(R,ys,0));
for(let k=0;k<=n;k++){const t=k/n,xx=R*(1-t),hh=lerp(ys,top,t)+h*.075*sin(PI*t);if(k>0)pts.push(F(xx,hh,0));}for(let k=1;k<=n;k++){const t=k/n,xx=-R*t,hh=lerp(top,ys,t)+h*.075*sin(PI*t);pts.push(F(xx,hh,0));}
const center=F(0,y+h*.43,0);for(let i=0;i<pts.length;i++)b.dark.face(C(c,.94),[center,pts[i],pts[(i+1)%pts.length]],normal);
const trim=pts.map(p=>p.clone().addScaledVector(normal,.04));tube(b.trim,C(fc,.95),[...trim,trim[0]],Math.max(.045,w*.036),6);
for(const t of[-.28,0,.28])rail(b.trim,C(fc,.95),F(t*w,y+.05,.085),F(t*w,ys+.12,.085),w*.028,5);for(const t of[.22,.36,.5])rail(b.trim,C(fc,.91),F(-R,y+h*t,.06),F(R,y+h*t,.06),w*.026,5);
const circ=Array.from({length:21},(_,i)=>F(w*.17*cos(i*TAU/20),ys+h*.09+w*.17*sin(i*TAU/20),.085));tube(b.trim,C(fc,.95),circ,w*.027,5);
}
function spire(b,x,z,y,R,H,col,cap=0x9d9584,n=8){profilePoly(b.stone,C(col,.9),x,z,[[R,y],[R*.90,y+H*.18],[R*.68,y+H*.46],[R*.44,y+H*.72],[R*.18,y+H*.91],[.025,y+H]],n,PI/n);
for(let i=0;i<n;i++){const a=PI/n+TAU*i/n;const p=V(x+R*cos(a),y,z+R*sin(a)),q=V(x+R*.025*cos(a),y+H,z+R*.025*sin(a));rail(b.trim,C(cap,.92),p,q,Math.max(.055,R*.047),6);for(let j=1;j<8;j++){const t=j/9,h=H*t,r=R*(1-t)*.94;const pt=V(x+r*cos(a),y+h,z+r*sin(a));sphereMesh(b.trim,cap,pt.x,pt.y,pt.z,R*.080*(1-t)+.03,R*.15*(1-t)+.04,R*.08*(1-t)+.03,6,4,j,.10);}}
lathe(b.trim,C(cap,.93),x,z,[[.09,y+H],[.13,y+H+.32],[.04,y+H+.68]],8);}
function hipRoof(b,x,z,y,w,d,h,c){const turn=d>w;if(turn)[w,d]=[d,w];const F=(u,v,t)=>turn?V(x+t,v,z+u):V(x+u,v,z+t);const inset=Math.min(w*.29,d*.25);
for(const s of[-1,1]){b.roof.face(C(c,.95),[F(-w/2,y,s*d/2),F(w/2,y,s*d/2),F(w/2-inset,y+h,0),F(-w/2+inset,y+h,0)],Y);b.roof.face(C(c,.86),[F(s*w/2,y,-d/2),F(s*w/2,y,d/2),F(s*(w/2-inset),y+h,0)],Y);for(let j=0;j<Math.ceil(w/1.9);j++){const a=(j+.5)/Math.ceil(w/1.9),xx=-w/2+a*w,X=-w/2+inset+a*(w-2*inset);rail(b.roof,C(c,.79+.17*hash(j,s)),F(xx,y,s*d/2),F(X,y+h,0),.070,5);}}
rail(b.trim,C(c,.83),F(-w/2+inset,y+h+.07,0),F(w/2-inset,y+h+.07,0),.13,7);}

// Cologne Cathedral: twin 157m openwork spires, high Gothic nave and dark weathering.
const stone=0x746e61,light=0x898276,roof=0x5c6668,dark=0x363c3b;
function traceryTower(b,x,z){const G=13.5,H=89;
box(b.stone,C(stone,.88),x,H*.5,z,2*G,H,2*G);
for(const A of[0,PI/2,PI,PI*1.5]){const p=V(x,0,z).applyAxisAngle(Y,-A),xx=p.x,zz=p.z+G;
for(let k=0;k<40;k++){const y=k*H/40+.15;for(let j=0;j<14;j++){const X=xx-G+(j+.5)*2*G/14;block(b.stone,C(stone,.81+.24*hash(k,j)),A,X,y+H/80,zz+.02,2*G/14-.045,H/40-.05,.08);}}
for(const y of[5,25,42,58,74,85,89])block(b.trim,C(light,.95),A,xx,y,zz+.32,2*G+.85,.44,.67);
for(let i=0;i<3;i++){let X=xx+(i-1)*8.25;gothicWindow(b,X,6,zz+.10,5.25,16.5,dark,light,A);gothicWindow(b,X,27,zz+.10,5.0,12.5,dark,light,A);gothicWindow(b,X,48,zz+.10,5.5,20,dark,light,A);gothicWindow(b,X,73,zz+.10,4.9,13,dark,light,A);}
for(const s of[-1,1])block(b.trim,C(light,.90),A,xx+s*(G-1.0),43.5,zz+.55,1.48,86.3,1.6);
}
profilePoly(b.stone,C(stone,.97),x,z,[[G*.95,89],[G*.9,93],[G*.84,97]],8,PI/8);
const y=97,R=12.6,S=60.0,N=8;
for(let i=0;i<N;i++){const a=PI/8+TAU*i/N,q=a+TAU/N;const P=t=>V(x+R*(1-t)**.89*cos(a),y+S*t,z+R*(1-t)**.89*sin(a)),Q=t=>V(x+R*(1-t)**.89*cos(q),y+S*t,z+R*(1-t)**.89*sin(q));for(let j=0;j<12;j++){const t=j/12,v=(j+1)/12,p=P(t),q0=Q(t),P0=P(v),Q0=Q(v);rail(b.stone,C(stone,.97),p,P0,.49*(1-t)+.10,6);rail(b.trim,C(light,.88),p,q0,.34*(1-t)+.07,6);const Pnt=(u,v)=>p.clone().lerp(q0,u).lerp(P0.clone().lerp(Q0,u),v);for(const c of[.25,.75]){const rr=.215,pts=[Pnt(c-rr,.07),Pnt(c-rr,.46)];for(let k=0;k<=8;k++){const f=k/8;pts.push(Pnt(c-rr*(1-f),.46+.49*f+.05*sin(PI*f)));}for(let k=1;k<=8;k++){const f=k/8;pts.push(Pnt(c+rr*f,.95-.49*f+.05*sin(PI*f)));}pts.push(Pnt(c+rr,.07));tube(b.trim,C(stone,.96),pts,.18*(1-t)+.047,5);}
rail(b.trim,C(light,.79),Pnt(.5,.06),Pnt(.5,.91),.14*(1-t)+.036,5);if(j<8){const rosette=Array.from({length:17},(_,k)=>Pnt(.5+.10*cos(TAU*k/16),.74+.12*sin(TAU*k/16)));tube(b.trim,C(light,.84),rosette,.10*(1-t)+.028,5);}}
for(let j=0;j<10;j++){const t=(j+.4)/10,p=P(t);sphereMesh(b.trim,light,p.x,p.y,p.z,.55*(1-t)+.05,.85*(1-t)+.07,.55*(1-t)+.05,6,4,j,.08);}}
lathe(b.trim,C(light),x,z,[[.75,155.7],[.50,156.4],[.23,157.22]],10);
for(const s of[-1,1])for(const t of[-1,1])spire(b,x+s*G*.86,z+t*G*.86,86,2.6,17.7,stone,light);
}
function nave(b){const W=21,L=111,z=-53;box(b.stone,C(stone,.94),0,23, z,W*2,46,L);hipRoof(b,0,z,46,W*2+2,L+2,14,roof);
for(const s of[-1,1]){const x=s*27;box(b.stone,C(stone,.86),x,16,z,13,32,L);hipRoof(b,x,z,32,14,L,8,roof);
for(let j=0;j<12;j++){const Z0=z-L/2+(j+.5)*L/12;
 const A=s>0?PI/2:PI*1.5, P=V(x,0,Z0).applyAxisAngle(Y,-A);gothicWindow(b,P.x,7,P.z+6.58,5.2,19,dark,light,A);
 box(b.stone,C(stone,.96),s*36.2,16,Z0,4.2,32,2.8);spire(b,s*36.2,Z0,30.7,1.35,12.4,stone,light);
 const pts=[V(s*36,33,Z0),V(s*30.7,38.8,Z0),V(s*24.2,45.5,Z0),V(s*20.5,50.0,Z0)];tube(b.trim,C(light,.93),pts,.78,8);tube(b.trim,C(light,.79),pts.map(p=>p.clone().add(V(0,-1.25,0))),.49,6);
}}
box(b.stone,C(stone,.94),0,27,-36,83,54,30);hipRoof(b,0,-36,54,84,32,10,roof);
profilePoly(b.stone,C(stone,.98),0,-112,[[19.9,0],[19.9,46.0]],12,PI/12);
profilePoly(b.roof,C(roof,.96),0,-112,[[20.6,46],[11.5,58],[.25,62]],12,PI/12);
}
export function createModel(){return build('Cologne_Cathedral_Twin_Gothic_Spires',.023,{stone:['Weathered dark Gothic sandstone',.96,0],trim:['Gothic stone tracery and pinnacles',.91,0],roof:['Dark metal roof',.74,.07],dark:['Glazed shadowed Gothic windows',.73,.07],ground:['Cathedral plaza',.95,0]},b=>{
floorMat(b.ground,0x96938a,96,175,0,0,-43,4.75);nave(b);traceryTower(b,-17.5,25);traceryTower(b,17.5,25);box(b.stone,C(stone,.96),0,23,25,15.0,46,25.8);gothicWindow(b,0,9,38.05,11,28,dark,light);const circle=Array.from({length:49},(_,i)=>V(6.3*cos(TAU*i/48),48+6.3*sin(TAU*i/48),38.4));tube(b.trim,C(light,.98),circle,.33,8);for(let j=0;j<12;j++){const a=TAU*j/12;rail(b.trim,C(light,.92),V(0,48,38.45),V(6.0*cos(a),48+6*sin(a),38.45),.19,6);}
for(const x of[-23,0,23]){gothicWindow(b,x,.15,39.0,x===0?9.4:8.2,9.8,dark,light);for(const t of[-1,1])spire(b,x+t*5.3,40,10,1.1,9.5,stone,light);}
spire(b,0,-45,60,3.3,23,stone,light);
});}
