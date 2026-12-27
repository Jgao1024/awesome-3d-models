/**
 * Original exterior study, Shanghai Enchanted Storybook Castle.
 * Height calibrated to 60 m; plans/other dimensions interpretative. +Z = main plaza.
 * Official design identifies eight principal towers (additional minor turrets/dormers).
 * Geometry and textures authored procedurally without historic photo projection,
 * external model, logo, character sculpture or copied theme imagery. See RESEARCH.md.
 */
import * as T from 'three';
const TAU=Math.PI*2, PI=Math.PI, c=Math.cos, s=Math.sin;
const V=(x,y,z)=>[x,y,z], plus=(a,b)=>a.map((x,i)=>x+b[i]), minus=(a,b)=>a.map((x,i)=>x-b[i]), scale=(a,k)=>a.map(x=>x*k), blend=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], unit=a=>scale(a,1/(Math.hypot(...a)||1));
const rand=(a,b=0,d=0)=>{const r=Math.sin(a*127.1+b*311.7+d*97.3)*43758.5453123;return r-Math.floor(r);};
const seq=(a,b,n)=>Array.from({length:n+1},(_,i)=>(a*(n-i)+b*i)/n);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const PALETTE={
 brick:['Warm muted salmon brick',0xa87568,.89,.025],brick2:['Rosed brick panels',0xa37266,.88,.02],brick3:['Muted terra cotta brick',0xab776a,.87,.02],
 mortar:['Quiet sandstone mortar',0xa17f72,.95,0],brickDark:['Retaining masonry in shade',0x9e786e,.93,.015],
 stone:['Cream unstained carved limestone',0xd9cec0,.81,.02],stoneLight:['Highlighted moulding',0xe9e0d1,.72,.04],stoneDark:['Warm shaded carving',0xb3a69a,.83,.035],stonePink:['Warm pink carved stone',0xc3a69b,.79,.02],
 window:['Inset blue-gray glazing',0x243b4b,.25,.23],window2:['Reflecting blue-gray pane',0x455c6e,.29,.18],cavity:['Dark interior and deep joints',0x333134,.91,0],
 slate0:['Deep slate blue',0x334f79,.77,.07],slate1:['Indigo weathered slate',0x38557f,.76,.06],slate2:['Muted slate highlights',0x3b577f,.76,.05],slate3:['Blue-purple shadow slate',0x314c75,.81,.05],ridge:['Dark blue decorative roof edges',0x344966,.75,.12],tileGold:['Quiet gold crest detail',0xb39c62,.55,.28],blueTrim:['Pale decorative roof diamonds',0x7e8fa9,.77,.07],
 patina:['Weathered green-copper roof',0x417367,.70,.22],patina2:['Soft verdigris variation',0x4a7b70,.70,.19],patina3:['Dark copper eave',0x37625f,.65,.22],
 gold:['Antique brass gilding',0xc59a49,.42,.6],goldLight:['Sunlit gold highlights',0xe1b665,.4,.58],iron:['Dark bronze rail and fixtures',0x504c46,.55,.38],door:['Stained chestnut doors',0x5c4239,.77,.06],
 pave:['Pale limestone plaza',0xb8a9a1,.90,.01],pave2:['Muted pink pavers',0xbeaea5,.92,.01],paveDark:['Terrace rough masonry',0x8a7a72,.94,.01],rock1:['Earthy rock face',0x8f7b70,.96,0],rock2:['Gray-brown rock face',0xa38c79,.95,0],rock3:['Rock fissure',0x71675f,.97,0],green:['Dark formal shrub',0x42624a,.95,0],green2:['Leafy olive shrub',0x657d53,.95,0],water:['Reflecting pale teal pool',0x486e78,.33,.20]
};
export function createModel(){
 const root=new T.Group();root.name='ShanghaiEnchantedStorybookCastle';root.scale.setScalar(.1);root.userData={heightReference_m:60,principalTowers:8,subject:'Shanghai Disneyland castle exterior',approximateFootprint:true,reference:'original geometry; not survey or proprietary BIM'};
 const mats=Object.fromEntries(Object.entries(PALETTE).map(([id,[name,color,roughness,metalness]])=>[id,new T.MeshStandardMaterial({name,color,roughness,metalness,side:T.DoubleSide})]));
 let group,buckets;
 function section(name){flush();group=new T.Group();group.name=name;root.add(group);buckets=new Map();}
 function flush(){if(!group)return;for(const [m,{p,idx}] of buckets){if(!idx.length)continue;const map=new Int32Array(p.length/3).fill(-1),out=[],ids=[];
   for(const i of idx){if(map[i]<0){map[i]=out.length/3;out.push(p[3*i],p[3*i+1],p[3*i+2]);}ids.push(map[i]);}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(out,3));g.setIndex(ids);g.computeVertexNormals();
   const p0=g.attributes.position,n0=g.attributes.normal,ii=g.index,mi=new Map(),vv=[],nn=[],ix=[];
   const keys=new Array(p0.count);
   for(let i=0;i<ii.count;i++){const a=ii.getX(i);let k=keys[a];if(k===undefined){const p=[p0.getX(a),p0.getY(a),p0.getZ(a)],n=[n0.getX(a),n0.getY(a),n0.getZ(a)];k=p.map(v=>Math.round(v*100000)).concat(n.map(v=>Math.round(v*10000))).join('/');keys[a]=k;}let j=mi.get(k);if(j===undefined){j=vv.length/3;mi.set(k,j);vv.push(p0.getX(a),p0.getY(a),p0.getZ(a));nn.push(n0.getX(a),n0.getY(a),n0.getZ(a));}ix.push(j);}
   g.setAttribute('position',new T.Float32BufferAttribute(vv,3));g.setAttribute('normal',new T.Float32BufferAttribute(nn,3));g.setIndex(ix);
   g.computeBoundingSphere();const mesh=new T.Mesh(g,mats[m]);mesh.name=group.name+'_'+m;group.add(mesh);}
 }
 function geo(m,pts,ind){pts=pts.map(p=>p.map(Math.fround));let b=buckets.get(m);if(!b)buckets.set(m,b={p:[],idx:[]});let off=b.p.length/3;for(const p of pts)b.p.push(...p);for(let i=0;i<ind.length;i+=3){const a=pts[ind[i]],q=pts[ind[i+1]],r=pts[ind[i+2]],n=cross(minus(q,a),minus(r,a));if(n[0]*n[0]+n[1]*n[1]+n[2]*n[2]<1e-13)continue;b.idx.push(off+ind[i],off+ind[i+1],off+ind[i+2]);}}
 const tri=(m,a,b,d)=>geo(m,[a,b,d],[0,1,2]);
 const quad=(m,a,b,d,e)=>geo(m,[a,b,d,e],[0,1,2,0,2,3]);
 function strips(m,p,q,smooth=p.length>11){if(!smooth){for(let i=0;i<p.length;i++){const j=(i+1)%p.length;quad(m,p[i],p[j],q[j],q[i]);}return;}
 let n=p.length,ids=[];for(let i=0;i<n;i++){let j=(i+1)%n;ids.push(i,j,n+j,i,n+j,n+i);}geo(m,p.concat(q),ids);
 }
 function disk(m,pts){let idx=[];for(let j=1;j<pts.length-1;j++)idx.push(0,j,j+1);geo(m,pts,idx);}
 function box(m,x,y,z,w,h,d){const a=x-w/2,b=x+w/2,i=y-h/2,j=y+h/2,f=z-d/2,g=z+d/2;const v=[[a,i,f],[b,i,f],[b,i,g],[a,i,g],[a,j,f],[b,j,f],[b,j,g],[a,j,g]];for(const q of [[0,1,2,3],[4,7,6,5],[0,4,5,1],[3,2,6,7],[0,3,7,4],[1,5,6,2]])quad(m,...q.map(k=>v[k]));}
 function ring(x,z,y,r,n=32,phase=0,rz=r){return Array.from({length:n},(_,i)=>[x+r*c(phase+TAU*i/n),y,z+rz*s(phase+TAU*i/n)]);}
 function loft(m,x,z,levels,n=32,phase=0,cap=false){const rr=levels.map(([y,r,rz=r])=>ring(x,z,y,r,n,phase,rz));for(let j=1;j<rr.length;j++)strips(m,rr[j-1],rr[j]);if(cap){disk(m,rr[0]);disk(m,rr.at(-1).slice().reverse());}}
 function rod(m,a,b,r0,r1=r0,n=8,caps=true){const ax=unit(minus(b,a)),e=unit(cross(Math.abs(ax[1])>.8?[1,0,0]:[0,1,0],ax)),f=cross(ax,e);const ring=(p,r)=>Array.from({length:n},(_,i)=>plus(p,plus(scale(e,r*c(TAU*i/n)),scale(f,r*s(TAU*i/n)))));let aa=ring(a,r0),bb=ring(b,r1);strips(m,aa,bb,true);if(caps){disk(m,aa.slice().reverse());disk(m,bb);}}
 function line(m,pts,r=.055,n=6){for(let i=1;i<pts.length;i++)if(Math.hypot(...minus(pts[i],pts[i-1]))>.0001)rod(m,pts[i-1],pts[i],r,r,n,false);}
 function sphere(m,x,y,z,r,ry=r,rz=r,n=12){const p=seq(-PI/2,PI/2,8).map(a=>[y+ry*s(a),Math.max(.0005,r*c(a)),Math.max(.0005,rz*c(a))]);loft(m,x,z,p,n,0,true);}
 function fpt(x,y,z,u,v,h,offset=0){return [x+u*c(h)+offset*s(h),y+v,z-u*s(h)+offset*c(h)];}
 function rect(m,x,y,z,w,h,a=0,offset=.02){const p=(u,v)=>fpt(x,y,z,u,v,a,offset);quad(m,p(-w/2,0),p(w/2,0),p(w/2,h),p(-w/2,h));}
 // A true segmented vaulted surround, plus inset glazing/mullions, built in any wall plane.
 function arch(x,y,z,w,h,a=0,style='glass',rim=.14,depth=.09,pointed=false){
   const r=w/2,rise=pointed?r*1.32:r,spring=h-rise;
   const inner=[[-r,0],[r,0],[r,spring]],outer=[[-r-rim,0],[r+rim,0],[r+rim,spring]];
   for(let i=1;i<=12;i++){let t=PI*i/12;inner.push([r*c(t),spring+rise*Math.pow(Math.max(0,s(t)),pointed?.78:1)]);outer.push([(r+rim)*c(t),spring+(rise+rim)*Math.pow(Math.max(0,s(t)),pointed?.78:1)]);}
   const pt=(q,d)=>fpt(x,y,z,q[0],q[1],a,d+.072);
   const wall=inner.map(q=>pt(q,.035));disk(style==='glass'?'window':style,wall);
   for(let i=1;i<outer.length-1;i++){
    quad(i%7===3?'stoneLight':'stone',pt(inner[i],depth+.035),pt(inner[i+1],depth+.035),pt(outer[i+1],depth+.035),pt(outer[i],depth+.035));
    quad('stoneDark',pt(inner[i],.036),pt(inner[i+1],.036),pt(inner[i+1],depth+.035),pt(inner[i],depth+.035));
   }
   // left jamb and carved sill.
   quad('stone',pt([-r-rim,0],depth+.035),pt([-r,0],depth+.035),pt([-r,spring],depth+.035),pt([-r-rim,spring],depth+.035));
   const base=[pt([-r-rim-.055,-.055],depth+.02),pt([r+rim+.055,-.055],depth+.02)];line('stoneLight',base,.085,6);
   if(style==='glass'){
    line('stoneDark',[pt([0,.035],.068),pt([0,h-.07],.068)],.045,5);
    for(const yy of [spring*.52,spring])if(yy>.25)line('stone',[pt([-r+.035,yy],.064),pt([r-.035,yy],.064)],.036,5);
    if(w>1.05){for(const u of [-r*.49,r*.49])line('stoneDark',[pt([u,.05],.067),pt([u,spring+.44*rise],.067)],.027,5);}
   }
 }
 function roundWindow(x,y,z,r,a=0, ornamental=true){
   const p=(r,t,d)=>fpt(x,y,z,r*c(t),r*s(t),a,d+.06);const v=seq(0,TAU,18);disk('window',v.slice(0,-1).map(t=>p(r,t,.045)));
   for(let i=1;i<v.length;i++){quad('stone',p(r,v[i-1],.12),p(r,v[i],.12),p(r+.16,v[i],.12),p(r+.16,v[i-1],.12));}
   if(ornamental){for(let k=0;k<6;k++){let t=k*TAU/6;line('stoneDark',[p(.035,t,.07),p(r*.9,t,.07)],.042,6);} sphere('stoneLight',...p(r+.20,PI/2,.09),.095);}
 }
 function framedRect(x,y,z,w,h,a=0){rect('window',x,y,z,w,h,a,.095);
   const p=(u,v,ofs=.19)=>fpt(x,y,z,u,v,a,ofs);
   for(const [l,r] of [[-w/2-.13,-w/2],[w/2,w/2+.13]])quad('stoneLight',p(l,-.14),p(r,-.14),p(r,h+.09),p(l,h+.09));
   quad('stone',p(-w/2-.20,h),p(w/2+.20,h),p(w/2+.20,h+.19),p(-w/2-.20,h+.19));
   line('stoneLight',[p(-w/2-.23,0),p(w/2+.23,0)],.095,6);
   line('stoneDark',[p(0,.04,.14),p(0,h-.04,.14)],.045,6);
   line('stoneDark',[p(-w/2+.02,h*.53,.14),p(w/2-.02,h*.53,.14)],.037,6);
 }
 function pilaster(x,y,z,h,w=.38,a=0){rect('stone',x,y,z,w,h,a,.09);
   for(const [yy,ww,rr] of [[0,w*1.42,.13],[.22,w*1.25,.12],[h-.18,w*1.37,.14],[h,w*1.54,.16]])line('stoneLight',[fpt(x,y,z,-ww/2,yy,a,.16),fpt(x,y,z,ww/2,yy,a,.16)],rr,6);
 }
 function brickFace(x,y,z,w,h,a=0,seed=0){
   const p=(u,v,d=0)=>fpt(x,y,z,u,v,a,d);rect('mortar',x,y,z,w,h,a,0);
   const n=Math.ceil(h/.43),hh=h/n;for(let k=0;k<n;k++){
    let shift=(k%2)*.5;let tileW=1.05;for(let j=-2;j<Math.ceil(w/tileW)+1;j++){
      let u0=Math.max(-w/2,-w/2+(j+shift)*tileW+.018),u1=Math.min(w/2,-w/2+(j+shift+1)*tileW-.018);if(u1-u0<.025)continue;
      const v0=k*hh+.012,v1=(k+1)*hh-.013,t=rand(j,k,seed),m=t<.17?'brick2':t>.81?'brick3':'brick';quad(m,p(u0,v0,.024),p(u1,v0,.024),p(u1,v1,.024),p(u0,v1,.024));
    }
   }
 }
 function house(x,z,y,w,d,h,details=[0,1,2,3]){box('brick',x,y+h/2,z,w-.01,h,d-.01);for(let k of details){const a=k*PI/2,bw=k%2?d:w,bd=k%2?w:d;brickFace(x+s(a)*bd/2,y,z+c(a)*bd/2,bw,h,a,9+k+x+z);}}
 function bands(x,z,w,d,ys){for(const [y,h,material,add=.13] of ys)box(material,x,y,z,w+add,h,d+add);}
 function crown(x,z,y,w,d){bands(x,z,w,d,[[y-.35,.31,'stone',.4],[y-.12,.12,'stoneLight',.46],[y+.20,.34,'stoneDark',.28],[y+.43,.14,'stoneLight',.60]]);
   for(let k=0;k<4;k++){const a=k*PI/2,wd=k%2?d:w,dp=k%2?w:d;const xx=x+s(a)*(dp/2+.075),zz=z+c(a)*(dp/2+.075),n=Math.floor(wd/.62);for(let j=0;j<n;j++){let u=(j+.5)*wd/n-wd/2;rect('stoneLight',...fpt(xx,y-.74,zz,u,0,a,.045),.19,.50,a,.13);}}
 }
 // Rectangular face parapets/cornices, alternating ornamental piers, stone rails.
 function parapet(x,z,y,w,d,open=false){
   const mat='stone';bands(x,z,w,d,[[y,.24,'stoneLight',.48]]);
   for(let k=0;k<4;k++){let a=k*PI/2,wd=k%2?d:w,dp=k%2?w:d,xx=x+s(a)*dp/2,zz=z+c(a)*dp/2;let n=Math.max(2,Math.round(wd/.78));for(let i=0;i<=n;i++){let u=(i/n-.5)*wd,pp=fpt(xx,y,zz,u,0,a,.08);rod('stoneDark',pp,plus(pp,[0,.86,0]),.17,.13,6);rod('stoneLight',plus(pp,[0,.73,0]),plus(pp,[0,.9,0]),.19,.19,7);}
    if(open){line('stoneLight',[fpt(xx,y,zz,-wd/2,.9,a,.08),fpt(xx,y,zz,wd/2,.9,a,.08)],.105,6);}
   }
 }
 function roundBrick(x,z,y,r,h,n=28,phase=0){
   loft('mortar',x,z,[[y,r],[y+h,r]],n,phase);
   const rows=Math.ceil(h/.43),hh=h/rows;for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
     const t0=TAU*i/n+phase,t1=TAU*(i+1)/n+phase,pa=[x+(r+.024)*c(t0),y+j*hh+.013,z+(r+.024)*s(t0)],pb=[x+(r+.024)*c(t1),pa[1],z+(r+.024)*s(t1)];
     const m=rand(i+(j%2)*.5,j,x+z)<.22?'brick2':rand(i,j,8)>.77?'brick3':'brick';
     const aa=blend(pa,pb,.015),bb=blend(pa,pb,.985);quad(m,aa,bb,plus(bb,[0,hh-.026,0]),plus(aa,[0,hh-.026,0]));
   }
 }
 function ringBands(x,z,r,ys,n=32){for(const [y,h,ext,m='stone'] of ys)loft(m,x,z,[[y-h/2,r+ext*.65],[y-h*.29,r+ext],[y+h*.29,r+ext],[y+h/2,r+ext*.65]],n);}
 function machicoulis(x,z,y,r,n=28){ringBands(x,z,r,[[y-.42,.25,.22,'stoneDark'],[y-.14,.19,.42],[y+.13,.24,.51,'stoneLight'],[y+.52,.21,.40]],n);for(let j=0;j<n;j++){const a=TAU*j/n;rod('stone',V(x+(r+.19)*s(a),y-.88,z+(r+.19)*c(a)),V(x+(r+.37)*s(a),y-.35,z+(r+.37)*c(a)),.13,.19,6);}}
 function crenels(x,z,y,r,n=24){ringBands(x,z,r,[[y+.05,.20,.17,'stoneLight']]);for(let k=0;k<n;k++){const a=TAU*k/n,t=.36*TAU/n;let low=seq(a-t,a+t,3).map(t=>V(x+(r+.13)*s(t),y,z+(r+.13)*c(t))),hi=low.map(p=>plus(p,[0,.50,0]));for(let i=1;i<low.length;i++)quad('stone',low[i-1],low[i],hi[i],hi[i-1]);disk('stoneLight',hi.concat(hi.slice().reverse().map(p=>V(x+(p[0]-x)*.85,p[1],z+(p[2]-z)*.85))));}}
 function balustradeRound(x,z,y,r,n=22){
  ringBands(x,z,r,[[y+.08,.15,.17,'stoneLight'],[y+.82,.15,.18,'stoneLight']]);
  for(let k=0;k<n;k++){let a=k*TAU/n;const xx=x+(r+.12)*s(a),zz=z+(r+.12)*c(a);loft(k%4?'stone':'stoneLight',xx,zz,[[y+.15,.084],[y+.29,.14],[y+.50,.074],[y+.65,.12],[y+.75,.084]],7);}
 }
 // Independent slate quads with shallow overlaps and subdued irregular colour.
 function roofSkin(x,z,profile,kind='blue',n=40){
   const colors=kind==='copper'?['patina','patina2','patina','patina3']:['slate0','slate1','slate2','slate3'];
   let y0=profile[0][0],top=profile.at(-1)[0];const getRadius=y=>{let q=profile.findIndex(p=>p[0]>=y);if(q<1)return profile[0][1];const a=profile[q-1],b=profile[q];return a[1]+(b[1]-a[1])*(y-a[0])/(b[0]-a[0]);};
   loft(colors[0],x,z,profile,n,0,true);
   const rows=Math.max(6,Math.ceil((top-y0)/.37)),points=[];
   for(let j=0;j<rows;j++){const a=y0+(top-y0)*j/rows,b=y0+(top-y0)*(j+1)/rows;
    const rA=getRadius(a)+.040,rB=getRadius(b)+.033,m=Math.max(8,Math.round(n*rA/profile[0][1]));
    for(let k=0;k<m;k++){const a0=TAU*(k+(j%2)*.5)/m,a1=a0+TAU/m-.010;const v=(h,r,t)=>V(x+r*c(t),h,z+r*s(t));const t=rand(k,j,x+z);quad(colors[t<.14?2:t<.35?1:t>.85?3:0],v(a+.006,rA,a0+.008),v(a+.006,rA,a1),v(b-.006,rB,a1),v(b-.006,rB,a0+.008));}
   }
   ringBands(x,z,profile[0][1],[[y0+.04,.12,.06,kind==='copper'?'patina3':'ridge']],n);
 }
 function slateCone(x,z,y,r,h,{green=false,diamonds=false,finial=true}={}){
   const P=[[y,r*1.10],[y+.22,r*1.05],[y+h*.15,r*.90],[y+h*.39,r*.62],[y+h*.62,r*.39],[y+h*.83,r*.16],[y+h,r*.045]];
   roofSkin(x,z,P,green?'copper':'blue',42);
   if(diamonds){
     const rr=t=>{const H=y+h*t;for(let j=1;j<P.length;j++)if(H<=P[j][0])return P[j-1][1]+(P[j][1]-P[j-1][1])*(H-P[j-1][0])/(P[j][0]-P[j-1][0]);return P.at(-1)[1];};
     for(let k=0;k<7;k++)for(const sign of [-1,1]){const pts=seq(.13,.87,20).map(t=>{const a=TAU*k/7+sign*(t-.13)*TAU*.65,r0=rr(t)+.023;return V(x+r0*c(a),y+h*t,z+r0*s(a));});line('blueTrim',pts,.026,5);}
   }
   if(finial) fin(x,z,y+h,r*.27,Math.min(1.45,h*.21));
 }
 function fin(x,z,y,r=.24,h=1.4){loft('gold',x,z,[[y,r*.7],[y+h*.10,r],[y+h*.20,r*.55],[y+h*.31,r*.8],[y+h*.48,r*.32],[y+h*.57,r*.56],[y+h*.73,r*.23],[y+h,r*.035]],10,0,true);sphere('goldLight',x,y+h*.48,z,r*.52,r*.62,r*.52,10);}
 // Tall tower shafts have relief buttresses and white bands rather than bare cylinders.
 function shaft(x,z,y,r,h,opt={}){
   const n=opt.n||32,ar=opt.ar||6;
   if(opt.white)loft('stonePink',x,z,[[y,r],[y+h,r]],n,PI/8,true);else roundBrick(x,z,y,r,h,n,PI/8);
   const heights=opt.heights||[h*.27,h*.67];
   for(let level of heights){for(let k=0;k<ar;k++){const a=k*TAU/ar+(opt.rot||0),xx=x+(r+.008)*s(a),zz=z+(r+.008)*c(a);
    arch(xx,y+level-.85,zz,Math.min(1.26,r*.69),Math.min(3.1,h*.31),a,'glass',.14,.085,true);
   }}
   ringBands(x,z,r,[[y+.35,.30,.15],[y+h*.48,.22,.12],[y+h-.51,.48,.29,'stoneDark'],[y+h-.15,.24,.38,'stoneLight']],n);
   if(opt.pil)for(let k=0;k<ar;k++){const a=k*TAU/ar+TAU/ar*.5,xx=x+(r-.015)*s(a),zz=z+(r-.015)*c(a);pilaster(xx,y+1.05,zz,h-1.92,Math.min(.48,r*.23),a);}
   return y+h;
 }
 function turret(x,z,y,r,h,roofH,opt={}){
   shaft(x,z,y,r,h,{ar:opt.ar||5,pil:opt.pil||false,n:opt.n||28,heights:opt.heights||[h*.22,h*.60],white:opt.white||false});
   const top=y+h;machicoulis(x,z,top,r,28);
   if(opt.lantern){
     loft('stonePink',x,z,[[top+.3,r*.89],[top+1.65,r*.89]],24,0,true);
     for(let k=0;k<8;k++){const a=k*TAU/8;arch(x+r*.89*s(a),top+.48,z+r*.89*c(a),.62,.92,a,'glass',.085,.06,true);}
     ringBands(x,z,r*.89,[[top+1.64,.21,.25,'stoneLight']]);
   }
   slateCone(x,z,top+(opt.lantern?1.75:.7),r*(opt.lantern?.93:1.05),roofH,{green:!!opt.green,diamonds:!!opt.diamonds});
 }
 // Squared, steep French pavilion mansard roof with actual layered slate faces.
 function roofPanel(x,z,y,w,d,topW,topD,h,rot=0,green=false){
   const at=(u,v,H)=>[x+u*c(rot)+v*s(rot),y+H,z-u*s(rot)+v*c(rot)];
   const layers=[[0,w/2,d/2],[h*.20,w*.46,d*.46],[h*.70,topW*.62,topD*.62],[h,topW/2,topD/2]];
   const corners=layers.map(([H,W,D])=>[at(-W,-D,H),at(W,-D,H),at(W,D,H),at(-W,D,H)]);
   const colors=green?['patina','patina2','patina3']:['slate0','slate1','slate2','slate3'];
   for(let k=1;k<corners.length;k++)for(let i=0;i<4;i++){let j=(i+1)%4,A=corners[k-1][i],B=corners[k-1][j],C=corners[k][j],D=corners[k][i];quad(colors[0],A,B,C,D);const rr=Math.max(1,Math.ceil((layers[k][0]-layers[k-1][0])/.37)),n=Math.max(2,Math.ceil(Math.hypot(...minus(B,A))/.65));const bump=scale(unit(cross(minus(B,A),minus(D,A))),-.037);
     for(let l=0;l<rr;l++)for(let q=0;q<n;q++){const pt=(u,v)=>plus(blend(blend(A,B,u),blend(D,C,u),v),bump);let t=rand(q,l,k+x+z),m=t<.12?2:t>.80?1:0;
       quad(colors[m%colors.length],pt(q/n+.007/n,l/rr+.005/rr),pt((q+1)/n-.007/n,l/rr+.005/rr),pt((q+1)/n-.007/n,(l+1)/rr-.006/rr),pt(q/n+.007/n,(l+1)/rr-.006/rr));
     }
   }
   disk(green?'patina':'ridge',corners.at(-1));for(let k=0;k<4;k++)line(green?'patina3':'ridge',corners.map(r=>r[k]),.075,6);
   return corners;
 }
 function roofCrest(x,z,y,w,d=0,rot=0){const p=(u,v,yy)=>V(x+u*c(rot)+v*s(rot),yy,z-u*s(rot)+v*c(rot));line('iron',[p(-w/2,-d/2,y),p(w/2,-d/2,y)],.055,6);let n=Math.floor(w/.55);for(let i=0;i<=n;i++){const u=mix2(-w/2,w/2,i/n),a=p(u,-d/2,y);rod('gold',a,plus(a,[0,i%3?.34:.53,0]),.042,.025,6);if(i%3===0)sphere('gold',...plus(a,[0,.55,0]),.058);}}
 const mix2=(a,b,t)=>a+(b-a)*t;
 function dormer(x,y,z,w,h,a=0,rounded=false){const p=(u,v,ofs)=>fpt(x,y,z,u,v,a,ofs);rect('stoneDark',x,y,z,w+.22,h*.68,a,.06);framedRect(x,y+.18,z,w*.53,h*.46,a);
   const a0=p(-w*.65,h*.66,.16),a1=p(w*.65,h*.66,.16),ap=p(0,h,.16);tri('stoneLight',a0,a1,ap);line('stone',[a0,ap,a1],.095,6);
   for(const ss of [-1,1]){line('stoneDark',[p(ss*w*.56,.07,.14),p(ss*w*.56,h*.70,.14)],.078,6);sphere('stoneLight',...p(ss*w*.66,h*.80,.15),.10);}
   if(rounded){roundWindow(x,y+h*.69,z,w*.11,a,false);}
   fin(...[x+s(a)*.16,z+c(a)*.16,y+h],.14,.60);
 }


 // 01. Raised forecourt and terraced rockwork. Wide theater/plaza front, rear
 // garden approach and a narrow central axial entrance rather than an isolated toy slab.
 section('01_Rock_Terraces_and_Approach_Bridges');
 const hull=[[-26,-16],[-20,-23],[15,-25],[27,-18],[29,9],[26,18],[18,23],[-17,23],[-28,14],[-30,-4]];
 const outline=(y,sc=1)=>hull.map(([x,z])=>V(x*sc,y,z*sc));strips('paveDark',outline(.1,1.03),outline(3.2));disk('pave',outline(3.2));
 // Dark sandstone faced platform with broad courses and cream cap.
 for(let k=0;k<hull.length;k++){const a=hull[k],b=hull[(k+1)%hull.length],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.78);const c0=[a[0],0,a[1]],c1=[b[0],0,b[1]];
  const mid=blend(c0,c1,.5),D=unit(minus(c1,c0)),N=unit(cross(D,[0,1,0]));
  for(let j=0;j<5;j++)for(let i=0;i<n;i++){let l=Math.max(0,(i-(j%2)*.5)/n),r=Math.min(1,(i+1-(j%2)*.5)/n);if(r-l<.02)continue;const p=(u,v)=>plus(blend(c0,c1,u),plus([0,v,0],scale(N,.025)));quad(rand(i,j,k)<.22?'paveDark':'rock1',p(l+.005/n,j*.60+.09),p(r-.005/n,j*.60+.09),p(r-.005/n,(j+1)*.6+.055),p(l+.005/n,(j+1)*.6+.055));}
  line('stone',[V(a[0],3.16,a[1]),V(b[0],3.16,b[1])],.18,7);
 }
 function rock(x,z,y,w,h,d,id){
   // Individually angular boulders with broad broken facets, not spheres.
   const n=10,base=ring(x,z,y,w*.52,n,id*.36,d*.52),middle=base.map(([xx,_,zz],i)=>[x+(xx-x)*(1.08+rand(i,id)*.16),y+h*(.42+rand(i,id,2)*.18),z+(zz-z)*1.05]),top=middle.map(([xx,_,zz],i)=>[x+(xx-x)*(.36+rand(i,id,5)*.30)+w*.10,y+h*(.84+.16*rand(i,id,7)),z+(zz-z)*(.49+rand(i,id,4)*.16)]);
   for(let i=0;i<n;i++){const j=(i+1)%n,m=rand(i,id)>.65?'rock2':rand(i,id,8)<.23?'rock3':'rock1';quad(m,base[i],base[j],middle[j],middle[i]);tri(m,middle[i],middle[j],top[i]);tri(rand(i,id,3)<.35?'rock2':m,middle[j],top[j],top[i]);}disk('rock2',top);
 }
 for(let i=0;i<18;i++){const side=i%2?1:-1,j=Math.floor(i/2),x=side*(11.4+j*1.79+rand(i,6)*.65),z=19.0+rand(i,3)*2.2-j*.38;rock(x,z,.31,4.2+2.1*rand(i,4),2.3+2.8*rand(i,2),3.+1.55*rand(i,6),i);}
 for(let i=0;i<10;i++){const side=i%2?1:-1,j=Math.floor(i/2);rock(side*(25.4+rand(i,9)*1.4),13-j*5.4,.30,3.7+rand(i,1)*1.6,2.2+rand(i,3)*2.1,4.4,i+22);}
 for(const side of [-1,1])for(let j=0;j<4;j++){const xx=side*(12.5+j*3.9),zz=23.8+rand(j,side)*1.17;rock(xx,zz,.18,3.8+rand(j,3)*2.3,2.1+rand(j,side)*1.4,3.1+rand(j,side,2)*1.55,47+j+side*10);}
 function rail(x0,z0,x1,z1,y,posts=0){
   const A=V(x0,y,z0),B=V(x1,y,z1),D=minus(B,A),n=Math.max(3,Math.ceil(Math.hypot(D[0],D[2])/.62));line('stoneDark',[A,B],.12,7);line('stoneLight',[plus(A,[0,1.03,0]),plus(B,[0,1.03,0])],.105,7);
   for(let i=0;i<=n;i++){const p=blend(A,B,i/n);if(i===0||i===n||posts&&i%7===0){box('stone',p[0],p[1]+.5,p[2],.43,1.0,.43);box('stoneLight',p[0],p[1]+1.08,p[2],.53,.16,.53);sphere('stoneLight',p[0],p[1]+1.26,p[2],.14);}else loft('stone',p[0],p[2],[[p[1]+.12,.095],[p[1]+.3,.135],[p[1]+.52,.075],[p[1]+.75,.11],[p[1]+.94,.095]],7);}
 }
 // Central stage stairs, flanking waterways and two terrace rails. Small
 // segment of bridge across side pool; complex wider resort surroundings omitted.
 for(const side of [-1,1]){
   const x=side*20.8;box('paveDark',x,1.32,20.6,13.2,2.55,5.7);box('water',x,2.62,22.1,11.0,.06,3.5);
   box('stoneDark',x,2.85,23.96,13.2,.55,.30);line('stoneLight',[V(x-6.6,3.14,24),V(x+6.6,3.14,24)],.15,6);
   rail(side*9.5,22.5,side*15.2,22.5,3.21,1);rail(side*25.3,17.0,side*27.5,7.6,3.21,1);
   box('pave',side*24.2,2.81,26.0,4.0,.68,7.3);for(const s0 of [-1,1])rail(side*24.2+s0*1.9,22.8,side*24.2+s0*1.9,29.6,3.16);
 }
 box('paveDark',0,1.60,22.8,18.0,3.2,5.4);box('pave',0,3.22,22.8,18.1,.18,5.7);
 for(let j=0;j<9;j++){let y=3.17*(1-(j+1)/9),z=25.64+j*.62;box('stoneDark',0,y-.16,z,13.9,.38,.65);box('pave',0,y+.03,z,14.05,.09,.65);}
 for(const side of [-1,1]){rail(side*7.5,24.7,side*7.5,30.8,.80,1);rock(side*10.8,24.3,.1,2.7,1.65,2.5,37+side);}
 function shrub(x,z,y,h,w=.76){loft('green',x,z,[[y,.14],[y+h*.17,w*.72],[y+h*.35,w*.96],[y+h*.56,w*.93],[y+h*.75,w*.73],[y+h*.9,w*.40],[y+h,.03]],16,0,true);for(let i=0;i<9;i++){let a=i*TAU/9;sphere(i%3?'green':'green2',x+w*.66*s(a),y+h*.44,z+w*.66*c(a),w*.31,h*.24,w*.31,7);}}
 for(const side of [-1,1])for(let i=0;i<4;i++)shrub(side*(10.8+i*3.4),23.2-i*.45,2.7,1.36+rand(i,side)*.94,.81);
 // 02. Lower castle: extensive brick galleries and cream stone horizontal
 // courses. Individual four-level pavilions, rather than eight cylinders on a box.
 section('02_Lower_Castle_and_Rear_Masses');
 // Flanks enclose the open central entrance passage.
 for(const side of [-1,1]){
   const x=side*12.0;house(x,2.4,3.2,18.5,29.6,13.7,[0,side>0?1:3,2]);bands(x,2.4,18.5,29.6,[[3.55,.55,'paveDark',.31],[6.60,.20,'stoneLight',.38],[10.14,.19,'stone',.31],[13.95,.27,'stoneLight',.30],[16.80,.31,'stoneDark',.34]]);
   house(side*16.7,9.5,3.26,13.4,13.8,15.8,[0,side>0?1:3]);
   for(const y of [6.25,9.60,13.90,18.78])bands(side*16.7,9.5,13.4,13.8,[[y,.24,'stoneLight',.32]]);
   // Main north-south side elevation: repeated high arched panes between quoins.
   for(let k=0;k<7;k++){const z=-11.1+k*4.2,xx=side*21.27,a=side*PI/2;arch(xx,5.56,z,1.48,3.20,a,'glass',.13,.11,true);arch(xx,11.05,z,1.36,2.72,a,'glass',.13,.10,true);pilaster(xx,4.0,z+1.67,11.4,.36,a);}
   // Back walls have real layered stone galleries, not a copied front.
   for(let j=0;j<5;j++){const xx=side*(4.8+j*3.05);arch(xx,5.4,-12.44,1.48,3.13,PI,'glass',.15,.10,true);arch(xx,10.86,-12.44,1.18,2.5,PI,'glass',.13,.1,false);}
 }
 // Side-wing façades must also be readable from oblique and rear angles;
 // the outer layer of the side pavilions lies in front of the core.
 for(const ss of [-1,1]){
   const x=ss*23.4,a=ss*PI/2;
   for(const z of [3.8,7.1,10.42,13.74]){
     arch(x,5.25,z,1.62,3.25,a,'glass',.16,.11,true);
     framedRect(x,10.35,z,1.27,2.12,a);arch(x,14.04,z,1.25,2.58,a,'glass',.14,.09,true);
     pilaster(x,5.02,z+(ss>0?1.37:-1.37),10.11,.35,a);
   }
   // Elaborate upper side roof and small white dormer; don't leave bare decks.
   roofPanel(ss*19.56,5.93,19.08,7.55,7.20,2.2,2.84,4.56,PI/2);
   dormer(ss*23.32,20.22,5.93,1.57,2.76,a,true);
   roofCrest(ss*19.56,5.93,23.65,2.75,0,PI/2);
   // Rear end of rectangular wings visible between projecting corner drums.
   for(const x2 of [ss*6.7,ss*10.1,ss*16.6]){
     pilaster(x2,4.18,-12.52,10.9,.35,PI);
     framedRect(x2,13.68,-12.55,1.15,1.72,PI);
   }
 }
 // Center arch tunnel gap: recessed 2.6 m either side, with front and back
 // jambs and stone barrel vault. Real opening, no wall across the portal.
 const gateW=5.55,gateR=gateW/2,gateBase=3.2,spring=6.40,gateTop=spring+gateR;
 function tunnel(z0,z1){const R=gateR,xrow=seq(-PI,0,28).map(a=>[-R*c(a),spring-R*s(a)]);for(let i=1;i<xrow.length;i++){let a=xrow[i-1],b=xrow[i];quad('stoneDark',V(a[0],a[1],z0),V(b[0],b[1],z0),V(b[0],b[1],z1),V(a[0],a[1],z1));}
   for(const side of [-1,1]){quad('stoneDark',V(side*R,gateBase,z0),V(side*R,spring,z0),V(side*R,spring,z1),V(side*R,gateBase,z1));}
   box('paveDark',0,gateBase-.03,(z1+z0)/2,gateW,.08,z1-z0);
 }
 tunnel(-13.9,17.2);
 // The upper center closes the building without intruding into the opening.
 house(0,1.0,gateTop+.22,8.0,29.4,6.83,[0,2]);
 box('brick',0,gateTop+.1,1,gateW+1.9,.28,29.5);
 for(const side of [-1,1]){box('brick',side*3.7,6.5,1.0,1.8,6.60,29.9);}
 function portal(z,back=false){
   const a=back?PI:0,p=(u,v,d)=>fpt(0,0,z,u,v,a,d);
   for(let i=0;i<22;i++){const t0=PI*i/22,t1=PI*(i+1)/22,r1=gateR+.53;const inner=t=>[gateR*c(t),spring+gateR*s(t)];const outer=t=>[r1*c(t),spring+r1*s(t)];
    quad(i%3?'stone':'stoneLight',p(...inner(t0),.12),p(...inner(t1),.12),p(...outer(t1),.23),p(...outer(t0),.23));
   }
   for(const side of [-1,1]){rect('stone',side*(gateR+.27),3.23,z,.53,spring-3.23,a,.20);pilaster(side*(gateR+.72),3.26,z,spring-3.24,.43,a);}
   // Carved ornamental spandrels, front wall panels and keystone.
   for(const ss of [-1,1]){const u=ss*(gateR+.62);quad('brick2',p(u,spring+.14,.06),p(ss*4.14,spring+.14,.06),p(ss*4.14,gateTop+.85,.06),p(ss*1.8,gateTop+.85,.06));}
   rect('stoneLight',0,gateTop-.16,z,.57,.75,a,.24);line('stoneLight',[p(-4.2,gateTop+.78,.19),p(4.2,gateTop+.78,.19)],.12,7);
 }
 portal(17.32);portal(-13.85,true);
 // Main side pavilions on the South front, with forward-projected
 // octagonal bays and sculpted white window surrounds, not identical round towers.
 function forwardPavilion(x,z,side){
   const w=7.45,d=6.9,y=3.25,H=15.4;house(x,z,y,w,d,H);
   const front=z+d/2;bands(x,z,w,d,[[6.6,.22,'stoneLight',.44],[10.43,.31,'stone',.43],[15.82,.21,'stoneLight',.33],[18.52,.27,'stoneLight',.48]]);
   for(let k=0;k<2;k++)for(const ss of [-1,1])pilaster(x+ss*3.20,5.05+k*6.44,front,5.60,.43,0);
   arch(x,5.20,front,2.90,4.42,0,'glass',.24,.14,true);roundWindow(x,12.18,front,.79,0,true);framedRect(x,14.0,front,2.18,2.80);
   const spts=[[-3.6,18.95],[-3.1,20.30],[-2.1,21.12],[-1.20,21.46],[-.65,22.32],[0,23.05],[.65,22.32],[1.20,21.46],[2.1,21.12],[3.10,20.3],[3.6,18.95]];
   disk('brick3',spts.map(([u,v])=>V(x+u,v,front+.12)).concat([V(x+3.6,18.7,front+.12),V(x-3.6,18.7,front+.12)]));
   line('stoneLight',spts.map(([u,v])=>V(x+u,v,front+.25)),.19,7);
   arch(x,18.85,front+.25,1.68,2.12,0,'glass',.14,.08,true);
   sphere('stoneLight',x,23.02,front+.13,.25,.38,.25);fin(x,front+.10,23.23,.22,.83);
   for(const ss of [-1,1]){fin(x+ss*3.44,front+.12,19.44,.16,.87);}
   const py=18.84;roofPanel(x,z,py,w+.35,d+.33,2.1,3.7,5.14);roofCrest(x,z,py+5.14,2.1,0);
 }
 forwardPavilion(-15.7,15.03,-1);forwardPavilion(15.7,15.03,1);
 // Two lower four-story drum bays in front, interrupted by pilastered wall.
 for(const ss of [-1,1]){
   const x=ss*8.8,z=15.65,r=3.15,y=3.23,h=13.36;
   shaft(x,z,y,r,h,{ar:5,n:32,heights:[4.0,9.1],pil:false});
   for(const yy of [6.7,10.35,15.25])ringBands(x,z,r,[[yy,.22,.15,'stoneLight']]);
   machicoulis(x,z,y+h,r);balustradeRound(x,z,y+h+.24,r);
   loft('stonePink',x,z,[[y+h+.28,r*.73],[y+h+1.9,r*.73]],24,0,true);
   for(let k=0;k<8;k++){const a=k*TAU/8;framedRect(x+r*.73*s(a),y+h+.52,z+r*.73*c(a),.55,.92,a);}
   roofPanel(x,z,y+h+2.0,r*1.79,r*1.79,1.8,1.8,4.0,PI/4);
   // Capped turret tabernacle faces either side of prominent pavilion.
   turret(ss*5.05,18.07,3.35,1.50,8.3,3.65,{ar:4,heights:[2.4,5.6]});
 }
 // Detailed readable frontage, across the lower four storeys.
 for(const ss of [-1,1]){
   const z=17.28;
   for(const x of [ss*5.70,ss*11.35,ss*19.60]){
     arch(x,5.35,z,1.20,2.60,0,'glass',.15,.10,true);
     framedRect(x,9.04,z,1.12,1.70);
     pilaster(x+ss*.95,4.10,z,9.9,.37,0);
   }
   const xx=ss*15.70,fr=18.48;
   for(const side of [-1,1]){const x=xx+side*2.35;
     pilaster(x,13.05,fr,4.5,.43,0);
     const sp=seq(0,PI*1.62,16).map(t=>V(x+.54*(1-t/(PI*2.4))*c(t),19.2+.54*(1-t/(PI*2.4))*s(t),fr+.24));
     line('stoneLight',sp,.095,6);stoneFin(x,fr,20.25);
   }
   // Corner towers have stone quoins and tall narrow pale dormer-like projections.
   const cx=ss*22.3,cz=15.30;
   for(const y of [6.6,10.45,13.87])ringBands(cx,cz,3.35,[[y,.26,.27,'stoneLight']]);
   for(let k=0;k<7;k++){const a=TAU*(k/7),x=cx+3.35*s(a),z=cz+3.35*c(a);pilaster(x,5.1,z,7.72,.27,a);}
   arch(cx,18.85,cz+2.65,1.27,2.09,0,'glass',.19,.08,true);
   const pz=15.65+2.94;for(const j of [-1,1]){const x=ss*8.8+j*1.6;pilaster(x,10.75,pz,4.8,.31,0);}
 }
 function stoneFin(x,z,y){loft('stoneLight',x,z,[[y,.18],[y+.25,.13],[y+.56,.04]],8,0,true);}
 // Ground lanterns and open arched windows around the white stage facade.
 for(const side of [-1,1])for(const x of [side*4.15,side*10.7,side*18.9]){
   const z=17.48,y=5.3;rod('iron',V(x,y,z),V(x,y+.86,z),.055,.055,7);box('iron',x,y+.83,z,.31,.50,.27);box('goldLight',x,y+.82,z+.149,.22,.34,.06);loft('iron',x,z,[[y+1.0,.24],[y+1.21,.09],[y+1.27,.05]],6,0,true);
 }
 // 03. Lower corner towers with the recognizably broad blue roofs
 // and layered ornamental stone window bands.
 section('03_Corner_Turrets_and_Galleries');
 for(const side of [-1,1]){
   const x=side*22.3,z=15.30;
   turret(x,z,3.22,3.35,14.0,7.42,{ar:6,heights:[3.4,8.1],pil:false,lantern:true,diamonds:false});
   for(const h of [6.5,10.6,13.0])ringBands(x,z,3.35,[[h,.22,.14,'stoneLight']]);
   // Small balcony lantern extending the pale window frame into the conical roof.
   arch(x,19.10,z+2.21,1.02,1.9,0,'glass',.13,.1,true);
   // Rear corner stone drum with narrow windows and ornate stone
   // lantern crowns giving an identifiable back silhouette.
   turret(side*18.85,-10.35,3.23,3.22,16.6,7.66,{ar:6,heights:[4.2,10.3],pil:true,lantern:true,diamonds:side<0});
   // Tall lower-side projections differ in height from formal front towers.
   turret(side*13.75,-16.0,3.23,2.45,15.4,6.05,{ar:5,pil:true,lantern:true,green:side>0});
 }
 // 04. Front entry pavilion: narrow and quite tall pale Renaissance
 // ornamental gable, flanked by pinnacled blue roofs, over the actual arch.
 section('04_South_Entry_Pavilion');
 const x0=0,z0=14.70;
 house(x0,z0,10.23,7.42,7.45,10.50);
 bands(x0,z0,7.42,7.45,[[10.52,.50,'stoneDark',.54],[13.32,.25,'stoneLight',.55],[16.6,.23,'stone',.49],[20.31,.38,'stoneLight',.57]]);
 const F=z0+3.725;
 // Tall central window panel, stone pilasters and a small balanced crenellated balcony.
 rect('stonePink',0,11.27,F,4.42,10.0,0,.025);framedRect(0,11.77,F+.06,2.81,2.49);arch(0,15.15,F+.06,2.74,4.30,0,'glass',.29,.12,true);
 for(const ss of [-1,1]){pilaster(ss*2.17,11.0,F,9.72,.57,0);box('stone',ss*2.90,10.65,F+.39,.49,.59,1.15);fin(ss*2.45,F+.20,20.73,.20,1.14);}
 const frontGable=[[-3.48,20.2],[-3.16,21.45],[-2.38,22.30],[-1.74,23.05],[-1.14,24.20],[0,24.90],[1.14,24.20],[1.74,23.05],[2.38,22.30],[3.16,21.45],[3.48,20.20]];
 disk('stone',frontGable.map(([x,y])=>V(x,y,F+.14)).concat([V(3.48,20,F+.14),V(-3.48,20,F+.14)]));line('stoneLight',frontGable.map(([x,y])=>V(x,y,F+.27)),.18,7);
 arch(0,20.85,F+.28,1.35,2.47,0,'glass',.16,.11,true);
 fin(0,F+.20,25.0,.21,1.02);roofPanel(0,z0,20.79,7.64,7.64,1.35,3.5,6.0);
 for(const ss of [-1,1]){const x=ss*5.0,z=13.9;turret(x,z,13.85,1.22,4.64,5.4,{ar:4,lantern:false,white:false});}
 // 05. Broader rear body and high, distinct slate roof. Upper clock
 // gable set to left of the tall central spire as in the south photograph.
 section('05_Upper_Keep_and_High_Gables');
 house(-2.2,-2.65,15.95,12.7,15.1,13.5);
 bands(-2.2,-2.65,12.7,15.1,[[20.03,.28,'stoneLight',.43],[24.9,.32,'stone',.68],[28.96,.31,'stoneLight',.60],[29.37,.41,'stone',.93]]);
 crown(-2.2,-2.65,29.48,12.70,15.10);parapet(-2.2,-2.65,30.0,13.0,15.4,false);
 for(let side of [-1,1])for(let i=0;i<4;i++){const z=-8.95+i*3.55,x=-2.2+side*6.35;arch(x,24.9,z,1.12,2.57,side*PI/2,'glass',.14,.09,true);pilaster(x,20.7,z+1.22,7.95,.36,side*PI/2);}
 const fz=4.91;for(const xx of [-6.0,-2.0,1.7]){arch(xx,24.72,fz,1.38,2.68,0,'glass',.13,.14,true);pilaster(xx-1.40,20.73,fz,8.05,.42);for(const y of [21.80,27.97])rect('stonePink',xx,y,fz,1.11,.30,0,.09);}
 // Back high roof measured only by photo proportions, with steep hips, patterned slate,
 // gold roof crest and independent high ornamental front and rear gables.
 const roofX=-2.1,roofZ=-3.12;
 roofPanel(roofX,roofZ,30.0,13.18,15.5,3.1,8.8,7.33);
 roofCrest(roofX,roofZ,37.33,3.0,0);roofCrest(roofX,roofZ,37.33,8.5,0,PI/2);
 function grandGable(x,z,y,w,h,back=false){
   const a=back?PI:0,p=(u,v,d=.16)=>fpt(x,y,z,u,v,a,d);
   const outline=[[-w*.5,0],[-w*.38,h*.25],[-w*.20,h*.54],[-w*.10,h*.64],[0,h],[w*.10,h*.64],[w*.20,h*.54],[w*.38,h*.25],[w*.5,0]];
   disk('brick3',outline.map(q=>p(...q)).concat([p(w*.5,-.20),p(-w*.5,-.20)]));line('stoneLight',outline.map(q=>p(...q,.26)),.16,7);
   for(const ss of [-1,1]){const pts=seq(0,PI*1.62,20).map(t=>{const rr=.63*(1-t/(PI*2.3));return p(ss*(w*.27+rr*c(t)),h*.24+rr*s(t),.30);});line('stone',pts,.11,6);fin(...[x+ss*w*.40,z+c(a)*.12,y+h*.23],.16,.91);}
   roundWindow(x,y+h*.36,z+c(a)*.23,w*.11,a,true);
   const cen=p(0,h*.36,.32);
   // Plain little clock-style disk, engraved tick segments and hands, not a branded emblem.
   for(let j=0;j<12;j++){const t=j*TAU/12;const q=fpt(x,y+h*.36,z,w*.075*c(t),w*.075*s(t),a,.38);line('gold',[q,plus(q,V(-w*.014*c(t)*c(a),-w*.014*s(t),w*.014*c(t)*s(a)))],.027,5);}
   line('goldLight',[cen,p(-w*.034,h*.36+w*.043,.34)],.038,6);line('goldLight',[cen,p(w*.021,h*.36+w*.063,.34)],.028,6);fin(x,z+c(a)*.24,y+h,.19,.82);
 }
 grandGable(-2.4,4.98,30.1,7.35,5.62,false);grandGable(-4.0,-10.88,30.10,8.0,6.3,true);
 // Rear side pavillion with much lower roof, vaulted front opening and
 // pair of pale rear balconies described by photographed rear elevations.
 for(const ss of [-1,1]){
   const xx=ss*10.5;house(xx,-11.9,15.9,9.30,10.2,9.8);bands(xx,-11.9,9.3,10.2,[[16.2,.24,'stoneLight',.40],[21.50,.27,'stoneLight',.43],[25.55,.25,'stone',.4]]);
   roofPanel(xx,-11.9,25.64,9.7,10.6,2.1,4.9,8.0);
   arch(xx,19.0,-17.07,2.43,4.43,PI,'glass',.20,.11,true);
   dormer(xx,26.35,-16.28,2.8,4.4,PI,true);roofCrest(xx,-11.9,33.64,4.8,0,PI/2);
   box('stone',xx,17.70,-17.42,5.20,.24,1.16);rail(xx-2.35,-18.05,xx+2.35,-18.05,17.83);
 }


 // Eight primary towers are explicitly isolated and named. The visible
 // lower projecting turrets, balcony drums and dormers above remain minor features.
 section('Tower_1_Principal_60m_Peony_Spire');
 const mx=5.45,mz=-.25;
 // Heavy brick octagonal lower shaft turning into an ivory vertical shaft.
 shaft(mx,mz,23.25,3.28,13.9,{ar:8,n:32,pil:false,heights:[4.7,10.0]});
 for(let k=0;k<8;k++){const a=k*TAU/8,xx=mx+3.29*s(a),zz=mz+3.29*c(a);pilaster(xx,26.9,zz,9.60,.39,a);arch(xx,30.10,zz,1.12,2.9,a,'glass',.13,.08,true);}
 ringBands(mx,mz,3.28,[[30.05,.22,.24,'stoneLight'],[36.90,.42,.42,'stone'],[37.36,.27,.60,'stoneLight']],32);
 loft('brick3',mx,mz,[[37.45,3.03],[39.40,2.85],[40.25,2.31]],32,PI/8,true);
 // Broad blue eave and the first cream balcony/support corbels.
 roofSkin(mx,mz,[[37.65,3.55],[38.00,3.22],[38.45,2.92]],'blue',36);
 machicoulis(mx,mz,39.52,2.62,32);
 for(let k=0;k<8;k++){const a=TAU*k/8;arch(mx+2.62*s(a),38.80,mz+2.62*c(a),.88,1.22,a,'glass',.12,.095,true);}
 // Tall and unusually narrow pale shaft, identified by eight panelled faces.
 const lo=40.52,hi=49.20,r=2.05;
 loft('stonePink',mx,mz,[[lo,r],[hi,r]],8,PI/8,true);
 const ap=r*c(PI/8);
 for(let k=0;k<8;k++){
   const a=TAU*k/8,xx=mx+ap*s(a),zz=mz+ap*c(a);
   rect('stoneDark',xx,lo+.76,zz,.84,7.18,a,.025);rect('stoneLight',xx,lo+.81,zz,.67,7.08,a,.080);
   for(const ss of [-1,1])pilaster(...fpt(xx,lo+.48,zz,ss*.67,0,a,.04),7.70,.23,a);
   arch(xx,lo+5.17,zz,.53,1.83,a,'glass',.105,.085,true);
 }
 ringBands(mx,mz,r,[[lo-.22,.27,.29,'stoneLight'],[lo+.30,.20,.10,'stoneLight'],[hi-.12,.31,.35,'stone'],[hi+.20,.27,.55,'stoneLight']],32);
 machicoulis(mx,mz,49.52,2.10,32);balustradeRound(mx,mz,49.67,2.35,20);
 // Slender crowning drum and green/blue metal gallery with little pinnacles.
 loft('stonePink',mx,mz,[[50.12,1.68],[51.63,1.68],[52.0,1.46]],24,PI/8,true);
 for(let k=0;k<8;k++){const a=k*TAU/8;arch(mx+1.69*s(a),50.28,mz+1.69*c(a),.58,1.04,a,'glass',.095,.085,true);}
 ringBands(mx,mz,1.66,[[51.76,.24,.20,'stoneLight']]);
 roofSkin(mx,mz,[[51.89,1.80],[52.37,1.55],[53.0,1.30],[54.05,.99]],'copper',36);
 // Open pointed ivory crown on top of the tapered copper roof.
 for(let k=0;k<8;k++){const a=k*TAU/8,xx=mx+1.00*s(a),zz=mz+1.00*c(a);loft('stoneLight',xx,zz,[[53.84,.13],[55.58,.11],[56.08,.035]],8,0,true);if(k%2===0)fin(xx,zz,56.06,.09,.48);}
 loft('patina3',mx,mz,[[53.74,1.0],[54.40,.76],[55.45,.50],[57.4,.14]],32,0,true);
 fin(mx,mz,57.38,.24,1.17);
 // A generic sculptural golden peony based on the documented motif, made
 // of original concave petals, not a Disney star or logo sculpture.
 function peony(x,y,z,r){
   sphere('gold',x,y,z,r*.31,r*.48,r*.31,12);
   for(let j=0;j<3;j++)for(let k=0;k<8;k++){
     const a=(k+j*.5)*TAU/8,rr=r*(.49+.22*j),yy=y+(2-j)*.065;
     const P=V(x+rr*.29*s(a),yy,z+rr*.29*c(a)),Q=V(x+rr*s(a),yy+r*.16+j*.115,z+rr*c(a));
     const tx=c(a),tz=-s(a),A=plus(blend(P,Q,.57),V(tx*r*.22,r*.13,tz*r*.22)),B=plus(blend(P,Q,.57),V(-tx*r*.22,r*.13,-tz*r*.22)),mid=plus(blend(P,Q,.62),V(0,-r*.03,0));
     tri('gold',P,A,mid);tri('goldLight',A,Q,mid);tri('gold',Q,B,mid);tri('goldLight',B,P,mid);
   }
 }
 peony(mx,58.65,mz,.48);for(let i=0;i<3;i++){sphere('goldLight',mx,58.98+i*.28,mz,.14,.115,.14,12);}
 rod('gold',V(mx,59.45,mz),V(mx,60.0,mz),.065,.018,10);
 // Principal subsidiary tall green-copper onion tower.
 section('Tower_2_Copper_Onion_Tower');
 const ox=-3.65,oz=-9.45;
 shaft(ox,oz,28.90,2.30,13.05,{ar:8,n:32,pil:true,heights:[4.8,9.0]});
 machicoulis(ox,oz,41.95,2.30,32);
 ringBands(ox,oz,2.32,[[42.30,.21,.15,'stoneLight']]);
 roofSkin(ox,oz,[[42.42,2.41],[42.84,2.22],[43.46,1.99],[44.22,1.38],[45.02,1.04],[45.35,1.12]],'copper',36);
 loft('stonePink',ox,oz,[[45.36,1.12],[47.4,1.13]],24,0,true);
 for(let k=0;k<8;k++){let a=k*TAU/8;arch(ox+1.13*s(a),45.58,oz+1.13*c(a),.48,1.42,a,'glass',.08,.06,true);}
 ringBands(ox,oz,1.13,[[45.32,.22,.17,'stoneLight'],[47.40,.27,.24,'stoneLight']]);
 roofSkin(ox,oz,[[47.55,1.33],[48.15,1.25],[48.62,.84],[49.12,.47],[49.57,.42],[50.1,.15]],'copper',28);
 fin(ox,oz,50.05,.25,1.76);sphere('goldLight',ox,51.63,oz,.17);fin(ox,oz,51.73,.14,1.0);
 // Tall blue spire to the rear and right of the principal white tower.
 section('Tower_3_East_Diamond_Slate_Spire');
 turret(9.85,-7.8,23.30,2.53,12.08,10.82,{ar:6,pil:true,lantern:true,diamonds:true});
 // Four staggered subsidiary towers resolve the recognizable skyline.
 section('Tower_4_West_Broad_Blue_Tower');
 turret(-13.45,1.20,14.9,3.10,8.4,7.60,{ar:6,pil:true,diamonds:false,lantern:true});balustradeRound(-13.45,1.20,22.73,3.03,24);
 section('Tower_5_West_Rear_Tower');
 turret(-18.72,-6.45,14.1,2.14,8.70,6.65,{ar:5,pil:true,diamonds:true,lantern:true});
 section('Tower_6_Gable_Side_Slender_Tower');
 turret(-7.95,3.55,27.3,1.65,5.85,7.10,{ar:5,pil:false,lantern:false});
 // Large rounded pavilion with green cupola to the right and ornamented drum.
 section('Tower_7_East_Copper_Cupola');
 const ex=18.10,ez=-1.80;
 shaft(ex,ez,13.60,3.00,12.05,{ar:6,pil:false,heights:[4.6,8.5]});machicoulis(ex,ez,25.65,3.0,32);
 loft('stonePink',ex,ez,[[26.1,2.48],[27.95,2.48]],28,0,true);for(let j=0;j<8;j++){const a=TAU*j/8;roundWindow(ex+2.47*s(a),27.10,ez+2.47*c(a),.45,a,true);}
 ringBands(ex,ez,2.48,[[27.96,.35,.26,'stoneLight']]);
 roofSkin(ex,ez,[[28.12,2.72],[28.46,2.57],[29.13,2.11],[30.10,1.52],[30.70,.81]],'copper',36);
 loft('stonePink',ex,ez,[[30.73,.75],[32.1,.74]],16,0,true);for(let j=0;j<6;j++){const a=j*TAU/6;arch(ex+.74*s(a),30.91,ez+.74*c(a),.38,.85,a,'glass',.07,.06,true);}
 roofSkin(ex,ez,[[32.20,.92],[32.68,.78],[33.20,.54],[33.64,.12]],'copper',24);fin(ex,ez,33.63,.20,1.13);
 section('Tower_8_East_Short_Slate_Tower');
 turret(13.85,-4.2,17.10,1.59,6.45,6.13,{ar:5,lantern:true,pil:true});
 // 06. Rear bay, pale balcony and ornamental windows in a different
 // arrangement from the south. More realistic through different depths.
 section('Rear_Fantasyland_Entrance_and_Stone_Details');
 house(0,-15.2,10.01,10.0,7.8,12.70);bands(0,-15.2,10.0,7.8,[[10.3,.43,'stoneLight',.41],[14.52,.17,'stone',.50],[19.46,.36,'stoneLight',.41],[22.55,.29,'stoneLight',.47]]);
 roofPanel(0,-15.2,22.75,10.24,8.14,2.2,3.22,8.0);
 const bz=-19.10;grandGable(0,bz-.22,22.70,5.82,5.6,true);
 arch(0,13.31,bz,3.26,6.19,PI,'glass',.29,.12,true);for(const side of [-1,1])pilaster(side*2.55,10.75,bz,10.75,.48,PI);
 box('stoneLight',0,12.02,bz-.75,7.15,.33,1.42);rail(-3.4,bz-1.38,3.4,bz-1.38,12.19,1);
 for(const ss of [-1,1]){
   // Smaller verdigris kiosk in front of rear brick walls.
   const xx=ss*10.35,zz=-20.0;shaft(xx,zz,3.32,1.72,4.4,{ar:6,white:true,heights:[1.7],pil:true});ringBands(xx,zz,1.71,[[7.79,.27,.22,'stoneLight']]);
   roofSkin(xx,zz,[[7.93,1.95],[8.22,1.86],[8.71,1.33],[9.26,.74],[9.62,.15]],'copper',24);fin(xx,zz,9.60,.16,.75);
   rail(ss*3.4,-20.6,ss*8.20,-20.6,3.21,1);rail(ss*12.4,-20.4,ss*16.1,-18.0,3.21,1);
   for(let i=0;i<6;i++){let yy=3.14*(1-(i+1)/6),zz=-22.4-i*.6;box('stoneDark',ss*1.48,yy-.13,zz,2.9,.31,.64);box('pave',ss*1.48,yy+.03,zz,3.05,.09,.64);}
 }
 // Discrete finials on buttresses and arcaded bridge outer walls.
 section('Fine_Carving_Balcony_and_Pinnacles');
 for(const side of [-1,1])for(let k=0;k<5;k++){
   const x=side*(5.5+k*3.35),z=17.05,y=10.36;
   box('stone',x,y,z,.53,.52,.72);for(let i=0;i<3;i++)loft('stoneLight',x+(i-1)*.23,z+.11,[[y+.30,.072],[y+.55,.065],[y+.76,.041]],7,0,true);
   for(const h of [16.37,17.12])for(let j=0;j<3;j++){const xx=x+(j-1)*.51;rect('stoneDark',xx,h,z,.27,.35,0,.16);line('stoneLight',[V(xx-.16,h+.37,z+.22),V(xx+.16,h+.37,z+.22)],.052,6);}
 }
 // Slim roof crest railings and plaster quoins on gallery ends.
 for(const xx of [-19.8,19.8])for(const zz of [4.4,17.6])for(let j=0;j<15;j++){
  const yy=4.4+j*.84;box(j%2?'stonePink':'stone',xx,yy,zz,.40,.40,.36);
 }
 flush();return {root,animations:[]};
}

