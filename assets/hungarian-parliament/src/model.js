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

// Hungarian Parliament: long neo-Gothic riverside facade with Renaissance red dome.
const stone=0xd0c4aa,trim=0xdbd0b8,roof=0x8b4a3e,dark=0x515b58;
function facade(b,x,z,W,D,H,y=0){box(b.stone,C(stone,.96),x,y+H*.5,z,W,H,D);
for(const A of[0,PI/2,PI,PI*1.5]){const p=V(x,0,z).applyAxisAngle(Y,-A),w=abs(cos(A))>.5?W:D,d=abs(cos(A))>.5?D:W,zz=p.z+d/2,cols=Math.max(3,Math.round(w/5.1));
for(let i=0;i<cols;i++){const xx=p.x-w/2+(i+.5)*w/cols,sx=w/cols;gothicWindow(b,xx,y+5,zz+.09,sx*.58,H*.28,dark,trim,A,9);gothicWindow(b,xx,y+H*.5,zz+.09,sx*.67,H*.31,dark,trim,A,10);
block(b.trim,C(trim,.94),A,xx-sx*.5,y+H*.53,zz+.18,.39,H*.91,.61);block(b.trim,C(trim,.95),A,xx,y+H*.90,zz+.30,sx*.83,.48,.51);
}
for(const h of[1.8,H*.42,H*.83,H-.4])block(b.trim,C(trim,.95),A,p.x,y+h,zz+.30,w+.34,.35,.56);
}
hipRoof(b,x,z,y+H,W+.7,D+.7,Math.min(10,D*.4),roof);
}
function cupola(b,x,z,y){profilePoly(b.stone,C(stone,.98),x,z,[[16.9,y],[16.9,y+11.5],[15.5,y+12.5],[13.7,y+13.7]],16,PI/16);
for(let i=0;i<16;i++){const a=TAU*i/16,P=V(x+16.92*cos(a),y,z+16.92*sin(a)),A=PI/2-a,px=P.clone().applyAxisAngle(Y,-A);gothicWindow(b,px.x,y+1.8,px.z,2.55,8.8,dark,trim,A,12);spire(b,x+17.2*cos(a),z+17.2*sin(a),y+11,1.23,8.9,stone,trim,6);}
const R=13.9,H=29.5,pt=(u,v)=>{const a=TAU*u,r=R*Math.max(.035,(1-v**1.32)**.65);return V(x+r*cos(a),y+13.7+H*v,z+r*sin(a));};
b.roof.surface(96,35,(u,v)=>pt(1-u,v),(i,j)=>C(roof,.87+.17*hash(i,j)),V(1,0,0));for(let i=0;i<16;i++){const pts=Array.from({length:36},(_,j)=>pt(i/16,j/35));tube(b.trim,C(0xb67b57,.93),pts,.15,7);const a=TAU*i/16;for(let j=0;j<4;j++){let t=.08+j*.19,p=pt(i/16,t),q=pt((i+.35)/16,t+.06);rail(b.trim,C(0xb18662,.86),p,q,.08,5);}}for(const t of[.08,.15,.86]){const pts=Array.from({length:97},(_,i)=>pt(i/96,t));tube(b.trim,C(0xc29565,.94),pts,.17,7);}
lathe(b.trim,C(0xaa8059),x,z,[[1.0,y+43.0],[.81,y+45.5],[.38,y+47.0],[.09,y+49]],12);}
export function createModel(){return build('Hungarian_Parliament_NeoGothic_Danube',.0138,{stone:['Pale Hungarian limestone',.89,0],trim:['Carved Gothic tracery and spires',.88,0],roof:['Dark-red glazed roof tiles and dome',.69,.05],dark:['Shadowed windows',.87,0],ground:['Riverside plaza',.94,0],water:['Danube water',.29,.07],green:['Garden trees',.97,0],wood:['Tree stems',.94,0]},b=>{
floorMat(b.ground,0xa9aa9d,297,127,0,0,0,6.0);box(b.water,C(0x75999e,.93),0,-.22,68,296,.38,16);
for(const s of[-1,1]){facade(b,s*84,12,91,31,26.0);facade(b,s*84,-25,91,26,25);facade(b,s*130,-4,14.0,65,29);
facade(b,s*45,0,23,70,33.5);for(let i=0;i<7;i++){const x=s*(51+i*12.2);for(const z of[29,-39])spire(b,x,z,27,1.7,13.7,stone,trim,8);}
for(const x of[s*130,s*44])for(const z of[28,-40]){box(b.stone,C(stone,.95),x,20,z,6.0,40,6.0);spire(b,x,z,39,3.25,15.0,stone,trim);}
}
facade(b,0,-25,53,35,34);facade(b,0,17,51,34,34);
profilePoly(b.stone,C(stone,.98),0,0,[[23.4,29.4],[23.4,40.8],[20.4,43.6],[18.0,46.7]],16,PI/16);cupola(b,0,0,47);
for(const s of[-1,1])for(let i=0;i<7;i++){let x=s*(9+i*5.0);spire(b,x,34,34.7,1.35,12.4,stone,trim);spire(b,x,-43,34.7,1.35,11.6,stone,trim);}
for(let i=0;i<22;i++){const x=-134+i*12.8,z=-57.5;forestTree(b,x,0,z,4.6+2.3*hash(i),i);}
});}
