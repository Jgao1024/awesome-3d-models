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
 function geo(m,pts,ind){pts=pts.map(p=>p.map(v=>Math.fround(Math.round(v*100000)/100000)));let b=buckets.get(m);if(!b)buckets.set(m,b={p:[],i:[]});let o=b.p.length/3;for(const p of pts)b.p.push(...p);for(let i=0;i<ind.length;i+=3){const a=pts[ind[i]],b0=pts[ind[i+1]],c=pts[ind[i+2]];const n=cross(sub(b0,a),sub(c,a));if(n[0]*n[0]+n[1]*n[1]+n[2]*n[2]<1e-13)continue;b.i.push(o+ind[i],o+ind[i+1],o+ind[i+2]);}}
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
 * Flavian Amphitheatre (Colosseum), Rome; interpretation of extant 2021–2025 ruin.
 * Original ellipse, 33 surviving north outer bays, architectural orders, true arches,
 * modern buttresses, exposed radial vaults and hypogeum. See RESEARCH.md.
 */
const PAL={
 pale:['Weathered travertine',0xb3a18b,.92],pale2:['Light fossil limestone',0xbeb09c,.88],pale3:['Ochre travertine patches',0xac9a84,.95],pale4:['Grayed porous stone',0xada18e,.93],mortar:['Recessed masonry joints',0x948575,.98],
 brick:['Muted Roman brick and tuff',0x95765b,.94],brick2:['Weathered warm brown brick',0xa28268,.92],brick3:['Dark brick and rubble',0x806953,.97],brick4:['Ochre brick weathered joint',0xa78e73,.94],
 interior:['Aged inside vault',0x9b8870,.98],rubble:['Irregular pale broken masonry',0xb3a18a,.96],rubble2:['Dark erosion faces',0x8f7c69,.98],cap:['Modern lightly weathered coping',0xc4b5a0,.88],
 dark:['Deep sheltered clamp holes',0x655b50,.99],earth:['Excavated dry earth',0x9c836a,.98],sand:['Drained excavation soil',0xb5a188,.95],pave:['Travertine approach paving',0xb3a99a,.89],
 wood:['Weathered modern arena timber',0x9c8c79,.84],wood2:['Modern arena board variation',0xafa18d,.85],metal:['Dark modern safety rails',0x4d4f50,.52,.4]
};
export function createModel(){
const G=maker('Colosseum_2021_2025',.032,PAL),{root,part,geo,tri,quad,disk,fan,strip,box,prism,ring,loft,rod,line}=G;
root.userData={subject:'Archaeological ruin exterior circa 2021–2025',outerLength_m:189,outerWidth_m:156,originalHeight_m:48,originalBayCount:80,survivingOuterBays:33,arenaApprox_m:[87,55]};
const E=(a,b,t,y)=>V(a*cos(t),y,b*sin(t)),N=(a,b,t)=>unit(V(cos(t)/a,0,sin(t)/b));
function ellipseBand(mat,a,b,a2,b2,y0,y1,t0=0,t1=TAU,n=120,cap=true){
 const ts=seq(t0,t1,n),A=ts.map(t=>E(a,b,t,y0)),B=ts.map(t=>E(a,b,t,y1)),C=ts.map(t=>E(a2,b2,t,y0)),D=ts.map(t=>E(a2,b2,t,y1));
 strip(mat,A,B,false,false);strip(mat,D,C,false,false);for(let i=1;i<=n;i++){quad(mat,B[i-1],B[i],D[i],D[i-1]);if(cap)quad(mat,A[i],A[i-1],C[i-1],C[i]);}quad(mat,A[0],B[0],D[0],C[0]);quad(mat,A[n],C[n],D[n],B[n]);
}
const ang=j=>TAU*j/80;
const outerA=94.50,outerB=78.0,ST=4,EN=37;
function colmat(j,k){const f=rng(j,k,7);return f<.14?'pale3':f>.84?'pale2':f>.73?'pale4':'pale';}
function brickmat(j,k){const f=rng(j,k,3);return f<.15?'brick3':f>.86?'brick4':f>.69?'brick2':'brick';}
function stonepatch(a,b,t0,t1,y0,y1,matfun,offset=.07,seed=0){
  const arcl=Math.max(1,Math.hypot(...sub(E(a,b,t1,0),E(a,b,t0,0)))),rows=Math.max(1,Math.ceil((y1-y0)/.62));
  for(let j=0;j<rows;j++){let v0=mix(y0,y1,j/rows)+.016,v1=mix(y0,y1,(j+1)/rows)-.018;if(v1-v0<.025)continue;
    let n=Math.max(1,Math.ceil(arcl/1.37));for(let i=0;i<n;i++){const u0=(i+.012)/n,u1=(i+1-.012)/n;let t=mix(t0,t1,u0),q=mix(t0,t1,u1);quad(matfun(i+seed,j),E(a+offset,b+offset,t,v0),E(a+offset,b+offset,q,v0),E(a+offset,b+offset,q,v1),E(a+offset,b+offset,t,v1));}
  }
}
function archBay({a,b,t0,t1,y0,y1,depth=3.2,stone=true,seed=0,ratio=.64,spring=.54,partial=false}){
 const w=t1-t0,r=ratio/2,lo=.5-r,hi=.5+r,H=y1-y0,span=Math.hypot(...sub(E(a,b,t1,0),E(a,b,t0,0))),rr=span*r,sy=H*spring,rise=Math.min(rr,H-sy-.72);
 const F=(u,h,d=0)=>E(a-d,b-d,t0+w*u,y0+h),p=(d,t)=>F(.5+r*cos(t),sy+rise*sin(t),d);
 const st=stone?'pale':'brick',sh=stone?'interior':'brick3',mfun=stone?colmat:brickmat;
 for(const d of [0,depth]){
   for(const [u0,u1] of [[0,lo],[hi,1]])quad(st,F(u0,0,d),F(u1,0,d),F(u1,H,d),F(u0,H,d));
   const n=18;for(let i=0;i<n;i++){const t=PI*i/n,t1=PI*(i+1)/n,A=p(d,t),B=p(d,t1);quad(mfun(seed,i),A,B,F(.5+r*cos(t1),H,d),F(.5+r*cos(t),H,d));}
 }
 // Arch barrel and true opening jambs (no fake texture or black rectangle).
 quad(sh,F(lo,0,0),F(lo,sy,0),F(lo,sy,depth),F(lo,0,depth));quad(sh,F(hi,0,depth),F(hi,sy,depth),F(hi,sy,0),F(hi,0,0));
 const n=18;for(let i=0;i<n;i++){const t=PI*i/n,q=PI*(i+1)/n;quad(sh,p(0,t),p(0,q),p(depth,q),p(depth,t));}
 quad(st,F(0,H,0),F(1,H,0),F(1,H,depth),F(0,H,depth));
 for(const side of [0,1])quad(sh,F(side,0,0),F(side,0,depth),F(side,H,depth),F(side,H,0));
 // Recess lines and voussoirs. Distinct actual voussoir band, separated wedge seams.
 for(let i=0;i<18;i++){const t=PI*i/18+.012,q=PI*(i+1)/18-.012;const R=r+(stone?.068:.047),out=(t,d)=>F(.5+R*cos(t),sy+(rise+span*(R-r))*sin(t),d);
   quad(mfun(seed,i+11),add(p(-.075,t),V(0,0,0)),p(-.075,q),out(q,-.08),out(t,-.08));
 }
 for(const [s0,s1] of [[0,lo-.007],[hi+.007,1]])stonepatch(a,b,t0+w*s0,t0+w*s1,y0+.07,y1-.04,mfun,.047,seed);
 if(stone&&seed%5!==0){const t=t0+w*(seed%2?lo*.50:hi+(1-hi)*.55);for(const hh of [H*.18,H*.82]){if(rng(seed,hh)<.47)continue;const p=E(a+.058,b+.058,t,y0+hh),e=unit(V(-a*sin(t),0,b*cos(t)));const u=.046+ rng(seed,12)*.03,d=.055;quad('dark',add(p,mul(e,-u)),add(p,mul(e,u)),add(add(p,mul(e,u)),V(0,d,0)),add(add(p,mul(e,-u)),V(0,d,0)));}}
 return {sy,rise};
}
function halfCol(a,b,t,y0,h,order,r=.66){
 const p=E(a,b,t,0),out=N(a,b,t),e=V(-out[2],0,out[0]),P=add(p,mul(out,.03));
 const local=(y,r,t)=>add(add(P,V(0,y,0)),add(mul(e,r*cos(t)),mul(out,r*sin(t))));
 const profile=[[y0,r*1.24],[y0+.24,r*1.24],[y0+.37,r*.91],[y0+.52,r*.80],[y0+h-.78,r*.70],[y0+h-.61,r*.83],[y0+h-.42,r*1.17],[y0+h-.15,r*1.20],[y0+h,r*1.17]];
 for(let j=1;j<profile.length;j++){const [y,r1]=profile[j-1],[yy,r2]=profile[j];const t=seq(0,PI,12);strip(j===1||j>=6?'pale2':'pale',t.map(v=>local(y,r1,v)),t.map(v=>local(yy,r2,v)),true,false);}
 // Upper classical orders simplified by shape, not pretending exact carving.
 if(order===1){for(const ss of [-1,1]){const cen=add(add(P,mul(e,ss*r*.83)),add(mul(out,.49),V(0,y0+h-.47,0)));const spiral=seq(0,TAU*1.45,18).map(t=>add(cen,add(mul(e,r*.37*(1-t/(TAU*1.7))*cos(t)),V(0,r*.37*(1-t/(TAU*1.7))*sin(t),0))));line('pale2',spiral,.065,6);}}
 if(order===2)for(let k=0;k<7;k++){let t=PI*k/6;rod('pale2',local(y0+h-.92,r*.78,t),local(y0+h-.31,r*1.05,t),.10,.06,5);}
}
function cornice(a,b,y,t0,t1,style='pale2'){const n=Math.max(12,Math.ceil((t1-t0)/TAU*160));for(const [yy,hh,extra] of [[y-.37,.29,.22],[y-.07,.15,.43],[y+.12,.21,.32]])ellipseBand(style,a+extra,b+extra,a-1.35,b-1.35,yy-hh/2,yy+hh/2,t0,t1,n);}
function attic(a,b,j,y0,y1,stone=true){
 const t0=ang(j),t1=ang(j+1),p=(u,v,d=0)=>E(a-d,b-d,mix(t0,t1,u),mix(y0,y1,v));
 const st=stone?'pale':'brick',sh=stone?'interior':'brick3';
 const holes=(j%2===1),rects=holes?[[0,.36,0,1],[.64,1,0,1],[.36,.64,0,.38],[.36,.64,.79,1]]:[[0,1,0,1]];
 for(const d of [0,2.5])for(const [x0,x1,y0,y1] of rects)quad(st,p(x0,y0,d),p(x1,y0,d),p(x1,y1,d),p(x0,y1,d));
 if(holes)for(const [u,v,U,V] of [[.36,.38,.36,.79],[.64,.38,.64,.79],[.36,.79,.64,.79],[.36,.38,.64,.38]])quad(sh,p(u,v,0),p(U,V,0),p(U,V,2.5),p(u,v,2.5));
 for(const [u0,u1,v0,v1] of rects)stonepatch(a,b,mix(t0,t1,u0),mix(t0,t1,u1),mix(y0,y1,v0),mix(y0,y1,v1),stone?colmat:brickmat,.045,j);
 quad(st,p(0,1,0),p(1,1,0),p(1,1,2.5),p(0,1,2.5));
 // flat pilasters in fourth order, windows every other bay
 for(const side of [.04,.96]){quad(st,p(side-.038,0,-.13),p(side+.038,0,-.13),p(side+.038,.99,-.13),p(side-.038,.99,-.13));}
}
part('00_Continuous_Archaeological_Ground');
fan('earth',ring(0,-.525,0,outerA+.30,outerB+.30,160));
ellipseBand('pave',outerA+.02,outerB+.02,raGround(),rbGround(),-.13,0,0,TAU,160);
function raGround(){return 43.5}function rbGround(){return 27.5}
part('01_Northern_Outer_Arcades_33_surviving');
const levels=[[.6,11.9],[12.2,23.7],[24,34.6]];
ellipseBand('pale3',outerA+.15,outerB+.15,outerA-5.2,outerB-5.2,0,.63,ang(ST),ang(EN),100);
for(let tier=0;tier<3;tier++){
 const [y0,y1]=levels[tier];for(let j=ST;j<EN;j++){
   archBay({a:outerA,b:outerB,t0:ang(j),t1:ang(j+1),y0,y1,depth:4.3,seed:j+tier*91,ratio:tier===0?.65:.63,spring:.55});
   halfCol(outerA,outerB,ang(j),y0+.32,y1-y0-.82,tier,.69-tier*.028);
 }halfCol(outerA,outerB,ang(EN),y0+.32,y1-y0-.82,tier,.61);
 cornice(outerA,outerB,y1,ang(ST),ang(EN));
 ellipseBand('interior',outerA-1.2,outerB-1.2,79.73,63.1,y1-.4,y1+.05,ang(ST),ang(EN),66);

}
for(let j=ST;j<EN;j++){const h=47.7-(j===ST||j===EN-1?.42:rng(j)*.35);attic(outerA,outerB,j,34.9,h,true);}
cornice(outerA,outerB,47.31,ang(ST)+.013,ang(EN)-.013);
for(let j=ST;j<EN;j++){
 const t0=ang(j),t1=ang(j+1),span=t1-t0;
 // original clamp holes now visibly scattered across travertine and darkened stone seams.
 for(let i=0;i<30;i++){
 const t=t0+span*(.06+.88*rng(j,i,21)),y=36.0+10.9*rng(j,i,22);
 const hole=j%2===1&&Math.abs((t-t0)/span-.5)<.16&&y>39&&y<44.8;if(hole)continue;
 const pt=E(outerA+.105,outerB+.105,t,y),e=unit(V(-outerA*sin(t),0,outerB*cos(t))),w=.061+rng(j,i,23)*.095,h=.07+rng(i,j,44)*.145;
 quad(i%3?'dark':'pale4',add(pt,mul(e,-w)),add(pt,mul(e,w)),add(add(pt,mul(e,w*.75)),V(0,h,0)),add(add(pt,mul(e,-w*.65)),V(0,h,0)));
 }
 const t=t0,p=(dt,y,ex)=>E(outerA+ex,outerB+ex,t+dt*span,y);
 quad('pale3',p(-.04,35.05,.125),p(.04,35.05,.125),p(.04,46.95,.125),p(-.04,46.95,.125));
 for(let i=0;i<7;i++){const tt=t0+span*i/7,tn=t0+span*(i+.86)/7,hh=47.60+rng(j,i,56)*.25;ellipseBand(colmat(j,i),outerA-.1,outerB-.1,outerA-1.35,outerB-1.35,47.25,hh,tt,tn,2);}
}

 // Triangular brick stabilization buttresses at both severed ends, as current ruin.
part('02_Stabilisation_Buttresses_and_Lost_Outer_Footprints');
for(const [j,sign] of [[ST,1],[EN,-1]]){
 const t=ang(j),p0=E(outerA+1.6,outerB+1.6,t,0),e=unit(V(-outerA*sin(t),0,outerB*cos(t))),n=N(outerA,outerB,t);
 const F=(u,r,y)=>add(p0,add(mul(e,sign*u),add(mul(n,r),V(0,y,0))));
 // Each former end slice has a large tapering red-brown brick retention wedge.
 const A=F(-.16,-.9,0),B=F(-9.4,-.9,0),C=F(-.16,-.9,47.2),A2=F(-.16,-6.0,0),B2=F(-9.4,-6.0,0),C2=F(-.16,-6.0,47.2);
 tri('brick2',A,B,C);tri('brick3',A2,C2,B2);quad('brick',B,B2,C2,C);quad('brick2',A,A2,C2,C);quad('brick3',A,B,B2,A2);
 for(let y=1;y<46.6;y+=.79){const uu=-9.4*(1-y/47.2);const a=F(uu+.1,-.86,y),b=F(-.19,-.86,y);line('brick3',[a,b],.027,5);}
}
for(let j=EN;j<ST+80;j++){const t0=ang(j)+.011,t1=ang(j+1)-.011;ellipseBand('rubble',outerA-.55,outerB-.55,outerA-3.65,outerB-3.65,.12,.28+rng(j,5)*.4,t0,t1,3);}
 // Preserved inner outer-ambulatories in the lost southern arc: brick
 // shell with many true open arches, fragmentary upper wall and windows.
part('03_Inner_Exterior_Ambulatory_Ring');
const a2=81.6,b2=65.0;
for(let j=0;j<80;j++){
 const full=(j>=ST&&j<EN),h0=.38,h1=10.7,h2=21.45,h3=31.8;
 archBay({a:a2,b:b2,t0:ang(j),t1:ang(j+1),y0:h0,y1:h1,depth:3.1,stone:!full,seed:j+700,ratio:.61,spring:.52});
 archBay({a:a2,b:b2,t0:ang(j),t1:ang(j+1),y0:11,y1:h2,depth:3.3,stone:false,seed:j+780,ratio:.64,spring:.5});
 const survived=full||(!full&&rng(j,8)>.15);if(survived){
   archBay({a:a2,b:b2,t0:ang(j),t1:ang(j+1),y0:21.65,y1:h3,depth:3.35,stone:false,seed:j+810,ratio:.60,spring:.52});
   if(full||rng(j,10)>.29)attic(a2,b2,j,32.05,full?38.2:34.2+rng(j,12)*3.28,false);
 }else ellipseBand('brick3',a2,b2,a2-3.6,b2-3.6,21.6,24.0+rng(j,21)*4.4,ang(j),ang(j+1),5);
}
for(const h of [10.7,21.4]){ellipseBand('interior',a2+.24,b2+.24,a2-4.3,b2-4.3,h-.3,h+.2,0,TAU,160);}
 // The exposed radial ribs of the tiers have solid sidewalls and vaulted
 // openings, stepped broken tops. Keep some lower/upper seating patches.
part('04_Cavea_and_Exposed_Radial_Vaults');
const ra=43.5,rb=27.5;
ellipseBand('pale3',ra+2.1,rb+2.1,ra,rb,0.0,4.8,0,TAU,160);
ellipseBand('rubble',ra+4.4,rb+4.4,ra+2.0,rb+2.0,4.75,5.45,0,TAU,160);
ellipseBand('interior',ra+34.5,rb+34.5,ra+26.0,rb+26.0,21.8,22.05,0,TAU,160);
const profile=[[2.7,5.32],[9.2,9.9],[13.9,12.65],[16.0,12.7],[21.0,17.3],[25.8,22.15],[30.5,27.8],[34.5,29.7]];
for(let j=0;j<80;j++){
 const t=ang(j),offset=.012,pts=profile.map(([R,y],i)=>[R,y+(i>0?(rng(j,i)-.5)*.75:0)]);
 const L=pts.map(([R,y])=>E(ra+R,rb+R,t-offset,y)),R=pts.map(([R,y])=>E(ra+R,rb+R,t+offset,y));
 for(let k=1;k<L.length;k++){
   quad('brick3',E(ra+pts[k-1][0],rb+pts[k-1][0],t-offset,4.9),L[k-1],L[k],E(ra+pts[k][0],rb+pts[k][0],t-offset,4.9));
   quad('brick2',E(ra+pts[k-1][0],rb+pts[k-1][0],t+offset,4.9),R[k-1],R[k],E(ra+pts[k][0],rb+pts[k][0],t+offset,4.9));
   quad('rubble2',L[k-1],R[k-1],R[k],L[k]);
 }
 // Express arches facing arena in two supporting concentric layers.
 for(const [A,B,y0,y1] of [[ra+11.8,rb+11.8,4.8,12.85],[ra+24.1,rb+24.1,13.0,22.25]]){
   archBay({a:A,b:B,t0:ang(j),t1:ang(j+1),y0,y1,depth:.92,stone:false,seed:j+1090,ratio:.63,spring:.56});
 }
 // Sparse stairs and seating patches remain in irregular interrupted blocks.
 const keep=(j>=16&&j<=24)||(j>=44&&j<=48)||(j>=64&&j<=66);
 if(keep){
   for(let k=0;k<18;k++){if(j%7===0&&k>13)continue;const R=3.5+k*1.19,y=5.40+k*.65;ellipseBand(k%4?'rubble':'pale3',ra+R+1.17,rb+R+1.17,ra+R,rb+R,y-.53,y,ang(j)+.014,ang(j+1)-.014,4);}
 }
}
for(let j=0;j<80;j++){for(let i=0;i<4;i++){
 const t=ang(j)+rng(i,j)*.014-.007,R=4.1+i*7.7,yy=mix(6.8,26.3,i/3)+rng(j,i)*.45;
 if(rng(j,i,7)<.24)box('rubble2',...E(ra+R,rb+R,t,yy),.46+rng(j,i)*.32,.29,.57,PI/2-t);
}}
for(const [R,h] of [[13.8,12.75],[26.1,22.10],[34.7,29.6]])ellipseBand('rubble',ra+R+1.6,rb+R+1.6,ra+R,rb+R,h-.35,h,0,TAU,160);
 // Reconstructed small stair fragments on lower arena rim and modern rail.
for(let j=0;j<80;j+=2){const t=ang(j),q=E(ra+1.55,rb+1.55,t,5.1);rod('metal',q,add(q,V(0,.91,0)),.045,.045,6);}line('metal',seq(0,TAU,100).map(t=>E(ra+1.55,rb+1.55,t,6.0)),.036,5);
 // Excavated hypogeum. Long axial passages, side cells, irregular tuff
 // tops, occasional tiny vaulted openings, perimeter annular corridors.
part('05_Hypogeum_Underground_Chambers');
const arenaFloor=ring(0,-.1,0,ra,rb,128);fan('earth',arenaFloor);ellipseBand('brick3',ra,rb,ra-1.6,rb-1.6,0,3.80,0,TAU,128);
function wall(x0,z0,x1,z1,h,id,w=.75){
 const d=unit(V(x1-x0,0,z1-z0)),n=V(-d[2],0,d[0]),L=Math.hypot(x1-x0,z1-z0),N=Math.max(1,Math.ceil(L/2.2));
 const pt=(t,y,e=0)=>add(lerp(V(x0,0,z0),V(x1,0,z1),t),add(V(0,y,0),mul(n,e)));
 const P=[];for(let k=0;k<=N;k++)P.push(Math.max(.46,h+(.45-rng(k,id))*1.0));
 for(let k=0;k<N;k++){
   const a=k/N,b=(k+1)/N;for(const side of [-1,1]){
    const m=brickmat(id,k);quad(m,pt(a,0,side*w/2),pt(b,0,side*w/2),pt(b,P[k+1],side*w/2),pt(a,P[k],side*w/2));
    let rows=Math.ceil(Math.min(P[k],P[k+1])/.32);for(let r=0;r<rows;r++){const y=r*.32;if(y+.20>Math.min(P[k],P[k+1]))continue;quad(brickmat(r,id),pt(a+.02/N,y+.015,side*(w/2+.05)),pt(b-.02/N,y+.015,side*(w/2+.05)),pt(b-.02/N,y+.29,side*(w/2+.05)),pt(a+.02/N,y+.29,side*(w/2+.05)));}
   }
   quad(rng(k,id)<.4?'rubble2':'rubble',pt(a,P[k],-w/2),pt(b,P[k+1],-w/2),pt(b,P[k+1],w/2),pt(a,P[k],w/2));
 }
 quad('brick3',pt(0,0,-w/2),pt(0,P[0],-w/2),pt(0,P[0],w/2),pt(0,0,w/2));quad('brick3',pt(1,0,w/2),pt(1,P.at(-1),w/2),pt(1,P.at(-1),-w/2),pt(1,0,-w/2));
}
for(let j=-6;j<=6;j++){
 const zz=j*3.67,half=(ra-2.1)*Math.sqrt(Math.max(0,1-(zz/(rb-1.8))**2));if(half<6)continue;
 for(let x=-half+1;x<half-1;){const ll=Math.min(8.3+rng(x,j)*4.4,half-1-x);if(ll<.2)break;wall(x,zz,x+ll,zz,1.8+rng(j,x)*1.85,j*71+x,.69+rng(x,j)*.35);x+=ll+1.4+rng(j,x,2)*1.7;}
 for(let x=-half+2;x<half-2;x+=7.6+rng(j,x)*3.4)if(j<6&&Math.abs(zz+3.7)<rb-2&&Math.abs(x)<(ra-3)*Math.sqrt(1-((zz+3.7)/(rb-1.8))**2)){wall(x,zz,x,zz+2.65,1.63+rng(x,j)*1.38,j*997+x,.69);}
}
const passage=ring(0,.04,0,ra-3.6,rb-3.7,90);
for(let k=0;k<passage.length;k+=2){const a=passage[k],b=passage[(k+1)%passage.length];wall(a[0],a[2],b[0],b[2],1.46+rng(k)*1.2,k+567,.77);}
 // Existing partial reconstructed arena surface over eastern end with timber planks.
part('06_Modern_Partial_Arena_and_Surroundings');
const cut=23.4,th=Math.acos(cut/ra);const path=seq(-th,th,64).map(t=>E(ra-1.85,rb-1.85,t,4.25));fan('wood',path);strip('wood',path,path.map(p=>V(p[0],3.91,p[2])),false,false);quad('wood',path[0],path.at(-1),add(path.at(-1),V(0,-.34,0)),add(path[0],V(0,-.34,0))); 
for(let x=cut;x<ra-2.5;x+=.49){
 const e=(rb-1.9)*Math.sqrt(Math.max(0,1-(x/(ra-1.9))**2));if(e>.2)quad('wood2',V(x,4.269,-e),V(x+.16,4.269,-e*.99),V(x+.16,4.269,e*.99),V(x,4.269,e));
}
const q0=path[0],q1=path.at(-1);for(let i=0;i<=20;i++){const q=lerp(q0,q1,i/20);rod('metal',q,add(q,V(0,.93,0)),.04,.04,6);}line('metal',[add(q0,V(0,.93,0)),add(q1,V(0,.93,0))],.047,6);
ellipseBand('pave',101.8,85.6,94.6,78.2,-.50,-.025,0,TAU,160);
// Local plaza and ancient footprint, no neighboring landmark invented.
for(let j=0;j<80;j++){const t0=ang(j)+.003,t1=ang(j+1)-.003;ellipseBand(j%5===0?'pale3':'pave',98.8,82.75,96.5,80.35,-.10,-.02,t0,t1,3);}
G.finish();return {root,animations:[]};}

