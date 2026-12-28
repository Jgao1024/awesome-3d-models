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

// Zhonghua Gate existing Ming brick gate complex; exterior courtyards, not historical combat reenactment.
const brick=0x827b70, mortar=0x55524b, cap=0xa4a097;
function wallSide(b,x1,x2,y,H,z,A=0){let W=x2-x1;const f=(u,v,d)=>yaw(u,v,z+d,A);for(let k=0;k<Math.ceil(H/.42);k++){let N=Math.ceil(H/.42),lo=y+k*H/N+.007,hi=y+(k+1)*H/N-.007;for(let j=-1;j<Math.ceil(W/.79)+1;j++){let a=Math.max(x1,x1+(j-(k%2)*.5)*.79),q=Math.min(x2,x1+(j+1-(k%2)*.5)*.79);if(q-a<.03)continue;b.stone.face(C(brick,.81+.25*hash(j,k+Math.floor(z))),[f(a+.012,lo,.025),f(q-.012,lo,.025),f(q-.012,hi,.025),f(a+.012,hi,.025)],yaw(0,0,1,A));}}
}
function archWall(b,x,y,z,W,H,D,openW,openH){const R=openW/2,Y0=openH-R;
for(const side of[-1,1]){const Z0=z+side*D*.5,A=side===1?0:PI, P=yaw(x,y,Z0,-A),F=(u,v,d=0)=>yaw(P.x+u,y+v,P.z+d,A),N=yaw(0,0,1,A);
const gap=h=>h<Y0?R:h<openH?sqrt(Math.max(0,R*R-(h-Y0)**2)):0;
const n=Math.ceil(H/.42);for(let j=0;j<n;j++){const lo=j*H/n+.009,hi=(j+1)*H/n-.009,l=gap(lo),q=gap(hi);
for(const s of[-1,1]){const a=s===1?l:-W/2,B=s===1?W/2:-l,c=s===1?q:-W/2,T=s===1?W/2:-q,k=Math.max(1,Math.ceil((B-a)/.86));for(let i=0;i<k;i++){const l0=lerp(a,B,i/k),l1=lerp(a,B,(i+1)/k),r0=lerp(c,T,i/k),r1=lerp(c,T,(i+1)/k);if(Math.min(l1-l0,r1-r0)<.028)continue;b.stone.face(C(brick,.82+.22*hash(i,j+side*11)),[F(l0+.01,lo,.015),F(l1-.01,lo,.015),F(r1-.01,hi,.015),F(r0+.01,hi,.015)],N);}}}
for(let j=0;j<16;j++){const a=j*PI/16,q=(j+1)*PI/16,r=R+.04,M=R+.49;b.trim.face(C(cap,.88+.15*hash(j,side)),[F(r*cos(a),Y0+r*sin(a),.06),F(r*cos(q),Y0+r*sin(q),.06),F(M*cos(q),Y0+M*sin(q),.06),F(M*cos(a),Y0+M*sin(a),.06)],N);}
}
for(const s of[-1,1])box(b.core,C(mortar,.89),x+s*(openW+W)*.25,y+H*.5,z,(W-openW)*.5,H,D-.02);box(b.core,C(mortar,.89),x,y+(H+openH)/2,z,openW,H-openH,D-.02);
for(let i=0;i<24;i++){const a=PI*i/24,q=PI*(i+1)/24,p=V(x+R*cos(a),y+Y0+R*sin(a),z-D/2),Q=V(x+R*cos(q),y+Y0+R*sin(q),z-D/2);b.core.face(C(mortar,.91),[p,Q,Q.clone().setZ(z+D/2),p.clone().setZ(z+D/2)],V(0,-1,0));}
for(const s of[-1,1]){box(b.trim,C(cap,.97),x,y+H-.08,z+s*D*.49,W+.12,.25,.38);for(let i=0;i<Math.floor(W/1.5);i++){let xx=x-W/2+.75+i*1.5;box(b.stone,C(brick,.95+.12*hash(i,s)),xx,y+H+.42,z+s*D*.48,1.08,.83,.65);box(b.trim,C(cap,.92),xx,y+H+.88,z+s*D*.48,1.16,.12,.75);}}
box(b.trim,C(cap,.94),x,y+H+.03,z,W,.19,D);for(let j=0;j<Math.ceil(W/2);j++)for(let k=0;k<Math.ceil(D/2);k++){const xx=x-W/2+(j+.5)*W/Math.ceil(W/2),zz=z-D/2+(k+.5)*D/Math.ceil(D/2);box(b.trim,C(cap,.84+.18*hash(j,k)),xx,y+H+.138,zz,W/Math.ceil(W/2)-.04,.024,D/Math.ceil(D/2)-.04);}for(const s of[-1,1]){const A=s>0?PI/2:PI*1.5,P=V(x+s*W/2,y,z).applyAxisAngle(Y,-A);wallSide(b,P.x-D/2,P.x+D/2,y,H,P.z,A);}
}
export function createModel(){return build('Zhonghua_Gate_Brick_Courtyard_Complex',.023,{stone:['Ming grey brick facade',.96,0],core:['Dark old masonry substrate',.96,0],trim:['Granite arch and paving cap',.95,0],ground:['Court paving',.96,0],wood:['Historic doorway and trees',.87,0],green:['Trees',.98,0]},b=>{
floorMat(b.ground,0x98927f,149,157,0,0,0,2.3);
const walls=[{z:53,W:112,H:16.5,D:29,o:7.3,h:8.6},{z:22,W:77,H:11.5,D:8.5,o:6.3,h:7.6},{z:-10,W:76,H:10.0,D:8.1,o:6.3,h:7.2},{z:-40,W:75,H:9.6,D:8.1,o:6.1,h:6.5}];
for(const a of walls)archWall(b,0,0,a.z,a.W,a.H,a.D,a.o,a.h);
 // Raised inner front terrace with a row of existing recessed arch facades, open court above.
 const H0=4.15,Y0=16.65,W0=66.1,z0=51;box(b.stone,C(brick,.94),0,Y0+H0/2,z0,W0,H0,15.9);box(b.trim,C(cap,.98),0,Y0+H0+.13,z0,W0+.25,.28,16.2);
 for(let i=0;i<7;i++){const x=-26.4+i*8.8;box(b.core,C(mortar,.72),x,Y0+1.6,z0-8.0,4.3,3.2,.11);const r=2.15,ys=Y0+2.9;
 for(let k=0;k<14;k++){const a=PI*k/14,q=PI*(k+1)/14,rr=r+.16,M=r+.52;b.trim.face(C(cap,.89+.12*hash(i,k)),[V(x+rr*cos(a),ys+rr*.46*sin(a),z0-8.11),V(x+rr*cos(q),ys+rr*.46*sin(q),z0-8.11),V(x+M*cos(q),ys+M*.46*sin(q),z0-8.11),V(x+M*cos(a),ys+M*.46*sin(a),z0-8.11)],V(0,0,-1));}}
for(const s of[-1,1])for(let i=0;i<Math.ceil(W0/1.5);i++){const x=-W0/2+.75+i*1.5;box(b.stone,C(brick,.94),x,Y0+H0+.6,z0+s*7.8,1.05,.93,.60);box(b.trim,C(cap,.94),x,Y0+H0+1.1,z0+s*7.8,1.13,.11,.68);}

for(const s of[-1,1]){const x=s*37.8,W=8.3,Z0=4.2,D=99,H=11.3;box(b.core,C(mortar,.89),x,H*.5,Z0,W,H,D);
for(const A of[PI/2,PI*1.5]){const p=V(x,0,Z0).applyAxisAngle(Y,-A);wallSide(b,p.x-D/2,p.x+D/2,0,H,p.z+W/2,A);box(b.trim,C(cap,.94),x,H+.01,Z0,W+.2,.24,D+.2);}
for(let i=0;i<Math.floor(D/1.5);i++){const z=Z0-D/2+.75+i*1.5;box(b.stone,C(brick,.95),x+s*(W*.46),H+.46,z,.62,.90,1.0);box(b.trim,C(cap,.95),x+s*(W*.46),H+.94,z,.70,.10,1.14);}
 // sloping side access to prominent front terrace, approximate silhouette only.
 orientBox(b.core,C(brick,.93),V(s*51,1.2,-23),V(s*51,15.9,54),6.3,1.2);for(let i=0;i<65;i++){const t=i/64,y=1.2+14.7*t,z=-23+77*t;box(b.trim,C(cap,.91+.1*hash(i,s)),s*51,y,z,6.3,.23,1.22);}
}
for(let i=0;i<16;i++){const x=(hash(i,4)-.5)*134,z=(hash(i,5)-.5)*148;if(abs(x)<58)continue;forestTree(b,x,0,z,3+2*hash(i),i);}
});}
