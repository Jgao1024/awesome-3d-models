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
 * Sassoon House / Peace Hotel North Building, completed 1929; exterior c.2020–2025.
 * 77 m steel/granite Art Deco building, A-like courtyard plan, copper pyramid cap.
 * Original procedural architectural geometry, no logos/door crests or commercial texture.
 */
const PAL={stone:['Warm gray-gold granite',0xb0a38c,.83],stone1:['Beige gray granite panel',0xb7a993,.82],stone2:['Mute weathered stone',0xa79a86,.86],stone3:['Pale carved granite',0xc7b9a2,.78],joint:['Fine recessed joints',0x8b8274,.94],dark:['Recessed stone lintels',0x786f62,.82],glass:['Deep blue-green glass',0x263e47,.24,.28],glass2:['Reflected exterior glass',0x405861,.28,.26],glass3:['Shade windows',0x1c2d35,.24,.21],frame:['Dark bronze window frames',0x554f3d,.48,.47],copper:['Patinated dark green copper',0x315f56,.59,.34],copper2:['Standing-seam verdigris',0x35675d,.57,.28],copper3:['Dark oxidized copper',0x2a534c,.64,.27],copperEdge:['Weathered bronze roof flashings',0x7f6348,.61,.35],roof:['Flat terrace dark paving',0x938e7f,.88],tile:['West pale face brick',0xac9c88,.87],awn:['Deep jade fabric awning',0x27493f,.91],gold:['Understated bronze grille',0x997d4c,.48,.56],plant:['Dark roof planting',0x526849,.96],plant2:['Olive boxwood',0x697956,.93],pave:['Bund gray paving',0x8d918e,.90],pave2:['Pale paving joints',0xbab9ae,.90]};
export function createModel(){
const G=maker('PeaceHotelNorthSassoonHouse',.078,PAL),{root,part,quad,tri,strip,disk,fan,box,prism,loft,rod,line,ellipsoid}=G;
root.userData={name:'Peace Hotel North Building / Sassoon House',height_m:77,roofReference_m:19,completion:1929,streetAppearance:'post-2010 / 2020–2025 photograph study',planApprox:'A-like wedge courtyard'};
const outer=[[-17.5,49],[17.5,49],[25.6,35],[36.5,-51],[-36.5,-51],[-25.6,35]],court=[[-14.8,13],[14.8,13],[20.1,-33],[-20.1,-33]];
function ringAt(poly,y){return poly.map(([x,z])=>V(x,y,z));}
function planeRoof(poly,hole,y,mat='roof'){
 const a=poly.map(p=>new T.Vector2(p[0],p[1])),b=hole.map(p=>new T.Vector2(p[0],p[1])),i=T.ShapeUtils.triangulateShape(a,[b]).flat();G.geo(mat,ringAt(poly,y).concat(ringAt(hole,y)),i);
}
function stripPoly(poly,y0,y1,mat){strip(mat,ringAt(poly,y0),ringAt(poly,y1));}
function F(A,B,u,y,d=0){const d0=unit(V(B[0]-A[0],0,B[1]-A[1]));return add(lerp(V(A[0],y,A[1]),V(B[0],y,B[1]),u),V(-d0[2]*d,0,d0[0]*d));}
function len(A,B){return Math.hypot(B[0]-A[0],B[1]-A[1]);}
function patch(m,A,B,u0,u1,y0,y1,d=.03){quad(m,F(A,B,u0,y0,d),F(A,B,u1,y0,d),F(A,B,u1,y1,d),F(A,B,u0,y1,d));}
function bands(A,B,ys){for(const [y,h,ext,m='stone3'] of ys){const q=(u,v,d)=>F(A,B,u,v,d);quad(m,q(0,y-h/2,.04),q(1,y-h/2,.04),q(1,y-h/2,ext),q(0,y-h/2,ext));quad(m,q(0,y-h/2,ext),q(1,y-h/2,ext),q(1,y+h/2,ext),q(0,y+h/2,ext));quad(m,q(0,y+h/2,ext),q(1,y+h/2,ext),q(1,y+h/2,.04),q(0,y+h/2,.04));}}
function stoneFace(A,B,y0,y1,seed,mat='stone',off=.025){
 const w=len(A,B),cols=Math.ceil(w/1.32),rows=Math.ceil((y1-y0)/.71);for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){
  const u0=k/cols+.012/cols,u1=(k+1)/cols-.012/cols,v0=mix(y0,y1,j/rows)+.012,v1=mix(y0,y1,(j+1)/rows)-.012,r=rng(k,j,seed);patch(mat==='tile'?'tile':r<.15?'stone2':r>.83?'stone1':'stone',A,B,u0,u1,v0,v1,off);
 }
}
function pane(A,B,uc,y,w,h,seed,group=1){
 const L=len(A,B),ll=w/(2*L),u0=uc-ll,u1=uc+ll;
 patch('dark',A,B,u0-.08/L,u1+.08/L,y-.075,y+h+.075,.10);
 patch(seed%8<2?'glass2':seed%11<2?'glass3':'glass',A,B,u0,u1,y,y+h,.115);
 for(const t of [u0,u1,uc]){const dw=(t===uc?.038:.083)/L;patch('frame',A,B,t-dw,t+dw,y-.08,y+h+.08,.145);}
 for(const yy of [y,y+h*.53,y+h])patch('frame',A,B,u0,u1,yy-.042,yy+.042,.145);
 if(group===2)for(const t of [uc-ll/2,uc+ll/2])patch('frame',A,B,t-.034/L,t+.034/L,y,y+h,.145);
 // actual shallow projecting granite sill and lintel.
 const p=(u,h,o)=>F(A,B,u,h,o);quad('stone3',p(u0-.12/L,y-.12,.085),p(u1+.12/L,y-.12,.085),p(u1+.12/L,y-.12,.30),p(u0-.12/L,y-.12,.30));patch('stone2',A,B,u0-.12/L,u1+.12/L,y+h+.04,y+h+.16,.16);
}
function archDoor(A,B,uc,y,w,H,isDoor=true){
 const L=len(A,B),r=w/2,sy=H-r,P=(u,v,d)=>F(A,B,uc+u/L,y+v,d);
 const pts=[P(-r,0,.12),P(r,0,.12),...seq(0,PI,20).map(t=>P(r*cos(t),sy+r*sin(t),.12))];fan('glass3',pts);
 for(let k=0;k<18;k++){const t=PI*k/18,q=PI*(k+1)/18,rr=r+.41;quad('stone3',P(r*cos(t),sy+r*sin(t),.19),P(r*cos(q),sy+r*sin(q),.19),P(rr*cos(q),sy+rr*sin(q),.23),P(rr*cos(t),sy+rr*sin(t),.23));}
 for(const ss of [-1,1])quad('stone3',P(ss*r,0,.19),P(ss*(r+.40),0,.19),P(ss*(r+.40),sy,.19),P(ss*r,sy,.19));
 for(let j=-2;j<=2;j++)line('frame',[P(j*r*.33,.08,.16),P(j*r*.33,sy+r*Math.sqrt(1-(j*.33)**2)-.10,.16)],.045,5);
 for(const h of [2.1,sy])line('frame',[P(-r+.07,h,.16),P(r-.07,h,.16)],.055,6);
 if(isDoor){for(const ss of [-1,1])line('gold',[P(ss*.18,.15,.23),P(ss*.18,2.50,.23)],.074,6);}
}
function artDecoPilaster(A,B,u,y0,y1,w=1.0,ext=.24){
 const L=len(A,B),P=(k,y,d)=>F(A,B,u+k/L,y,d);const a=P(-w/2,y0,.04),b=P(w/2,y0,.04),c=P(w/2,y1,.04),d=P(-w/2,y1,.04);
 quad('stone2',a,P(-w/2,y0,ext),P(-w/2,y1,ext),d);quad('stone3',P(-w/2,y0,ext),P(w/2,y0,ext),P(w/2,y1,ext),P(-w/2,y1,ext));quad('stone2',P(w/2,y0,ext),b,c,P(w/2,y1,ext));
 for(let k=-1;k<=1;k++)line('stone2',[P(k*w*.23,y0+.28,ext+.015),P(k*w*.23,y1-.18,ext+.015)],.043,5);
}
function facade(A,B,type,seed){
 const L=len(A,B);patch('joint',A,B,0,1,.1,44.7,.0);stoneFace(A,B,0,44.7,seed,type==='rear'?'tile':'stone');
 bands(A,B,[[.65,.53,.19,'stone2'],[8.5,.33,.53,'stone3'],[9.0,.20,.63,'stone3'],[42.5,.27,.22,'stone3'],[44.55,.42,.61,'stone3'],[44.95,.20,.38,'stone3']]);
 if(type==='front'){
   for(const u of [.19,.50,.81])archDoor(A,B,u,.5,5.3,7.46);
   for(let floor=0;floor<8;floor++)for(const u of [.17,.50,.83])for(const sub of [-1,0,1])pane(A,B,u+sub*.052,10.32+floor*4.08,1.43,2.35,seed+floor*11+sub,1);
   for(const u of [.035,.325,.675,.965])artDecoPilaster(A,B,u,9.12,43.77,1.14,.43);
 }else if(type==='chamfer'){
   pane(A,B,.5,1.1,L*.50,5.55,8,2);for(let floor=0;floor<8;floor++)for(const u of [.34,.66])pane(A,B,u,10.32+floor*4.08,1.52,2.35,seed+floor,1);
   artDecoPilaster(A,B,.055,8.95,43.98,.68,.32);artDecoPilaster(A,B,.945,8.95,43.98,.68,.32);
 }else {
   const n=Math.max(9,Math.round(L/3.02));for(let j=0;j<n;j++){let u=(j+.5)/n;pane(A,B,u,1.0,Math.min(2.56,L/n-.48),6.40,seed+j,2);
    for(let floor=0;floor<8;floor++)pane(A,B,u,10.32+floor*4.08,1.18,2.35,seed+j*13+floor,1);}
   for(const u of [0,.30,.66,1])artDecoPilaster(A,B,u,8.95,44.83,.93,.34);
   if(type==='side'){
    for(const u of [.03,.42,.86]){for(const t of [-.052,0,.052])artDecoPilaster(A,B,u+t,9.38,45.12,.29,.25);}
   }
 }
 // Rhythmic Art Deco dentils and small carved geometric panels below cornice.
 const n=Math.ceil(L/.84);for(let i=0;i<n;i++){const u=(i+.5)/n,w=.22/L;patch(i%3===0?'stone2':'stone3',A,B,u-w,u+w,43.87,44.44,.38);}
}
part('01_Building_Plinth_and_Bund_Pavement');
const platform=outer.map(([x,z])=>[x*1.05,z*1.045]);prism('pave',platform,-.3,0);for(let i=0;i<outer.length;i++){const A=platform[i],B=platform[(i+1)%platform.length];bands(A,B,[[.04,.22,.16,'pave2']]);}
part('02_Granite_Facades_and_Real_Art_Deco_Window_Rhythm');
stripPoly(outer,0,45.15,'joint');stripPoly(court.slice().reverse(),0,45.15,'tile');planeRoof(outer,court,45.15);
for(let i=0;i<outer.length;i++)facade(outer[i],outer[(i+1)%outer.length],i===0?'front':i===1||i===5?'chamfer':i===3?'rear':'side',i+1);
 // Interior courtyard remains open, not a solid filled skyscraper.
for(let i=0;i<court.length;i++){const A=court[(i+1)%court.length],B=court[i],L=len(A,B),n=Math.floor(L/3.4);for(let floor=0;floor<8;floor++)for(let j=0;j<n;j++)pane(A,B,(j+.5)/n,10.32+floor*4.08,1.25,2.2,seed(j,floor,i));bands(A,B,[[44.8,.22,.29,'stone3']]);}
 function seed(j,f,i){return 13*j+23*f+19*i;}
 // Side entrance group: three actual projecting restored awnings along Nanjing Road.
 for(const side of [-1,1]){
 const A=side>0?outer[2]:outer[5],B=side>0?outer[3]:outer[4];const d=unit(V(B[0]-A[0],0,B[1]-A[1])),n=V(-d[2],0,d[0]),L=len(A,B);
 for(let i=0;i<3;i++){let u=.18+i*.12;const p=F(A,B,u,5.75,.18),e1=add(p,mul(d,-2.03)),e2=add(p,mul(d,2.03)),p1=add(add(e1,mul(n,3.0)),V(0,-.84,0)),p2=add(add(e2,mul(n,3.0)),V(0,-.84,0));quad('awn',e1,e2,p2,p1);line('gold',[p1,p2],.052,6);for(const q of [p1,p2])rod('frame',q,add(q,V(0,-.67,0)),.05,.045,6);line('frame',[p1,e1],.055,5);line('frame',[p2,e2],.055,5);}
 }
part('03_Stepped_Upper_Floors_and_Riverfront_Tower');
const step1=[[-17.2,48.8],[17.2,48.8],[23.4,36.8],[23.4,21.5],[-23.4,21.5],[-23.4,36.8]];
prism('stone',step1,45.1,50.15,'roof');
for(let i=0;i<step1.length;i++){const A=step1[i],B=step1[(i+1)%step1.length],n=Math.max(2,Math.ceil(len(A,B)/3.3));for(let k=0;k<n;k++)pane(A,B,(k+.5)/n,46.0,1.48,2.52,k+i,1);bands(A,B,[[45.2,.34,.29,'stone3'],[49.92,.35,.54,'stone3']]);}
const base2=[[-14.45,46.6],[14.45,46.6],[14.45,26.1],[-14.45,26.1]];
prism('stone',base2,50.1,54.3,'roof');
const Fa=base2[0],Fb=base2[1];archDoor(Fa,Fb,.50,50.14,4.94,5.60,false);
for(const ss of [-1,1])for(const q of [.11,.18,.25])pane(Fa,Fb,ss<0?q:1-q,51.03,1.46,2.45,7,1);
for(const k of [0,1,2,3]){const A=base2[k],B=base2[(k+1)%4];bands(A,B,[[53.96,.39,.63,'stone3'],[54.36,.23,.51,'stone3']]);if(k!==0)for(let i=0;i<6;i++)pane(A,B,(i+.5)/6,50.75,1.25,2.33,i,1);}
const roofBase=[[-11.1,44.6],[11.1,44.6],[11.1,22.4],[-11.1,22.4]];
prism('stone1',roofBase,54.12,58.0,'roof');
for(let k=0;k<4;k++){const A=roofBase[k],B=roofBase[(k+1)%4];for(let j=0;j<5;j++)pane(A,B,(j+.5)/5,54.72,1.35,1.82,j,1);bands(A,B,[[57.31,.22,.52,'stone3'],[57.72,.31,.77,'stone3']]);
 const L=len(A,B);for(let j=0;j<5;j++){const u=(j+.5)/5,p=F(A,B,u,57.6,.42);const rr=V(p[0],p[1]+.63,p[2]);rod('stone3',p,rr,.32,.13,8);}
}
 // Relief panel at the center below copper roof, simplified geometric ornament instead of crest.
const P=(x,y,d)=>V(x,y,44.73+d);
for(const ss of [-1,1]){const q=seq(0,PI,14).map(a=>P(ss*(2.15+1.2*cos(a)),56.88+.74*sin(a),.29));line('stone3',q,.105,6);}
const panel=[P(-.85,56.45,.25),P(.85,56.45,.25),P(1.1,57.33,.25),P(.6,58.03,.25),P(-.6,58.03,.25),P(-1.1,57.33,.25)];disk('stone3',panel);
 // Terrace parapets, small geometric rail panels and roof-mounted equipment.
 for(let i=0;i<outer.length;i++){const A=outer[i],B=outer[(i+1)%outer.length],L=len(A,B);for(const y of [45.44,46.36])bands(A,B,[[y,.17,.23,'stone3']]);
  let n=Math.max(2,Math.round(L/1.1));for(let j=0;j<n;j++){const p=F(A,B,(j+.5)/n,45.43,.14);rod('stone2',p,add(p,V(0,.84,0)),.10,.09,6);}
 }
for(const ss of [-1,1]){
 for(const z of [29,17,-16,-30]){const x=ss*(25.1+(20-z)*.08);box('stone2',x,45.48,z,4.1,.66,2.72);for(const j of [-1,0,1])ellipsoid(j%2?'plant':'plant2',x+j*1.08,46.02,z,.66,.72,.76,12,10);}
 box('tile',ss*23,-.0+46.65,-41.9,9.3,3.0,7.0);box('roof',ss*23,48.2,-41.9,9.7,.22,7.3);
 for(let j=0;j<5;j++)box('glass3',ss*23+(j-2)*1.32,47.0,-45.43,1.05,1.07,.08);
}
part('04_Standing_Seam_Green_Copper_Pyramidal_Roof');
const zc=33.50,low=58.0,high=73.25,W=11.1,w=2.24;const C=(u,y,v)=>V(u,y,zc+v);
const corners=(h,R)=>[C(-R,h,-R),C(R,h,-R),C(R,h,R),C(-R,h,R)];
const B=corners(low,W),U=corners(high,w);
strip('copper',B,U);disk('copper3',U);
 // Individual standing seams and subtly variable copper strips.
 for(let k=0;k<4;k++){let j=(k+1)%4;const a=B[k],b=B[j],c=U[j],d=U[k],n=unit(cross(sub(b,a),sub(d,a))),off=mul(n,-.032);
  const p=(u,v)=>add(lerp(lerp(a,b,u),lerp(d,c,u),v),off);
  const cols=35;for(let i=0;i<cols;i++){const u0=i/cols+.008/cols,u1=(i+1)/cols-.008/cols;quad(i%8===1?'copper2':i%7===1?'copper3':'copper',p(u0,.01),p(u1,.01),p(u1,.985),p(u0,.985));line('copper3',[p(u0,.014),p(u0,.982)],.027,5);}
  line('copperEdge',[a,d],.115,8);line('copperEdge',[a,b],.14,7);
}
box('copperEdge',0,73.29,zc,4.6,.45,4.6);box('stone2',0,74.34,zc,3.1,1.85,3.1);
for(const a of [0,PI/2,PI,PI*1.5]){const A=[-1.55*cos(a)+1.57*sin(a),zc+1.55*sin(a)+1.57*cos(a)],B=[1.55*cos(a)+1.57*sin(a),zc-1.55*sin(a)+1.57*cos(a)];pane(A,B,.5,73.56,1.04,1.62,7,1);}
const P2=[[-1.98,zc-1.98],[1.98,zc-1.98],[1.98,zc+1.98],[-1.98,zc+1.98]];prism('copper',P2,75.20,75.5);strip('copper',corners(75.5,1.96),corners(76.76,.83));disk('copper',corners(76.76,.83));box('copperEdge',0,76.88,zc,1.75,.23,1.75);
G.finish();return {root,animations:[]};}

