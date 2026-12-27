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

// Taipei 101: eight outward flaring eight-story modules, tapered lower shaft,
// blue-green curtain walls, silver vertical piers and upper spire (508m).
const cc={glass:0x426f72,glass2:0x54878a,dark:0x234850,metal:0xa2b6b0,trim:0x829d91,stone:0xb5b4a7,base:0x878c88,road:0x656963,plant:0x567956,gold:0x9e8260};
function outline(x,z,y,w,d=w,ch=.12){const a=w/2,b=d/2,k=Math.min(a,b)*ch;return [[-a+k,b],[a-k,b],[a,b-k],[a,-b+k],[a-k,-b],[-a+k,-b],[-a,-b+k],[-a,b-k]].map(p=>V(x+p[0],y,z+p[1]));}
function shell(b,x,z,y,Y0,w,W,d,D,n=8,seg=0){
 const p=outline(x,z,y,w,d),q=outline(x,z,Y0,W,D);
 for(let s=0;s<8;s++){
 const t=(s+1)%8,normal=p[s].clone().lerp(p[t],.5).sub(V(x,y,z)).normalize(),N=s%2===0?n:2;
 for(let j=0;j<N;j++){
 const v=j/N,u=(j+1)/N,A=p[s].clone().lerp(p[t],v),B=p[s].clone().lerp(p[t],u),Q=q[s].clone().lerp(q[t],u),P=q[s].clone().lerp(q[t],v);
 const shade=.85+.25*hash(j+seg*9,s);b.glass.face(C((j+seg)%5===0?cc.glass2:cc.glass,shade),[A,B,Q,P],normal);
 const origin=A.clone().addScaledVector(normal,.065),end=P.clone().addScaledVector(normal,.065);
 orientBox(b.metal,C(cc.metal,.95),origin,end,s%2===0?.33:.52,.36);
 }
 const edge1=p[s].clone().addScaledVector(normal,.07),edge2=p[t].clone().addScaledVector(normal,.07);
 orientBox(b.trim,C(cc.trim,.87),edge1,edge2,.46,.32);
 // Heavy chamfered column edge reads as the iconic outer skeleton.
 orientBox(b.metal,C(cc.metal,.91),p[s],q[s],s%2===0?.72:.99,.56);
 }
}
function tier(b,y,Y,w,W,d,D,storeys,seg){
 for(let i=0;i<storeys;i++){const t=i/storeys,q=(i+1)/storeys,lo=lerp(y,Y,t),hi=lerp(y,Y,q),a=lerp(w,W,t),A=lerp(w,W,q),e=lerp(d,D,t),E=lerp(d,D,q);
 shell(b,0,0,lo,hi,a,A,e,E,14,seg*20+i);}
}
function belt(b,y,w,d,h,c=cc.trim){
 const A=outline(0,0,y,w,d),B=outline(0,0,y+h,w+.7,d+.7);bridgeRings(b.trim,C(c,.92),A,B);
 const D=outline(0,0,y+h+.25,w-1,d-1);bridgeRings(b.trim,C(cc.dark,.96),B,D);
}
function ruyi(b,ang,y,width){
 const z=width*.5+.35,p=(x,Y)=>yaw(x,Y,z,ang);
 const pts=[];for(let i=0;i<36;i++){const t=i/35,a=TAU*t,r=2.4+.54*cos(3*a);pts.push(p(r*cos(a),y+1.3*r*sin(a)));}
 tube(b.trim,C(cc.gold,.86),pts,.25,6);
 for(const s of[-1,1]){const v=[];for(let j=0;j<=20;j++){const t=j/20;v.push(p(s*(2.2+1.8*sin(t*PI)),y-3.8+4.8*t));}tube(b.trim,C(cc.gold,.93),v,.25,6);}
}
export function createModel(){return build('Taipei101',.00675,{glass:['Blue-green reflective curtain wall',.20,.55],metal:['Brushed silver mullion cladding',.40,.77],trim:['Bamboo module belt and ruyi bronze details',.46,.46],stone:['Podium stone',.74,0],dark:['Shadowed glazing',.38,.14],ground:['Urban plaza',.92,0],green:['Landscape foliage',.83,0],wood:['Landscape trunks',.91,0]},(b)=>{
 floorMat(b.ground,cc.road,112,99,0,0,0,4);
 // Retail podium, glass entrance and vertical façade grid.
 box(b.stone,C(cc.stone,.94),0,7.5,4,87,15,75);
 for(let s=0;s<4;s++){const A=s*PI/2,span=s%2===0?85:74,z=s%2===0?38.5:44;
 for(let j=0;j<Math.ceil(span/3.6);j++){const x=-span/2+(j+.5)*3.55;for(let i=0;i<4;i++){block(b.glass,C(cc.glass,.92+.12*hash(j,i)),A,x,2.0+i*3.35,z,3.35,3.12,.20);block(b.metal,C(cc.metal,.88),A,x-1.77,2+i*3.35,z+.12,.125,3.3,.14);}}
 for(const y of[.8,4.2,7.55,10.9,14.15])block(b.trim,C(cc.trim,.93),A,0,y,z+.1,span,.21,.24);}
 box(b.stone,C(cc.base,.92),0,15.65,4,88,1.3,76);
 box(b.glass,C(cc.glass2,.91),0,12.6,47,33,6,9);box(b.metal,C(cc.metal,.94),0,15.7,49,37,.65,10);
 for(const x of[-36,-18,18,36]){box(b.ground,C(0xb0aaa0,.95),x,.4,48,12,.8,4);forestTree(b,x,.8,48,5,Math.floor(x+50));}
 tier(b,16,99,60,48,60,48,21,0);belt(b,99,49,49,1.5);
 const start=100.8,ht=36.5;for(let k=0;k<8;k++){const y=start+k*ht,w=39.6-k*.32,W=51.2-k*.45;
 tier(b,y,y+ht-2.4,w,W,w,W,8,k+1);belt(b,y+ht-2.4,W+1.3,W+1.3,1.10);
 belt(b,y+ht-1.0,W-1.5,W-1.5,.70,cc.dark);
 if(k<7)for(const A of[0,PI/2,PI,PI*1.5])ruyi(b,A,y+ht-5.4,W);
 }
 const y=start+8*ht;
 tier(b,y,y+24,32,38,32,38,6,9);belt(b,y+24,39,39,1.0);
 tier(b,y+25,y+45,28,25,28,25,5,10);belt(b,y+45,26,26,1.8);
 tier(b,y+47,y+56,18,13,18,13,3,11);
 // Crown and metallic pinnacle.
 profilePoly(b.metal,C(cc.metal,.92),0,0,[[8,y+56],[6.6,y+61],[4.8,y+65],[2.4,y+77],[1.42,y+98],[.62,508]],12,PI/12);
 for(let j=0;j<9;j++)lathe(b.trim,C(cc.trim,.94),0,0,[[1.35-j*.085,y+78+j*3],[1.35-j*.085,y+78.5+j*3]],12,false);
});}
