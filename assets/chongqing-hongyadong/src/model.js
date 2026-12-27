import * as T from 'three';
const PI=Math.PI,TAU=2*PI,sin=Math.sin,cos=Math.cos,V=(x,y,z)=>[x,y,z],add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,k)=>a.map(x=>x*k),lerp=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>mul(a,1/(Math.hypot(...a)||1));const seq=(a,b,n)=>Array.from({length:n+1},(_,i)=>mix(a,b,i/n));const rng=(a,b=0,c=0)=>{let n=Math.imul(Math.round(a*1000)|0,0x9e3779b1)^Math.imul(Math.round(b*1000)|0,0x85ebca77)^Math.imul(Math.round(c*1000)|0,0xc2b2ae3d);n^=n>>>16;n=Math.imul(n,0x7feb352d);n^=n>>>15;n=Math.imul(n,0x846ca68b);n^=n>>>16;return (n>>>0)/4294967296;};
function maker(name,scale,palette){
 const root=new T.Group();root.name=name;root.scale.setScalar(scale);
 const mats=Object.fromEntries(Object.entries(palette).map(([k,a])=>{const [name,color,roughness=.78,metalness=.02,emissive=0,emissiveIntensity=0]=a;return [k,new T.MeshStandardMaterial({name,color,roughness,metalness,emissive,emissiveIntensity:emissive?emissiveIntensity:1,side:T.DoubleSide})]}));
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
 * Hongyadong core riverside complex: modern Chongqing Ba-Yu stilt architecture.
 * Architectural height datum 79 m, 11 public levels; core building group,
 * no skyline or Qiansimen Bridge. Original model, visible facade approximation.
 */
const PAL={rock:['Stratified gray sandstone',0x575751,.97],rock2:['Weathered shale',0x68665b,.95],rock3:['Ochre sandstone',0x88795f,.95],rockDark:['Deep cliff cleft',0x41443e,.97],concrete:['Aged gray retaining masonry',0x817d73,.92],pavement:['Bluish slate paving',0x777b7a,.91],edge:['Pale stone rails and cap',0xa39c8b,.88],plaster:['Warm ivory infill',0xb8a28b,.91],plaster2:['Aged ochre plaster',0x998371,.92],wood:['Deep umber timber',0x513323,.83],wood2:['Warm weathered wood',0x6b4935,.85],wood3:['Carved russet timber',0x834d32,.75],roof:['Charcoal slate curved tiles',0x45494a,.89],tile:['Aged gray tile',0x62605b,.90],tile2:['Brown gray roof ridges',0x827467,.84],dark:['Window inner shadow',0x272927,.88],glass:['Cool dark gray glazing',0x3e4e50,.31,.16],glass2:['Warm glass reflections',0x807052,.50,.10],paper:['Warm softly illuminated windows',0xb69a62,.78,.0,0xd3932a,.78],paper2:['Amber restaurant glazing',0xc69550,.79,0.,0xf1a333,.88],lamp:['Lantern warm red cloth',0xbb4625,.78,0.,0xe46218,.80],gold:['Golden architectural light strip',0xdf9d36,.64,.13,0xffab25,1],dimGold:['Amber roof tile edge',0x9e773f,.74,.02,0xf5a52a,.96],metal:['Blackened iron fittings',0x323c3c,.7,.22],leaf:['Dark hillside shrub',0x465744,.96],leaf2:['Muted green vegetation',0x677450,.96],leaf3:['Deep olive foliage',0x3b5142,.96],sign:['Old red-brown plaque',0x8d322a,.76],white:['Warm pale stone feature',0xc4baa2,.85],water:['Pool and waterfall blue stone',0x76949a,.42,.12]};
export function createModel(){
const G=maker('HongyadongChongqing',.036,PAL),{root,part,geo,box,quad,tri,strip,prism,rod,line,ellipsoid,ring,loft}=G;
root.userData={subject:'Hongyadong main JiaLing river facade after 2006 redevelopment',publicLevels:11,officialHeight_m:79,siteLengthDocumented_m:600,scope:'representative main riverside facade and central stepped stilt building core, not all 600 m commercial development',lighting:'warm architectural night lights integrated in geometry with emissive materials'};
const floor=5.2;
function rail(x,y,z,w,bright=false){
box('wood',x,y+.10,z,w,.20,.25);box('wood2',x,y+1.40,z,w,.23,.25);box('wood2',x,y+.51,z,w,.14,.18);
const n=Math.max(2,Math.round(w/.86));for(let i=0;i<=n;i++){const xx=x-w/2+i*w/n;box(i%4===0?'wood3':'wood',xx,y+.76,z,.22,1.48,.22);if(i%4===0&&bright)box('gold',xx,y+.94,z+.14,.075,.66,.075);}
}
function lantern(x,y,z){
loft('wood',x,z,[[y-1.24,.22],[y-1.04,.23]],10);loft('lamp',x,z,[[y-1.04,.25],[y-.86,.37],[y-.57,.43],[y-.27,.37],[y-.08,.25]],12);loft('wood3',x,z,[[y-.10,.25],[y+.02,.25]],10);
rod('dimGold',V(x,y-1.42,z),V(x,y-1.24,z),.045,.061,6)
}
function slope(x,y,z,w,d,h,style='gable',light=true){
const e=1.1,rx=w/2+e,rz=d/2+1.22,hip=style==='hip'?Math.min(w*.21,3.0):0;const ridge=rx-hip;
function P(u,t,s){const run=mix(ridge,rx,t),zz=rz*t*s,raise=h*(1-t)**1.54+.24*Math.pow(Math.abs(u),5)*t**3;return V(x+u*run,y+raise,z+zz);}
const N=Math.max(6,Math.ceil(w/1.9)),M=7;
for(const s of [-1,1]){
for(let j=0;j<M;j++){const a=j/M,b=(j+1)/M;for(let i=0;i<N;i++){const u=i*2/N-1,v=(i+1)*2/N-1;quad((i*11+j*3)%7===0?'tile':'roof',P(u,a,s),P(v,a,s),P(v,b,s),P(u,b,s));}}
for(let i=0;i<=N*2;i++){const u=i/(N*2)*2-1,pts=[];for(let j=0;j<=M;j++){const p=P(u,j/M,s);pts.push(add(p,V(0,.055,0)));}line(i%2===0&&light?'dimGold':'tile2',pts,.065,5);}
const eave=[];for(let i=0;i<=N;i++)eave.push(P(i*2/N-1,1,s));line('wood3',eave.map(p=>add(p,V(0,-.10,0))),.19,6);line(light?'gold':'tile2',eave.map(p=>add(p,V(0,.07,0))),.098,6);
for(const side of [-1,1]){const pts=[];for(let j=0;j<=M;j++)pts.push(add(P(side,j/M,s),V(0,.12,0)));line(light?'gold':'tile2',pts,.11,7);}
}
line('tile2',[V(x-ridge-.23,y+h+.18,z),V(x+ridge+.23,y+h+.18,z)],.18,8);if(light)line('gold',[V(x-ridge-.19,y+h+.31,z),V(x+ridge+.19,y+h+.31,z)],.068,5);
for(const sx of [-1,1]){const edge=V(x+sx*ridge,y+h,z);if(hip){tri('roof',edge,P(sx,1,1),P(sx,1,-1));}else{tri('plaster2',V(x+sx*rx,y,z-rz),V(x+sx*rx,y,z+rz),edge);}
const p0=V(x+sx*(ridge-.75),y+h+.28,z),p1=V(x+sx*(ridge+.26),y+h+.45,z),p2=V(x+sx*(ridge+.65),y+h+.87,z);line('tile2',[p0,p1,p2],.16,7);
if(light)line('gold',[add(p0,V(0,.11,0)),add(p1,V(0,.11,0)),add(p2,V(0,.10,0))],.065,5);
}
}
function shed(x,y,z,w,d,light=true){
const sx=w/2+.45;const f=(u,t)=>V(x+u*sx,y+1.5*(1-t)**1.65+.16*u**4*t,z+d*t);
const n=Math.max(3,Math.floor(w/1.4));for(let i=0;i<n;i++){const a=i*2/n-1,b=(i+1)*2/n-1;for(let j=0;j<4;j++)quad((i+j)%6===0?'tile':'roof',f(a,j/4),f(b,j/4),f(b,(j+1)/4),f(a,(j+1)/4));}
for(let i=0;i<=n*2;i++){const u=i/n-1;line(i%2===0&&light?'dimGold':'tile2',Array.from({length:5},(_,j)=>add(f(u,j/4),V(0,.05,0))),.061,5)}
line('wood3',[f(-1,1),f(0,1),f(1,1)],.18,6);if(light)line('gold',[add(f(-1,1),V(0,.09,0)),add(f(0,1),V(0,.09,0)),add(f(1,1),V(0,.09,0))],.095,6);
}
function windows(x,y,z,w,h,num,id,side=1){const unitw=w/num;
for(let i=0;i<num;i++){const xx=x-w/2+(i+.5)*unitw;box('wood',xx,y+h*.50,z,unitw-.20,h,.14);let m=rng(id,i)> .42?'paper':rng(id+1,i)>.47?'glass2':'glass';if(rng(id+2,i)>.81)m='paper2';box(m,xx,y+h*.51,z+side*.10,unitw-.51,h-.40,.13);for(let j=-1;j<=1;j++)box('wood',xx+j*unitw*.23,y+h*.53,z+side*.21,.10,h-.26,.12);
box('wood2',xx,y+h*.49,z+side*.21,unitw-.45,.12,.13);box('wood2',xx,y+.17,z+side*.20,unitw-.36,.14,.22);
}
}
function timber(x,y,z,w,d,n,id,opt={}){
const h=n*floor,front=z+d/2,back=z-d/2,num=Math.max(3,Math.round(w/3.6)),b=w/num;
box('plaster2',x,y+h/2,z,w,h,d);
box('wood',x,y+.20,z,w+.36,.40,d+.39);box('wood',x,y+h-.18,z,w+.38,.36,d+.39);
for(let f=0;f<n;f++){const yy=y+f*floor,mid=yy+floor/2;
for(const zz of [front,back]){
const s=zz===front?1:-1;
box('plaster',x,mid,zz,w,floor-.60,.10);
for(let j=0;j<=num;j++){let xx=x-w/2+j*b;box(j%2===0?'wood2':'wood',xx,mid,zz+s*.14,.28,floor,.35);if(s===1&&j%2===0)box('gold',xx,mid,zz+.33,.058,2.94,.07);}
for(const y0 of [yy+.31,yy+floor-.33]){box('wood',x,y0,zz+s*.13,w,.29,.30);if(s===1)box('gold',x,y0-.19,zz+.32,w-.20,.060,.065);}
windows(x,yy+1.26,zz+s*.25,w-.45,2.86,num,id+f*23,s);
for(let j=0;j<num;j++){let xx=x-w/2+(j+.5)*b;box('wood3',xx,yy+.68,zz+s*.20,b-.52,.42,.21);box('plaster2',xx,yy+.68,zz+s*.34,b-.69,.24,.058);}
}
for(const s of [-1,1]){const xx=x+s*w/2,ns=Math.max(2,Math.round(d/3.7));box('plaster',xx,mid,z,.11,floor-.59,d);for(let j=0;j<=ns;j++)box('wood2',xx+s*.15,mid,z-d/2+d*j/ns,.33,floor,.31);for(let j=0;j<ns;j++){const zz=z-d/2+(j+.5)*d/ns;box('wood',xx+s*.10,yy+2.82,zz,.20,2.94,d/ns-.32);box(rng(f,j,id)>.56?'paper':'glass',xx+s*.23,yy+2.82,zz,.12,2.52,d/ns-.57);box('wood2',xx+s*.29,yy+2.82,zz,.15,.12,d/ns-.52);box('wood',xx+s*.29,yy+2.82,zz,.15,2.51,.12);}
for(const y0 of [yy+.31,yy+floor-.33])box('wood',xx+s*.16,y0,z,.33,.30,d);}
if(opt.balcony!==false&&(f>0||opt.lowBalcony)){box('wood',x,yy+.96,front+1.11,w+.55,.31,2.28);rail(x,yy+1.04,front+2.16,w+.42,true);for(let j=0;j<=num;j++){let xx=x-w/2+j*b;line('wood2',[V(xx,yy+.92,front+1.86),V(xx,yy-.34,front+.30)],.16,6)}}
if(f!==n-1&&opt.awnings&&(f%2===0||opt.awnings==='all'))shed(x,yy+floor-.25,front,w+.20,2.25,true);
if(f===n-1||f%2===0){for(const xx of [x-w/2+.78,x+w/2-.78])lantern(xx,yy+floor-.39,front+.72)}
}
if(opt.roof!==false)slope(x,y+h+.14,z,w+.3,d+.21,opt.rise||3.25,opt.hip?'hip':'gable');
if(opt.posts){for(let i=0;i<=num;i++){const xx=x-w/2+b*i;const foot=Math.max(.52,y-(opt.posts||5));box('wood2',xx,(y+foot)/2,front-.48,.38,y-foot,.44);line('wood',[V(xx,y-.20,front-.42),V(xx+.88,y-1.4,front-.42)],.19,6);}}
}
function terrace(x,y,z,w,d,railOn=true){box('concrete',x,y-.45,z,w,.90,d);box('pavement',x,y+.02,z,w+.18,.12,d+.18);if(railOn){const zz=z+d/2+.06;box('edge',x,y+.17,zz,w,.30,.35);box('edge',x,y+1.49,zz,w,.18,.32);for(let i=0;i<=Math.floor(w/1.62);i++){let xx=x-w/2+i*w/Math.floor(w/1.62);box('edge',xx,y+.82,zz,.27,1.39,.30)}}}
function riverGable(x,y,z,w,d,h){
 const hw=w/2,hd=d/2;
 const P=(t,v,s)=>V(x+s*(hw+.6)*t,y+h*(1-t)**1.6+.13*v**4*t,z+v*(hd+.67));
 for(const side of [-1,1]){for(let j=0;j<6;j++){let a=j/6,b=(j+1)/6;for(let i=0;i<12;i++){let u=i/6-1,v=(i+1)/6-1;quad((i+j)%5===0?'tile':'roof',P(a,u,side),P(b,u,side),P(b,v,side),P(a,v,side));}}
 for(let i=0;i<=24;i++){let v=i/12-1;line(i%2===0?'dimGold':'tile2',Array.from({length:7},(_,j)=>add(P(j/6,v,side),V(0,.07,0))),.073,5);}
 for(const q of [-1,1])line('gold',Array.from({length:7},(_,j)=>add(P(j/6,q,side),V(0,.10,0))),.095,6);
 line('gold',[add(P(1,-1,side),V(0,.11,0)),add(P(1,1,side),V(0,.11,0))],.082,6);}
 tri('plaster',V(x-hw,y,z+hd+.45),V(x+hw,y,z+hd+.45),V(x,y+h,z+hd+.45));
 for(const u of [-.64,0,.64])line('wood2',[V(x+u*hw,y,z+hd+.50),V(x+u*hw,y+h*(1-Math.abs(u)),z+hd+.50)],.19,6);
 line('tile2',[V(x,y+h+.15,z-hd-.7),V(x,y+h+.15,z+hd+.7)],.14,6);
}
function nameStroke(cx,y,z,size,ch){
 const S={
 '洪':[[[.04,.2],[.20,.37]],[[.01,.52],[.19,.59]],[[.07,.87],[.26,.99]],[[.34,.77],[.93,.77]],[[.42,.98],[.42,.44]],[[.79,.98],[.79,.44]],[[.28,.44],[1,.44]],[[.51,.35],[.32,.05]],[[.70,.35],[.97,.05]]],
 '崖':[[[.1,.97],[.1,.72],[.88,.72],[.88,.97]],[[.50,1],[.50,.72]],[[.18,.63],[.90,.63]],[[.18,.63],[.18,.22],[.03,.04]],[[.30,.44],[.84,.44]],[[.56,.57],[.56,.32]],[[.28,.31],[.92,.31]],[[.34,.17],[.86,.17]],[[.58,.29],[.58,.03]],[[.23,.03],[.94,.03]]],
 '洞':[[[.03,.22],[.18,.38]],[[.02,.54],[.17,.63]],[[.07,.88],[.24,.99]],[[.31,.02],[.31,.90],[.94,.90],[.94,.08],[.76,.08]],[[.41,.69],[.83,.69]],[[.47,.52],[.77,.52],[.77,.22],[.47,.22],[.47,.52]]]
 };for(const pts of S[ch])line('gold',pts.map(([x,yy])=>V(cx+(x-.5)*size,y+yy*size,z)),size*.041,6);
}
function plaque(x,y,z,w,h){box('wood',x,y+h/2,z,w+.34,h+.35,.20);box('sign',x,y+h/2,z+.15,w,h,.13);for(const s of [-1,1]){box('gold',x+s*w/2,y+h/2,z+.26,.08,h,.075);box('gold',x,y+(s===1?h:0),z+.26,w,.08,.075)}}
// Exposed road, cliff face and strata. Building scene is the core (not whole 600 m).
part('01_Riverfront_Plinth_Stratified_Cliff_and_Cangbai_Road');
box('concrete',0,-.80,3,192,1.60,67);box('pavement',0,.12,27.2,190,.22,8.3);box('edge',0,.29,31.15,190,.30,.4);
for(let i=0;i<31;i++){let x=-93+i*6.2;box('edge',x,.82,31.2,.25,1.05,.29);}
box('metal',0,1.20,31.2,189,.12,.15);
const nx=44,H=[3,12,24,36,48,58];let prev;
for(let j=0;j<H.length;j++){let pp=[];for(let i=0;i<=nx;i++){
 const x=-92+i*184/nx,base=mix(15,-22,j/5),zz=base+1.8*sin(i*.71)+3.1*(rng(i,j)-.5)+(j<3?0:-3.2*sin(x/17));pp.push(V(x,H[j]+(j===0?0:(rng(i,j,2)-.5)*2.7),zz));
}
if(prev)for(let i=0;i<nx;i++){const r=rng(i,j,9),m=r>.8?'rock3':r<.19?'rockDark':r<.48?'rock2':'rock';quad(m,prev[i],prev[i+1],pp[i+1],pp[i]);}
prev=pp;
}
const plateau=prev.map(p=>V(p[0],58.2,p[2]));for(let i=0;i<nx;i++){quad('rock2',plateau[i],plateau[i+1],V(plateau[i+1][0],58.2,-34),V(plateau[i][0],58.2,-34));for(let k=0;k<10;k++){let x0=plateau[i][0],x1=plateau[i+1][0],y0=k*5.82,y1=(k+1)*5.82;let a=rng(i,k,33),zz=-34-(k===0||k===9?0:a*.47);quad(a>.8?'rock3':a<.24?'rockDark':a<.54?'rock2':'rock',V(x0,y0,zz),V(x1,y0,zz),V(x1,y1,zz),V(x0,y1,zz));}}
for(const side of [-1,1]){quad('rock',V(side*92,0,15),V(side*92,58,-22),V(side*92,58.2,-34),V(side*92,0,-34));}
terrace(0,58.25,-27,182,13);
for(let i=0;i<12;i++) {let x=-88+i*15;for(let j=0;j<4;j++){let xx=x+3*rng(i,j);let yy=4+j*2.75+rng(i,j,9);ellipsoid(j%2?'leaf':'leaf2',xx,yy,17-j*1.3,1.6+rng(i,j),1.2,1.7,12,8);}}
part('02_Low_Riverside_Continuous_Stilt_Facade');
const front=[[-75,6.2,18.2,21.5,12.8,4],[-52,6.2,19.5,23.0,12.0,5],[-28.2,6.2,17.3,24.0,12.1,4],[-4,6.2,20.4,23.6,11.6,5],[20.1,6.2,18.2,24.3,12.3,4],[44.4,6.2,19.1,23.9,12.25,5],[68.6,6.2,17.7,23.8,12.8,4]];
terrace(-1,6.2,18.0,170,15.1,false);
for(let i=0;i<front.length;i++){const [x,y,z,w,d,n]=front[i];timber(x,y,z,w,d,n,i*45,{posts:4.65,awnings:'all',hip:i%3===0,rise:3.2+(i%3)*.38});}
for(const x of [-72,-49,-24,0,24,48,72]){box('concrete',x,2.57,18.1,19.5,4.72,14.5);for(let i=0;i<4;i++){const xx=x-6.8+i*4.5;box('dark',xx,2.74,25.54,3.4,3.80,.23);box('wood3',xx,2.75,25.75,.13,3.80,.15);}}
part('02B_River_Facing_Gabled_Outbuildings_and_Street_Entrances');
for(const [x,y,z,w,d,n,h] of [[-61,6.2,25.7,8.1,5.1,2,2.8],[-16,6.2,25.5,9.4,5.4,3,3.15],[9,16.6,25.5,8.5,5.3,2,2.8],[36,6.2,25.5,9.1,5.5,3,3.1],[72,6.2,25.9,8.7,5.4,2,2.95]]){timber(x,y,z,w,d,n,180+x,{roof:false,balcony:true,awnings:false});riverGable(x,y+n*floor+.08,z,w,d,h);}
for(const x of [-75,-52,-28,-4,20,44,68]){shed(x,4.1,25.5,7.8,2.4,true);box('wood3',x,2.02,26.4,5.7,.22,.23);}
part('03_Mid_Mountain_30m_Street_and_Stacked_Courtyard_Houses');
terrace(-4.8,28.0,4.7,153,15.0,true);
for(const [x,y,z,w,d,n,id] of [[-71,28,3.1,20,15,3,301],[-47,32.2,1.9,26,16.2,3,319],[-20.8,28,-.3,22,14.6,4,333],[3.4,32.2,2.7,24.2,16.4,3,351],[28.5,28.0,1.3,25,15.0,4,369],[55.6,32.2,1.5,26.4,16.1,3,388],[77.0,28.0,3.2,14.3,13.0,3,407]])timber(x,y,z,w,d,n,id,{posts:5.2,awnings:true,hip:id%2===1,rise:3.8});
for(const [x,y,z,w] of [[-44,32.2,8.9,17],[-5,42.6,9.5,17],[44,32.2,9.8,19]]){terrace(x,y,z,w,7.4,true);shed(x,y+4.0,z-1.5,w,5.1);}
part('04_Upper_47m_Street_City_Balcony_and_Tall_East_Pavilion');
terrace(0,47.0,-13.5,168,16.4);
const upper=[[-67,47,-11,21,13.4,2,501],[-40,48.0,-12.0,26,13.4,2,516],[-12,47,-11.5,25,13.8,2,532],[15.8,50.7,-12.6,27.2,13.8,2,549],[44.0,47.0,-11,26.3,13.8,3,564],[72,47,-12.5,22,13.4,3,580]];
for(const [x,y,z,w,d,n,id] of upper)timber(x,y,z,w,d,n,id,{posts:5.3,awnings:true,hip:true,rise:4.0});
terrace(44,63.2,-12.7,26.8,18.2,true);timber(44,63.25,-12.4,20.8,15.0,2,634,{awnings:true,hip:true,rise:4.42,lowBalcony:true});
const top=63.25+10.4+4.42+.14+.87; // ≈79 m datum
// Tall companion vertical stair-and-sign tower, modern structure in traditional dress.
timber(61.2,51.2,-11.7,8.4,9.0,4,692,{awnings:false,hip:true,rise:3.5,balcony:false});

// Building name only, no commercial brand logo: original stroke geometry.
plaque(44,67.3,-2.45,12.6,2.8);for(let i=0;i<3;i++)nameStroke(44-3.5+i*3.5,67.56,-2.12,2.24,['洪','崖','洞'][i]);
plaque(61.2,57.8,-6.80,4.1,12.7);for(let i=0;i<3;i++)nameStroke(61.2,67.0-i*4.1,-6.47,2.35,['洪','崖','洞'][i]);
for(const [x,y,w,z] of [[-52,23,5.2,25.45],[-4,27.5,5,24.95],[44,23,5.2,24.8],[68.5,15.7,5.6,25.2]])plaque(x,y,z,w,2.1);
part('05_Stone_Stairs_Open_Balconies_and_Landscape');
function stairs(x,y,z,w,steps,rise,run){for(let i=0;i<steps;i++){const yy=y+rise*i;box(i%3===0?'edge':'concrete',x,yy-rise/2,z-run*i,w,rise,run+.05);const xx=x-w/2-.12;box('edge',xx,yy+.57,z-run*i,.36,1.22,.38);box('edge',x+w/2+.11,yy+.57,z-run*i,.36,1.22,.38);}for(const s of [-1,1])line('edge',[V(x+s*(w/2+.13),y+1.2,z),V(x+s*(w/2+.13),y+rise*(steps-1)+1.2,z-run*(steps-1))],.12,6);}
stairs(-86,1.1,25,3.6,19,.275,.43);stairs(85.5,1.1,25,3.7,19,.275,.43);stairs(-83,27.9,10.0,3.5,19,.275,.30);stairs(85.1,28.0,9.2,3.5,19,.275,.34);
for(const side of [-1,1])for(let i=0;i<24;i++){const x=side*(79+13*rng(i,side)),y=7+45*rng(i,side,8),z=17-(y/58)*31+2*rng(i,side,2);ellipsoid(i%3===0?'leaf2':i%2?'leaf':'leaf3',x,y,z,1.9+1.3*rng(i,side,4),1.7+1.6*rng(i,side,5),1.9,14,9);}
G.finish();return {root};
}

