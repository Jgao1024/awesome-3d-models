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

// Original representative mountain section of restored Ming Mutianyu.
// Architectural dimensions approximate; terrain and tower layout are composed,
// not surveyed coordinates of a specific numbered real-world sequence.
const col={brick:0x8d897c,dark:0x625e54,mortar:0x69675e,cap:0xb0a99a,walk:0x989185,tree:0x53643d,soil:0x6b694d};
const H=x=>24+13*sin(x*.021)+7*cos((x+15)*.055)+6*exp(-(((x-78)/29)**2));
const exp=Math.exp, pathZ=x=>8*sin(x*.025)-12*cos(x*.037), terrain=(x,z)=>Math.max(1,H(x)-9-((z-pathZ(x))/14)**2+1.65*sin(x*.13+z*.09)+.8*sin(x*.31-z*.12));
function pv(x,w,y=0){const z=pathZ(x),s=(pathZ(x+.05)-pathZ(x-.05))/.1,n=V(-s,0,1).normalize();return V(x,H(x)+y,z).addScaledVector(n,w);}
function wall(b,x0,x1){
 const n=Math.ceil((x1-x0)/.95),step=(x1-x0)/n;
 for(let j=0;j<n;j++){const a=x0+step*j,q=a+step,mid=(a+q)/2;
  const L0=pv(a,-2.95,-7.15),L1=pv(q,-2.95,-7.15),R0=pv(a,2.95,-7.15),R1=pv(q,2.95,-7.15);
  for(const sign of[-1,1]){
   const rows=19,bd=sign>0?Z:Z.clone().negate();for(let k=0;k<rows;k++){
    const t=k/rows,T1=(k+1)/rows,ya=lerp(-7.15,0,t)+.009,yb=lerp(-7.15,0,T1)-.009;
    const wa=sign*lerp(2.94,2.33,t),wb=sign*lerp(2.94,2.33,T1);
    const xL=a+.012,xR=q-.012;
    b.stone.face(C(col.brick,.81+.26*hash(j,k+sign*7)),[pv(xL,wa,ya),pv(xR,wa,ya),pv(xR,wb,yb),pv(xL,wb,yb)],bd);
   }
   // Base masonry mass behind individual faces, continuous parapet and coping.
   b.pave.face(C(col.mortar,.87),[pv(a,sign*2.93,-7.2),pv(q,sign*2.93,-7.2),pv(q,sign*2.31,0),pv(a,sign*2.31,0)],bd);
   b.stone.face(C(col.brick,.91),[pv(a,sign*2.32,0),pv(q,sign*2.32,0),pv(q,sign*2.32,.73),pv(a,sign*2.32,.73)],bd);
   b.stone.face(C(col.cap,.94),[pv(a,sign*2.37,.765),pv(q,sign*2.37,.765),pv(q,sign*1.92,.765),pv(a,sign*1.92,.765)],Y);
   b.stone.face(C(col.dark,.9),[pv(a,sign*1.98,0),pv(q,sign*1.98,0),pv(q,sign*1.98,.74),pv(a,sign*1.98,.74)],bd.clone().negate());
  }
  for(let k=0;k<6;k++){const d=4.0/6,lo=-2+k*d,hi=lo+d;const yy=0.018+(j%2)*.001;
   b.pave.face(C(col.walk,.87+.18*hash(j,k)),[pv(a+.015,lo+.012,yy),pv(q-.015,lo+.012,yy),pv(q-.015,hi-.012,yy),pv(a+.015,hi-.012,yy)],Y);}
 }
 for(let x=x0+.2;x<x1-.5;x+=1.50){ const p=pv(x,0);const a=Math.atan2(-(pathZ(x+.1)-pathZ(x-.1)),.2);
  for(const s of [-1,1]){const q=pv(x,s*2.15,.98);box(b.stone,C(col.brick,.86+.18*hash(x,s)),q.x,q.y,q.z,.94,.88,.51,a);box(b.stone,C(col.cap,.97),q.x,q.y+.445,q.z,1.01,.11,.61,a);}}
}
function archPanel(b,A,x,y,z,w,h,openingW,openingH,seed){
 const r=openingW/2,ys=openingH-r,rows=Math.ceil(h/.36),f=(u,v,pad=0)=>yaw(u+x,y+v,z+pad,A),no=yaw(0,0,1,A);
 for(let j=0;j<rows;j++){let lo=j*h/rows+.012,hi=(j+1)*h/rows-.012;
  const aperture=Y=>Y<ys?r:Y<openingH?sqrt(Math.max(0,r*r-(Y-ys)**2)):0;const a=aperture(lo),q=aperture(hi);
  for(const side of[-1,1]){const l=side<0?-w/2:a,R=side<0?-a:w/2,L=side<0?-w/2:q,T=side<0?-q:w/2,n=Math.ceil((R-l)/.77);for(let i=0;i<n;i++){
  const u=lerp(l,R,i/n),v=lerp(l,R,(i+1)/n),U=lerp(L,T,i/n),V0=lerp(L,T,(i+1)/n);
  b.stone.face(C(col.brick,.84+.20*hash(i,j+seed)),[f(u+.006,lo),f(v-.006,lo),f(V0-.006,hi),f(U+.006,hi)],no);}}
 }
 const points=[f(-r,0,.12),f(-r,ys,.12)];for(let j=1;j<=16;j++){const a=PI-PI*j/16;points.push(f(r*cos(a),ys+r*sin(a),.12));}points.push(f(r,0,.12));tube(b.stone,C(col.cap,.93),points,.13,6);
 // Behind the stone face a dark shallow recess and visible voussoir ring.
 box(b.dark,C(0x37352e),...f(0,openingH*.47,-.48).toArray(),openingW*.99,openingH*.92,.18,A);
 for(let j=0;j<12;j++){const a=PI*j/12,q=PI*(j+1)/12,rr=r+.10,R=r+.27;b.stone.face(C(col.cap,.84+.21*hash(j,seed)),[f(rr*cos(a),ys+rr*sin(a),.11),f(rr*cos(q),ys+rr*sin(q),.11),f(R*cos(q),ys+R*sin(q),.11),f(R*cos(a),ys+R*sin(a),.11)],no);}
}
function tower(b,x,kind){
 const p=pv(x,0),y=p.y-1.9,w=10.8,d=kind===1?11.6:10.2,z=p.z,base=y-6.5;
 // The local symmetry tower is built separately, floor with dark inset.
 box(b.pave,C(col.dark,.88),x,base+3.15,z,w+1.0,6.3,d+1.1);box(b.stone,C(col.cap,.92),x,y-.12,z,w+.38,.26,d+.38);
 const Hh=5.6;
 for(const A of[0,PI/2,PI,PI*1.5]){
 const coord=V(x,0,z).applyAxisAngle(Y,-A),span=abs(cos(A))>.5?w:d,depth=abs(cos(A))>.5?d:w;
 for(let j=0;j<3;j++){const ww=span/3,xx=coord.x-span/2+(j+.5)*ww;archPanel(b,A,xx,y,coord.z+depth/2,ww-.022,Hh,1.38,2.88,Math.floor(x)+j);}
 for(const hh of [.68,4.95,5.60])block(b.stone,C(col.cap,.94),A,coord.x,y+hh,coord.z+depth/2+.045,span+.09,.20,.35);
 for(let j=0;j<Math.floor(span/1.48);j++){const c=coord.x-span/2+.74+j*1.48;block(b.stone,C(col.brick,.93),A,c,y+6.35,coord.z+depth/2,.94,1.14,.63);block(b.stone,C(col.cap),A,c,y+6.98,coord.z+depth/2,1.03,.14,.67);}
 block(b.stone,C(col.brick,.94),A,coord.x,y+5.91,coord.z+depth/2,span,.66,.55);
 }
 box(b.pave,C(col.walk,.96),x,y+5.62,z,w-.46,.38,d-.46);
 for(let i=0;i<8;i++)for(let j=0;j<8;j++)box(b.pave,C(col.walk,.85+.17*hash(i,j)),x+(i-3.5)*(w-.65)/8,y+5.825,z+(j-3.5)*(d-.65)/8,(w-.71)/8,.025,(d-.71)/8);
}
export function createModel(){return build('Mutianyu_Representative_Ming_Wall',.0168,{stone:['Aged granite and blue-grey Ming brick',.90,0],pave:['Paved stairs and dark mortar',.96,0],dark:['Dark internal chambers',.86,0],green:['Pine and autumn woodland',.95,0],wood:['Tree stems',.92,0],ground:['Ridge soil',.96,0]},(b)=>{
 terrainMesh(b.ground,225,105,96,53,terrain,(i,j)=>[0x686b42,0x76764a,0x656d42,0x837451][Math.floor(4*hash(i,j))],0);
 const sections=[[-102,-68],[-56,-6],[6,55],[67,102]];for(const [a,q] of sections)wall(b,a,q);
 for(const [x,k] of [[-62,0],[0,1],[61,0]])tower(b,x,k);
 for(let k=0;k<680;k++){const x=lerp(-108,108,hash(k,1)),z=lerp(-48,48,hash(k,2));if(abs(z-pathZ(x))<7.8)continue;const y=terrain(x,z);if(y<2.1)continue;const h=2.3+4.4*hash(k,4);var kind=hash(k,9);if(kind<.67){for(let j=0;j<5;j++){const a=k*1.7+j*2.4,r=h*(.24-j*.024);sphereMesh(b.green,[0x45563a,0x576647,0x384c35,0x626e45][(k+j)%4],x+cos(a)*h*.065,y+h*(.34+j*.14),z+sin(a)*h*.065,r,h*.165,r,8,6,k+j,.23);}rail(b.wood,C(0x514731),V(x,y,z),V(x,y+h*.8,z),h*.055,6);}else{forestTree(b,x,y,z,h,k,true);}}
});}
