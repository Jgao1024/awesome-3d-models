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

// Saint Basil's original exterior reinterpretation: unequal chapel towers, ornate varying onion domes, central tent roof.
const red=0x9c4939,white=0xdbcbb0,gold=0xc8a54e,dark=0x3e3a36;
function cross(b,x,y,z,h){lathe(b.gold,C(gold,.97),x,z,[[.065,y],[.065,y+h]],8);box(b.gold,C(gold),x,y+h*.63,z,h*.63,.10,.09);box(b.gold,C(gold),x,y+h*.79,z,h*.34,.09,.09);orientBox(b.gold,C(gold),V(x-h*.23,y+h*.35,z),V(x+h*.23,y+h*.25,z),.09,.09);}
function dome(b,x,z,y,R,H,base,alt,style){const N=80,M=34;
const pt=(u,t)=>{const a=u*TAU,theta=t;let r=R*(.37+.63*sin(PI*Math.min(1,t*1.13))**.71)*(1-t**4)+.018*R;let p=r*(1+.024*cos(a*12+t*TAU*(style===0?0:1.6)));return V(x+p*cos(a),y+H*t,z+p*sin(a));};
const color=(i,j)=>{const a=i/N,t=j/M;let k=0;if(style===0)k=Math.floor(a*12)%2;else if(style===1)k=Math.floor((a+t*.70)*13)%2;else if(style===2)k=(Math.floor(a*14)+Math.floor(t*12))%2;else if(style===3)k=Math.floor(a*10)%3===0?1:0;else k=Math.floor((a-t*.78)*11)%2;return C(k?alt:base,.9+.14*hash(i,j));};
b.roof.surface(N,M,(u,t)=>pt(1-u,t),color,V(1,0,0));
for(let j=0;j<12;j++){const a=j/12;const pts=Array.from({length:35},(_,i)=>pt((a+(style===1?i*.013:0))%1,i/34));tube(b.trim,C(style===0?gold:alt,.82),pts,.055,5);}
lathe(b.gold,C(gold,.98),x,z,[[R*.22,y+H-.1],[R*.15,y+H+.25],[R*.27,y+H+.49],[R*.09,y+H+.72]],12);cross(b,x,y+H+.7,z,R*.72);}
function tower(b,x,z,y,R,H,col1,col2,style){profilePoly(b.wall,C(red,.94),x,z,[[R,y],[R,y+H*.76],[R*.79,y+H*.84],[R*.79,y+H]],8,PI/8);
const rings=ringPts(x,z,y,R,8,PI/8);for(let s=0;s<8;s++){const a=rings[s],q=rings[(s+1)%8],n=a.clone().lerp(q,.5).sub(V(x,y,z)).normalize(),F=(u,h,o=0)=>a.clone().lerp(q,u).add(V(0,h,0)).addScaledVector(n,o);
for(const u of[0,.09,.91])orientBox(b.trim,C(white,.91+.07*hash(s,u)),F(u,.2,.03),F(u,H*.76,.03),.15,.18);
const c=.5;for(const [lo,hi] of[[H*.16,H*.43],[H*.49,H*.70]]){b.dark.face(C(dark,.91),[F(.36,lo,.04),F(.64,lo,.04),F(.64,hi,.04),F(.36,hi,.04)],n);
for(const d of[-1,1])orientBox(b.trim,C(white,.98),F(.5+d*.16,lo,.07),F(.5+d*.16,hi,.07),.12,.14);for(let k=0;k<9;k++){const a=PI*k/9,q=PI*(k+1)/9;rail(b.trim,C(white,.94),F(c+.16*cos(a),hi+R*.12*sin(a),.07),F(c+.16*cos(q),hi+R*.12*sin(q),.07),.085,5);}}
for(const t of [.08,.13,.46,.76])orientBox(b.trim,C(white,.95),F(0,H*t,.05),F(1,H*t,.05),.14,.17);
const a0=F(.22,H*.77,.16),a1=F(.5,H*.88,.20),a2=F(.78,H*.77,.16);rail(b.trim,C(white,.93),a0,a1,.12,6);rail(b.trim,C(white,.93),a1,a2,.12,6);}
profilePoly(b.trim,C(white,.99),x,z,[[R*.82,y+H],[R*.90,y+H+.24],[R*.77,y+H+.52]],12,PI/12);
dome(b,x,z,y+H+.5,R*.87,H*.62,col1,col2,style);
}
export function createModel(){return build('Saint_Basils_Cathedral_Colored_Cupolas',.043,{wall:['Red historic brick',.89,0],trim:['White ornamental plaster and dome ridges',.79,0],roof:['Glazed colorful dome tiles',.53,0],dark:['Dark window recesses',.93,0],gold:['Gilt crosses and finials',.45,.40],stone:['Plinth and stairs',.93,0],ground:['Red Square paving',.94,0]},b=>{
floorMat(b.ground,0x9e9185,67,61,0,0,0,2.05);
box(b.stone,C(0xab9d8c,.95),0,.54,0,44,1.08,44);box(b.wall,C(red,.92),0,3.2,0,42.8,4.5,42.8);
for(const A of[0,PI/2,PI,PI*1.5]){for(let i=0;i<13;i++){const x=-19.5+i*3.25;block(b.trim,C(white,.96),A,x,4.0,21.5,.18,2.95,.18);block(b.dark,C(dark),A,x+1.62,3.0,21.46,1.40,2.7,.10);}block(b.trim,C(white,.93),A,0,5.4,21.55,43.5,.3,.22);}
const T0=[[-12,-12,4.9,15.3,0x42673e,0xd3b54e,1],[0,-15,5.1,20.4,0x37713d,0xf0d9ae,3],[12,-12,4.65,16.4,0xb33a2d,0xd2b24d,2],[-15,0,5.3,19.8,0x265e62,0xc4cfb4,0],[15,0,5.2,19.5,0xa54335,0xd6d2ab,4],[-12,12,4.8,15.2,0x4d8658,0xcfc5b4,1],[0,15,5.1,19.5,0x416e90,0xca492f,1],[12,12,4.75,14.8,0x5f7750,0xdbb655,2]];
for(const [x,z,r,h,c1,c2,style] of T0)tower(b,x,z,5.3,r,h,c1,c2,style);
profilePoly(b.wall,C(red,.99),0,0,[[7.4,5.35],[7.4,23.8],[6.5,25.5],[5.4,26.1]],8,PI/8);for(let j=0;j<7;j++){const y=9+j*2.3,R=7.4;profilePoly(b.trim,C(white,.9),0,0,[[R+.08,y],[R+.11,y+.15]],8,PI/8,false);}
profilePoly(b.roof,C(0x876b46,.96),0,0,[[5.75,26.2],[5.15,29.4],[4.0,33.0],[2.9,37.5],[1.6,41.4],[.62,44.5]],8,PI/8);
for(let i=0;i<8;i++){const a=PI/8+TAU*i/8,q=a+TAU/8;rail(b.trim,C(0xc2ad83,.94),V(5.75*cos(a),26.2,5.75*sin(a)),V(.62*cos(a),44.5,.62*sin(a)),.13,7);
const P=(u,t)=>{const r=lerp(5.75,.62,t)+.02;return V(r*lerp(cos(a),cos(q),u),26.2+18.3*t,r*lerp(sin(a),sin(q),u));};
for(let k=0;k<7;k++){const t=k/7,v=(k+1)/7;for(let j=0;j<5;j++){const u=j/5,U=(j+1)/5;const N=V(cos((a+q)/2),.30,sin((a+q)/2));b.roof.face(C((j+k)%3===0?0x5a6a54:0x91784c,.92+.12*hash(j,k)),[P(u,t),P(U,t),P(U,v),P(u,v)],N);}const pts=[P(0,t),P(.5,t+.09),P(1,t)];tube(b.trim,C(0xc4b28c,.95),pts,.08,6);}}
dome(b,0,0,44.5,1.20,2.6,0xd5a942,0x9a7850,0);tower(b,19.5,15.5,1.1,3.0,8.5,0x64853e,0xe2ba57,4);
for(let i=0;i<12;i++)box(b.stone,C(0xadaca1),0,.14+i*.12,23.8-i*.31,5.8,.14,.40);
});}
