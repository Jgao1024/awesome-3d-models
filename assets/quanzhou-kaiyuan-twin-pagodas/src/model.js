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

// Kaiyuan Temple East and West granite pagodas. Independent exterior pair, approximately 200m apart.
const stone=0x958b7b,trim=0xa99e89,shade=0x4b453c;
function tower(b,x,z,height){let y=.8,r=9.3;profilePoly(b.stone,C(trim,.96),x,z,[[11.1,.13],[11.1,.83],[10.45,1.22],[9.9,1.55]],8,PI/8);y=1.55;
for(let k=0;k<5;k++){let H=lerp(7.2,5.05,k/4)*height/48.27,R=r*(1-.108*k);profilePoly(b.stone,C(stone,.85),x,z,[[R-.1,y],[R-.1,y+H]],8,PI/8);
const ring=ringPts(x,z,y,R,8,PI/8);for(let s=0;s<8;s++){const a=ring[s],q=ring[(s+1)%8],N=a.clone().lerp(q,.5).sub(V(x,y,z)).normalize(),F=(u,h,d=0)=>a.clone().lerp(q,u).add(V(0,h,0)).addScaledVector(N,d);
let n=16;for(let j=0;j<n;j++){const lo=j*H/n+.012,hi=(j+1)*H/n-.014;const door=(s+k)%2===0;for(let i=0;i<6;i++){let u=i/6+.004,v=(i+1)/6-.004;if((i===2||i===3)&&lo< H*.63)continue;b.stone.face(C(stone,.81+.23*hash(i,j+s*13+k)),[F(u,lo,.011),F(v,lo,.011),F(v,hi,.011),F(u,hi,.011)],N);}}
const door=(s+k)%2===0;b.dark.face(C(shade,door?.69:.86),[F(.333,.16,-.13),F(.667,.16,-.13),F(.667,H*.58,-.13),F(.333,H*.58,-.13)],N);const top=H*.58;
for(let j=0;j<10;j++){const α=PI*j/10,b0=PI*(j+1)/10;b.trim.face(C(trim,.91),[F(.5+.166*cos(α),top+.8*sin(α),.025),F(.5+.166*cos(b0),top+.8*sin(b0),.025),F(.5+.199*cos(b0),top+.95*sin(b0),.035),F(.5+.199*cos(α),top+.95*sin(α),.035)],N);}
for(const t of[.17,.83]){const p=F(t,H*.42,.08);b.trim.face(C(trim,.88),[F(t-.07,H*.18,.025),F(t+.07,H*.18,.025),F(t+.07,H*.58,.025),F(t-.07,H*.58,.025)],N);sphereMesh(b.trim,stone,p.x,p.y+H*.17,p.z,.19,.24,.17,8,6,s,.13);orientBox(b.trim,C(trim,.96),p.clone().add(V(0,-H*.18,0)),p.clone().add(V(0,H*.14,0)),.37,.24);}
}
for(let i=0;i<6;i++){const rr=R+.21+i*.17;profilePoly(b.trim,C(trim,.83+.15*hash(i,k)),x,z,[[rr,y+H+i*.10],[rr,y+H+(i+1)*.10]],8,PI/8);}
const P=(s,u,t)=>{const a=PI/8+TAU*s/8,q=a+TAU/8,r=lerp(R+1.12,R*.77,t);return V(x+r*lerp(cos(a),cos(q),u),y+H+.63+1.30*t*t+.24*abs(2*u-1)**4*(1-t),z+r*lerp(sin(a),sin(q),u));};for(let s=0;s<8;s++){b.roof.surface(14,8,(u,v)=>P(s,u,v),(i,j)=>C(stone,.84+.19*hash(i,j+k)),Y);for(let i=0;i<=14;i++){const pts=Array.from({length:9},(_,j)=>P(s,i/14,j/8).add(V(0,.035,0)));tube(b.roof,C(stone,.92),pts,.07,6);}for(const u of[0,1])tube(b.trim,C(trim,.94),Array.from({length:9},(_,j)=>P(s,u,j/8)),.16,7);const a=P(s,0,0),q=P(s,1,0);b.stone.face(C(stone,.79),[a,q,q.clone().setY(q.y-.28),a.clone().setY(a.y-.28)],V(cos(PI/8+TAU*(s+.5)/8),0,sin(PI/8+TAU*(s+.5)/8)));}y+=H+1.85;
}lathe(b.trim,C(0x716653),x,z,[[1.0,y-.2],[.68,y+.11],[.8,y+.56],[.28,y+1.1],[.42,y+1.45],[.12,y+2.42],[.02,y+3.05]],10);
}
function centralHall(b,x,z,w,d){box(b.stone,C(trim,.9),x,.45,z,w, .9,d);box(b.wood,C(0x87674e),x,3.0,z,w-.8,4.2,d-1.1);box(b.dark,C(0x4b3020),x,3.0,z+d*.46,w-2,3.5,.18);for(let i=0;i<10;i++){const X=x-w/2+1+i*(w-2)/9;lathe(b.wood,C(0x694634),X,z+d*.49,[[.22,1],[.22,5.2]],8);}
const p=(u,v,s)=>V(x+(u-.5)*w*1.08,5.1+4.2*Math.pow(v,1.65)+.57*Math.pow(abs(2*u-1),5)*(1-v),z+s*(1-v)*d*.55);for(const s of[-1,1]){b.roof.surface(40,18,(u,v)=>p(u,v,s),(i,j)=>C(0x79634b,.86+.18*hash(i,j)),Y);for(let k=0;k<=40;k++)tube(b.roof,C(0x79634b,.95),Array.from({length:18},(_,j)=>p(k/40,j/17,s)),.075,5);}
tube(b.trim,C(0x987e52),Array.from({length:41},(_,i)=>p(i/40,1,1).add(V(0,.15+.9*abs(i/20-1)**6,0))),.15,7);}
export function createModel(){return build('Quanzhou_Kaiyuan_Temple_Twin_Stone_Pagodas',.020,{stone:['Carved granite blocks',.95,0],trim:['Stone relief and roof ridges',.92,0],roof:['Stone eaves and central temple tiles',.89,0],wood:['Historic timber hall',.87,0],dark:['Recesses',.98,0],ground:['Temple paving',.96,0],green:['Courtyard trees',.97,0]},b=>{
floorMat(b.ground,0xa99f89,235,108,0,0,0,5.8);tower(b,-100,0,48.27);tower(b,100,0,44.06);centralHall(b,0,-15,35,22);
for(let i=0;i<50;i++){let x=(hash(i,1)-.5)*222,z=(hash(i,2)-.5)*94;if(abs(x)<22&&abs(z+15)<24||abs(abs(x)-100)<13&&abs(z)<13)continue;forestTree(b,x,0,z,3.8+3.4*hash(i,4),i);}
});}
