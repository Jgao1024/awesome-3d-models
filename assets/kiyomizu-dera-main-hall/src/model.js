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

// Kyoto Kiyomizu Main Hall, broad hinoki-bark hip-and-gable roof, stage and wooded Otowa hillside.
const timber=0x6a4936,roof=0x6d5d48,white=0xdecfba;
const terrain=(x,z)=>1.1+13.1/(1+Math.exp((z+1.5)*.155))+1.0*sin(x*.18)*cos(z*.26);
function japanRoof(b,x,z,y,w,d,h){const f=(u,v,s)=>V(x+(u-.5)*(w-2.6*v),y+h*Math.pow(v,1.56)+.62*abs(2*u-1)**5*(1-v),z+s*(1-v)*d/2);
for(const s of[-1,1]){b.roof.surface(64,38,(u,v)=>f(u,v,s),(i,j)=>C(roof,.86+.22*hash(i,j)),Y);
for(let j=0;j<38;j++){let v=j/38,pts=Array.from({length:65},(_,i)=>f(i/64,v,s).add(V(0,.022,0)));tube(b.roof,C(roof,.80+.14*hash(j,s)),pts,.065,5);}
const A=f(0,.55,s),Q=f(1,.55,s),p=f(0,1,s),q=f(1,1,s);tube(b.trim,C(0x8b7452),[A,p],.12,7);tube(b.trim,C(0x8b7452),[Q,q],.12,7);}
tube(b.trim,C(0x5a4e3e),Array.from({length:65},(_,i)=>f(i/64,1,1).add(V(0,.15+.38*abs(i/32-1)**4,0))),.16,8);
for(const s of[-1,1]){const x0=x+s*(w/2-1.3);for(let j=0;j<12;j++){const t=j/12,v=(j+1)/12,A=V(x+s*(w/2),y,z-d/2+d*t),B=V(x+s*(w/2),y,z-d/2+d*v),C0=V(x0,y+h*.45,z-d*.21+2*d*.21*v),D=V(x0,y+h*.45,z-d*.21+2*d*.21*t);b.roof.face(C(roof,.88+.16*hash(j,s)),[A,B,C0,D],Y);rail(b.roof,C(roof,.95),A,D,.035,5);}b.wall.face(C(white,.87),[V(x0,y+h*.45,z-d*.21),V(x0,y+h*.45,z+d*.21),V(x0,y+h,z)],V(s,0,0));for(let i=0;i<7;i++){const Z0=z-d*.18+i*d*.06;orientBox(b.wood,C(timber,.83),V(x0+s*.04,y+h*.47,Z0),V(x0+s*.04,y+h*(1-Math.abs(i-3)/7),Z0),.095,.15);}}
}
export function createModel(){return build('Kiyomizu_Dera_MainHall_and_Stage',.058,{ground:['Otowa hill soil',.99,0],wood:['Aged Japanese cypress and zelkova timber',.87,0],wall:['Pale plaster infill',.93,0],roof:['Weathered hinoki cypress bark roof',.96,0],trim:['Roof ridge trim and platform rails',.87,0],dark:['Deep sanctuary shadow',.98,0],green:['Autumn forest foliage',.98,0],stone:['Stone retaining surface',.98,0]},b=>{
terrainMesh(b.ground,74,66,58,53,terrain,(i,j)=>[0x73724d,0x82764f,0x7f7454][Math.floor(3*hash(i,j))],0);
const y=15.2,w=28,d=20,zc=-11;
box(b.wood,C(timber,.93),0,y-.26,zc,w+.4,.51,d+.75);box(b.wall,C(white,.87),0,y+2.9,zc,w-.55,5.8,d-.62);
for(const s of[-1,1]){const z=zc+s*d/2;for(let i=0;i<=8;i++){const x=-w/2+i*w/8;lathe(b.wood,C(timber,.91),x,z,[[.22,y],[.22,y+5.7]],12);if(i<8){box(b.dark,C(0x483c30),x+w/16,y+2.48,z+s*.018,w/8-.50,4.85,.10);for(let k=1;k<5;k++)box(b.wood,C(timber,.96),x+k*w/40,y+2.48,z+s*.09,.065,4.68,.07);for(let k=0;k<4;k++)box(b.wood,C(timber,.94),x+w/16,y+.65+k*1.1,z+s*.095,w/8-.48,.09,.07);}}
box(b.trim,C(0x503d2c),0,y+5.75,z,w+.45,.33,.30);}
for(const s of[-1,1]){const x=s*w/2;for(let i=0;i<=6;i++){const z=zc-d/2+i*d/6;lathe(b.wood,C(timber,.93),x,z,[[.21,y],[.21,y+5.75]],10);}}
japanRoof(b,0,zc,y+5.68,w+5.2,d+5.6,8.7);
 // Front projecting hinoki stage and perceptible high timber understructure, not exact structural model.
 const D=13.5,W=29.7,z0=6.2;box(b.wood,C(timber,.93),0,y-.25,z0,W,.47,D);
 for(let j=0;j<56;j++)box(b.wood,C(0xa88f6a,.90+.15*hash(j)),0,y+.014,z0-D/2+(j+.5)*D/56,W-.10,.032,D/56-.017);
 for(const s of[-1,1]){for(let j=0;j<10;j++){const z=z0-D/2+j*D/9;box(b.trim,C(timber),s*W/2,y+.47,z,.16,.94,.17);}box(b.trim,C(timber),s*W/2,y+.98,z0,.16,.15,D);}
 for(let i=0;i<=16;i++){const x=-W/2+i*W/16;box(b.trim,C(timber),x,y+.48,z0+D/2,.16,.94,.16);}box(b.trim,C(timber),0,y+.98,z0+D/2,W+.1,.15,.16);
 for(let i=0;i<6;i++)for(let j=0;j<3;j++){const x=-12.8+i*5.1,z=z0-D/2+(j+.5)*D/3,h=terrain(x,z);orientBox(b.wood,C(timber,.88+.13*hash(i,j)),V(x,h,z),V(x,y-.35,z),.43,.43);for(let k=0;k<2;k++){const Y0=h+(y-h)*(.4+k*.28);if(i<5)orientBox(b.wood,C(timber,.94),V(x,Y0,z),V(x+5.1,Y0,z),.26,.32);if(j<2)orientBox(b.wood,C(timber,.89),V(x,Y0,z),V(x,Y0,z+D/3),.25,.30);}}
 for(let i=0;i<220;i++){const x=(hash(i,2)-.5)*70,z=(hash(i,3)-.5)*63;if(abs(x)<18&&z>-25&&z<16)continue;const yy=terrain(x,z),hh=3.1+4.3*hash(i,5);forestTree(b,x,yy,z,hh,i,true);for(let j=0;j<3;j++){const a=i*2.2+j*2.71,r=hh*(.19+.06*hash(j,i));sphereMesh(b.green,[0x5c6a3f,0x877c42,0x9f7144,0xb18752,0x425a3b][(i+j)%5],x+cos(a)*hh*.21,yy+hh*(.53+.09*j),z+sin(a)*hh*.21,r,hh*.13,r*.9,8,5,i+j,.32);}}
});}
