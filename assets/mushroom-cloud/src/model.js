/* Ash Crown — an original, non-predictive stage effect. Shapes, light and motion are art-directed.
 * Model space and clip phase have no real-world correspondence. No external textures are used.
 * The portable GLB uses translucent, spatially distributed soft cloudlets, not a heavy raymarch shader.
 */
import * as T from 'three';
import {volumeModel} from './volume.js';

const TAU=2*Math.PI, sat=x=>Math.min(1,Math.max(0,x)), mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>{t=sat(t);return t*t*(3-2*t)};
const rnd=seed=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let h=Math.imul(seed^seed>>>15,1|seed);h=h+Math.imul(h^h>>>7,61|h)^h;return((h^h>>>14)>>>0)/4294967296;};
const rtab=new Float32Array(32768);
{const random=rnd(82931);for(let i=0;i<rtab.length;i++)rtab[i]=random()*2-1;}
function noise(x,y,z){
  const a=Math.floor(x),b=Math.floor(y),c=Math.floor(z); let u=x-a,v=y-b,w=z-c;u=ease(u);v=ease(v);w=ease(w);
  const i=a+53*b+971*c, f=j=>rtab[j&32767];
  return mix(mix(mix(f(i),f(i+1),u),mix(f(i+53),f(i+54),u),v),
             mix(mix(f(i+971),f(i+972),u),mix(f(i+1024),f(i+1025),u),v),w);
}
const lrgb=c=>{const a=c/255;return a<=.04045?a/12.92:((a+.055)/1.055)**2.4};
const palette=[
  [0,[19,22,26]], [.18,[32,34,39]], [.36,[48,50,55]], [.54,[70,70,72]],
  [.70,[91,89,87]], [.85,[114,109,102]], [1,[151,144,133]]
];
function ramps(x,tab=palette){x=sat(x);let i=1;while(x>tab[i][0]&&i<tab.length-1)i++;
  const a=tab[i-1],b=tab[i],u=(x-a[0])/(b[0]-a[0]);return a[1].map((v,c)=>mix(v,b[1][c],u));}

function design(part){
 const b=[],random=rnd({veil:9063,column:6559,crown:2987}[part]),j=(a,c)=>mix(a,c,random());
 const blob=(x,y,z,rx,ry,rz)=>b.push([x,y,z,rx,ry,rz]);
 // Each irregular mass has a few different-sized children, never a tiled sphere texture.
 function flock(x,y,z,rx,ry,rz,n,amount=.72){
   blob(x,y,z,rx,ry,rz);
   const phase=j(0,TAU);for(let i=0;i<n;i++){
    const an=phase+i*2.399963+j(-.23,.23),h=j(-.55,.81),rr=Math.sqrt(1-h*h);
    const s=j(.37,.62);
    blob(x+Math.cos(an)*rx*rr*amount,y+ry*h*amount,z+Math.sin(an)*rz*rr*amount,
          rx*s*j(.85,1.15),ry*s*j(.87,1.23),rz*s*j(.82,1.19));}
 }
 if(part==='crown'){
   // Three tiers with discontinuous lobes: undercurl, overhang and a crest set back to the left.
   blob(-.10,.08,-.08,1.85,.61,1.57);
   flock(-.72,.57,-.29,1.02,.78,.92,8,.98);
   flock(.51,.43,-.34,.96,.71,.87,7,.97);
   flock(.12,.34,.58,.81,.62,.74,6,.9);
   const phase=-.38,N=11;
   for(let i=0;i<N;i++){
     const a=phase+i*TAU/N+j(-.088,.088), q=j(.91,1.14);
     const r=1.77+.16*Math.sin(3*a+.3)+.11*Math.cos(5*a-.1);
     const x=-.07+Math.cos(a)*r,z=.89*Math.sin(a)*r-.05,yy=-.16+.21*Math.sin(a+1)+j(-.16,.16);
     flock(x,yy,z,j(.58,.86)*q,j(.48,.65)*q,j(.62,.84)*q,7,.92);
     if(i%3!==0){const b=a+.22;flock(Math.cos(b)*r*.88,yy-.23+j(-.05,.11),Math.sin(b)*r*.76-.02,.48,.35,.45,3,.87);}
   }
   for(let i=0;i<14;i++){const a=i*2.39996+.17,r=j(.53,1.57),x=Math.cos(a)*r-.24,z=.84*Math.sin(a)*r-.05;
     flock(x,.69+j(-.14,.19)-r*.14,z,j(.34,.55),j(.25,.47),j(.32,.52),4,.92);}
   return {box:[-3.18,-1.34,-2.85,3.18,1.82,2.85],step:.082, k:.074, rough:.237,b};
 }
 if(part==='column'){
   // A staggered gesture, with two off-axis curling shoulders, not a straight cylinder.
   flock(.02,.60,.02,.52,.94,.54,6,.70);
   flock(-.21,1.26,.07,.50,.86,.48,6,.78);
   flock(-.22,1.86,.12,.51,.76,.49,7,.78);
   flock(.02,2.39,.05,.66,.80,.66,7,.75);
   flock(-.02,2.96,-.03,.91,.70,.82,8,.80);
   flock(-.13,3.29,-.08,1.02,.52,.95,7,.78);
   for(let i=0;i<19;i++){const t=i/18,a=i*.66+.30,r=.33+.22*t,x=-.16*Math.sin(t*3.2)-.02+r*Math.cos(a),z=.08+r*.81*Math.sin(a);
     const w=j(.12,.25);flock(x,.33+t*2.68,z,w,j(.22,.43),w*j(.8,1.18),2,.87);}
   // These short hooked wisps keep negative space along the silhouette.
   for(const [x,y,z,r] of [[-.62,1.33,-.04,.28],[-.73,1.52,-.09,.19],[-.73,1.66,-.05,.12],[.54,2.17,.14,.22],[.70,2.28,.16,.15],[.74,2.42,.16,.105]]){
     blob(x,y,z,r,r*1.18,r*.89);}
   return {box:[-1.58,-.10,-1.42,1.52,3.94,1.45],step:.069, k:.068,rough:.155,b};
 }
 // A weight-bearing, continuous smoke bank, with layered shoulders and ragged low edges.
 // The lobes overlap so the width does not come from a few disconnected tendrils.
 blob(-.08,.35,-.08,2.02,.64,1.73);
 flock(-.19,.46,-.16,1.24,.65,1.02,7,.84);
 const N=13;for(let i=0;i<N;i++){
   const a=-.32+TAU*i/N+j(-.082,.082),rl=2.14+.14*Math.sin(3*a-.6)+.10*Math.cos(a+1.7);
   const x=rl*Math.cos(a)-.06,z=rl*.91*Math.sin(a)-.05,yy=.32+.095*Math.sin(2*a)+j(-.035,.085);
   const w=j(.58,.77);flock(x,yy,z,w*j(.94,1.09),j(.32,.50),w*j(.91,1.12),6,.91);
   if(i%4!==2){const ai=a+.21;flock(rl*.70*Math.cos(ai),yy+.17+j(-.08,.07),rl*.64*Math.sin(ai),j(.54,.78),j(.32,.52),j(.48,.73),4,.80);}
 }
 for(const [x,z,r] of [[-2.55,.50,.40],[2.53,-.48,.39],[1.61,1.80,.40],[-1.71,-1.72,.38]]){
   flock(x,.25,z,r,.22,r*1.16,4,.9);}
 return {box:[-3.52,-.38,-3.10,3.45,1.62,3.07],step:.09,k:.063,rough:.172,b};
}

function makeField(o,part) {
 const [x0,y0,z0,x1,y1,z1]=o.box,h=o.step;
 const nx=Math.ceil((x1-x0)/h)+1,ny=Math.ceil((y1-y0)/h)+1,nz=Math.ceil((z1-z0)/h)+1,xy=nx*ny;
 const f=new Float32Array(xy*nz);f.fill(.75);
 const clampI=(x,a,b)=>Math.max(a,Math.min(b,x)), xyz=(x,y,z)=>x+(y+z*ny)*nx;
 for(const [cx,cy,cz,rx,ry,rz] of o.b){
   const mn=Math.min(rx,ry,rz),span=1+(.46+o.k)/mn;
   const lo=(p,c,r,max)=>clampI(Math.floor((c-r*span-p)/h),0,max-1),hi=(p,c,r,max)=>clampI(Math.ceil((c+r*span-p)/h),0,max-1);
   const ax=lo(x0,cx,rx,nx), bx=hi(x0,cx,rx,nx),ay=lo(y0,cy,ry,ny),by=hi(y0,cy,ry,ny),az=lo(z0,cz,rz,nz),bz=hi(z0,cz,rz,nz);
   for(let iz=az;iz<=bz;iz++){const dz=(z0+iz*h-cz)/rz,dz2=dz*dz;
    for(let iy=ay;iy<=by;iy++){const dy=(y0+iy*h-cy)/ry,dd=dy*dy+dz2;
     for(let ix=ax,idx=xyz(ax,iy,iz);ix<=bx;ix++,idx++){const dx=(x0+ix*h-cx)/rx,d=(Math.sqrt(dx*dx+dd)-1)*mn,old=f[idx];
       const hh=Math.max(o.k-Math.abs(d-old),0);f[idx]=Math.min(d,old)-hh*hh*.25/o.k;}
   }}
 }
 const skew=part==='crown'?13.76:part==='column'?32.21:71.93;
 for(let z=0,k=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++,k++){
   if(f[k]>.62)continue;
   const X=x0+x*h,Y=y0+y*h,Z=z0+z*h;
   const sx=noise(X*1.24+4,Y*1.38+skew,Z*1.35),sy=noise(X*1.55,Y*1.05+skew,Z*1.46+19);
   const a=X*2.80+sx*.70+skew,b=Y*2.80+sy*.64,c=Z*2.80-sx*.48;
   // Domain-warped fields: variable size billows with finer etched, broken rims.
   const broad=noise(a,b,c), med=noise(2.08*a+9,2.08*b+skew,2.08*c+12),fine=noise(4.31*a-13,4.31*b-7,4.31*c);
   f[k]+=o.rough*(.77*broad+.37*med+.15*fine+.20*(Math.abs(noise(1.4*a,1.55*b,1.5*c))-.43));
   // Short uneven undercuts separate banks of smoke, rather than a continuous doughnut.
   if(part==='crown'&&Y<.46&&Y>-.96){
     for(const [cx,cy,cz,rx,ry,rz] of [[-.91,-.21,1.49,.48,.17,.41],[.49,-.25,1.78,.42,.19,.36],[1.76,-.27,.63,.40,.18,.38],[-1.76,-.19,-.42,.37,.20,.52],[-.14,-.23,-1.66,.51,.17,.32]]){
       const qx=(X-cx)/rx,qy=(Y-cy-.057*med)/ry,qz=(Z-cz)/rz,cut=(1-Math.sqrt(qx*qx+qy*qy+qz*qz))*.25;
       f[k]=Math.max(f[k],cut-.032);
     }
   }
   if(part==='column') f[k]=Math.max(f[k],.055-Y);
   if(part==='veil') f[k]=Math.max(f[k],-.045-Y); // a soft, shallow floor contact
 }
 function at(x,y,z){
   x=(x-x0)/h;y=(y-y0)/h;z=(z-z0)/h;
   if(x<0||y<0||z<0||x>=nx-1||y>=ny-1||z>=nz-1)return .72;
   const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),u=x-X,v=y-Y,w=z-Z,i=xyz(X,Y,Z);
   return mix(mix(mix(f[i],f[i+1],u),mix(f[i+nx],f[i+nx+1],u),v),mix(mix(f[i+xy],f[i+xy+1],u),mix(f[i+xy+nx],f[i+xy+nx+1],u),v),w);
 }
 return {x0,y0,z0,h,nx,ny,nz,xy,f,at};
}

// Pre-baked artistic optical colour for all parts and viewpoints. The translucent
// mesh carries the same RGBA samples in common glTF viewers; no image atlas,
// view-facing billboard or custom graphics extension is required.
function artSample(field,part,all) {
 const {at}=field,off=part==='crown'?3.44:0, L=[-.66,.69,-.30];
 const wd=(x,y,z)=>Math.min(all.crown.at(x+.03,y-3.44,z+.05),all.column.at(x,y,z),all.veil.at(x,y,z));
 const dens=d=>ease((.17-d)/.44);
 const gauss=(x,w)=>Math.exp(-x*x/(w*w));
 return (x,y,z)=>{
   const d=at(x,y,z);if(d>.23)return [0,0,0,0];
   const wy=y+off,wx=x+(part==='crown'?-.03:0),wz=z+(part==='crown'?-.05:0),angle=Math.atan2(z,x),rr=Math.hypot(x,z*1.07);
   const n=noise(x*2.85-3,y*3.21,z*2.85+5), f=noise(x*6.62,y*7.11-5,z*6.35), broad=noise(x*1.47+.32*n,y*1.85+7,z*1.57);
   const curl=noise(x*4.27+1.24*broad,y*3.69+.84*n,z*4.43-.74*f),grain=.49+.34*n+.15*f+.08*curl;
   const D=dens(d)*(.89+.15*broad+.10*n+.035*f);
   let depth=0;
   for(const [t,w] of [[.07,.108],[.18,.15],[.35,.18],[.55,.22],[.84,.29],[1.15,.33],[1.54,.39],[2.01,.46],[2.56,.53],[3.18,.60]]){
     depth+=w*dens(wd(wx+t*L[0],wy+t*L[1],wz+t*L[2]));}
   const sun=Math.exp(-2.40*depth), sky=ease(wy/4.9), facing=ease((at(x-.091,y+.089,z-.041)-d+.024)/.15);
   // A rear-left key and low ambient exposure leave believable near-black pockets.
   // Only the broken edge facing the key catches a cool ash-grey reflection.
   const lum=sat(.052+.19*sky+.12*grain+.058*broad+.050*n+.055*curl+.46*sun*(.56+.44*facing)+.11*sun*facing);
   const smoke=ramps(lum);
   let ember=0,hot=0;
   if(part==='crown'){
     const gy=-.32+.14*Math.sin(2*angle+.58)+.09*Math.sin(4*angle-.52)+.126*n+.055*f;
     const radial=gauss(rr-(1.89+.18*Math.cos(3*angle)),.79);
     const bands=gauss(y-gy,.26)*radial;
     const patch=ease(.61+.50*Math.sin(3*angle-.64)+.54*n+.26*broad);
     const veins=gauss(y-(gy+.36),.15)*gauss(rr-1.79,.65)*ease(.24+.82*curl+.41*Math.sin(4*angle));
     ember=sat(bands*(.24+1.01*patch)+veins*.77);
     hot=sat(bands*ease(.32+.80*Math.cos(2*angle-2.10)+.65*broad+.4*f)+veins*.32);
   }else if(part==='column'){
     const channel=.97+.69*Math.sin(1.88*y-.74)+.38*n,arc=gauss(Math.sin((angle-channel)/2),.47);
     const breakups=ease(.52+.58*Math.sin(3.17*y+.5)+.54*n+.36*curl);
     ember=sat(gauss(rr-(.43+.13*Math.sin(y*2.4)),.44)*arc*(.34+.78*breakups)*(.35+.65*ease((y-.44)/1.74)));
     hot=ember*ease(.35+.74*curl+.39*Math.sin(y*3.2-.8));
   }else{
     const gy=.30+.13*Math.sin(2.6*angle+.42)+.09*n;
     const patch=ease(.32+.76*Math.sin(3*angle-.88)+.65*broad+.28*f);
     ember=sat(gauss(y-gy,.21)*gauss(rr-1.98,.83)*(.20+.80*patch)*.88);
     hot=ember*ease(.12+.77*curl+.49*Math.sin(2*angle-.2));
   }
   const soot=ease(.55+.78*curl+.27*f);
   ember*=.76+.24*soot;
   hot*=.83+.17*soot;
   const value=sat(.11+.59*ember+.54*hot+.12*f+.06*curl);
   const coal=ramps(value,[[0,[88,28,24]],[.30,[130,34,26]],[.55,[174,46,28]],[.73,[210,73,34]],[.86,[231,119,57]],[1,[245,179,108]]]);
   const glazing=sat(ember*(.64+.34*ease((-d+.01)/.32))*(.91+.14*grain));
   // In linear-light mixtures even a thin amber edge can show through a dark fold.
   const c=smoke.map((v,i)=>255*mix(lrgb(v),lrgb(coal[i]),glazing));
   return [c[0],c[1],c[2],Math.max(0,D)];
 };
}
function artWarp(part,X,Y,Z){
 if(part==='crown'){const swirl=.12*noise(X*1.44,Y*1.75+4,Z*1.42)+.05*Math.sin(Y*4+Z*1.3),r=Math.hypot(X,Z);
 return [-swirl*Z+.034*noise(X*2,Y,Z),.122*Math.sin(r*4-.45*X+Y*2.3)*(.4+.55*ease(r/1.4)),swirl*X+.039*noise(X,Y*2+3,Z)];}
 if(part==='column'){const a=.21*Math.sin(Y*1.85)+.08*noise(X,Y+2,Z);return [-a*Z+.085*Math.sin(Y*2.3),.09*noise(X*2,Y*2.3,Z*2+3)*ease(Y/.5),a*X+.055*Math.sin(Y*3-.1)];}
 const w=ease((Y+.05)/.48);return [(.093*X+.041*noise(X,Y,Z))*w,.065*Math.sin(X*3+Z*.7)*w,.078*Z*w];}
// Dense inner light surface prevents unnecessary blending through the back of
// the portable cloud. A six-tetrahedra cell split resolves saddle cases; its
// edge cache shares vertices across adjacent cells. The wispy exterior stays open.
function addInner(group,part,F,col,name){
 const nx=Math.floor((F.nx-1)/2)+1,ny=Math.floor((F.ny-1)/2)+1,nz=Math.floor((F.nz-1)/2)+1,xy=nx*ny,h=F.h*2,{x0,y0,z0}=F,f=new Float32Array(nx*ny*nz);
 for(let z=0,k=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++,k++)f[k]=F.f[2*x+2*y*F.nx+2*z*F.xy];
 const level=part==='crown'?-.215:part==='column'?-.19:-.158;
 const cubes=[0,1,nx,nx+1,xy,xy+1,xy+nx,xy+nx+1],tets=[[0,1,3,7],[0,3,2,7],[0,2,6,7],[0,6,4,7],[0,4,5,7],[0,5,1,7]];
 const P=[],W=[],C=[],I=[],cache=new Map();
 const xyz=i=>[x0+(i%nx)*h,y0+(Math.floor(i/nx)%ny)*h,z0+Math.floor(i/xy)*h];
 function edge(a,b){if(b<a){let t=b;b=a;a=t;}const key=a*f.length+b;if(cache.has(key))return cache.get(key);
  const A=xyz(a),B=xyz(b),u=(level-f[a])/(f[b]-f[a]),q=A.map((v,i)=>mix(v,B[i],u)),idx=P.length/3;
  const c=col(...q);P.push(...q);W.push(...artWarp(part,...q));C.push(c[0],c[1],c[2]);cache.set(key,idx);return idx;}
 function tri(a,b,c,dx,dy,dz){const k=3*a,j=3*b,m=3*c,ax=P[j]-P[k],ay=P[j+1]-P[k+1],az=P[j+2]-P[k+2],bx=P[m]-P[k],by=P[m+1]-P[k+1],bz=P[m+2]-P[k+2],cx=ay*bz-az*by,cy=az*bx-ax*bz,cz=ax*by-ay*bx,n=cx*dx+cy*dy+cz*dz;if(cx*cx+cy*cy+cz*cz<1e-18)return;if(n<0)I.push(a,c,b);else I.push(a,b,c);}
 for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
   const i=x+nx*y+xy*z,negative=f[i]<level;if(!cubes.some(k=>(f[i+k]<level)!==negative))continue;
   for(const T of tets){const a=[],b=[];for(const v of T){const k=i+cubes[v];(f[k]<level?a:b).push(k);}if(!a.length||!b.length)continue;
     const pa=xyz(a[0]),pb=xyz(b[0]),diff=pb.map((d,i)=>d-pa[i]);
     if(a.length===1||b.length===1){const [single,rest]=a.length===1?[a[0],b]:[b[0],a];tri(edge(single,rest[0]),edge(single,rest[1]),edge(single,rest[2]),...diff);}
     else{const u=edge(a[0],b[0]),v=edge(a[0],b[1]),w=edge(a[1],b[1]),r=edge(a[1],b[0]);tri(u,v,w,...diff);tri(u,w,r,...diff);}
   }}
 const map=new Map(),pp=[],ww=[],cc=[],ii=[];for(const i of I){let b=map.get(i);if(b===undefined){b=map.size;map.set(i,b);pp.push(...P.slice(i*3,i*3+3));ww.push(...W.slice(i*3,i*3+3));cc.push(...C.slice(i*3,i*3+3));}ii.push(b);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pp,3));g.setAttribute('color',new T.Uint8BufferAttribute(cc,3,true));g.setIndex(ii);
 g.morphTargetsRelative=true;g.morphAttributes.position=[new T.Float32BufferAttribute(ww,3)];g.computeBoundingSphere();const m=new T.Mesh(g,new T.MeshBasicMaterial({name:'DeepInk_'+part,vertexColors:true}));m.name=name+'_DeepLight';group.add(m);
}
function addVolume(group,part,F,all,name){
 const col=artSample(F,part,all),rand=rnd({veil:9143,column:73423,crown:9417}[part]),at=F.at,
   lo=[F.x0,F.y0,F.z0],len=[F.nx-1,F.ny-1,F.nz-1].map(n=>n*F.h);
 addInner(group,part,F,col,name);
 const mat=new T.MeshBasicMaterial({name:'Soft_'+part,vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide});
 // View-independent "volume confetti": small, feathered disks in different 3D
 // orientations (never screen-facing). Position/density and baked light come from
 // the same continuous field. Spatial bins help sort the blending from any angle.
 const bins=new Map(),step=part==='crown'?.199:part==='column'?.153:.199,counts=len.map(n=>Math.ceil(n/step));
 const rc=(a,b)=>mix(a,b,rand()),vprod=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const norm=v=>{const k=Math.hypot(...v)||1;return v.map(a=>a/k)};
 
 for(let iz=0;iz<counts[2];iz++)for(let iy=0;iy<counts[1];iy++)for(let ix=0;ix<counts[0];ix++){
   const X=lo[0]+(ix+rc(.08,.92))*len[0]/counts[0],Y=lo[1]+(iy+rc(.08,.92))*len[1]/counts[1],Z=lo[2]+(iz+rc(.08,.92))*len[2]/counts[2];
   const d=at(X,Y,Z);if(d>.143||d<(part==='crown'?-.285:part==='column'?-.26:-.225)||(part!=='crown'&&Y<.018))continue;
   const c=col(X,Y,Z),rho=c[3],jitter=.80+.42*rand();
   if(rho<.012)continue;
   const bId=Math.min(2,Math.floor(ix/counts[0]*3))+3*Math.min(2,Math.floor(iy/counts[1]*3))+9*Math.min(2,Math.floor(iz/counts[2]*3));
   if(!bins.has(bId))bins.set(bId,{p:[],w:[],c:[],i:[]});const B=bins.get(bId);
   const rad=step*jitter*(1.43+.29*(1-rho)),op=sat((part==='veil'?.75:.89)*rho);
   // A little small-scale variation in the colour across each eddy keeps it soft, not smoky plastic.
   const n=noise(X*5.9+4,Y*5.65,Z*5.5),micro=.88+.23*n;
   const base=c.slice(0,3).map(s=>Math.round(Math.max(0,Math.min(255,s*micro))));
   const orient=norm([rc(-1,1),rc(-1,1),rc(-1,1)]);
   const xx=norm(vprod(orient,Math.abs(orient[1])>.84?[1,0,0]:[0,1,0])),yy=norm(vprod(orient,xx));
   const roll=rand()*TAU,tilt=rc(.2,.79),side=norm(orient.map((v,i)=>v*Math.sin(tilt)+yy[i]*Math.cos(tilt)));
   const warp=artWarp(part,X,Y,Z),S=7;
   for(const [h,N] of ((ix+iy+2*iz)%4===0?[orient,side]:[orient]).entries()){
     const A=xx,Bb=norm(vprod(N,A)),u=rad*rc(.88,1.14),v=rad*rc(.81,1.12),start=B.p.length/3;
     const put=(x,y,z,a,light)=>{B.p.push(x,y,z);B.w.push(...warp);B.c.push(...base.map(t=>Math.round(Math.min(255,t*light))),Math.round(255*a))};
     put(X,Y,Z,op,.99);
     for(let j=0;j<S;j++){
       let ang=roll+j*TAU/S+.18*h,sc=1,wrap=1+.12*Math.sin(3*ang+.73*X)+.08*Math.sin(2*ang+Y*1.2);sc*=wrap;
       const a=sc*u*Math.cos(ang),b=sc*v*Math.sin(ang),tx=X+A[0]*a+Bb[0]*b,ty=Y+A[1]*a+Bb[1]*b,tz=Z+A[2]*a+Bb[2]*b;
       put(tx,ty,tz,0,1+.065*Math.cos(ang-1.4));}
     for(let j=0;j<S;j++){const a=start+1+j,b=start+1+(j+1)%S;B.i.push(start,a,b);}
   }
 }
 for(const [bin,b] of bins){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('color',new T.Uint8BufferAttribute(b.c,4,true));g.setIndex(b.i);g.morphTargetsRelative=true;g.morphAttributes.position=[new T.Float32BufferAttribute(b.w,3)];g.computeBoundingSphere();const m=new T.Mesh(g,mat);m.name=name+'_Pocket'+bin;group.add(m);}
}
export function createModel({portable=false}={}){
 const root=new T.Group();root.name='AshCrown';root.userData={subject:'Original cinematic cloud study',space:'artistic coordinates with no real-world scale',credit:'Original procedural geometry and lighting; no external images or audio'};
 const rig={},fields={};for(const p of ['veil','column','crown'])fields[p]=makeField(design(p),p);
 if(!portable && typeof window!=='undefined' && typeof WebGL2RenderingContext!=='undefined')return volumeModel(fields,artSample);
 for(const [part,name] of [['veil','GroundVeil'],['column','FoldedColumn'],['crown','RollingCrown']]){
   const group=new T.Group();group.name=name;if(part==='crown')group.position.set(-.03,3.44,-.05);root.add(group);rig[part]=group;addVolume(group,part,fields[part],fields,name);
 }
 return {root,rig};
}
