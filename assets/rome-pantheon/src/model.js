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

// Rome Pantheon: octastyle Corinthian portico, brick drum and stepped dome with oculus.
const brick=0x9a7d62,stone=0xc4b59a,granite=0x92958c,lead=0x797877,edge=0xd2c5ae;
function col(b,x,z){const r=.7,y=.57,H=11.8;
lathe(b.stone,C(edge,.98),x,z,[[1.06,y],[1.06,y+.26],[.85,y+.34],[.87,y+.45],[.76,y+.57]],20);
lathe(b.granite,C(granite,.96),x,z,[[.71,y+.57],[.73,y+2.6],[.71,y+5.5],[.66,y+8.8],[.60,y+H]],32);
lathe(b.stone,C(edge,.95),x,z,[[.61,y+H],[.70,y+H+.15],[.75,y+H+.37],[.91,y+H+.77],[1.01,y+H+1.04]],20);
for(let i=0;i<12;i++){const a=TAU*i/12,pts=[V(x+.69*cos(a),y+H+.18,z+.69*sin(a)),V(x+.83*cos(a),y+H+.52,z+.83*sin(a)),V(x+1.0*cos(a-.10),y+H+.84,z+1.0*sin(a-.10))];tube(b.stone,C(edge,.94),pts,.105,6);}
box(b.stone,C(edge,.97),x,y+H+1.11,z,2.03,.26,2.03);
}
export function createModel(){return build('Pantheon_Rome_Exterior',.074,{brick:['Weathered Roman brick',.97,0],stone:['Travertine and marble portico',.91,0],granite:['Granite columns',.83,0],roof:['Weathered lead dome and tiles',.86,.09],dark:['Dark bronze entrance',.78,.14],ground:['Piazza paving',.95,0]},b=>{
floorMat(b.ground,0xa89f8c,67,77,0,0,5,2.0);
const R=27.1,h=25.75,z=-4.5;profilePoly(b.brick,C(brick,.88),0,z,[[R,.3],[R,h]],92,0);
for(let j=0;j<53;j++){let y=.38+j*h/53,Y0=.38+(j+1)*h/53,n=150;for(let i=0;i<n;i++){const a=TAU*(i+(j%2)*.5)/n,q=a+TAU/n-.0015;const p=(a,y)=>V((R+.025)*cos(a),y,z+(R+.025)*sin(a));b.brick.face(C(brick,.82+.24*hash(i,j)),[p(a,y+.012),p(q,y+.012),p(q,Y0-.01),p(a,Y0-.01)],V(cos((a+q)/2),0,sin((a+q)/2)));}}
for(const [y,d] of[[5.3,.43],[11.7,.46],[17.8,.35],[23.9,.55],[25.75,.43]])lathe(b.stone,C(0x9e9079,.93),0,z,[[R+.28,y],[R+.28,y+d],[R-.02,y+d]],92);
const p=[ [R,26.1],[26.65,27.0],[26.00,27.7],[25.2,28.6],[24.4,29.5],[23.5,30.45],[22.5,31.35],[21.55,32.05],[20.0,34.0],[18.3,36.0],[15.85,38.0],[12.7,40.0],[8.75,41.85],[4.45,43.10] ];
for(let j=0;j<p.length-1;j++){const [r,y]=p[j],[R0,Y0]=p[j+1];const point=(u,v)=>V(lerp(r,R0,v)*cos(TAU*u),lerp(y,Y0,v),z+lerp(r,R0,v)*sin(TAU*u));b.roof.surface(128,2,(u,v)=>point(1-u,v),(i,k)=>C(lead,.87+.15*hash(i,j)),Y);if(j<8)tube(b.stone,C(0x9f9079,.93),Array.from({length:129},(_,i)=>point(i/128,0).add(V(0,.08,0))),.105,6);}
lathe(b.stone,C(edge,.92),0,z,[[4.41,42.88],[4.57,43.1],[4.57,43.30]],80,false);
lathe(b.dark,C(0x343a31),0,z,[[4.5,39.7],[4.5,43.04]],80,false); // shadowed oculus rim, open at top
box(b.stone,C(stone,.91),0,.28,27.3,35.4,.56,20.2);for(let i=0;i<5;i++)box(b.stone,C(stone,.93),0,.10+i*.10,37.8-i*.34,35.6,.12,.51);
for(let i=0;i<8;i++)col(b,-15.2+i*4.35,36.0);for(const s of[-1,1])for(const z0 of[28.8,22.2])for(const x of[6.55,15.2])col(b,s*x,z0);
box(b.brick,C(brick,.92),0,9.1,20.0,34.0,18.2,5.5);box(b.dark,C(0x453f2e),0,5.9,23.0,8,10.9,.3);
box(b.stone,C(edge,.94),0,14.0,28.8,35.45,1.64,18.2);box(b.stone,C(stone,.95),0,15.45,28.8,36.25,1.28,18.8);
const w=36.1,y0=16.0,apex=22.0;
for(const s of[-1,1]){const z0=s>0?38.30:19.30;b.stone.face(C(stone,.93),[V(-w/2,y0,z0),V(w/2,y0,z0),V(0,apex,z0)],V(0,0,s));for(const t of[-1,1])orientBox(b.stone,C(edge,.98),V(t*w/2,y0+.16,z0+.12*s),V(0,apex+.18,z0+.12*s),.70,.91);}
for(const s of[-1,1]){b.roof.face(C(0x80776b,.96),[V(s*w/2,y0+.55,38.6),V(s*w/2,y0+.55,19),V(0,apex+.38,19),V(0,apex+.38,38.6)],Y);
for(let i=0;i<40;i++){const z0=19+i*19.6/40;orientBox(b.roof,C(0x736b64,.98),V(s*w/2,y0+.61,z0),V(0,apex+.44,z0),.15,.10);}}
// The historical front text represented using original block-letter line strokes, no raster copy.
const font={'M':['10101','11111','10101','10101','10101'],'A':['01110','10001','11111','10001','10001'],'G':['01111','10000','10111','10001','01110'],'R':['11110','10001','11110','10100','10011'],'I':['111','010','010','010','111'],'L':['100','100','100','100','111'],'P':['11110','10001','11110','10000','10000'],'F':['11111','10000','11110','10000','10000'],'C':['01111','10000','10000','10000','01111'],'O':['01110','10001','10001','10001','01110'],'S':['01111','10000','01110','00001','11110'],'T':['11111','00100','00100','00100','00100'],'E':['11111','10000','11110','10000','11111'],'V':['10001','10001','10001','01010','00100']};
const phrase='M AGRIPPA L F COS TERTIVM FECIT';let x=-15.4;for(const ch of phrase){const a=font[ch];if(!a){x+=.70;continue;}for(let j=0;j<5;j++)for(let k=0;k<a[j].length;k++)if(a[j][k]==='1')box(b.dark,C(0x5c5345),x+k*.16,15.07-j*.16,38.45,.143,.143,.045);x+=a[0].length*.16+.20;}
});}
