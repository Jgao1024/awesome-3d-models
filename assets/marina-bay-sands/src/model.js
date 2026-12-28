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

// Marina Bay Sands: three sculpted split towers support an elongated SkyPark.
const glass=0x57818d,frame=0xb9c7c2,gray=0x9ca6a2,white=0xd1d2c6;
function tower(b,x){const N=55,W=50;
const half=y=>lerp(29,16,Math.pow(y/191,.83)),center=y=>-13*(1-y/191)**1.6;
for(const side of[-1,1]){for(let i=0;i<N;i++){const t=i/N,q=(i+1)/N,y=191*t,Y0=191*q,z=center(y)+side*half(y),Z0=center(Y0)+side*half(Y0);
const w=W*(.98+.02*cos(y*.023));for(let j=0;j<13;j++){let a=-w/2+j*w/13,B=-w/2+(j+1)*w/13;const F=(u,v,zz)=>V(x+u,v,zz);b.glass.face(C(glass,.82+.29*hash(i,j+side)),[F(a+.10,y+.17,z),F(B-.10,y+.17,z),F(B-.10,Y0-.18,Z0),F(a+.10,Y0-.18,Z0)],V(0,.05,side));orientBox(b.trim,C(frame,.95),F(a,y,z+.08*side),F(a,Y0,Z0+.08*side),.14,.26);}
orientBox(b.trim,C(frame,.93),V(x-w/2,y,z),V(x+w/2,y,z),.33,.46);
}
}
for(const s of[-1,1]){let xx=x+s*W/2;for(let i=0;i<N;i++){const y=191*i/N,Y0=191*(i+1)/N,za=center(y),zb=center(Y0),h=half(y),H=half(Y0);const gap=Math.max(0,15*(1-y/85)**1.4||0),G=Math.max(0,15*(1-Y0/85)**1.4||0);const spans=y<85?[[-h,-gap,-H,-G],[gap,h,G,H]]:[[-h,h,-H,H]];for(const [l,r,L,R] of spans){b.stone.face(C(gray,.91+.1*hash(i,s)),[V(xx,y,za+l),V(xx,y,za+r),V(xx,Y0,zb+R),V(xx,Y0,zb+L)],V(s,0,0));for(let j=0;j<5;j++){let u=(j+.5)/5,z=za+lerp(l,r,u),Z0=zb+lerp(L,R,u);orientBox(b.glass,C(glass,.88),V(xx+s*.13,y+.25,z),V(xx+s*.13,Y0-.2,Z0),.25,Math.min(3.8,abs(r-l)*.13));}if(y<85){for(const sign of[-1,1]){const z=za+sign*gap,Z0=zb+sign*G; if(s===1)b.glass.face(C(glass,.76),[V(x-W/2,y,z),V(x+W/2,y,z),V(x+W/2,Y0,Z0),V(x-W/2,Y0,Z0)],V(0,0,-sign));}}}
for(const [l,r] of spans)orientBox(b.trim,C(frame,.90),V(xx+s*.12,y,za+l),V(xx+s*.12,y,za+r),.21,.30);}
}
 // Two low separated flanks of the tower converging by midheight are suggested by an inset large void in lower central side.
 for(const side of[-1,1])for(let j=0;j<14;j++){const y=3.6+j*3.4,z=center(y)+side*(half(y)+.07);box(b.stone,C(white,.91),x,y,z,W+.20,.38,.30);}
 box(b.stone,C(white,.98),x,190.8,0,W+1.8,1.5,34);
}
function deck(b){const W=340,pts=[];for(let i=0;i<=64;i++){const x=-W/2+W*i/64,k=(x+W/2)/W,z=20.4*Math.pow(Math.max(.006,sin(PI*k)),.51);pts.push([x,z]);}
for(let j=0;j<64;j++){const [x,z]=pts[j], [X,Z0]=pts[j+1];for(const s of[-1,1]){b.stone.face(C(gray,.87+.11*hash(j,s)),[V(x,191.4,s*z*.48),V(X,191.4,s*Z0*.48),V(X,198.2,s*Z0),V(x,198.2,s*z)],V(0,.12,s));b.trim.face(C(frame,.98),[V(x,198.2,s*z),V(X,198.2,s*Z0),V(X,199.45,s*Z0),V(x,199.45,s*z)],V(0,0,s));}
for(const s of[-1,1]){b.trim.face(C(0x8b9999,.96),[V(x,196.7,s*z*.88),V(X,196.7,s*Z0*.88),V(X,197.5,s*Z0*.95),V(x,197.5,s*z*.95)],V(0,0,s));}b.wood.face(C(0xb79d70,.93),[V(x,199.45,-z),V(X,199.45,-Z0),V(X,199.45,Z0),V(x,199.45,z)],Y);}
for(const s of[-1,1])for(let i=0;i<64;i++){const [x,z]=pts[i],[X,Z0]=pts[i+1];rail(b.trim,C(0x8eaaa7,.95),V(x,200.5,s*z),V(X,200.5,s*Z0),.15,6);lathe(b.trim,C(0xa5b8b2),x,s*z,[[.10,199.45],[.10,200.55]],6);}
box(b.water,C(0x468c9a,.98),-27,199.60,6.5,145,.17,12.6);box(b.stone,C(white,.96),-27,199.73,13,146,.23,.57);box(b.stone,C(0xa89169),-27,199.74,-.25,146,.30,.78);
for(let j=0;j<26;j++){const x=-125+j*9.7,z=-9.2;forestTree(b,x,199.65,z,3.1+2*hash(j),j);}
for(let j=0;j<11;j++)box(b.stone,C(0xddd3b7),-113+j*12,199.95,1.3,3.9,.5,1.65);
}
export function createModel(){return build('Marina_Bay_Sands_SkyPark_Towers',.0108,{glass:['Blue green hotel glazing',.32,.12],trim:['Aluminium curtain wall trim and deck frame',.55,.42],stone:['Concrete and pale exterior',.79,0],water:['SkyPark infinity pool',.23,.1],wood:['Deck boards and tree stems',.91,0],ground:['Landscape / urban plaza',.96,0],green:['Rooftop landscape',.96,0]},b=>{
floorMat(b.ground,0xb4b1a5,325,116,0,0,0,7.9);for(const x of[-92,0,92])tower(b,x);deck(b);
for(const x of[-120,-55,12,79]){box(b.glass,C(glass,.95),x,4.2,24,58,8.4,24);box(b.stone,C(white,.96),x,8.55,24,59,.52,25);}
for(let i=0;i<20;i++){const x=-144+i*15,z=42;forestTree(b,x,0,z,4.2+3*hash(i),i);}
});}
