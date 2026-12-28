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

// Public-domain 1886 landmark recreated as original sculpted geometry, current green copper and gilded flame.
const patina=0x59917d,patDark=0x487c6c,patLight=0x72aa91,stone=0xa59c8a, gold=0xd5a638;
function sculpt(b,cx,z,rings,fold=0,seed=0){const N=86,M=(rings.length-1)*10;
const F=(u,v)=>{let j=Math.min(rings.length-2,Math.floor(v*(rings.length-1))),t=v*(rings.length-1)-j,A=rings[j],B=rings[j+1],a=u*TAU,x=lerp(A[0],B[0],t),y=lerp(A[1],B[1],t),zz=lerp(A[2],B[2],t),rx=lerp(A[3],B[3],t),rz=lerp(A[4],B[4],t);const k=1+fold*(.54*sin(a*9+v*5.3+seed)+.26*sin(a*15-v*7.4)+.18*cos(a*20+v*12));return V(cx+x+rx*cos(a)*k,y,z+zz+rz*sin(a)*(1+fold*.72*cos(a*10+v*4.6)));};
b.copper.surface(N,M,(u,v)=>F(1-u,v),(i,j)=>C(patina,.87+.15*hash(i,j+seed)+.048*sin(i*.39+j*.21)),V(1,0,0));
for(const v of[0,1]){const r=rings[v?rings.length-1:0],p=V(cx+r[0],r[1],z+r[2]);for(let i=0;i<N;i++)b.copper.face(C(patina,.92),[p,F(i/N,v),F((i+1)/N,v)],V(0,v?1:-1,0));}}
function flame(b,x,y,z){const N=36,M=30,H=5.0;const pt=(u,v)=>{const a=TAU*u,r=lerp(1.35,.08,v)*(1+.18*sin(a*5+v*12)+.10*cos(a*7-v*9)),X=x+.67*v*v*sin(v*2.2),Z0=z+.31*v*sin(v*4.6);return V(X+r*cos(a),y+H*v,Z0+r*sin(a));};b.gold.surface(N,M,(u,v)=>pt(1-u,v),(i,j)=>C(gold,.86+.25*hash(i,j)),V(1,0,0));}
export function createModel(){return build('Liberty_Enlightening_the_World',.043,{stone:['Beaux-Arts granite-clad pedestal',.93,0],trim:['Pedestal stone cornices',.89,0],dark:['Deep architectural or sculptural recesses',.92,0],ground:['Fort Wood base and ground',.98,0],copper:['Weathered naturally green copper patina',.58,.20],gold:['Gilded flame',.41,.62]},b=>{
// Fort star plan and historic granite pedestal, approximate exterior massing.
const star=Array.from({length:22},(_,i)=>V((i%2?18:23)*cos(TAU*i/22),.30,(i%2?18:23)*sin(TAU*i/22)));const starTop=star.map(p=>p.clone().setY(5.9));bridgeRings(b.ground,i=>C(0x8c8b72,.86+.16*hash(i)),star,starTop);capRing(b.ground,C(0x93917a,.96),starTop);
for(const [W,y,H] of[[25,6,3.5],[22,9.5,4.0],[19.2,13.5,3.4],[16.9,16.9,18.3],[18.4,35.2,2.3],[15.4,37.5,3.4],[14.2,40.9,2.15],[12.6,43.05,3.88]]){box(b.stone,C(stone,.9+.13*hash(y)),0,y+H*.5-.01,0,W,H,W);for(const A of[0,PI/2,PI,PI*1.5]){for(let j=0;j<Math.ceil(H/.82);j++){let yy=y+j*H/Math.ceil(H/.82),h=H/Math.ceil(H/.82)-.012;for(let i=0;i<Math.ceil(W/1.38);i++){let xx=-W/2+(i+.5)*W/Math.ceil(W/1.38);block(b.stone,C(stone,.82+.21*hash(j,i+A)),A,xx,yy+h/2,W/2+.02,W/Math.ceil(W/1.38)-.018,h,.045);}}block(b.trim,C(0xbfb4a0),A,0,y+H-.11,W/2+.10,W+.26,.22,.25);}}
for(const A of[0,PI/2,PI,PI*1.5]){for(let i=0;i<5;i++){const x=-6.42+i*3.18;block(b.trim,C(0xb4aa98),A,x,25.9,8.60,.95,16.4,.70);if(i<4)block(b.dark,C(0x625d50),A,x+1.59,26.4,8.51,1.46,9.1,.12);}}
const base=46.93;
sculpt(b,0,0,[[.1,base,.02,4.0,2.39],[-.2,48.0,.04,4.13,2.42],[-.24,52.0,.12,3.95,2.52],[-.52,56.2,.20,3.66,2.52],[-.43,60.6,.28,2.99,2.43],[-.16,64.0,.20,2.65,2.09],[.0,67.5,.1,2.68,1.98],[.10,70.0,.08,2.93,1.83],[.13,72.4,.02,2.81,1.72],[.22,74.25,0,1.27,1.07]],.15,8);
// Deep diagonal drapery fold from left shoulder across the torso, and multiple long sweeping hems.
for(let i=0;i<8;i++){const a=TAU*i/8;const pts=Array.from({length:36},(_,j)=>{const t=j/35,y=48+22*t,rr=lerp(4.08,2.77,t);return V(-.21+rr*cos(a+.41*t+.09*sin(PI*t)),y,.19+rr*.62*sin(a+.41*t+.09*sin(PI*t)));});tube(b.copper,C(patDark,.92),pts,.065+.03*hash(i),7);}
tube(b.copper,C(patLight,.91),[V(2.35,71.8,1.10),V(1.47,70.5,1.75),V(.15,69,2.10),V(-1.6,67.35,1.67),V(-2.3,65.5,1.4)],[.31,.27,.22,.20,.13],14);
for(let k=0;k<4;k++){const pts=[V(2.2-.12*k,72.05-.21*k,1.24),V(1.7-.15*k,70.1-.14*k,1.86),V(.32-.20*k,68.3-.31*k,2.04),V(-1.12-.13*k,65.6-.31*k,2.18),V(-2.0-.05*k,62.2-.25*k,1.98)];tube(b.copper,C(patina,.89+.07*hash(k)),pts,[.11,.20,.13,.11,.069],10);}
sculpt(b,.20,0,[[0,73.2,0,1.02,.90],[0,75.4,.09,.90,.85],[0,76.15,.08,1.22,1.05]],.03,11);
// Sculpted head with continuous relief for eyes, nose and lips, not a copied sculpture mesh.
const H=[[76.1,1.25,.95],[77.2,1.48,1.18],[78.5,1.63,1.35],[79.8,1.62,1.43],[81.0,1.40,1.25],[81.8,.70,.73]];
const gauss=(x,y,cx,cy,sx,sy)=>Math.exp(-(((x-cx)/sx)**2+((y-cy)/sy)**2));
function F(u,v){const a=TAU*u,j=Math.min(H.length-2,Math.floor(v*(H.length-1))),t=v*(H.length-1)-j, y=lerp(H[j][0],H[j+1][0],t),rx=lerp(H[j][1],H[j+1][1],t),rz=lerp(H[j][2],H[j+1][2],t),x=rx*cos(a),f=Math.max(0,sin(a)),zz=rz*sin(a);let d=.17*gauss(x,y,0,78.5,.31,.68)+.32*gauss(x,y,0,77.9,.25,.45)-.09*gauss(x,y,0,77.05,.54,.13);for(const s of[-1,1])d+=.11*gauss(x,y,s*.88,78.35,.53,.47)-.25*gauss(x,y,s*.58,79.0,.40,.18)+.15*gauss(x,y,s*.58,79.30,.47,.13);return V(.2+x,y,.12+zz+d*f**5);}
b.copper.surface(96,60,(u,v)=>F(1-u,v),(i,j)=>C(patina,.94+.08*hash(i,j)),V(1,0,0));
for(let s of[-1,1])for(let i=0;i<5;i++){const p=V(.2+s*(1.35-.055*i),78.2+i*.54,-.15);tube(b.copper,C(patDark,.93),[p,p.clone().add(V(s*.19,.5,-.48)),p.clone().add(V(s*.10,.82,-.70))],.16,8);}
const cx=.2,cy=80.9;lathe(b.copper,C(patLight,.96),cx,.1,[[1.54,cy-.34],[1.75,cy],[1.70,cy+.32],[1.45,cy+.55]],32,false);for(let i=0;i<13;i++){const a=PI*.10+PI*.80*i/12;const q=V(cx+1.63*cos(a),cy+.08,.10+1.63*sin(a));box(b.dark,C(0x325c50),q.x,q.y,q.z,.105,.22,.14,a);}
for(let i=0;i<7;i++){const a=PI*.02+PI*.96*i/6,dir=V(cos(a),.86+sin(a)*.44,sin(a)*.47).normalize(),p=V(cx+1.51*cos(a),cy+.28,.1+1.51*sin(a));const tip=p.clone().addScaledVector(dir,2.35);tube(b.copper,C(patLight,.95),[p,tip],[.19,.024],5);}
 // Outstretched right arm (viewer left), sleeve and copper hand supporting torch.
const arm=[V(-2.18,71.6,.02),V(-3.20,74.6,.16),V(-4.55,78.8,.21),V(-5.50,83.6,.18),V(-5.62,85.20,.19)];tube(b.copper,C(patina,.98),arm,[1.17,1.22,.79,.51,.49],24);
for(let i=0;i<5;i++){const a=i*TAU/5;const P=arm.map((p,j)=>p.clone().add(V(.45*cos(a)*(1-j*.08),0,.48*sin(a)*(1-j*.08))));tube(b.copper,C(patDark,.94),P,.09,6);}
sphereMesh(b.copper,patina,-5.6,85.5,.2,.60,.74,.49,18,12,18,.04);for(let j=0;j<4;j++)rail(b.copper,C(patLight,.95),V(-5.98+j*.20,85.36,.55),V(-5.90+j*.20,85.89,.58),.10,7);
lathe(b.copper,C(patLight),-5.60,.18,[[.37,85.5],[.38,86.6],[.59,86.85],[.72,87.2],[1.12,87.6],[1.3,88.0]],24);flame(b,-5.60,88.0,.18);
 // Left arm, hand and law tablet.
const fore=[V(2.26,71.65,.25),V(3.15,68.7,1.1),V(2.75,65.8,1.68),V(1.2,66.85,2.68)];tube(b.copper,C(patina,.98),fore,[1.0,1.0,.72,.49],22);
box(b.copper,C(patDark,.95),2.45,67.0,2.67,2.75,6.8,.57,-.35);box(b.copper,C(patLight,.88),2.45,67.0,2.98,2.48,6.47,.08,-.35);
sphereMesh(b.copper,patina,1.28,66.3,3.1,.58,.76,.40,19,13,5,.04);for(let i=0;i<4;i++)rail(b.copper,C(patLight,.94),V(1.00+i*.17,66.1,3.39),V(1.12+i*.17,66.55,3.40),.093,6);
sphereMesh(b.copper,patDark,-.81,47.45,1.45,.91,.42,1.49,18,10,3,.05);
});}
