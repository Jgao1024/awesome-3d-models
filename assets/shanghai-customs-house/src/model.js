import * as T from 'three';
const PI=Math.PI,TAU=2*PI,sin=Math.sin,cos=Math.cos,V=(x,y,z)=>[x,y,z],add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,k)=>a.map(x=>x*k),lerp=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>mul(a,1/(Math.hypot(...a)||1));const seq=(a,b,n)=>Array.from({length:n+1},(_,i)=>mix(a,b,i/n));const rng=(a,b=0,c=0)=>{let n=Math.imul(Math.round(a*1000)|0,0x9e3779b1)^Math.imul(Math.round(b*1000)|0,0x85ebca77)^Math.imul(Math.round(c*1000)|0,0xc2b2ae3d);n^=n>>>16;n=Math.imul(n,0x7feb352d);n^=n>>>15;n=Math.imul(n,0x846ca68b);n^=n>>>16;return (n>>>0)/4294967296;};
function maker(name,scale,palette){
 const root=new T.Group();root.name=name;root.scale.setScalar(scale);
 const mats=Object.fromEntries(Object.entries(palette).map(([k,a])=>{const [name,color,roughness=.78,metalness=.02,emissive=0,emissiveIntensity=0]=a;return [k,new T.MeshStandardMaterial({name,color,roughness,metalness,emissive,emissiveIntensity,side:T.DoubleSide})]}));
 let group,buckets;
 function finish(){if(!group)return;for(const [k,{p,i}] of buckets){if(!i.length)continue;const used=new Int32Array(p.length/3).fill(-1),P=[],I=[];for(const x of i){if(used[x]<0){used[x]=P.length/3;P.push(p[3*x],p[3*x+1],p[3*x+2]);}I.push(used[x]);}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();const pos=g.attributes.position,normal=g.attributes.normal,mi=new Map(),keys=[],vp=[],vn=[],ix=[];
   for(const n of I){let key=keys[n];if(key===undefined){const a=[pos.getX(n),pos.getY(n),pos.getZ(n)],b=[normal.getX(n),normal.getY(n),normal.getZ(n)];key=a.map(v=>Math.round(v*1000000)).concat(b.map(v=>Math.round(v*100000))).join('/');keys[n]=key;}let k=mi.get(key);if(k===undefined){k=vp.length/3;mi.set(key,k);vp.push(pos.getX(n),pos.getY(n),pos.getZ(n));vn.push(normal.getX(n),normal.getY(n),normal.getZ(n));}ix.push(k);}
   g.setAttribute('position',new T.Float32BufferAttribute(vp,3));g.setAttribute('normal',new T.Float32BufferAttribute(vn,3));g.setIndex(ix);g.computeBoundingSphere();const mesh=new T.Mesh(g,mats[k]);mesh.name=group.name+'_'+k;group.add(mesh);
 }group=null;}
 function part(name){finish();group=new T.Group();group.name=name;root.add(group);buckets=new Map();}
 function geo(m,pts,ind){pts=pts.map(p=>p.map(Math.fround));let b=buckets.get(m);if(!b)buckets.set(m,b={p:[],i:[]});let o=b.p.length/3;for(const p of pts)b.p.push(...p);for(let i=0;i<ind.length;i+=3){const a=pts[ind[i]],b0=pts[ind[i+1]],c=pts[ind[i+2]];const n=cross(sub(b0,a),sub(c,a));if(n[0]*n[0]+n[1]*n[1]+n[2]*n[2]<1e-13)continue;b.i.push(o+ind[i],o+ind[i+1],o+ind[i+2]);}}
 const tri=(m,a,b,c)=>geo(m,[a,b,c],[0,1,2]);const quad=(m,a,b,c,d)=>geo(m,[a,b,c,d],[0,1,2,0,2,3]);
 function disk(m,pts){if(pts.length<3)return;const a=pts[0],nn=unit(cross(sub(pts[1],a),sub(pts[2],a)));let axis=Math.abs(nn[1])>.7?1:Math.abs(nn[0])>.7?0:2;const keep=[0,1,2].filter(i=>i!==axis);const flat=pts.map(p=>new T.Vector2(p[keep[0]],p[keep[1]]));let ix=T.ShapeUtils.triangulateShape(flat,[]).flat();geo(m,pts,ix);}
 function fan(m,pts){let ix=[];for(let j=1;j<pts.length-1;j++)ix.push(0,j,j+1);geo(m,pts,ix);}
 function strip(m,p,q,smooth=false,close=true){const n=p.length,N=close?n:n-1;if(!smooth){for(let j=0;j<N;j++){let k=(j+1)%n;quad(m,p[j],p[k],q[k],q[j]);}}else {let ix=[];for(let j=0;j<N;j++){let k=(j+1)%n;ix.push(j,k,n+k,j,n+k,n+j);}geo(m,p.concat(q),ix);}}
 function box(m,x,y,z,w,h,d,a=0){const p=(u,v,q)=>V(x+u*cos(a)+q*sin(a),y+v,z-u*sin(a)+q*cos(a));const b=[p(-w/2,-h/2,-d/2),p(w/2,-h/2,-d/2),p(w/2,-h/2,d/2),p(-w/2,-h/2,d/2)],t=b.map(x=>add(x,V(0,h,0)));strip(m,b,t);quad(m,b[0],b[3],b[2],b[1]);quad(m,t[0],t[1],t[2],t[3]);}
 function prism(m,poly,y0,y1,topMat=m){const b=poly.map(([x,z])=>V(x,y0,z)),t=poly.map(([x,z])=>V(x,y1,z));strip(m,b,t);disk(m,b.slice().reverse());disk(topMat,t);}
 function ring(x,y,z,rx,rz=rx,n=24,phase=0){return Array.from({length:n},(_,i)=>V(x+rx*cos(phase+TAU*i/n),y,z+rz*sin(phase+TAU*i/n)));}
 function loft(m,x,z,levels,n=24,phase=0,cap=true,smooth=n>12){const rings=levels.map(([y,rx,rz=rx])=>ring(x,y,z,rx,rz,n,phase));for(let i=1;i<rings.length;i++)strip(m,rings[i-1],rings[i],smooth);if(cap){fan(m,rings[0].slice().reverse());fan(m,rings.at(-1));}}
 function rod(m,a,b,r0,r1=r0,n=8,cap=true){const d=unit(sub(b,a)),e=unit(cross(Math.abs(d[1])>.86?[1,0,0]:[0,1,0],d)),f=cross(d,e);const ring=(p,r)=>Array.from({length:n},(_,i)=>add(p,add(mul(e,r*cos(TAU*i/n)),mul(f,r*sin(TAU*i/n)))));const aa=ring(a,r0),bb=ring(b,r1);strip(m,aa,bb,true);if(cap){fan(m,aa.slice().reverse());fan(m,bb);}}
 function line(m,pts,r=.05,n=6){for(let i=1;i<pts.length;i++)if(Math.hypot(...sub(pts[i],pts[i-1]))>1e-5)rod(m,pts[i-1],pts[i],r,r,n,false);}
 function ellipsoid(m,x,y,z,rx,ry,rz,nu=36,nv=22,rotation=0){const P=[];for(let j=0;j<=nv;j++){const a=-PI/2+PI*j/nv;for(let i=0;i<nu;i++){const t=TAU*i/nu,xx=rx*cos(a)*cos(t),zz=rz*cos(a)*sin(t);P.push(V(x+xx*cos(rotation)+zz*sin(rotation),y+ry*sin(a),z-xx*sin(rotation)+zz*cos(rotation)));}}const ix=[];for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){let k=(i+1)%nu,a=j*nu+i,b=j*nu+k,c=(j+1)*nu+k,d=(j+1)*nu+i;ix.push(a,b,c,a,c,d);}geo(m,P,ix);}
 const fpt=(x,y,z,u,v,a=0,off=0)=>V(x+u*cos(a)+off*sin(a),y+v,z-u*sin(a)+off*cos(a));
 function rect(m,x,y,z,w,h,a=0,off=.06){const p=(u,v)=>fpt(x,y,z,u,v,a,off);quad(m,p(-w/2,0),p(w/2,0),p(w/2,h),p(-w/2,h));}
 return {root,part,finish,geo,tri,quad,disk,fan,strip,box,prism,ring,loft,rod,line,ellipsoid,fpt,rect,mats};
}

/**
 * Shanghai Customs House / Jiang Customs Building, 1927; modern exterior.
 * Four 5.4 m dials, 8-storey granite east building, stepped triple clock crown.
 * Original geometry based on publicly documented dimensions and exterior studies.
 */
const PAL={stone:['Gray-beige granite',0xa99f90,.88],stone1:['Pale honed granite',0xb5ab9b,.80],stone2:['Warm stone panel',0x9c9285,.87],stone3:['Carved pale stone',0xc3b9a8,.78],rough:['Rusticated granite',0x8f8577,.94],seam:['Stone recess and mortar',0x766f66,.95],brick:['Muted brown facing brick',0x9f8875,.87],brick2:['Aged brick work',0x8b7463,.92],glass:['Deep gray-blue windows',0x283b45,.26,.22],glass2:['Cool reflective windows',0x3c5059,.32,.2],liner:['Dark bronze frame',0x483f36,.66,.35],spandrel:['Dark decorative metal spandrel',0x6c6357,.73,.25],dark:['Deep portico shadow',0x383832,.91],dial:['White frosted glass clock',0xdedfd6,.48,.05,0x7f8984,.21],dial2:['Subtle pale clock sections',0xc7cfc9,.49,.05],clock:['Blackened copper dial lattice',0x2c3537,.47,.40],rim:['Beveled gray stone clock rim',0x807c6d,.80],metal:['Dark iron',0x3d4547,.48,.5],roof:['Flat lead and stone roof',0x737774,.83],pave:['Bund gray paving',0x8e908d,.88],flag:['Weathered red fabric',0xb2262f,.9]};
export function createModel(){
const G=maker('ShanghaiCustomsHouse',.078,PAL),{root,part,geo,box,quad,tri,prism,loft,rod,line,fan,strip,ring}=G;
root.userData={subject:'Shanghai Customs House, post-restoration exterior',completion:1927,eastStoreys:8,westStoreys:5,roofHeight_m:76.2,mainBuildingHeight_m:36.2,clockDiameter_m:5.4,clockFaces:4,dialTime:'10:08 illustrative'};
const sides=(x,z,w,d)=>[[-w/2+x,d/2+z],[w/2+x,d/2+z],[w/2+x,-d/2+z],[-w/2+x,-d/2+z]];
function pt(A,B,u,y,o=0){const d=unit(V(B[0]-A[0],0,B[1]-A[1]));return add(lerp(V(A[0],y,A[1]),V(B[0],y,B[1]),u),V(-d[2]*o,0,d[0]*o));}
const L=(A,B)=>Math.hypot(B[0]-A[0],B[1]-A[1]);
function patch(m,A,B,u,v,y,h,o=.04){quad(m,pt(A,B,u,y,o),pt(A,B,v,y,o),pt(A,B,v,y+h,o),pt(A,B,u,y+h,o));}
function mold(A,B,y,h,o,mat='stone3'){const p=(u,v,d)=>pt(A,B,u,v,d);patch(mat,A,B,0,1,y,h,o);quad(mat,p(0,y,.02),p(1,y,.02),p(1,y,o),p(0,y,o));quad(mat,p(0,y+h,o),p(1,y+h,o),p(1,y+h,.02),p(0,y+h,.02));}
function wrap(x,z,w,d,y,h,o,mat='stone3'){const p=sides(x,z,w,d);for(let i=0;i<4;i++)mold(p[i],p[(i+1)%4],y,h,o,mat)}
function blocks(A,B,y0,y1,seed,kind='stone'){const ll=L(A,B),rows=Math.ceil((y1-y0)/(kind==='rough'?.87:kind==='brick'?.28:.76)),n=Math.ceil(ll/(kind==='rough'?2.2:kind==='brick'?.57:1.50));
for(let j=0;j<rows;j++)for(let i=-1;i<=n;i++){const a=clamp((i+(j%2)*.5)/n,0,1),b=clamp((i+1+(j%2)*.5)/n,0,1);if(b-a<.0003)continue;const r=rng(i,j,seed),g=kind==='rough'?.032:kind==='brick'?.011:.012;let m=kind==='rough'?(r>.83?'stone2':'rough'):kind==='brick'?(r>.86?'brick2':'brick'):(r<.15?'stone1':r>.87?'stone2':'stone');patch(m,A,B,a+g/ll,b-g/ll,mix(y0,y1,j/rows)+g,(y1-y0)/rows-2*g,kind==='rough'?.10+r*.08:.055);}}
function window(A,B,u,y,w,h,seed,ornament=false){const ll=L(A,B),a=u-w/2/ll,b=u+w/2/ll;patch('liner',A,B,a-.07/ll,b+.07/ll,y-.065,h+.13,.19);patch(seed%7<2?'glass2':'glass',A,B,a,b,y,h,.205);for(let k=0;k<5;k++){const p=mix(a,b,k/4);patch('liner',A,B,p-.035/ll,p+.035/ll,y,h,.235)}for(const j of [0,.53,1])patch('liner',A,B,a,b,y+h*j-.041,.082,.236);patch('stone3',A,B,a-.12/ll,b+.12/ll,y-.16,.12,.30);
if(ornament){patch('spandrel',A,B,a,b,y-.87,.65,.2);for(let i=0;i<7;i++)patch('liner',A,B,mix(a,b,i/7),mix(a,b,(i+.3)/7),y-.81,.49,.23)}}
function pilaster(A,B,u,y,h,w=.96,depth=.33){const ll=L(A,B),a=u-w/2/ll,b=u+w/2/ll,p=(u,v,d)=>pt(A,B,u,v,d);patch('stone2',A,B,a,b,y,h,depth);quad('stone',p(a,y,.05),p(a,y,depth),p(a,y+h,depth),p(a,y+h,.05));quad('stone1',p(b,y,depth),p(b,y,.05),p(b,y+h,.05),p(b,y+h,depth));}
function towerBox(x,z,w,d,y0,y1,mat='stone',seed=0){box('seam',x,(y0+y1)/2,z,w,y1-y0,d);let p=sides(x,z,w,d);for(let i=0;i<4;i++)blocks(p[i],p[(i+1)%4],y0,y1,seed+i,mat);return p;}
part('01_Granite_East_Wing_And_Bund_Plinth');
box('pave',0,-.21,-18.5,54,.42,108);box('stone2',0,.18,12,47.9,.36,43.1);
const east=sides(0,11,47,43);
// Portico is physically recessed; east wing retains central void at 1st storey.
box('seam',0,21.5,11,47,29.4,43);box('seam',0,3.7,7.7,47,7.4,36.4);
for(const s of [-1,1])box('seam',s*18.4,3.7,27.5,10.2,7.4,10);
for(let i=0;i<4;i++){const A=east[i],B=east[(i+1)%4];blocks(A,B,7.42,35.12,i+12);if(i!==0)blocks(A,B,.45,7.42,i+27,'rough');
for(const [y,h,o,m] of [[.40,.29,.31,'stone2'],[7.3,.37,.34,'stone3'],[7.79,.23,.27,'stone2'],[13.27,.39,.53,'stone3'],[14.0,.25,.38,'stone2'],[32.47,.33,.24,'stone3'],[34.7,.54,.77,'stone3'],[35.38,.20,.93,'roof'],[35.71,.49,.54,'stone3']])mold(A,B,y,h,o,m);
const n=i%2===0?7:7;const xs=i===0?[.09,.265,.385,.50,.615,.735,.91]:Array.from({length:n},(_,j)=>(j+.5)/n);
for(let j=0;j<xs.length;j++){const u=xs[j];window(A,B,u,9.22,2.02,2.94,5+j);for(let f=0;f<5;f++)window(A,B,u,15.22+f*3.49,2.05,2.58,f*7+j,true);if(i!==0)window(A,B,u,2.11,2.12,3.58,j+13);}
for(let j=0;j<xs.length-1;j++)pilaster(A,B,(xs[j]+xs[j+1])/2,14.1,18.27,.76,.29);
const nn=Math.floor(L(A,B)/.65);for(let j=0;j<nn;j++){let u=(j+.5)/nn,w=.18/L(A,B);patch(j%4===0?'stone2':'stone3',A,B,u-w,u+w,33.10,.97,.36);patch('stone3',A,B,u-w*1.6,u+w*1.6,34.09,.22,.39)}
}
const F=east[0],H=east[1];blocks(F,[-11.8,32.5],.55,7.34,10,'rough');blocks([11.8,32.5],H,.55,7.34,11,'rough');
for(const x of [-19.7,19.7])window(F,H,(x+23.5)/47,2.35,2.32,3.14,9);
part('02_Four_Doric_Columns_and_Shadowed_Entrance');
box('dark',0,3.70,25.75,23.6,7.4,.22);box('stone2',0,.42,29.82,25.8,.84,5.97);for(let i=0;i<3;i++)box('stone3',0,.09+i*.135,33.95-i*.35,26.1-.18*i,.16,1.48+i*.45);
for(const x of [-8.7,-2.9,2.9,8.7]){
loft('stone3',x,32.64,[[.62,.91],[.83,.91],[.89,.74],[1.09,.74],[1.17,.60]],32);loft('stone1',x,32.64,[[1.14,.60],[2.2,.59],[5.83,.50],[6.12,.51]],48);
for(let i=0;i<20;i++){let a=i*TAU/20;line('stone2',[V(x+.603*cos(a),1.22,32.64+.603*sin(a)),V(x+.512*cos(a),5.91,32.64+.512*sin(a))],.017,5)}
loft('stone3',x,32.64,[[6.03,.51],[6.16,.54],[6.31,.74],[6.47,.75]],32);box('stone3',x,6.57,32.64,1.63,.21,1.58);}
box('stone3',0,6.94,32.66,25.4,.56,2.54);box('stone2',0,7.23,32.8,26.0,.18,2.79);
for(const x of [-6.2,0,6.2]){box('liner',x,3.18,26.11,4.1,5.14,.31);box('glass',x,3.2,26.31,3.78,4.92,.16);for(let i=-2;i<=2;i++)box('liner',x+i*.69,3.15,26.45,.08,4.92,.12);for(let y=1.4;y<5.6;y+=1.16)box('liner',x,y,26.45,3.8,.07,.12)}
part('03_West_Wing_Brick_and_Terrace');
const west=sides(0,-39,43,59);box('brick2',0,11.1,-39,43,22.2,59);box('roof',0,22.28,-39,43.3,.23,59.3);
for(let i=0;i<4;i++){let A=west[i],B=west[(i+1)%4];if(i===0)continue;blocks(A,B,0,22.1,i+61,'brick');for(let j=0;j<Math.floor(L(A,B)/3.5);j++)for(let f=0;f<5;f++)window(A,B,(j+.5)/Math.floor(L(A,B)/3.5),1.05+f*4.15,1.54,2.55,11*j+f);for(const y of [7.4,14.8,21.9])mold(A,B,y,.24,.24,'stone2');}
towerBox(0,-15,33,23,22.2,29.8,'brick',88);box('roof',0,29.9,-15,33.2,.23,23.2);
for(const s of [-1,1])for(let j=0;j<5;j++)for(let f=0;f<2;f++)window([s*16.5,-26.5],[s*16.5,-3.5],(j+.5)/5,23.2+3.3*f,1.34,2.15,j+f);
part('04_Stepped_Tower_Pedestal_and_Rooftop_Corner_Pavilions');
box('roof',0,36.22,11,47.9,.32,43.8);
for(const x of [-17.25,17.25])for(const z of [24.4,-2.4]){const p=towerBox(x,z,9.6,9.7,36.38,43.15,'stone',x+z);for(let i=0;i<4;i++){let A=p[i],B=p[(i+1)%4];window(A,B,.50,38.05,1.88,3.1,i);mold(A,B,42.35,.43,.59,'stone3');mold(A,B,42.91,.36,.42,'roof')}}
// Connecting rooftop parapets and the characteristic horizontal relief bands.
for(const z of [-7.3,29.3]){box('seam',0,38.13,z,25.6,3.55,1.4);box('stone3',0,39.98,z,26.1,.38,1.8);for(let j=0;j<15;j++)box('stone1',-11.9+j*1.7,39.42,z,1.13,.74,1.6);}
for(const x of [-21.9,21.9]){box('seam',x,38.13,11,1.5,3.55,22.2);box('stone3',x,39.98,11,1.8,.38,22.7);}
const pl=towerBox(0,10.3,18.0,18.0,36.38,45.9,'stone',91);
for(let i=0;i<4;i++){const A=pl[i],B=pl[(i+1)%4];mold(A,B,41.4,.40,.35,'stone3');mold(A,B,44.6,.40,.60,'stone3');for(let j=0;j<9;j++){let u=(j+.5)/9;patch('stone3',A,B,u-.025,u+.025,42.52,.62,.24);}}for(const s of [-1,1])for(const z of [4.2,16.4]){towerBox(s*8.35,z,4.6,5.4,37.6,49.5,'stone',z+8*s);wrap(s*8.35,z,4.6,5.4,49.05,.45,.48,'roof');}
const stem=towerBox(0,10.3,13.15,13.15,42.95,56.7,'stone',110);for(let i=0;i<4;i++){const A=stem[i],B=stem[(i+1)%4];for(let j=0;j<3;j++){window(A,B,.26+j*.24,47.8,1.34,6.13,j+i*4,true);patch('stone3',A,B,.20+j*.24,.32+j*.24,46.38,.55,.24)}mold(A,B,46.51,.27,.34,'stone3');mold(A,B,55.8,.64,.64,'stone3');mold(A,B,56.5,.25,.72,'roof')}
part('05_Four_Authentic_Frosted_Clock_Dials');
const crown=towerBox(0,10.3,9.75,9.75,56.72,68.85,'stone',112);wrap(0,10.3,9.75,9.75,56.77,.45,.43,'stone3');wrap(0,10.3,9.75,9.75,68.52,.45,.56,'stone3');
for(let i=0;i<4;i++){const A=crown[i],B=crown[(i+1)%4],ll=L(A,B),cy=62.9,P=(x,y,o)=>pt(A,B,.5+x/ll,cy+y,o),radius=2.7;
for(let j=0;j<72;j++){let a=TAU*j/72,b=TAU*(j+1)/72;const Q=(r,t,o)=>P(r*sin(t),r*cos(t),o);quad('rim',Q(2.72,a,.09),Q(2.72,b,.09),Q(2.97,b,.105),Q(2.97,a,.105));quad('clock',Q(2.59,a,.136),Q(2.59,b,.136),Q(2.72,b,.142),Q(2.72,a,.142));tri(j%9===0?'dial2':'dial',P(0,0,.123),Q(2.59,a,.123),Q(2.59,b,.123));}
for(let j=0;j<12;j++){let a=TAU*j/12;let p=(r,o=.165)=>P(r*sin(a),r*cos(a),o);
const z=[p(2.44),P(2.10*sin(a-.062),2.10*cos(a-.062),.168),p(1.78),P(2.10*sin(a+.062),2.10*cos(a+.062),.168)];
quad('clock',z[0],z[1],z[2],z[3]);line('clock',[p(.66,.16),p(1.73,.16)],.018,5);
for(let k=1;k<5;k++){let t=a+k*TAU/60;line('clock',[P(2.44*sin(t),2.44*cos(t),.165),P(2.58*sin(t),2.58*cos(t),.165)],.025,6)}}
for(const r of [.71,1.70,2.53]){let a=[];for(let j=0;j<=72;j++)a.push(P(r*sin(TAU*j/72),r*cos(TAU*j/72),.162));line('clock',a,.019,5)}
const hands=[[TAU*(8/60),2.27,.071],[TAU*((10+8/60)/12),1.63,.098]];for(const [a,r,w] of hands){const q=(s,t)=>P(s*sin(a)+t*cos(a),s*cos(a)-t*sin(a),.24);quad('clock',q(-.27,-w),q(r-.18,-w),q(r-.18,w),q(-.27,w));tri('clock',q(r-.28,-w*1.7),q(r,0),q(r-.28,w*1.7))}
const hub=Array.from({length:24},(_,k)=>P(.16*sin(k*TAU/24),.16*cos(k*TAU/24),.27));fan('clock',hub);
}
part('06_Crown_Lantern_Belfry_And_Flagpole');
box('stone3',0,69.04,10.3,10.35,.50,10.35);const upper=towerBox(0,10.3,8.5,8.5,69.28,72.65,'stone',134);
for(let i=0;i<4;i++){const A=upper[i],B=upper[(i+1)%4];patch('dark',A,B,.22,.78,70.0,1.95,.12);for(let k=0;k<7;k++)patch('liner',A,B,.24+k*.085,.258+k*.085,70.07,1.76,.15)}
loft('stone2',0,10.3,[[72.60,5.0,5.0],[73.03,4.6,4.6],[73.22,3.8,3.8]],4,PI/4);
const lan=towerBox(0,10.3,4.9,4.9,73.22,75.53,'stone',145);
for(let i=0;i<4;i++){let A=lan[i],B=lan[(i+1)%4];for(let j=0;j<3;j++)window(A,B,.27+j*.23,73.56,.70,1.54,j+i)}
box('stone3',0,75.66,10.3,5.22,.27,5.26);box('roof',0,76.01,10.3,4.64,.38,4.64);rod('metal',V(0,76.2,10.3),V(0,79.2,10.3),.075,.051,12);
G.finish();return {root};
}

