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

// Independent, present-day ruined Doric exterior, not a completed reconstruction.
const stone=0xc7b798,dark=0x857961,light=0xd4c6aa;
function column(b,x,z,y,H,r,dam=0){const N=80,M=8,nFlutes=20;
const pt=(i,j)=>{const a=TAU*i,v=j,m=r*(1-.175*v+.024*sin(PI*v));const rr=m*(1-.043*(.5+.5*cos(a*nFlutes)));return V(x+rr*cos(a),y+H*v,z+rr*sin(a));};
b.stone.surface(N,M,pt,(i,j)=>C(stone,.88+.14*hash(i+Math.floor(x*5),j+Math.floor(z*7))),V(1,0,0));
for(let j=1;j<M;j++){const v=j/M,rr=r*(1-.175*v+.024*sin(PI*v));tube(b.seams,C(dark,.80),Array.from({length:N+1},(_,k)=>V(x+rr*cos(TAU*k/N),y+H*v,z+rr*sin(TAU*k/N))),.009,5);}
if(dam<.5){lathe(b.stone,C(light,.97),x,z,[[r*.82,y+H-.08],[r*.91,y+H+.18],[r*1.14,y+H+.52],[r*1.22,y+H+.62]],24);box(b.stone,C(light,.98),x,y+H+.79,z,r*2.36,.36,r*2.36);}
}
function architrave(b,z,L,x,y,along=true,bad=false){const w=along?L:1.75,d=along?1.75:L;box(b.stone,C(stone,.99),x,y+.46,z,w,.92,d);box(b.stone,C(light,.95),x,y+1.24,z,w+.17,.17,d+.17);
const N=Math.ceil(L/1.53);for(let i=0;i<N;i++){const vv=(i+.5)*L/N-L/2,X=x+(along?vv:0),Z0=z+(along?0:vv);if(bad&&i>N*.54&&i<N*.67)continue;
box(b.stone,C(stone,.94+.08*hash(i,z)),X,y+1.85,Z0,along?L/N-.035:1.68,1.0,along?1.68:L/N-.035);
for(let j=0;j<3;j++){const k=(j-1)*.17;if(along){box(b.seams,C(dark,.84),X+k,y+1.84,z+.86,.055,.75,.04);box(b.seams,C(dark,.84),X+k,y+1.84,z-.86,.055,.75,.04);}else{box(b.seams,C(dark,.84),x+.86,y+1.84,Z0+k,.04,.75,.055);box(b.seams,C(dark,.84),x-.86,y+1.84,Z0+k,.04,.75,.055);}}
}box(b.stone,C(light,.93),x,y+2.48,z,w+.35,.27,d+.35);}
export function createModel(){return build('Parthenon_Current_Ruins',.046,{stone:['Weathered Pentelic marble',.93,0],seams:['Shadowed grooves and broken stone',.97,0],ground:['Acropolis rocky ground',.97,0]},b=>{
terrainMesh(b.ground,96,50,48,30,(x,z)=>.20+.11*sin(x*.6)*cos(z*.7),(i,j)=>[0xbcb49c,0xc2b99f,0xb1a88c][Math.floor(3*hash(i,j))],-.1);
for(let j=0;j<3;j++){const W=75.4-j*2.14,D=34.7-j*1.95,y=.48+j*.45;box(b.stone,C(stone,.88+.04*j),0,y,0,W,.45,D);for(let i=0;i<Math.ceil(W/1.45);i++){let X=-W/2+(i+.5)*W/Math.ceil(W/1.45);for(const s of[-1,1])box(b.stone,C(stone,.87+.15*hash(i,j+s)),X,y+.015,s*D/2,W/Math.ceil(W/1.45)-.025,.40,.13);}for(let i=0;i<Math.ceil(D/1.45);i++){let Z0=-D/2+(i+.5)*D/Math.ceil(D/1.45);for(const s of[-1,1])box(b.stone,C(stone,.91+.12*hash(i,j+s)),s*W/2,y+.015,Z0,.13,.4,D/Math.ceil(D/1.45)-.025);}}
const y=1.62,X=32.35,Z0=13.22,H=9.85,R=0.93,r0=2.37;
for(const s of[-1,1])for(let i=0;i<17;i++){const x=-X+2*X*i/16;let miss=s<0&&[7,8].includes(i),short=s>0&&i===8;if(miss){column(b,x,s*Z0,y,2.8,R,1);continue;}column(b,x,s*Z0,y,short?5.0:H,R,short?1:0);}
for(const s of[-1,1])for(let i=1;i<7;i++)column(b,s*X,-Z0+2*Z0*i/7,y,H,R);
const top=y+H+.97;for(const s of[-1,1]){architrave(b,s*Z0,27,-19.6,top,true);architrave(b,s*Z0,26.4,19.9,top,true,s<0);}
for(const s of[-1,1]){architrave(b,0,28.8,s*X,top,false);let e=s*X;const f=(z,h)=>V(e+s*1.04,top+2.6+h,z);for(let k=0;k<2;k++){const zz=(k?1:-1)*12.85;b.stone.face(C(stone,.91),[f(zz,0),f(zz*.45,0),f(zz*.45,1.89)],V(s,0,0));orientBox(b.stone,C(light,.95),f(zz,0),f(zz*.44,1.92),.56,.73);}
if(s<0){const shape=[f(-12.8,0),f(12.8,0),f(0,3.4)];b.stone.face(C(stone,.94),shape,V(-1,0,0));}
}
for(const s of[-1,1]){box(b.stone,C(stone,.84),0,5.42,s*8.9,48,7.6,.94);for(let j=0;j<8;j++)for(let k=0;k<25;k++){const x=-24+(k+.5+(j%2)*.35)*1.84;if(x>24)continue;box(b.stone,C(stone,.85+.17*hash(k,j)),x,1.86+j*.93,s*9.4,1.80,.90,.16);}}
for(const s of[-1,1]){box(b.stone,C(stone,.85),s*22,6.38,0,1.15,9.5,17.5);for(let j=0;j<7;j++)for(let k=0;k<12;k++){const z=-8.2+(k+.5)*1.41;box(b.stone,C(stone,.89+.13*hash(j,k)),s*22.65,2.1+j*1.24,z,.16,1.20,1.38);}}
for(let i=0;i<38;i++){const x=(hash(i,1)-.5)*52,z=(hash(i,2)-.5)*12;if(i%3===0)lathe(b.stone,C(stone,.85+.14*hash(i,4)),x,z,[[.87,1.62],[.87,1.98+hash(i)*1.0]],12);else box(b.stone,C(stone,.88+.15*hash(i,3)),x,1.9,z,1.7,.55,1.2,hash(i)*PI);}
});}
