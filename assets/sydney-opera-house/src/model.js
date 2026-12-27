import * as T from 'three';
const PI=Math.PI,TAU=2*PI,clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t;
const hash=(x,y,z=0)=>{let n=Math.imul(x+17,0x45d9f3b)^Math.imul(y+27,0x119de1f3)^Math.imul(z+41,0x27d4eb2d);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967296};
const C=x=>new T.Color(x);
function mats(){
 const defs={sand:[0xb9a692,.88,.0],sandlight:[0xd3c1ac,.87,0],warm:[0xa9947e,.87,0],joint:[0x8e7d69,.95,0],dark:[0x303739,.81,.02],glass:[0x243f48,.23,.41],glass2:[0x39515a,.30,.32],frame:[0x554b37,.42,.55],bronze:[0x9d8663,.58,.42],white:[0xe5e3d7,.55,.08],underside:[0x9c9a90,.90,.0],steel:[0xa4a9a6,.39,.6],water:[0x3b7180,.35,.22],base:[0x526c75,.85,0],paving:[0xffffff,.94,0]};
 return Object.fromEntries(Object.entries(defs).map(([k,[color,roughness,metalness]])=>[k,new T.MeshStandardMaterial({name:k,color,roughness,metalness,vertexColors:k==='paving'})]));
}
function PBRtiles(){
 const S=1024,raw=new Uint8Array(S*S*4),norm=new Uint8Array(raw.length),height=new Float32Array(S*S);
 const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){
  const u=(x+.5)/S,v=(y+.5)/S;const side=u>.5?1:-1,chev=Math.abs((u-.5)*2);
  const a=(u*65+v*30*side),b=(v*92-chev*8);
  const ia=Math.floor(a),ib=Math.floor(b),fx=a-ia,fy=b-ib;
  const gap=1-smooth(.028,.062,Math.min(fx,1-fx,fy,1-fy));
  const broad=1-smooth(.013,.038,Math.min((u*13)%1,1-(u*13)%1));
  const shade=hash(ia,ib,2),glazed=hash(ia,Math.floor(ib/2),7),grain=hash(Math.floor(x/4),Math.floor(y/4),9)-.5;
  const base=215+17*shade-8*glazed-19*gap-9*broad+grain*1.7;
  let i=(y*S+x)*4;
  raw[i]=Math.min(255,base+6);raw[i+1]=Math.min(255,base+3);raw[i+2]=base-3-7*glazed;raw[i+3]=255;
  height[y*S+x]=.80-.31*gap-.08*broad;
 }
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){
  let h=(xx,yy)=>height[Math.max(0,Math.min(S-1,yy))*S+Math.max(0,Math.min(S-1,xx))],dx=(h(x-1,y)-h(x+1,y))*.84,dy=(h(x,y-1)-h(x,y+1))*.84,n=1/Math.hypot(dx,dy,1),i=(y*S+x)*4;
  norm[i]=Math.round((.5+.5*dx*n)*255);norm[i+1]=Math.round((.5+.5*dy*n)*255);norm[i+2]=Math.round((.5+.5*n)*255);norm[i+3]=255;
 }
 const tex=(data,name,cs)=>{let t=new T.DataTexture(data,S,S,T.RGBAFormat);t.name=name;t.colorSpace=cs;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=6;t.flipY=false;t.needsUpdate=true;return t;};
 return new T.MeshStandardMaterial({name:'Original satin ivory / cream ceramic chevrons',color:0xffffff,roughness:.49,metalness:.06,map:tex(raw,'Original cream tile pattern',T.SRGBColorSpace),normalMap:tex(norm,'Original ceramic joints / normal',T.NoColorSpace),normalScale:new T.Vector2(.55,.55),side:T.DoubleSide});
}
function assembly(root,M){
 const bins={};
 function get(key){return bins[key]??={p:[],n:[],i:[],c:[]}}
 function add(g,key,x=0,y=0,z=0,Q=new T.Quaternion(),S=new T.Vector3(1,1,1),color){
  let b=get(key),o=b.p.length/3,P=g.attributes.position,N=g.attributes.normal,mat=new T.Matrix4().compose(new T.Vector3(x,y,z),Q,S),nm=new T.Matrix3().getNormalMatrix(mat),v=new T.Vector3(),n=new T.Vector3(),cc=color??C(0xffffff);
  for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(mat);n.fromBufferAttribute(N,i).applyNormalMatrix(nm);b.p.push(...v.toArray());b.n.push(...n.toArray());if(M[key].vertexColors)b.c.push(cc.r,cc.g,cc.b);}
  if(g.index)for(const i of g.index.array)b.i.push(o+i);else for(let i=0;i<P.count;i++)b.i.push(o+i);g.dispose();
 }
 const qY=a=>new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),a);
 const box=(k,x,y,z,w,h,d,rot=0,c)=>add(new T.BoxGeometry(w,h,d),k,x,y,z,qY(rot),new T.Vector3(1,1,1),c);
 const cyl=(k,x,y,z,rt,rb,h,seg=32)=>add(new T.CylinderGeometry(rt,rb,h,seg),k,x,y,z);
 function beam(k,p1,p2,w,d=w){let a=new T.Vector3(...p1),b=new T.Vector3(...p2),v=b.clone().sub(a),c=a.addScaledVector(v,.5);add(new T.BoxGeometry(w,v.length(),d),k,c.x,c.y,c.z,new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));}
 function face(k,P,col){let b=get(k),o=b.p.length/3,N=new T.Vector3(...P[1]).sub(new T.Vector3(...P[0])).cross(new T.Vector3(...P[2]).sub(new T.Vector3(...P[0]))).normalize(),C0=col??C(0xffffff);for(let p of P){b.p.push(...p);b.n.push(...N.toArray());if(M[k].vertexColors)b.c.push(C0.r,C0.g,C0.b);}for(let i=1;i<P.length-1;i++)b.i.push(o,o+i,o+i+1);}
 function slab(k,pts,y,h){
  let sh=new T.Shape();pts.forEach(([x,z],i)=>i?sh.lineTo(x,-z):sh.moveTo(x,-z));sh.closePath();
  let g=new T.ExtrudeGeometry(sh,{depth:h,bevelEnabled:false,steps:1});add(g,k,0,y,0,new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-PI/2));
 }
 function finish(){for(let key in bins){let b=bins[key],g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));if(b.c.length)g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));g.setIndex(b.i);g.computeBoundingSphere();let m=new T.Mesh(g,M[key]);m.name='Podium / '+key;root.add(m);}}
 return {box,cyl,beam,face,slab,add,finish};
}
function curvePoint(S,t,u){
 // Continuous loft of curved "sail" surfaces, expressive architecture not surveyed engineering.
 const a=Math.abs(u),s=Math.sin(PI*.5*t),flare=Math.pow(t,.76);
 const arch=Math.pow(Math.max(0,1-Math.pow(a,.85)),.68);
 const y=S.y+S.h*((t+.21*Math.sin(PI*t))*arch)+S.h*.092*Math.sin(PI*t)*Math.pow(a,1.7)+S.h*.13*Math.sin(PI*t)*Math.sin(PI*a);
 const x=S.x+S.w*flare*u*(1+.10*Math.sin(PI*t)*(1-a*a));
 const z=S.z+S.dir*((-S.d)+(S.d+S.f-1.65*Math.pow(a,1.22))*t-S.d*.16*Math.sin(PI*t)*(1-.35*a));
 return new T.Vector3(x,y,z);
}
function surface(root,B,S,skin,M){
 const N=42,K=52,positions=[],uv=[],index=[];
 const p=curvePoint(S,0,0);positions.push(...p.toArray());uv.push(.5,0);
 for(let j=1;j<=N;j++){
  let t=j/N;
  for(let i=0;i<=K;i++){let u=i/K*2-1,P=curvePoint(S,t,u);positions.push(...P.toArray());uv.push(i/K,t);}
 }
 for(let i=0;i<K;i++)index.push(0,1+i,2+i);
 for(let j=1;j<N;j++)for(let i=0;i<K;i++){let a=1+(j-1)*(K+1)+i,b=a+K+1;index.push(a,b,a+1,a+1,b,b+1);}
 // Make all top surface normals point upward/outward. Direction for mirrored house roof reversed.
 if(S.dir===-1)for(let i=0;i<index.length;i+=3)[index[i+1],index[i+2]]=[index[i+2],index[i+1]];
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();g.computeTangents();
 let upper=new T.Mesh(g,skin);upper.name=S.name+' / glazed ivory shells';root.add(upper);
 // Real visible rim, glazing arch and central ridge.
 const sections=32,edge=(t,u)=>curvePoint(S,t,u).toArray();
 for(let k=0;k<sections;k++){
  let a=k/sections,b=(k+1)/sections;
  for(let u of [-1,1]){let p=edge(a,u),q=edge(b,u);if(k>0)B.beam('white',p,q,.085,.085);}
  let p=edge(1,a*2-1),q=edge(1,b*2-1);B.beam('white',p,q,.11,.12);
 }
 for(let k=0;k<sections;k++){let p=edge(k/sections,0),q=edge((k+1)/sections,0);B.beam('white',p,q,.047,.047);}
 // Thin dark fascia behind the ivory front edge: inward lip and glass arch.
 const rows=4, bays=36;
 function mouth(u,v){
   let P=curvePoint(S,1,u),a=Math.abs(u),bottomZ=S.z+S.dir*(S.f-1.65*Math.pow(a,1.22)+.25*(1-a*a)-.15);
   return [P.x,S.y+(P.y-S.y)*v,mix(bottomZ,P.z,v)-S.dir*.068];
 }
 for(let i=0;i<bays;i++){
   let u=-1+2*i/bays,v=-1+2*(i+1)/bays;
   for(let j=0;j<rows;j++){let a=j/rows,b=(j+1)/rows;if(i===0||i===bays-1){let e=i===0?u:v;let q=mouth(e,0);let c=mouth(i===0?v:u,0),d=mouth(i===0?v:u,1);if(Math.hypot(...c.map((v,k)=>v-d[k]))<1e-5)continue;let arr=i===0?[q,c,d]:[c,q,d];if(S.dir<0)arr.reverse();B.face('glass',arr);break;}else{
    let Q=[mouth(u,a),mouth(v,a),mouth(v,b),mouth(u,b)];if(S.dir<0)Q.reverse();B.face((hash(i,j,S.h*100|0)>.8?'glass2':'glass'),Q);
   }}
   if(i>0){let a=mouth(u,0),b=mouth(u,1);if(b[1]-a[1]>.07)B.beam('frame',a,b,.035,.033);}
 }
 for(let j=1;j<rows;j++)for(let i=1;i<bays-1;i++){
  const p=mouth(-1+2*i/bays,j/rows),q=mouth(-1+2*(i+1)/bays,j/rows);
  B.beam('bronze',p,q,.026,.032);
 }
 // Colored rim trim at the front mouth, with separate exterior arch lip.
 for(let k=0;k<sections;k++){let a=-1+2*k/sections,b=-1+2*(k+1)/sections,p=edge(1,a),q=edge(1,b);
  p[1]-=.055;q[1]-=.055;p[2]-=S.dir*.085;q[2]-=S.dir*.085;B.beam('underside',p,q,.105,.10);}
}
function outline(w,z0,z1,r){
 const p=[[-w,z0],[w,z0]];for(let k=0;k<=14;k++){let a=k*PI/14;p.push([w*Math.cos(a),z1-r+r*Math.sin(a)]);}return p;
}
export async function createModel(){
 if(typeof document==='undefined'&&typeof process!=='undefined'&&process.versions?.node){const {installNodePixels}=await import('./node-pixels.js');installNodePixels();}
 const root=new T.Group();root.name='Sydney Opera House / architectural exterior';const M=mats(),B=assembly(root,M),skin=PBRtiles();
 // Harbour-side podium as a concise architectural diorama, not an exact site model.
 const shore=outline(10.4,-18.7,11.8,2.8),plaza=outline(10.0,-18.35,11.45,2.7);
 B.slab('base',shore,-.48,.36);B.slab('warm',shore,-.12,.22);B.slab('sandlight',plaza,.10,.10);
 // Raised terraced performing arts podium, tapering in the north.
 const pod=outline(8.9,-10.8,9.8,2.0);B.slab('sand',pod,.20,1.16);B.slab('sandlight',outline(8.95,-10.9,9.84,2.0),1.36,.12);
 B.slab('warm',outline(8.85,-10.80,9.76,2.0),.30,.18);
 // Monumental full-width granite stair flight and broad landing.
 for(let j=0;j<18;j++){let h=(j+1)*.071,z=-15+j*.242;B.box(j%2?'sandlight':'sand',0,.20+h/2,z,17.7,h,.244);}
 B.box('sandlight',0,1.465,-10.53,17.82,.075,.78);
 // Subtle staggered paving joints and color variation, no texture photography.
 for(let i=0;i<33;i++)for(let j=0;j<45;j++){
  const x=-9.76+i*.59,z=-18.0+j*.64,onStep=z>-15.2&&z<-10.5&&Math.abs(x)<8.88,insidePod=z>-10.5&&z<9.4&&Math.abs(x)<8.85;
  if(insidePod||onStep||z>8.7||Math.abs(x)>9.98)continue;
  const ff=.93+.12*hash(i,j,2),y=.205;
  B.face('paving',[[x-.29,y,z+.31],[x+.29,y,z+.31],[x+.29,y,z-.31],[x-.29,y,z-.31]],C(0xd1c1ac).multiplyScalar(ff));
 }
 // Broad upper precinct terrace and roof foundation bands.
 B.box('sand',-4.37,1.62,-.35,8.17,.31,17.4);B.box('sand',4.00,1.65,-.33,7.72,.34,17.3);
 for(let side of [-1,1]){
   B.box('warm',side*8.89,.74,-.50,.05,.64,19.2);B.box('sandlight',side*8.96,1.26,-.45,.12,.15,19.75);
   for(let i=0;i<29;i++){let z=-9.8+i*.64;B.box('dark',side*8.94,.80,z,.065,.40,.49);B.box('sand',side*9.01,.80,z+.286,.11,.59,.103);}
   for(let i=0;i<32;i++){let z=-12.6+i*.70;B.box('sandlight',side*10.12,.25,z,.25,.2,.67);}
 }
 // Twin halls, west (taller) and east (lower), separated along promenade.
 const shells=[
  {name:'Concert Hall great sail',x:-4.25,y:1.79,z:-1.7,w:4.0,h:8.65,d:8.1,f:3.1,dir:1},
  {name:'Concert Hall central sail',x:-4.25,y:1.77,z:1.05,w:4.0,h:6.55,d:6.5,f:3.0,dir:1},
  {name:'Concert Hall harbour sail',x:-4.25,y:1.76,z:4.95,w:3.96,h:4.63,d:5.65,f:2.60,dir:1},
  {name:'Concert Hall landward sail',x:-4.25,y:1.79,z:-3.55,w:3.9,h:3.85,d:4.30,f:5.12,dir:-1},
  {name:'Theatre great sail',x:4.15,y:1.82,z:-.92,w:3.5,h:7.27,d:7.5,f:3.1,dir:1},
  {name:'Theatre central sail',x:4.15,y:1.81,z:1.93,w:3.52,h:5.43,d:6.2,f:2.8,dir:1},
  {name:'Theatre harbour sail',x:4.15,y:1.80,z:5.02,w:3.49,h:3.78,d:5.27,f:2.56,dir:1},
  {name:'Theatre landward sail',x:4.15,y:1.82,z:-3.12,w:3.4,h:3.37,d:4.25,f:5.1,dir:-1},
  {name:'Small restaurant pavilion',x:6.30,y:1.56,z:-12.05,w:1.75,h:2.42,d:1.28,f:1.25,dir:-1},
  {name:'Small pavilion reverse sail',x:6.30,y:1.56,z:-11.48,w:1.73,h:1.86,d:.82,f:1.17,dir:1}
 ];
 // Rounded glass-front foyers and their granite terrace ledges near the harbour edge.
 for(const [x,w,zc] of [[-4.25,4.05,7.37],[4.15,3.58,7.43]]){
  let pts=[];for(let i=0;i<=24;i++){let a=PI*i/24;pts.push([x+Math.cos(a)*w,zc+Math.sin(a)*1.58]);}pts.push([x-w,zc-1.0],[x+w,zc-1.0]);
  B.slab('sand',pts,.22,1.22);B.slab('sandlight',pts,1.42,.145);
  for(let i=0;i<24;i++){const aa=PI*i/24,ab=PI*(i+1)/24,ax=x+Math.cos(aa)*w,az=zc+Math.sin(aa)*1.58,bx=x+Math.cos(ab)*w,bz=zc+Math.sin(ab)*1.58;
    B.face('glass',[[ax,.71,az],[bx,.71,bz],[bx,1.21,bz],[ax,1.21,az]]);
    B.beam('sandlight',[ax,.66,az],[bx,.66,bz],.063,.055);
  }
 }
 B.box('sand',6.3,1.13,-11.86,3.95,.77,3.42);B.box('sandlight',6.3,1.535,-11.86,4.07,.07,3.53);
 for(const S of shells)surface(root,B,S,skin,M);
 // Harbour rim railings, modest lamp posts and inset curb details.
 for(let i=0;i<34;i++){
  const a=PI*i/33,x=10.08*Math.cos(a),z=9.02+2.52*Math.sin(a);B.cyl('steel',x,.38,z,.020,.020,.37,8);
  if(i<33){const b=PI*(i+1)/33;B.beam('steel',[x,.56,z],[10.08*Math.cos(b),.56,9.02+2.52*Math.sin(b)],.023,.023);}
 }
 for(let i=0;i<13;i++)for(let side of [-1,1]){
  const z=-16.8+i*2.1,x=side*9.80;B.cyl('steel',x,.58,z,.026,.033,.70,8);B.box('white',x,.96,z,.105,.10,.10);
 }
 for(let i=0;i<9;i++)for(let side of [-1,1])B.box('warm',side*9.73,.31,-17+i*2.8,.25,.17,.61);
 B.finish();root.scale.setScalar(.14);return root;
}
