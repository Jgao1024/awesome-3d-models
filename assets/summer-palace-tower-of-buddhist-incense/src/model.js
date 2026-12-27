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

// Reusable octagonal architectural primitive, individual buildings specify their own massing/materials.
function octRoof(b,x,z,y,outer,inner,h,tile,ridge,n=8,rot=PI/n){
const pt=(side,u,t)=>{const a=rot+TAU*side/n,q=a+TAU/n,r=lerp(outer,inner,t),corner=Math.pow(abs(2*u-1),3);return V(x+r*lerp(cos(a),cos(q),u),y+h*Math.pow(t,1.7)+corner*outer*.065*Math.pow(1-t,2),z+r*lerp(sin(a),sin(q),u));};
for(let s=0;s<n;s++){const U=Math.max(7,Math.ceil(outer*1.45)),W=Math.max(7,Math.ceil((outer-inner)*1.03));const a=rot+TAU*(s+.5)/n,no=V(cos(a)*.5,1,sin(a)*.5);
b.roof.surface(U,W,(u,v)=>pt(s,u,v),(i,j)=>C(tile,.81+.25*hash(i,j+s*13)),no);
const lo=Array.from({length:U+1},(_,i)=>pt(s,i/U,0));tube(b.trim,C(ridge,.82),lo,.13,6);
for(let i=0;i<=U;i++){const pts=Array.from({length:W+1},(_,j)=>pt(s,i/U,j/W).add(V(0,.04,0)));tube(b.roof,C(tile,.95+.12*hash(i,s)),pts,Math.min(.13,outer*.0075),5);}
const hip=Array.from({length:W+1},(_,j)=>pt(s,0,j/W).add(V(0,.09,0)));tube(b.trim,C(ridge,.98),hip,Math.min(.23,outer*.021),8);
for(let i=0;i<3;i++){const p=pt(s,0,.13+i*.09).add(V(0,.16,0));sphereMesh(b.trim,ridge,p.x,p.y,p.z,.13,.27-i*.04,.18,6,5,s+i,.03);}
const a1=pt(s,0,0),a2=pt(s,1,0),c1=a1.clone().setY(y-.42),c2=a2.clone().setY(y-.42);b.wood.face(C(0x4d3222),[a1,a2,c2,c1],no);}
}
function octGallery(b,x,z,y,R,n=8,rot=PI/n,h=.8,bal=0xb3a48a){const ring=ringPts(x,z,y,R,n,rot);for(let s=0;s<n;s++){const A=ring[s],Q=ring[(s+1)%n];for(let j=0;j<6;j++){const a=A.clone().lerp(Q,j/6),c=A.clone().lerp(Q,(j+1)/6);orientBox(b.trim,C(bal,.94),a.clone().add(V(0,h,0)),c.clone().add(V(0,h,0)),.15,.17);orientBox(b.trim,C(bal,.8),a.clone().add(V(0,.20,0)),c.clone().add(V(0,.20,0)),.13,.14);lathe(b.trim,C(bal,.94),a.x,a.z,[[.12,y],[.12,y+h]],6);}}}
function octRoom(b,x,z,y,R,H,n=8,rot=PI/n,woodCol=0x733b29,plaster=0x7c4930,accent=0x465a58,window=0x30231d){
const ring=ringPts(x,z,y,R,n,rot);profilePoly(b.wood,C(plaster,.83),x,z,[[R*.82,y+.08],[R*.82,y+H-.20]],n,rot);
for(let s=0;s<n;s++){const A=ring[s],Q=ring[(s+1)%n],mid=A.clone().lerp(Q,.5),N=mid.clone().sub(V(x,y,z)).normalize(),d=Q.clone().sub(A),length=d.length();const f=(u,v,o=0)=>A.clone().lerp(Q,u).add(V(0,v,0)).addScaledVector(N,o);
for(const t of[0,.33,.67]){const p=f(t,0);lathe(b.wood,C(woodCol,.87+.15*hash(t,s)),p.x,p.z,[[.18,y],[.18,y+.22],[.20,y+.27],[.16,y+H-.28],[.21,y+H-.17],[.21,y+H]],10);}
for(let j=0;j<3;j++){const a=j/3+.025,q=(j+1)/3-.025,top=H-.62,bot=.43;b.dark.face(C(window,.89),[f(a,bot,-.045),f(q,bot,-.045),f(q,top,-.045),f(a,top,-.045)],N);
for(let k=1;k<5;k++){const u=lerp(a,q,k/5);orientBox(b.wood,C(woodCol,1.13),f(u,bot,.018),f(u,top,.018),.055,.075);}
for(let k=1;k<5;k++){const h=lerp(bot,top,k/5);orientBox(b.wood,C(woodCol,.98),f(a,h,.025),f(q,h,.025),.052,.065);}
orientBox(b.trim,C(accent,.93),f(a,top+.10,.035),f(q,top+.10,.035),.16,.14);}
for(const h of[.15,.38,H-.30,H-.12])orientBox(b.trim,C(h>H*.5?accent:woodCol,.94),f(0,h,.035),f(1,h,.035),.19,.19);
for(let j=0;j<6;j++){const p=f((j+.5)/6,H-.10,.045);for(let k=0;k<3;k++){const off=.11*(k+1);orientBox(b.bracket,C(k%2?accent:woodCol,.95),p.clone().add(V(0,k*.13,0)).addScaledVector(N,-off),p.clone().add(V(0,k*.13,0)).addScaledVector(N,off),.16+.035*k,.13);}}}
}

// Tower of Buddhist Incense above the elevated Longevity Hill terraces; three golden roofs.
const gold=0xb87910,vermilion=0x9c3120,bronze=0x33645f;
export function createModel(){return build('SummerPalace_Foxiangge_Terraces',.045,{stone:['Granite retaining terraces',.94,0],ground:['Rough Longevity Hill',.98,0],wood:['Vermilion columns',.82,0],roof:['Amber glazed ceramic',.48,0],trim:['Carved stone and glazed ridge',.75,0],bracket:['Blue green painted bracket',.78,0],dark:['Interior recesses',.94,0],green:['Trees',.97,0],metal:['Gilt roof finial',.45,.57]},b=>{
const ht=(x,z)=>1.5+15* Math.exp(-((x/25)**2+((z+12)/22)**2))+.9*sin(x*.35)*cos(z*.24);
terrainMesh(b.ground,91,80,48,44,ht,(i,j)=>[0x6b734c,0x80764f,0x6e7251][Math.floor(hash(i,j)*3)],0);
for(const [y,w,d,z] of [[9,62,47,-3],[13,51,39,-5],[18,39,32,-7]]){box(b.stone,C(0xa39b88,.88),0,y-2,z,w,4.6,d);for(const a of[0,PI/2,PI,3*PI/2]){const P0=V(0,0,z).applyAxisAngle(Y,-a),W=abs(cos(a))>.5?w:d,D=abs(cos(a))>.5?d:w;masonryFace(b.stone,0xb5aa92,.92,P0.x-W/2,P0.x+W/2,y-4.20,y+.30,P0.z+D/2+.006,a,1.32,.46);}box(b.trim,C(0xcebfa0,.96),0,y+.4,z,w+.8,.42,d+.8);
for(const s of[-1,1]){for(let i=0;i<Math.floor(w/1.15);i++){const x=-w/2+.575+i*1.15;box(b.trim,C(0xc3b69d),x,y+.9,z+s*d/2,.25,.85,.26);}for(const a of[.59,1.25])box(b.trim,C(0xc6b89e,.94),0,y+a,z+s*d/2,w,.18,.23);}
for(const s of[-1,1]){for(let i=0;i<Math.floor(d/1.15);i++){const zz=z-d/2+.575+i*1.15;box(b.trim,C(0xc3b69d),s*w/2,y+.9,zz,.26,.85,.25);}for(const a of[.6,1.25])box(b.trim,C(0xc7bba3),s*w/2,y+a,z,.23,.17,d);}}
for(let j=0;j<24;j++){const y=1.7+j*.302,z=31-j*.45;box(b.trim,C(0xb4a78e,.94),0,y,z,7.8,.33,.54);for(const s of[-1,1])box(b.stone,C(0xa19884),s*4.15,y+.35,z,.52,.9,.63);}
for(let j=0;j<23;j++){const y=9.1+j*.38,z=19-j*.48;box(b.trim,C(0xcbb99d,.95),0,y,z,6.65,.39,.54);for(const s of[-1,1])box(b.stone,C(0xa39a83),s*3.65,y+.44,z,.56,.9,.58);}
const x=0,z=-8;profilePoly(b.stone,C(0xb5a68e),x,z,[[16.2,18.7],[16.2,20.0],[15.1,20.4]],8,PI/8);octGallery(b,x,z,20.35,15.0,8,PI/8,.85,0xc5b8a0);
for(const [i,a] of [{y:20.4,r:11.3,h:7.4,o:14.7,j:7.2,k:4.0},{y:31.2,r:7.8,h:6.2,o:11.3,j:4.6,k:3.7},{y:40.9,r:6.0,h:4.9,o:8.8,j:.50,k:5.5}].entries()){
octRoom(b,x,z,a.y,a.r,a.h,8,PI/8,vermilion,0x972f20,bronze,0x2b2b23);
octRoof(b,x,z,a.y+a.h-.18,a.o,a.j,a.k,gold,0xd8aa39);if(i!==0){profilePoly(b.stone,C(0xbeac8c),x,z,[[a.r+1.1,a.y-.6],[a.r+1.1,a.y-.04]],8,PI/8);octGallery(b,x,z,a.y+.05,a.r+1.08,8,PI/8,.95,0x9c3523);}
}
lathe(b.metal,C(0xd4a82d),x,z,[[.9,51],[.65,51.5],[.88,51.85],[.3,52.3],[.55,52.6],[.15,53.3],[.02,54]],12);
for(let j=0;j<125;j++){const X=(hash(j,1)-.5)*87,Z0=(hash(j,2)-.5)*77;if(abs(X)<32&&abs(Z0+5)<24)continue;forestTree(b,X,ht(X,Z0),Z0,3.1+3.7*hash(j,3),j);}
});}
