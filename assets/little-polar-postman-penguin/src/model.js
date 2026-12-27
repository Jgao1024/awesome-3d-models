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
 * Original designer vinyl collectible: Little Polar Postman / 小企鹅·极地来信.
 * Smooth continuous pear-shaped sculpture with integrated cream front,
 * asymmetric flippers, sculpted beak, rounded feet, soft blue scarf.
 * Original composition and design; does not reproduce existing cartoon IP.
 */
const PAL={body:['Soft-touch dusk blue vinyl',0x283b4a,.56,.015],belly:['Warm ivory molded vinyl',0xf2eee1,.58,.01],wing:['Blue slate flippers',0x2c414f,.53,.02],beak:['Amber apricot beak',0xe6a14c,.43,.025],beak2:['Warm lower mandible',0xd08637,.51,.01],foot:['Ochre rounded feet',0xda9852,.52,.01],eye:['Glossy deep ink eye resin',0x111a1e,.16,.05],shine:['Tiny off-white eye glint',0xfffcf6,.17,.04],blush:['Subtle warm beige cheek',0xe6d4bf,.68],scarf:['Muted arctic blue knitted scarf',0x55899a,.89,.0],scarf2:['Scarf folded edge',0x386a7a,.88],thread:['Quiet pale-blue knit seam',0x72a0ad,.90],button:['Brushed brass clasp',0xbfa25e,.37,.58],base:['Fine warm porcelain base',0xdcdacc,.48,.02],snow:['Soft snowlike ceramic top',0xf3f3e8,.75],baseRim:['Cool gray satin enamel',0x8b9da0,.55,.08],badge:['Ivory accessory tag',0xe7e3d4,.45,.04]};
export function createModel(){
const G=maker('LittlePolarPostmanPenguin',1.76,PAL),{root,part,geo,box,quad,tri,strip,rod,line,loft,ring,ellipsoid}=G;
root.userData={subject:'Original rounded collectible penguin / 小企鹅·极地来信',style:'Soft-touch matte vinyl, original sculpture',design:'No third-party cartoon model or character. Static figure.',heightApproxUnits:3.0};
// Piecewise cross-sectional sculpture profile; interpolate with monotone smooth cubic.
const profile=[[.28,0,0,.0],[.34,.36,.34,.03],[.45,.60,.53,.032],[.62,.77,.66,.030],[.83,.88,.78,.016],[1.1,.91,.84,.0],[1.38,.89,.84,-.018],[1.66,.81,.77,-.011],[1.91,.77,.70,.01],[2.12,.80,.71,.01],[2.35,.83,.72,.014],[2.56,.76,.67,.018],[2.77,.61,.53,.012],[2.95,.36,.34,.01],[3.025,.0,.0,.012]];
function Pvalue(y,k){
if(y>2.77&&(k===1||k===2)){let r=Math.sqrt(Math.max(0,1-((y-2.56)/.465)**2));return (k===1?.690:.599)*r;}
let i=0;while(i<profile.length-2&&y>profile[i+1][0])i++;
const a=profile[i],b=profile[i+1],p=profile[Math.max(0,i-1)],q=profile[Math.min(profile.length-1,i+2)],t=clamp((y-a[0])/(b[0]-a[0]),0,1),d=b[0]-a[0];
const m0=(b[k]-p[k])/(b[0]-p[0])*d,m1=(q[k]-a[k])/(q[0]-a[0])*d;
return (2*t**3-3*t*t+1)*a[k]+(t**3-2*t*t+t)*m0+(-2*t**3+3*t*t)*b[k]+(t**3-t*t)*m1;
}
const bvals=[[.28,0],[.38,0],[.48,.58],[.63,.90],[.86,1.12],[1.12,1.21],[1.42,1.19],[1.68,1.04],[1.90,.90],[2.08,1.00],[2.35,1.13],[2.54,1.01],[2.72,.68],[2.83,.30],[2.87,0],[3.025,0]];
function division(y){for(let i=0;i<bvals.length-1;i++){const a=bvals[i],b=bvals[i+1],p=bvals[Math.max(0,i-1)],q=bvals[Math.min(bvals.length-1,i+2)];if(y<=b[0]){let t=clamp((y-a[0])/(b[0]-a[0]),0,1),d=b[0]-a[0],m0=(b[1]-p[1])/(b[0]-p[0])*d,m1=(q[1]-a[1])/(q[0]-a[0])*d;
return Math.max(0,(2*t**3-3*t*t+1)*a[1]+(t**3-2*t*t+t)*m0+(-2*t**3+3*t*t)*b[1]+(t**3-t*t)*m1);}}return 0;}
function surface(y,t,inflate=0){const rx=Math.max(0,Pvalue(y,1)),rz=Math.max(0,Pvalue(y,2)),cz=Pvalue(y,3);const shape=1+.022*cos(2*t)*(1-Math.abs(y-1.6)/1.5);return V((rx+inflate)*sin(t)*shape,y,cz+(rz+inflate)*cos(t));}
part('01_Rounded_Continuous_Body_and_Ivory_Facial_Belly_Mask');
const ys=[...new Set(seq(.28,3.025,100).concat(profile.map(x=>x[0]),bvals.map(x=>x[0])))].sort((a,b)=>a-b);
function skinPatch(m,a,b,steps){const pts=[],idx=[];for(let j=0;j<ys.length;j++){let y=ys[j],w=division(y),p=a(w),q=b(w);for(let i=0;i<=steps;i++){let t=mix(p,q,i/steps);pts.push(surface(y,t));}}
 for(let j=0;j<ys.length-1;j++)for(let i=0;i<steps;i++){let k=j*(steps+1)+i,n=k+steps+1;idx.push(k,k+1,n+1,k,n+1,n);}geo(m,pts,idx);}
skinPatch('belly',w=>-w,w=>w,62);skinPatch('body',w=>w,w=>TAU-w,96);
// Curved flippers are not flat slabs. Centerline loft uses tangent-normal frame.
function flipper(m,levels,n=48){
 // Smooth centerline and radii using cubic subdivisions, tip capped by short
 // nearly circular terminal section rather than angular segmented columns.
 const dense=[];for(let i=0;i<levels.length-1;i++){const a=levels[i],b=levels[i+1],p=levels[Math.max(0,i-1)],q=levels[Math.min(i+2,levels.length-1)];for(let j=0;j<7;j++){let t=j/7;dense.push(a.map((v,k)=>{const m0=.5*(b[k]-p[k]),m1=.5*(q[k]-v);const x=(2*t**3-3*t*t+1)*v+(t**3-2*t*t+t)*m0+(-2*t**3+3*t*t)*b[k]+(t**3-t*t)*m1;return k>=3?Math.max(0,x):x;}));}}dense.push(levels.at(-1));levels=dense;
 const P=[],I=[];for(let i=0;i<levels.length;i++){const [x,y,z,ru,rv]=levels[i],a=levels[Math.max(0,i-1)],b=levels[Math.min(levels.length-1,i+1)],t=unit(V(b[0]-a[0],b[1]-a[1],b[2]-a[2])),e=unit(cross(t,V(0,0,1))),f=unit(cross(e,t));for(let j=0;j<n;j++){const u=j*TAU/n;P.push(add(V(x,y,z),add(mul(e,ru*cos(u)),mul(f,rv*sin(u)))));}}
 for(let i=0;i<levels.length-1;i++)for(let j=0;j<n;j++){const k=i*n+j,q=i*n+(j+1)%n;I.push(k,q,q+n,k,q+n,k+n);}geo(m,P,I);
}
part('02_Asymmetric_Soft_Sculpted_Flippers_and_Feet');
flipper('wing',[[-.71,1.91,.015,.10,.10],[-.83,1.78,.03,.19,.19],[-.97,1.57,.055,.25,.19],[-1.07,1.33,.094,.24,.17],[-1.11,1.13,.15,.18,.13],[-1.09,.97,.21,.10,.071],[-1.066,.941,.23,.064,.044],[-1.045,.922,.24,.033,.024],[-1.032,.916,.243,.0,.0]],48);
flipper('wing',[[.71,1.90,.024,.09,.08],[.87,1.79,.08,.17,.16],[1.04,1.69,.12,.24,.18],[1.19,1.67,.16,.22,.16],[1.33,1.75,.21,.17,.115],[1.418,1.85,.233,.12,.076],[1.458,1.91,.247,.076,.052],[1.472,1.942,.254,.038,.027],[1.475,1.955,.257,0,0]],48);
for(const s of [-1,1]){
ellipsoid('foot',s*.36,.31,.39,.335,.19,.52,48,28,s*.11);ellipsoid('foot',s*.45,.292,.67,.19,.144,.249,40,24,s*.10);
}
// Small glossy eyes and soft amber beak fit to smoothly sculpted surface.
part('03_Glossy_Friendly_Eyes_Small_Beak_and_Cheeks');
for(const s of [-1,1]){
let p=surface(2.43,s*.40,.014);ellipsoid('eye',p[0],p[1],p[2],.097,.126,.057,48,28,s*.18);
ellipsoid('shine',p[0]-.028,p[1]+.040,p[2]+.049,.029,.029,.014,28,18);
let c=surface(2.20,s*.69,.006);ellipsoid('blush',c[0],c[1],c[2],.101,.035,.007,36,20,s*.38);
}
function beak(upper=true){
/* Smooth rounded triangular bill sculpt, not sharp cone. */
const D=upper?[[.60,.115,.068,2.263],[.69,.169,.087,2.265],[.79,.159,.075,2.262],[.90,.11,.045,2.252],[.982,.052,.021,2.235],[1.004,0,0,2.229]]:[[.63,.101,.040,2.216],[.74,.147,.056,2.211],[.87,.104,.042,2.209],[.965,.046,.019,2.215],[.987,0,0,2.22]];
const P=[],I=[],N=48;for(const [z,rx,ry,y] of D)for(let j=0;j<N;j++){const t=TAU*j/N;P.push(V(rx*cos(t),y+ry*sin(t),z));}for(let i=0;i<D.length-1;i++)for(let j=0;j<N;j++){const k=i*N+j,q=i*N+(j+1)%N;I.push(k,q,q+N,k,q+N,k+N);}geo(upper?'beak':'beak2',P,I);
}
beak(true);beak(false);
// Soft scarf collar and short flowing tail, with modeled fine seams instead of texture.
part('04_Soft_Blue_Scarf_and_Brass_Clasp');
function scarfRing(){
 const N=112,M=18,P=[],I=[];for(let i=0;i<=M;i++){let t=i/M,a=-PI/2+t*PI;for(let j=0;j<N;j++){let theta=j*TAU/N,cy=1.88-.055*cos(theta)+.035*sin(theta),r=.068*cos(a),y=cy+.135*sin(a),p=surface(y,theta,.034+r);P.push(p);}}for(let i=0;i<M;i++)for(let j=0;j<N;j++){let k=i*N+j,q=i*N+(j+1)%N;I.push(k,q,q+N,k,q+N,k+N);}geo('scarf',P,I);
 for(const s of [-1,1]){let p=[];for(let j=0;j<=N;j++){let a=j*TAU/N;p.push(surface(1.88-.055*cos(a)+.035*sin(a)+s*.105,a,.088));}line('scarf2',p,.020,8)}
 for(let i=0;i<55;i++){let a=TAU*i/55,p=[];for(let j=0;j<=7;j++){let t=j/7,y=1.88-.055*cos(a)+.035*sin(a)+mix(-.093,.093,t);p.push(surface(y,a,.045+.058*sin(PI*t)));}line('thread',p,.0085,5);}
}
scarfRing();
function tail(){const p=[V(.32,1.89,.79),V(.43,1.71,.87),V(.48,1.48,.90),V(.52,1.22,.86),V(.49,1.065,.86)], widths=[.13,.14,.145,.139,.12],P=[],I=[];
 for(let i=0;i<p.length;i++)for(let j=0;j<=16;j++){const t=j/16*2-1;P.push(add(p[i],V(widths[i]*t,.025*t*t,.045*(1-t*t))));}
 for(let i=0;i<p.length-1;i++)for(let j=0;j<16;j++){let k=i*17+j,q=k+17;I.push(k,k+1,q+1,k,q+1,q);}geo('scarf',P,I);
 for(const side of [-1,1])line('scarf2',p.map((q,i)=>add(q,V(side*widths[i]*.96,0,.015))),.024,8);
 for(let i=0;i<8;i++){let xx=.49-.108+i*.031;line('thread',[V(xx,1.08,.886),V(xx+.014,1.020,.89),V(xx+.008,.981,.88)],.016,6);}
}
tail();ellipsoid('button',.40,1.815,.893,.071,.073,.023,36,24);ellipsoid('scarf2',.40,1.815,.914,.025,.025,.011,24,16);
part('05_Weighted_Enamel_Display_Base');
loft('baseRim',0,.09,[[.015,1.38,1.14],[.05,1.45,1.19],[.105,1.46,1.20],[.135,1.43,1.18]],96);loft('base',0,.09,[[.129,1.43,1.18],[.17,1.40,1.15],[.189,1.36,1.12]],96);
loft('snow',0,.09,[[.185,1.36,1.12],[.209,1.34,1.10],[.225,1.28,1.045]],96);const star=(x,z,r)=>{let pts=[];for(let i=0;i<12;i++){let a=TAU*i/12,R=i%2?r*.25:r;pts.push(V(x+R*cos(a),.234,z+R*sin(a)));}G.disk('baseRim',pts);};
star(-.74,.89,.13);star(.71,.84,.10);star(.97,.27,.061);G.finish();return {root};
}

