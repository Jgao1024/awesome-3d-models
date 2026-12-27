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
  [0,[41,43,49]], [.21,[67,67,70]], [.39,[101,100,100]], [.56,[143,139,132]],
  [.73,[187,180,164]], [.88,[223,216,196]], [1,[243,236,214]]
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
   blob(-.10,.01,-.09,1.52,.53,1.29);
   flock(-.52,.49,-.20,.91,.70,.81,9,.94);
   flock(.59,.31,-.13,.89,.60,.83,8,.91);
   flock(-.14,.31,.62,.71,.47,.61,7,.91);
   // An asymmetrically loaded collar; the underside tucks inward rather than ending flat.
   const phase=-.30,N=12;
   for(let i=0;i<N;i++){const a=phase+i*TAU/N+j(-.095,.095),q=j(.84,1.12);
     const x=Math.cos(a)*(1.46+.11*Math.cos(3*a))-.06,z=Math.sin(a)*(1.16+.09*Math.sin(2*a));
     flock(x,j(-.19,.10)+.11*Math.cos(a+1),z,j(.54,.78)*q,j(.41,.61)*q,j(.56,.78)*q,5,.82);
   }
   // Smaller growths break up the transition between crest and rim.
   for(let i=0;i<17;i++){const a=i*2.3999+.16,r=j(.38,1.36);
     const x=Math.cos(a)*r-.17,z=Math.sin(a)*r*.79-.03;
     flock(x,.52+j(-.08,.21)-r*.13,z,j(.28,.51),j(.22,.46),j(.26,.47),3,.87);}
   return {box:[-2.68,-1.07,-2.30,2.62,1.48,2.36],step:.073, k:.079, rough:.205,b};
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
 // An irregular, trailing skirt of raised dust, with tapered ends and room to see through gaps.
 flock(-.13,.24,-.07,.98,.41,.84,7,.75);
 const radial=[[-.11,1.72,.38],[.64,1.44,.34],[1.50,1.68,.31],[2.11,1.28,.33],[2.78,1.92,.30],[3.44,1.41,.34],[4.04,1.58,.29],[4.85,1.19,.33],[5.49,1.50,.31]];
 for(const [a,len,w] of radial){for(let k=0;k<3;k++){
   const u=(k+1)/3,r=len*u,off=.16*Math.sin(k*1.5+a),ww=w*(1.3-.48*u);const x=r*Math.cos(a)+off,z=.89*r*Math.sin(a)-.09;
   flock(x,.19+.12*(1-u)+.05*Math.cos(a),z,ww*j(.96,1.36),ww*j(.58,.94),ww*j(.9,1.23),3,.74);}}
 return {box:[-2.57,-.49,-2.04,2.40,1.06,2.06],step:.079,k:.057,rough:.12,b};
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
 const {at}=field,off=part==='crown'?3.44:0;
 const wd=(x,y,z)=>Math.min(all.crown.at(x+.03,y-3.44,z+.05),all.column.at(x,y,z),all.veil.at(x,y,z));
 const dens=d=>ease((.15-d)/.46),L=[-.62,.68,.39];
 return (x,y,z)=>{
   const d=at(x,y,z),wy=y+off,woX=x+(part==='crown'?-.03:0),woZ=z+(part==='crown'?-.05:0);
   const n=noise(x*3.3-3,y*3.41,z*3.33+5), n2=noise(x*7.85,y*8.1-5,z*7.3);
   const D=dens(d)*(.83+.17*n+.065*n2);
   if(d>.24)return [0,0,0,0];
   let att=0;
   for(const [t,w] of [[.07,.115],[.19,.15],[.34,.18],[.54,.22],[.79,.28],[1.08,.31],[1.42,.36],[1.83,.41],[2.31,.50],[2.92,.57]]){
    att+=w*dens(wd(woX+t*L[0],wy+t*L[1],woZ+t*L[2]));
   }
   const shadow=Math.exp(-2.05*att),height=ease(wy/4.4);
   // Gentle ambient fill in the cloud self-shadow, richer below the crown;
   // avoid contour highlights that read as painted stone on a hard surface.
   const orient=.45+.55*ease((at(x-.075,y+.09,z+.053)-d+.035)/.14);
   const recess=ease((d+.39)/.53);
   const ff=noise(2.12*x+.51*n,2.14*y-.38*n,2.1*z+3);
   const offset=noise(3.9*x+1.62*ff,4.1*y,3.85*z+1.3);
   const curlSoft=noise(x*4.72+1.75*ff,y*4.32+1.36*offset,z*4.52-n*.61);
   const lit=.035+.13*height+.085*ff+.093*n+.032*n2+.059*offset+.061*curlSoft+.036*recess+.715*shadow*(.61+.39*orient);
   const c=ramps(lit);
   let warm=0;
   if(part==='column')warm=(.24+.53*ease((wy-.58)/2.37))*(.42+.58*ease(.51+.58*n+.26*n2))*(1-.65*shadow);
   if(part==='crown')warm=.66*ease((.16-y)/.74)*(.30+.70*ease(.39+.62*n-.13*n2))*(1-.58*shadow);
   if(part==='veil')warm=.19*(1-.53*shadow);
   c[0]+=warm*67;c[1]+=warm*12;c[2]-=warm*15;
   return [...c.map(v=>Math.round(255*lrgb(Math.max(0,Math.min(255,v))))),Math.max(0,D)];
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
 const bins=new Map(),step=part==='crown'?.172:part==='column'?.149:.163,counts=len.map(n=>Math.ceil(n/step));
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
