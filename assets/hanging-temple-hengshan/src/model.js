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

// Independent exterior study of Xuankong Temple. Cliff and buildings reflect public visual proportions only.
const rock=0x938779,tile=0x61574c,red=0x8f4930,plaster=0xbb9453;
function cliffZ(x,y){return -2.5+2.1*sin(x*.129)+1.1*cos(y*.23+x*.19)+.42*sin(x*.53+y*.61)+.28*cos(x*.96+y*.44)-Math.max(0,(y-20))*.065+1.7*Math.exp(-(((x+30)/9)**2+((y-11)/9)**2));}
function hRoof(b,x,y,z,w,d,h){const pt=(u,v,s)=>V(x+(u-.5)*w,y+h*Math.pow(v,1.8)+.42*Math.pow(abs(2*u-1),3)*(1-v),z+s*(1-v)*d/2);for(const s of[-1,1]){b.roof.surface(22,10,(u,v)=>pt(u,v,s),(i,j)=>C(tile,.8+.25*hash(i,j)),Y);for(let i=0;i<=22;i++)tube(b.roof,C(tile,.95),Array.from({length:11},(_,j)=>pt(i/22,j/10,s).add(V(0,.04,0))),.045,5);tube(b.trim,C(0x8c764e),Array.from({length:23},(_,i)=>pt(i/22,0,s)),.09,6);}
tube(b.trim,C(0x877252),Array.from({length:23},(_,i)=>pt(i/22,1,1).add(V(0,.12+.3*abs(i/11-1)**5,0))),.12,8);
for(const s of[-1,1]){const p=pt(s===1?1:0,1,1);sphereMesh(b.trim,0xa18e57,p.x,p.y+.25,p.z,.2,.45,.14,8,5,s,.1);}
}
function hall(b,x,y,w,d,h,levels,z){box(b.wood,C(0x5c3c24),x,y-.22,z,w+.6,.44,d+.6);
for(let j=0;j<levels;j++){const gy=y+j*h;box(b.wall,C(plaster,.97),x,gy+h*.47,z,w-.5,h*.94,d-.5);
for(const side of[-1,1]){const zz=z+side*d*.5;for(let k=0;k<=Math.round(w/1.4);k++){const xx=x-w/2+k*w/Math.round(w/1.4);
lathe(b.wood,C(red,.82+.18*hash(k,j)),xx,zz,[[.105,gy],[.12,gy+.18],[.105,gy+h-.24]],10);if(k===Math.round(w/1.4))continue;const c=xx+w/Math.round(w/1.4)/2;box(b.dark,C(0x413323),c,gy+h*.46,zz+.015*side,w/Math.round(w/1.4)*.67,h*.68,.09);
for(let l=0;l<4;l++)box(b.wood,C(red,.94),c+(l-1.5)*w/Math.round(w/1.4)*.145,gy+h*.46,zz+.07*side,.05,h*.69,.055);for(let l=0;l<3;l++)box(b.wood,C(red,.94),c,gy+h*(.26+.18*l),zz+.075*side,w/Math.round(w/1.4)*.68,.057,.06);}
for(const q of[.15,h-.28])box(b.trim,C(q>.5?0x447267:0x8c4527),x,gy+q,zz,w+.1,.15,.12);}
for(const side of[-1,1]){const xx=x+side*w/2;for(const Z0 of[-d/2,0,d/2])lathe(b.wood,C(red,.86),xx,z+Z0,[[.12,gy],[.12,gy+h-.22]],8);}
hRoof(b,x,gy+h-.18,z,w+.8,d+.9,h*.58);
}
}
function walkway(b,x1,x2,y1,y2,z){for(let j=0;j<Math.ceil(abs(x2-x1)/.55);j++){const n=Math.ceil(abs(x2-x1)/.55),u=(j+.5)/n,x=lerp(x1,x2,u),y=lerp(y1,y2,u);box(b.wood,C(0x7f6041,.91+.1*hash(j)),x,y,z,abs(x2-x1)/n+.015,.17,1.65);for(const s of[-1,1]){lathe(b.wood,C(red,.92),x,z+s*.76,[[.065,y],[.065,y+.92]],8);if(j<n-1)orientBox(b.wood,C(red,.97),V(x,y+.92,z+s*.76),V(lerp(x1,x2,(j+1.5)/n),lerp(y1,y2,(j+1.5)/n)+.92,z+s*.76),.10,.10);}}}
export function createModel(){return build('Hanging_Temple_Hengshan_Cliff',.049,{stone:['Layered Hengshan cliff sandstone',.98,0],ground:['Rock and ravine floor',.98,0],wall:['Warm ochre wooden hall walls',.9,0],roof:['Dark curved roof tiles',.88,0],wood:['Wooden balustrades and columns',.87,0],trim:['Gold-brown painted trim',.79,0],dark:['Interior recess',.98,0],green:['Sparse cliff vegetation',.98,0]},b=>{
// Rock-face layers are a hand-composed terrain plane, not mapped anchorage or exact topography.
const n=82,m=75,top=x=>49+3.2*sin(x*.13)+2.8*cos(x*.31)+1.15*sin(x*.58);
for(let j=0;j<m;j++)for(let i=0;i<n;i++){const x=-37+74*i/n,X=-37+74*(i+1)/n,y=top(x)*j/m,Y0=top(x)*(j+1)/m,y2=top(X)*j/m,Y2=top(X)*(j+1)/m,pt=(x,y)=>V(x,y,cliffZ(x,y));b.stone.face(C(rock,.73+.15*hash(i,j)+.12*sin(j*.55+x*.16)+.055*cos(x*.63+y*.45)),[pt(x,y),pt(X,y2),pt(X,Y2),pt(x,Y0)],Z);}
for(const s of[-1,1]){const x=s*37;for(let j=0;j<m;j++){const y=top(x)*j/m,Y0=top(x)*(j+1)/m;b.stone.face(C(rock,.83+.09*hash(j,s)),[V(x,y,-16),V(x,y,cliffZ(x,y)),V(x,Y0,cliffZ(x,Y0)),V(x,Y0,-16)],V(s,0,0));}}
for(let i=0;i<n;i++){const x=-37+74*i/n,X=-37+74*(i+1)/n;b.stone.face(C(rock,.93+.08*hash(i)),[V(x,top(x),-16),V(x,top(x),cliffZ(x,top(x))),V(X,top(X),cliffZ(X,top(X))),V(X,top(X),-16)],Y);}
box(b.ground,C(0x817866),0,-.50,0,82,1,37);
for(let i=0;i<26;i++){let x=(hash(i,13)-.5)*74,z=6+hash(i,15)*11;if(abs(x)<26&&i%3)continue;sphereMesh(b.stone,rock,x,.13,z,1.7+1.2*hash(i,9),.75+hash(i,8),1.1+hash(i),9,6,i,.32);}
const H=[[-22,12,7.8,4.6,3.5,2,1.1],[-14.3,15.4,6.8,4.2,3.1,2,2.0],[-6.7,16,7.0,4.1,3.4,2,2.1],[.3,20.5,5.8,4.1,3.2,3,1.7],[8.7,21.4,7.2,4.8,3.6,2,2.7],[17.3,24.8,7.5,4.9,3.5,3,2.2],[25,27.1,6.1,4.4,3.5,2,1.6]];
for(const [x,y,w,d,h,l,z] of H){hall(b,x,y,w,d,h,l,z);box(b.stone,C(rock,.84),x,y-1.3,cliffZ(x,y)+1.4,w*.85,2.1,3.2);for(const s of [-1,1]){const xx=x+s*w*.36;orientBox(b.wood,C(0x735236,.94),V(xx,Math.max(0,y-10.5-2*hash(xx)),z+d*.49-.27),V(xx,y,z+d*.49),.17,.18);}walkway(b,x-w/2,x+w/2,y-.15,y-.15,z+d*.55);}
for(let i=1;i<H.length;i++){const [x,y,w,d,h,l,z]=H[i], [xx,yy,ww,dd,hh,ll,zz]=H[i-1];walkway(b,xx+ww/2,x-w/2,yy-.13,y-.13,3.8);}
for(let j=0;j<25;j++){const x=(hash(j,9)-.5)*76,z=5+hash(j,1)*10,h=2+hash(j,4)*3;if(abs(x)<26)continue;forestTree(b,x,0,z,h,j);}
});}
