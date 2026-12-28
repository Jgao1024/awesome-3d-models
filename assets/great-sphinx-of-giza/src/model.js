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

// Original contemporary Sphinx exterior: broad low lion body, forepaws, eroded human head and nemes.
const lime=0xb49a72,cream=0xc9b08a,dark=0x8a7353;
function VN(x,y,z){const a=Math.floor(x),b=Math.floor(y),c=Math.floor(z),S=t=>t*t*(3-2*t);let u=S(x-a),v=S(y-b),w=S(z-c),out=0;for(let i=0;i<2;i++)for(let j=0;j<2;j++)for(let k=0;k<2;k++)out+=(2*hash(a+i+57*(c+k),b+j+31*(c+k))-1)*(i?u:1-u)*(j?v:1-v)*(k?w:1-w);return out;}

function erodedSurface(b,rings,n=52,seed=0,smooth=false){ // horizontal-section loft of head and torso
 const point=(u,v)=>{const i=Math.min(rings.length-2,Math.floor(v*(rings.length-1))),t=v*(rings.length-1)-i,[cx,y,cz,rx,rz]=rings[i],[X,Y0,Z0,Rx,Rz]=rings[i+1];const a=TAU*u,jitter=1+(smooth?.008:.01)*cos(v*TAU*11+sin(a*3)*1.75+sin(a*8)*.35)+(smooth?.006:.014)*sin(a*11+v*21+seed)+(smooth?.006:.012)*cos(a*19-v*44)+(smooth?.020:.012)*VN(cos(a)*6.1+seed,sin(a)*6.1,v*35);
 return V(lerp(cx,X,t)+cos(a)*lerp(rx,Rx,t)*jitter,lerp(y,Y0,t)+(smooth?.025:.08)*sin(a*9+v*32),lerp(cz,Z0,t)+sin(a)*lerp(rz,Rz,t)*jitter);};
 if(smooth){b.stone.surface(n,(rings.length-1)*8,(u,v)=>point(1-u,v),(i,j)=>C(lime,.89+.09*hash(i,j)+.11*VN(i*.16,j*.19,seed)+.036*sin(j*.73+i*.06)),V(1,0,0));}else for(let j=0;j<(rings.length-1)*4;j++)for(let i=0;i<n;i++){const h=j/((rings.length-1)*4),v=(j+1)/((rings.length-1)*4);const a=point(i/n,h),q=point((i+1)/n,h),r=point((i+1)/n,v),t=point(i/n,v),center=point((i+.5)/n,(h+v)/2),N=V(cos(TAU*(i+.5)/n),0,sin(TAU*(i+.5)/n));b.stone.face(C(lime,.86+.18*hash(i,j+seed)+.055*sin(j*.86)),[a,q,r,t],N);}
 const bot=rings[0],top=rings.at(-1);
 for(let i=0;i<n;i++){b.stone.face(C(lime,.94),[V(bot[0],bot[1],bot[2]),point(i/n,0),point((i+1)/n,0)],V(0,-1,0));b.stone.face(C(cream,.92),[V(top[0],top[1],top[2]),point(i/n,1),point((i+1)/n,1)],Y);}
}
export function createModel(){return build('Great_Sphinx_Weathered_Exterior',.053,{stone:['Weathered Giza bedrock limestone',.99,0],seams:['Weathered stone crevices',.98,0],ground:['Archaeological enclosure and plateau',.98,0]},b=>{
terrainMesh(b.ground,38,91,46,72,(x,z)=>-.85+.16*sin(x*.68)*cos(z*.3),(i,j)=>[0xc0a77e,0xc9b18b,0xbda57c][Math.floor(3*hash(i,j))],-2.8);
box(b.stone,C(dark,.86),0,-.10,-3,17.2,1.2,74.2); // 73m-long approximate monument base
// Loaf-like lion torso, blocky eroded sides and rounded hindquarter.
erodedSurface(b,[[0,.33,-12,9.3,26.1],[0,2.0,-12,9.4,25],[0,4.2,-12,8.7,24],[0,6,-13,8.8,22.2],[0,8.2,-15,7.6,20.2],[0,10.1,-18.4,6.2,16.8],[0,10.7,-19.3,3.2,8.7]],76,51,true);
for(let s of[-1,1]){const x=s*5.2;erodedSurface(b,[[x,.45,19.8,3.25,16.7],[x,1.5,19.9,3.30,16.2],[x,2.8,19.7,3.1,16],[x,3.8,19.4,2.85,14.7],[x,4.4,15.3,2.21,10.6],[x,4.8,9.0,1.1,4.6]],48,s+4,true);
for(let j=0;j<4;j++)box(b.seams,C(dark,.92),x+(j-1.5)*1.29,1.34,35.8,.18,1.20,.24);}
 // Chest, shoulders and neck rise from forequarters; horizontal erosional strata deliberately irregular.
 erodedSurface(b,[[0,2.4,2.5,9,12.5],[0,5.3,2.5,8.1,10.9],[0,8.4,5.3,6.95,8.3],[0,11.3,6.4,5.2,6.6],[0,12.15,6.8,3.95,4.55],[0,12.6,6.8,3.4,3.65]],64,22,true);
 // The headdress is a single flared, sharply cut solid behind the face. The head and neck
 // proportions are informed by front + profile photographs, but every vertex is original.
 erodedSurface(b,[[0,11.50,6.95,3.3,2.8],[0,13.15,7.05,2.85,2.52],[0,14.6,7.16,2.13,2.22],[0,15.85,7.32,2.0,2.20]],72,31,true);
 const headdress=[[13.45,3.15,6.2,2.25],[14.18,4.20,6.60,2.55],[14.65,4.36,6.95,2.75],[15.56,4.42,6.75,2.95],[16.48,4.12,6.65,3.02],[17.57,3.64,6.56,3.10],[18.63,3.13,6.65,2.83],[19.59,2.73,6.74,2.38],[20.13,2.18,6.78,1.76],[20.30,1.28,6.77,1.14]];
 const Hp=(u,v)=>{const a=TAU*u,i=Math.min(headdress.length-2,Math.floor(v*(headdress.length-1))),t=v*(headdress.length-1)-i,P=headdress[i],Q=headdress[i+1],y=lerp(P[0],Q[0],t),rx=lerp(P[1],Q[1],t),cz=lerp(P[2],Q[2],t),rz=lerp(P[3],Q[3],t),x=rx*Math.sign(cos(a))*Math.pow(abs(cos(a)),.72),z=cz+rz*Math.sign(sin(a))*Math.pow(abs(sin(a)),.78);const grain=.036*VN(x*3.2,y*3.2,z*3.2)+.013*VN(x*8,y*8,z*8),groove=.014*Math.cos((y-14)*TAU*3.4+VN(x*.7,y*.5,z*.5)*.32)*Math.pow(abs(cos(a)),.9)*(1-v*.52);return V(x+(grain+groove)*cos(a),y+.021*sin(a*11+v*35),z+(grain+groove)*sin(a));};
 b.stone.surface(152,110,(u,v)=>Hp(1-u,v),(i,j)=>{const p=Hp(1-i/152,j/110),t=j/110;return C(0xbd9a6a,.90+.08*hash(i,j)+.09*VN(p.x*1.7,p.y*1.7,p.z*1.7)+.033*cos((p.y-14)*TAU*3.4)*Math.pow(abs(cos(TAU*i/152)),.8));},V(1,0,0));
 for(const v of[0,1])for(let i=0;i<152;i++){const y=v?20.3:13.45,cz=v?6.77:6.2;b.stone.face(C(lime,.84),[V(0,y,cz),Hp(i/152,v),Hp((i+1)/152,v)],V(0,v?1:-1,0));}
 const H=[[15.20,7.95,1.53,2.05],[15.6,8.11,1.92,2.27],[16.05,8.19,2.15,2.37],[16.65,8.18,2.31,2.41],[17.12,8.14,2.36,2.38],[17.65,8.03,2.37,2.22],[18.12,7.9,2.38,2.20],[18.66,7.75,2.34,2.04],[19.24,7.46,2.20,2.10],[19.83,7.22,1.95,2.20],[20.12,7.02,1.30,1.62]];
 const G=(x,y,cx,cy,sx,sy)=>Math.exp(-(((x-cx)/sx)**2+((y-cy)/sy)**2));
 function headPoint(u,v){const a=TAU*u,idx=Math.min(H.length-2,Math.floor(v*(H.length-1))),t=v*(H.length-1)-idx,P=H[idx],Q=H[idx+1],y=lerp(P[0],Q[0],t),cz=lerp(P[1],Q[1],t),rx=lerp(P[2],Q[2],t),rz=lerp(P[3],Q[3],t),x=rx*Math.sign(cos(a))*Math.pow(abs(cos(a)),.82),front=Math.max(0,sin(a));let z=cz+rz*Math.sign(sin(a))*Math.pow(abs(sin(a)),.68),sculpt=0;
  if(front>.10){for(const s of[-1,1]){const u=s*.95;sculpt+=.32*G(x,y,s*1.32,17.22,.93,.57);sculpt-=.58*G(x,y,u,18.08,.46,.27);sculpt+=.23*G(x,y,u,18.42,.80,.17);sculpt+=.17*G(x,y,u,17.83,.73,.11);sculpt-=.10*G(x,y,s*1.96,16.66,.33,.90);}
   sculpt+=.23*G(x,y,0,18.45,.38,.40);sculpt-=.45*G(x,y,0,17.70,.43,.53);sculpt+=.12*G(x,y,0,17.27,.47,.27);sculpt+=.23*G(x,y,0,16.60,.87,.22);sculpt-=.115*G(x,y,0,16.43,.92,.075);sculpt+=.15*G(x,y,0,16.13,.9,.2);sculpt+=.17*G(x,y,0,15.83,1.35,.29);}
 const bg=.025*VN(x*6.0,y*6.0,z*6.0)+.049*VN(x*1.65,y*1.65,z*1.65),scar=.025*VN(x*2.3,y*8.4,z*2.3);
 return V(x+(bg+scar)*cos(a),y+.016*VN(x*5.5,y*5.5,z*5.5),z+sculpt*Math.pow(front,4)+(bg+scar)*sin(a));}
 b.stone.surface(160,140,(u,v)=>headPoint(1-u,v),(i,j)=>{const a=1-i/160,p=headPoint(a,j/140);let f=.90+.085*hash(i,j)+.09*VN(p.x*1.6,p.y*1.6,p.z*1.6)+.045*VN(p.x*6.0,p.y*6.0,p.z*6.0);if(p.z>9.0){for(const s of[-1,1])f-=.22*G(p.x,p.y,s*.95,18.08,.48,.23);f-=.12*G(p.x,p.y,0,16.43,.88,.10);f-=.18*G(p.x,p.y,0,17.69,.43,.47);f-=.06*Math.pow(.5+.5*cos(2.3*p.y+sin(p.x*3.5)*.7),8);}return C(0xc19765,f);},V(1,0,0));
 for(let k=0;k<160;k++){b.stone.face(C(lime,.88),[V(0,20.12,7.02),headPoint(k/160,1),headPoint((k+1)/160,1)],Y);b.stone.face(C(lime,.77),[V(0,15.20,7.95),headPoint(k/160,0),headPoint((k+1)/160,0)],V(0,-1,0));}
 for(const s of[-1,1]){sphereMesh(b.stone,0xb99263,s*2.43,17.75,9.08,.47,.81,.37,20,13,s,.15);sphereMesh(b.seams,0x917653,s*2.47,17.70,9.33,.23,.45,.13,15,9,s,.27);sphereMesh(b.stone,0xb99263,s*2.44,17.32,9.28,.31,.23,.22,13,8,s,.18);}
 // A few exterior bedrock and repair courses around enclosure.
 for(const s of[-1,1])for(let j=0;j<5;j++)for(let k=0;k<35;k++)box(b.stone,C(cream,.79+.19*hash(k,j)),s*9.6+0.16*sin(k*.52),.53+j*.62,-36.5+k*2.05,.47,.57,2.00,s*.023);
});}
