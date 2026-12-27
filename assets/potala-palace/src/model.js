import * as T from 'three';
import {surfaces} from './surfaces.js';

/*
 * Potala Palace · Marpo Ri, Lhasa. Artistic interpretation of the external massing,
 * looking north (+Z is the southern façade). No photography, scans, remote assets,
 * privileged plans or existing models are used. See ../RESEARCH.md.
 * A seeded construction in metre-like design units; NOT a surveyed reconstruction.
 */
const pi=Math.PI, tau=2*pi, {sin,cos,abs,max,min,floor,ceil,sqrt,hypot}=Math;
const sat=(t,a=0,b=1)=>max(a,min(b,t)), mix=(a,b,t)=>a+(b-a)*t;
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const sub=(a,b)=>a.map((x,i)=>x-b[i]), add=(a,b)=>a.map((x,i)=>x+b[i]), mul=(a,t)=>a.map(x=>x*t);
const unit=a=>mul(a,1/(hypot(...a)||1)), dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0);
const lerp=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));
function hash(x,z=0,k=0){let n=Math.imul(x|0,0x1f1f1f1f)^Math.imul(z|0,0x79be7321)^Math.imul(k|0,0x6c8e9cf5)^0x4e67c6a7;n=Math.imul(n^(n>>>15),0x2c1b3c6d);n=Math.imul(n^(n>>>12),0x297a2d39);return ((n^(n>>>15))>>>0)/4294967296;}
function noise(x,z,k=0){let i=floor(x),j=floor(z),u=x-i,v=z-j;u=u*u*(3-2*u);v=v*v*(3-2*v);return mix(mix(hash(i,j,k),hash(i+1,j,k),u),mix(hash(i,j+1,k),hash(i+1,j+1,k),u),v);}
const lin=v=>v/255<=.04045?v/3294.6:Math.pow((v/255+.055)/1.055,2.4);
const rgb=n=>[lin(n>>16&255),lin(n>>8&255),lin(n&255)];
const tint=(v,s)=>v.map(x=>x*s);
const P=Object.fromEntries(Object.entries({
  lime:0xe5e0d1,white:0xf1ede1, cream:0xe3d1ad,loam:0x746454,
  stone:0x9e8770,paleStone:0xb09c83, shale:0x7e7064, pebble:0xa39a83,
  red:0x853d36,redLight:0x995248,redDark:0x71302d, pema:0x4e292a, eaves:0x432e2d,
  charcoal:0x302a2a,reveal:0x372f2b,oak:0x634438, mat:0x3c3b36, pane:0x404844,
  skyGlass:0x6e7167,linen:0xcac1a4,dust:0xa68b68, yellow:0xc18a3e,
  ochre:0xb97b39, indigo:0x46535a, green:0x526350,coral:0xb56557,
  brass:0xbd8f45, copper:0xaa803f, bronze:0x826332,gold:0xc59446, gilt:0xd1b065,
  moss:0x6b7653, leaf:0x3f533b, sage:0x73805b,bark:0x665744,granite:0x928478
}).map(([k,v])=>[k,rgb(v)]));
const materialDefs={
  earth:['Weathered hill rock and soil',.98,0], green:['Highland shrubs and trees',.91,0],
  plaster:['Lime plaster, ochre and tamped stone',.965,0], roof:['Red willow band · earthen roof and slate',.95,0],
  wood:['Recessed windows · oiled timber',.78,0], glass:['Dim, recessed window glass',.46,.08],
  cloth:['Woven awnings and curtains',.97,0], metal:['Gilded sheet copper and ornaments',.47,.58],
  masonry:['Granite treads and schist rubble',.95,0] 
};
const matFor=k=>{const [name,roughness,metalness]=materialDefs[k],surface=surfaces()[k]||{};const m=new T.MeshStandardMaterial({name,vertexColors:true,roughness,metalness,...surface});if(surface.normalMap)m.normalScale.setScalar(k==='earth'?.85:k==='roof'?.46:.64);return m;};
class MeshBatch{
 constructor(){this.p=[];this.c=[];this.n=[];this.i=[];this.map=new Map();}
 v(p,n,c){const C=c.map(x=>Math.round(sat(x)*255)), q=(x,k)=>Math.round(x*k);const key=[...p.map(x=>q(x,4000)),...n.map(x=>q(x,1500)),...C].join(',');let id=this.map.get(key);if(id!==undefined)return id;id=this.p.length/3;this.map.set(key,id);this.p.push(...p);this.n.push(...n);this.c.push(...C);return id;}
 face(p,c,out=null,smooth=null){const normal=unit(cross(sub(p[1],p[0]),sub(p[2],p[0])));if(hypot(...normal)<.5)return;
  const rev=out&&dot(normal,out)<0, n=rev?mul(normal,-1):normal;const C=Array.isArray(c[0])?c:p.map(()=>c);
  const ids=p.map((v,i)=>this.v(v,smooth?smooth[i]:n,C[i]));for(let j=1;j<ids.length-1;j++)this.i.push(ids[0],ids[rev?j+1:j],ids[rev?j:j+1]);}
 mesh(name,mat){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('color',new T.Uint8BufferAttribute(this.c,3,true));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setIndex(this.i);if(mat.map){const uv=new Float32Array(this.p.length/3*2),type=mat.map.name.split('_')[0],span=type==='earth'?13.7:type==='roof'?4.6:type==='wood'?2.9:7.3;for(let j=0,t=0;j<this.p.length;j+=3,t+=2){const x=this.p[j],y=this.p[j+1],z=this.p[j+2],nx=this.n[j],ny=this.n[j+1],nz=this.n[j+2];let U,V;if(type==='earth'||abs(ny)>.75){U=x;V=-z;}else if(abs(nx)>abs(nz)){U=nx>0?-z:z;V=y;}else{U=nz>0?x:-x;V=y;}uv[t]=U/span;uv[t+1]=V/span;}g.setAttribute('uv',new T.BufferAttribute(uv,2));g.computeTangents();}g.computeBoundingSphere();const o=new T.Mesh(g,mat);o.name=name;return o;}
}
function archBatch(){const m={};for(const k in materialDefs)m[k]=new MeshBatch();return m;}
function prism(b,c,x,y,z,w,h,d,ang=0,capBottom=false){
 const p=[];for(const v of [-.5,.5])for(const j of [-.5,.5])for(const i of [-.5,.5]){
  const u=i*w,t=v*d;p.push([x+cos(ang)*u+sin(ang)*t,y+j*h,z-sin(ang)*u+cos(ang)*t]);}
 for(const f of [[4,5,7,6],[1,0,2,3],[0,4,6,2],[5,1,3,7],[6,7,3,2],...(capBottom?[[0,1,5,4]]:[])])b.face(f.map(i=>p[i]),c);
}
function ring(b,c,x,z,profile,n=12){const point=(r,y,a)=>[x+r*cos(a),y,z+r*sin(a)];
 for(let j=0;j+1<profile.length;j++)for(let i=0;i<n;i++){const [r,y]=profile[j],[R,Y]=profile[j+1],a=tau*i/n,A=tau*(i+1)/n,shade=tint(c,.96+.05*cos(a));
 const pts=R<.001?[point(r,y,a),point(0,Y,A),point(r,y,A)]:[point(r,y,a),point(R,Y,a),point(R,Y,A),point(r,y,A)];b.face(pts,shade);}}
function rod(b,c,A,B,r,n=5,rr=r){const d=unit(sub(B,A)),u=unit(cross(abs(d[1])<.90?[0,1,0]:[1,0,0],d)),v=cross(d,u);
 const at=(p,r,a)=>add(p,add(mul(u,r*cos(a)),mul(v,r*sin(a))));
 for(let i=0;i<n;i++){const a=tau*i/n,t=tau*(i+1)/n;b.face([at(A,r,a),at(A,r,t),at(B,rr,t),at(B,rr,a)],c);}}
function rawHill(x,z){
 const q=Math.pow(abs((x+13)/185),2.3)+Math.pow(abs((z+3+.075*x)/89),1.71);
 const k=sat(1-q),z2=z+11-sin(x*.033)*11;
 const folded=sin(x*.075-z*.105)*2.8+sin(.14*x+.16*z)*1.45+(noise(.11*x,.17*z,18)-.5)*8+(noise(.31*x+z*.10,.16*z,13)-.5)*2.3;
 return 1.7+64.3*Math.pow(k,1.03)+sat(k*10)*folded+8*Math.exp(-(((x+85)/46)**2+((z2+2)/49)**2));
}
const eastRoute=[[146,80,6],[107,60,24],[72,72,29],[38,56,42],[85,48,53],[114,35,57],[83,35,64],[81,27,69]];
const westRoute=[[-149,63,9],[-122,51,25],[-111,53,35],[-98,39,47],[-79,42,55],[-67,30,64],[-59,25,73]];
const backRoute=[[129,-65,10],[82,-69,20],[48,-67,31],[28,-58,48],[62,-54,54],[40,-44,65]];
const beds=[];for(const route of [eastRoute,westRoute,backRoute])for(let i=1;i<route.length;i++){let A=route[i-1],B=route[i],dx=B[0]-A[0],dz=B[1]-A[1];beds.push([A[0],A[1],B[0],B[1],max(A[2],rawHill(A[0],A[1])+.35),max(B[2],rawHill(B[0],B[1])+.35),dx,dz,dx*dx+dz*dz]);}
function hill(x,z){const raw=rawHill(x,z);let y=raw;for(const [ax,az,bx,bz,hy,Hy,dx,dz,l2] of beds){
 const lane=sat(((x-ax)*dx+(z-az)*dz)/l2),dist=hypot(x-ax-lane*dx,z-az-lane*dz);if(dist>26)continue;
 const inf=Math.exp(-((dist/11.0)**2)),floorY=mix(hy,Hy,lane)-1.65-.75*noise(x*.095,z*.090,88);
 y=max(y,raw+max(0,floorY-raw)*inf);
 }return y;}
function landBoundary(a){const v=1+.018*sin(3*a+.1)+.017*cos(7*a-.4)+.012*sin(11*a);return [211*v*cos(a),113*v*sin(a)];}
function terrain(b){
 const R=64,A=184,rad=[],pt=(i,j)=>{if(i===0)return [0,hill(0,0),0];const t=i/R,theta=tau*(j%A)/A+(hash(i,j%A,25)-.5)*.011,rad=t+(i===R?0:(hash(i,j%A,26)-.5)*.009),[X,Z]=landBoundary(theta);
 const x=X*rad,z=Z*rad;return[x,hill(x,z),z];};
 const tone=(p,n)=>{const[x,y,z]=p,rock=noise(x*.065,z*.09,6),vein=noise(x*.18+z*.1,z*.23,8),steep=sat(1-n[1]),g=sat((noise(x*.055,z*.071,2)-.36)*2.5-steep*.78);return tint(lerp(lerp(P.shale,P.paleStone,.12+.66*rock),P.moss,g*.96),.71+.25*vein+.24*noise(x*.4,z*.34,91));};
 const nor=p=>unit([hill(p[0]-.48,p[2])-hill(p[0]+.48,p[2]),.96,hill(p[0],p[2]-.48)-hill(p[0],p[2]+.48)]);
 const addT=(ps)=>b.earth.face(ps,ps.map(p=>tone(p,nor(p))),[0,1,0],ps.map(nor));
 for(let i=0;i<=R;i++){rad.push([]);for(let j=0;j<A;j++)rad[i].push(pt(i,j));}
 for(let i=0;i<R;i++)for(let j=0;j<A;j++){const k=(j+1)%A,p=rad[i][j],q=rad[i+1][j],r=rad[i+1][k],s=rad[i][k];if(i===0)addT([p,q,r]);else if((i+j)%2){addT([p,q,r]);addT([p,r,s]);}else{addT([p,q,s]);addT([q,r,s]);}}
 for(let j=0;j<A;j++){const k=(j+1)%A,a=rad[R][j],d=rad[R][k],a0=[a[0]*.998,0,a[2]*.998],d0=[d[0]*.998,0,d[2]*.998];b.earth.face([a,d,d0,a0],tint(P.stone,.75),[a[0],0,a[2]]);b.earth.face([[0,0,0],a0,d0],P.stone,[0,-1,0]);}
 // Layered outcrops: sheared strata on exposed flanks rather than floating spheres.
 for(let i=0;i<740;i++){const a=hash(i,0,340)*tau,r=.46+.505*hash(i,1,340),[X,Z]=landBoundary(a),x=X*r,z=Z*r,y=hill(x,z);
 if(y<3.2 ||(z>45&&abs(x+3)<112&&hash(i,2,340)<.7))continue;
 const rot=-.46+hash(i,4,340)*.53,w=1.15+hash(i,5,340)**2*9.7,d=.8+hash(i,6,340)*2.5,h=.35+hash(i,7,340)*2.3;
 const u=[cos(rot),0,-sin(rot)],v=[sin(rot),0,cos(rot)],arr=[];for(let j=0;j<7;j++){const ph=tau*j/7,dx=w*cos(ph)*(.8+.18*hash(i,j,341)),dz=d*sin(ph);const xx=x+u[0]*dx+v[0]*dz,zz=z+u[2]*dx+v[2]*dz;arr.push([xx,hill(xx,zz)-.2,zz]);}
 const top=arr.map((a,j)=>[mix(x,a[0],.78)+.45,a[1]+h*(.55+.4*hash(i,j,342))+.16*cos(j*2),mix(z,a[2],.78)-.28]);const cc=tint(lerp(P.shale,P.pebble,hash(i,3,340)),.8+.19*hash(i,8,340));for(let j=0;j<7;j++){let k=(j+1)%7;b.earth.face([arr[j],top[j],top[k],arr[k]],cc,[arr[j][0]-x,0,arr[j][2]-z]);b.earth.face([[x+.42,y+h+.05,z-.22],top[k],top[j]],tint(cc,1.08),[0,1,0]);}}
}


// Each rectangular wing has a four-sided battered profile. Apertures are cut into
// the mesh as four structural rings, with separately modeled reveal, sill and sash.
function house(b,o){
 const {x,z,w,d,top}=o,a=o.a||0,co=cos(a),si=sin(a),base=o.base<65?min(o.base,...[-.5,.5].flatMap(A=>[-.5,.5].map(B=>hill(x+co*w*A+si*d*B,z-si*w*A+co*d*B)-.7))):o.base,h=top-base,taper=o.taper??min(2.7,h*.043),col=P[o.color||'lime'],seed=o.s||0;
 const angle=v=>[co*v[0]+si*v[2],v[1],-si*v[0]+co*v[2]];
 const phys=(u,y,v)=>[x+co*u+si*v,y,z-si*u+co*v];
 const sideNormal=k=>angle([[0,0,1],[1,0,0],[0,0,-1],[-1,0,0]][k]);
 const side=(k,q,y,pad=0)=>{const t=sat((y-base)/h,-.1,1.06),W=w-2*taper*t,D=d-2*taper*t;switch(k){
 case 0:return phys(q*W,y,D/2+pad);case 1:return phys(W/2+pad,y,-q*D);
 case 2:return phys(-q*W,y,-D/2-pad);default:return phys(-W/2-pad,y,q*D);}};
 const tone=(p,gray=1)=>{const [X,Y,Z]=p;const dirty=.78+.17*sat((Y-base)/max(1,h)*2.1)+.075*(noise((X+Z)*.13,Y*.16,60)-.48)+.07*(noise(X*.058+Z*.048,Y*.07,27)-.48);return tint(col,gray*dirty);};
 const plate=(k,l,r,y,Y,colr,q0=0,q1=q0,batch='plaster')=>{const ps=[side(k,l,y,q0),side(k,r,y,q0),side(k,r,Y,q1),side(k,l,Y,q1)];b[batch].face(ps,colr||ps.map(v=>tone(v)),sideNormal(k));};
 const lower=(k,l,r,y,Y)=>{const nx=max(1,ceil((r-l)*(k%2?d:w)/7)),ny=max(1,ceil((Y-y)/6.4));for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)plate(k,mix(l,r,i/nx),mix(l,r,(i+1)/nx),mix(y,Y,j/ny),mix(y,Y,(j+1)/ny),null);};
 for(let k=0;k<4;k++){
  const span=k%2?d:w, normal=sideNormal(k),step=o.step||5.1;
  const bays=max(1,Math.round((span-2.4)/step)),rows=(Array.isArray(o.rows)?o.rows[k]:o.rows)??3;
  const floorHeight=o.fh||4.35, yEnd=top-(o.band||1.2)-.32, yStart=max(base+.1,yEnd-rows*floorHeight);
  if(yStart>base+.01)lower(k,-.5,.5,base,yStart);
  // Dark head band, a red willow fascia, lime drip line and projecting wood cap.
  const addBand=(y0,y1,c,pro)=>{plate(k,-.501,.501,y0,y1,c,pro,pro,'roof');const t=.015;
   const ps=[side(k,-.501,y0,pro),side(k,.501,y0,pro),side(k,.501,y0-t,-.045),side(k,-.501,y0-t,-.045)];b.roof.face(ps,tint(c,.62),[0,-1,0]);};
  if(o.plain){lower(k,-.5,.5,yEnd,top);addBand(top-.36,top-.04,P.ochre,.12);}else {
   lower(k,-.5,.5,yEnd,top);addBand(top-(o.band||1.2),top-.21,P.pema,.19);addBand(top-(o.band||1.2)-.16,top-(o.band||1.2),P.cream,.16);
   addBand(top-.28,top-.10,P.eaves,.38);addBand(top-.09,top+.035,lerp(P.pema,P.loam,.35),.34);
   if(!o.plain&&o.color?.startsWith('red')){addBand(top-(o.band||1.2)-.45,top-(o.band||1.2)-.18,P.cream,.21);}
   // A row of tiny pale beam ends set well inside the dark fascia, not a continuous stripe.
   const n=max(2,floor(span/1.25));for(let e=0;e<n;e++){const u=(e+.5)/n-.5,K=.12/span;
    plate(k,u-K,u+K,top-.48,top-.38,P.cream,.225,.225,'roof');}}
  if(rows>0)for(let j=0;j<rows;j++){
   const lo=mix(yStart,yEnd,j/rows),hi=mix(yStart,yEnd,(j+1)/rows),hh=hi-lo;
   for(let i=0;i<bays;i++){
    const l=i/bays-.5,r=(i+1)/bays-.5,m=(l+r)*.5,n=hash(i+seed,j,k+30);
    if(o.skip&&o.skip(k,j,i,bays,rows)){plate(k,l,r,lo,hi,null);continue;}
    const tiny=(o.smallBottom&&j<o.smallBottom),f=(o.wide?.68:o.color?.startsWith('red')?.43:.405),ww=(r-l)*(tiny?.19:f*(.87+.10*hash(i+seed,k,61)));
    const hWin=tiny?hh*.25:hh*(.665+.065*n),y=lo+hh*(tiny?.39:.18),Y=y+hWin, bl=m-ww/2,br=m+ww/2;
    plate(k,l,r,lo,y,null);plate(k,l,r,Y,hi,null);plate(k,l,bl,y,Y,null);plate(k,br,r,y,Y,null);
    const face=(verts,C,buf='wood',nrm=normal)=>b[buf].face(verts.map(v=>side(k,...v)),C,nrm);
    const draw=(ll,rr,bo,tt,off,color,buf='wood')=>face([[ll,bo,off],[rr,bo,off],[rr,tt,off],[ll,tt,off]],color,buf);
    const depth=tiny?-.28:-.58,bt=.19*ww;
    // Trapezoidal charcoal surround is proud of plaster, actual aperture remains hollow.
    face([[bl-bt*1.27,y-.055,.033],[bl,y,0],[bl,Y,0],[bl-bt*.34,Y+.06,.042]],P.charcoal);
    face([[br,y,0],[br+bt*1.27,y-.055,.033],[br+bt*.34,Y+.06,.042],[br,Y,0]],P.charcoal);
    const inside=.105*ww,innerL=bl+inside,innerR=br-inside;
    face([[bl,y,0],[innerL,y+.14,depth],[innerL,Y-.19,depth],[bl,Y,0]],tint(P.wood||P.oak,.69),'wood');
    face([[innerR,y+.14,depth],[br,y,0],[br,Y,0],[innerR,Y-.19,depth]],tint(P.oak,.57),'wood');
    face([[bl,Y,0],[br,Y,0],[innerR,Y-.19,depth],[innerL,Y-.19,depth]],P.reveal,'wood');
    face([[bl,y,0],[innerL,y+.14,depth],[innerR,y+.14,depth],[br,y,0]],P.loam,'masonry');
    draw(innerL,innerR,y+.13,Y-.17,depth-.016,tint(n>.85?P.skyGlass:P.pane,.51+n*.22),'glass');
    if(!tiny){
     const bar=min(.16,.042*ww*span)/span,off=depth+.065;
     draw(m-bar*.46,m+bar*.46,y+.13,Y-.17,off,P.charcoal);
     draw(innerL,innerR,Y-hWin*.31-.04,Y-hWin*.31+.04,off+.01,P.oak);
     if((o.wide||n>.76)&&ww*span>1.65){draw(m-ww*.203-bar*.24,m-ww*.203+bar*.24,y+.13,Y-.17,off,P.charcoal);draw(m+ww*.203-bar*.24,m+ww*.203+bar*.24,y+.13,Y-.17,off,P.charcoal);}
     // Flat lintel shelves have top, edge and underside; visible at oblique angles.
     const e=.145/span,cap=.53+.24*n;
     face([[bl-2*e,Y+.10,cap],[br+2*e,Y+.10,cap],[br+e,Y+.20,-.02],[bl-e,Y+.20,-.02]],P.oak,'wood',[0,1,0]);
     face([[bl-2*e,Y+.005,cap],[br+2*e,Y+.005,cap],[br+2*e,Y+.10,cap],[bl-2*e,Y+.10,cap]],o.color==='red'?P.ochre:P.eaves);
     face([[bl-e,Y,0],[br+e,Y,0],[br+2*e,Y+.004,cap],[bl-2*e,Y+.004,cap]],P.reveal,'wood',[0,-1,0]);
    }
   }
  }
  // Spalling, local dirt and discontinuous courses across the blind masonry. Authored
  // as shallow, matte colour strokes instead of borrowing or tiling a photograph.
  if(yStart-base>3){const count=min(980,floor(span*(yStart-base)*.14));
   for(let i=0;i<count;i++){const q=hash(i,seed,k+99)*.95-.475,Y=mix(base+.4,yStart-.3,hash(i,seed,k+89)),L=(.18+hash(i,seed,k+164)**2*1.48)/span,H=.024+.074*hash(i,seed,k+28);
    const ps=[side(k,q-L*.5,Y,.028),side(k,q+L*.48,Y+.035,.028),side(k,q+L*.29,Y+H+.018,.029),side(k,q-L*.43,Y+H,.029)];b.plaster.face(ps,tone(ps[0],.83+hash(i,seed,k+2)*.16),normal);}
  }
 }
 const roofY=top+.015, corners=[[-.5,-.5],[-.5,.5],[.5,.5],[.5,-.5]].map(([U,V])=>phys(U*(w-2*taper),roofY,V*(d-2*taper)));
 b.roof.face(corners,lerp(P.loam,P.paleStone,.29),[0,1,0]);
 // Physical interior parapet and shallow inset roof. Top wall rims have thickness.
 if(!o.plain){for(let k=0;k<4;k++){
  const p0=side(k,-.502,top+.055,.34),p1=side(k,.502,top+.055,.34),p2=side(k,.502,top+.055,-.38),p3=side(k,-.502,top+.055,-.38);
  b.roof.face([p0,p1,p2,p3],tint(P.loam,.83),[0,1,0]);}}
 // A sloped coarse plinth and setbacks ground the blocks into the slope, not a cliff of identical boxes.
 if(!o.plain&&h>18){for(let k=0;k<4;k++){const n=ceil((k%2?d:w)/2.7),up=(q)=>{const p=side(k,q,base);return max(base+.04,min(yStartFor(k)-.25,hill(p[0],p[2])+.82+noise(p[0]*.2,p[2]*.2,48)*1.15));};
 for(let j=0;j<n;j++){const l=j/n-.5,r=(j+1)/n-.5,L=up(l),R=up(r);if(max(L,R)>base+.15){const cc=tint(lerp(P.stone,col,.72),.94+.035*hash(j,seed,k+21));b.masonry.face([side(k,l,base,.039),side(k,r,base,.039),side(k,r,R,.023),side(k,l,L,.023)],cc,sideNormal(k));}}}
 }function yStartFor(k){const rows=(Array.isArray(o.rows)?o.rows[k]:o.rows)??3;return max(base+.2,top-(o.band||1.2)-.32-rows*(o.fh||4.35));}
 // Roof parapets are three-dimensional, with dark inner walls, visible from above.
 if(!o.plain&&w>13&&d>11){const wy=top+.34;for(let k=0;k<4;k++){const norm=sideNormal(k),A=side(k,-.5,wy,.27),B=side(k,.5,wy,.27),C=side(k,.5,wy,-.41),D=side(k,-.5,wy,-.41);b.roof.face([A,B,C,D],tint(P.loam,.86),[0,1,0]);b.roof.face([A,B,side(k,.5,top+.04,.27),side(k,-.5,top+.04,.27)],P.pema,norm);b.roof.face([C,D,side(k,-.5,top+.04,-.41),side(k,.5,top+.04,-.41)],P.eaves,mul(norm,-1));}
  if(w>27&&d>18&&!o.color?.startsWith('red')){const pp=phys(-w*.18,top+.40,-d*.04);prism(b.wood,tint(P.pema,.78),pp[0],pp[1],pp[2],w*.15,.68,d*.13,a);prism(b.roof,P.pebble,pp[0],pp[1]+.41,pp[2],w*.16,.17,d*.14,a);}}
 return{phys,top,side,sideNormal,w,d};
}
function circleOnFront(b,col,x,y,z,r,segments=14){for(let k=0;k<segments;k++){
 const a=k*tau/segments,f=(k+1)*tau/segments;b.face([[x,y,z],[x+cos(a)*r,y+sin(a)*r,z],[x+cos(f)*r,y+sin(f)*r,z]],tint(col,.95+.06*cos(a)),[0,0,1]);}}
function finial(b,x,y,z,s=.8,ornate=true){
 const q=ornate?[[.65,0],[.72,.18],[.46,.36],[.38,.62],[.65,.91],[.69,1.37],[.4,1.78],[.27,1.88],[.38,2.21],[.22,2.4],[.14,2.92],[0,3.24]]:[[.31,0],[.42,.18],[.34,.35],[.30,1.35],[.19,1.54],[.21,1.8],[0,2.13]];
 ring(b.metal,P.brass,x,z,q.map(([r,h])=>[r*s,y+h*s]),ornate?14:9);
}
function pavilion(b,x,y,z,w,d,h,ch=0){
 const a=ch,xy=(u,Y,v)=>[x+u*cos(a)+v*sin(a),Y,z-u*sin(a)+v*cos(a)];
 prism(b.wood,P.pema,x,y+.55,z,w*.81,1.1,d*.78,a);
 prism(b.wood,P.ochre,x,y+1.25,z,w*.77,.7,d*.73,a);
 const E=y+1.85,L=max(w*.13,(w-d*.70)*.5),edge=[[-w/2,-d/2],[-w/2,d/2],[w/2,d/2],[w/2,-d/2]],ridge=[[-L,0],[-L,0],[L,0],[L,0]];
 const R=(q,t,u)=>{const k=(q+1)%4,X=mix(edge[q][0],edge[k][0],u),Z=mix(edge[q][1],edge[k][1],u),X2=mix(ridge[q][0],ridge[k][0],u),Z2=mix(ridge[q][1],ridge[k][1],u);
  return xy(mix(X,X2,t),E+h*(.10*t+.90*t**1.54)+(.49*h/3)*(1-t)**2*abs(2*u-1)**5,mix(Z,Z2,t));};
 for(let q=0;q<4;q++){const n=max(6,Math.round((q%2?w:d)/.67));
  for(let i=0;i<n;i++)for(let j=0;j<6;j++){const t=j/6,T=(j+1)/6,u=i/n,U=(i+1)/n,cc=tint(P.copper,.91+.17*hash(i,0,q+20));const A=R(q,t,u),B=R(q,t,U),C=R(q,T,U),D=R(q,T,u);
   if(hypot(...sub(C,D))<.01)b.metal.face([A,B,C],cc,[0,1,0]);else b.metal.face([A,B,C,D],cc,[0,1,0]);}
  for(let i=0;i<=n;i++){const u=i/n;let prev=R(q,.018,u);for(let j=1;j<=4;j++){let nxt=R(q,j/4,u);if(hypot(...sub(nxt,prev))>.1)rod(b.metal,tint(P.gilt,.84),prev,nxt,.068,4,.066);prev=nxt;}}
  for(let i=0;i<n;i++){const A=R(q,0,i/n),B=R(q,0,(i+1)/n);b.wood.face([A,B,add(B,[0,-.28,0]),add(A,[0,-.28,0])],P.eaves,[A[0]-x,0,A[2]-z]);}
 }
 const A=xy(-L,E+h,0),B=xy(L,E+h,0);rod(b.metal,P.gold,A,B,.21,8);
 for(const sign of [-1,1]){const pp=xy(sign*L,E+h+.06,0);finial(b,pp[0],pp[1],pp[2],.52,false);}
 finial(b,x,E+h+.1,z,.82,true);for(const [U,V] of edge){const p=xy(U,E+.49*h/3,V);finial(b,p[0],p[1],p[2],.28,false);}
}

function palaceWest(b){
 // West: long staggered monk residences depart from the taller Red Palace.
 const a=[
 [-140,-9,37,24,21,66,-.045,2],[-118,-4,53,29,26,75,-.035,3],[-92,3,49,31,36,84,.032,3],
 [-68,-2,35,31,43,91,.025,4],[-111,-25,34,20,37,80,.05,3],[-80,-25,31,24,54,95,.055,3],
 [-104,25,35,15,33,70,-.05,2],[-128,13,35,15,26,65,.015,2],[-159,-15,17,16,15,57,-.035,2],
 [-48,-32,29,21,62,103,.025,3],[-132,-29,26,14,30,64,.07,2]];
 a.forEach(([x,z,w,d,base,top,A,rows],i)=>house(b,{x,z,w,d,base,top,a:A,rows,s:30+i,taper:min(2.2,(top-base)*.055),step:4.9,fh:4.1}));
 // Rounded western bastion, blind lower wall with a dark red willow collar.
 for(const[x,z,base,top,r] of [[-115,-14,49,83,6.7],[-158,-9,26,59,4.8]]){
  ring(b.plaster,P.white,x,z,[[r+1.7,base],[r,top-1.4]],32);
  ring(b.roof,P.pema,x,z,[[r+.16,top-1.38],[r+.24,top-.20],[r+.35,top-.10],[r+.35,top]],32);
  const rr=32;for(let i=0;i<rr;i++){const u=i*tau/rr,v=(i+1)*tau/rr;b.roof.face([[x,top,z],[x+r*.99*cos(v),top,z+r*.99*sin(v)],[x+r*.99*cos(u),top,z+r*.99*sin(u)]],P.loam,[0,1,0]);}
 }
}
function palaceCore(b){
 // Core layered in depth: the broad flat shrine roof has a low, broken silhouette,
 // not a row of equally prominent pagodas. South balcony and gilded panels project.
 house(b,{x:-15,z:-12.5,w:90,d:44.3,base:51,top:111,s:22,color:'red',rows:6,fh:4.42,step:5.25,taper:2.6});
 house(b,{x:-31,z:-18,w:57,d:36,base:89,top:121.5,s:24,color:'red',rows:4,fh:4.55,step:4.95,taper:1.1,band:1.75});
 house(b,{x:5,z:-22,w:41,d:29,base:96,top:122.2,s:26,color:'red',rows:4,fh:4.55,taper:1.05,band:1.65});
 house(b,{x:-10,z:5.0,w:77,d:24,base:75,top:119.0,s:20,color:'red',rows:6,fh:5.04,step:5.35,taper:2.28,band:2.3,
  skip:(k,j,i,bn)=>k===0&&abs((i+.5)/bn-.49)<.110});
 house(b,{x:-52,z:4.4,w:16,d:20,base:76,top:111.8,s:23,color:'redDark',rows:4,step:4.8,band:1.45,taper:1.3});
 house(b,{x:32.0,z:-1.1,w:24,d:24,base:68,top:109.4,s:27,color:'red',rows:5,step:4.7,band:1.45,taper:2.0});
 // Vertical central loggia: six deep dark galleries, a rhythm of ochre timber
 // uprights with faded coral/dark cloth awnings, not a yellow rectangular decal.
 const X=-10.2,bot=85.3;
 for(let j=0;j<6;j++){const y=bot+j*5.05,F=16.5-(y-75)*.052,W=12.3+(5-j)*.12;
  prism(b.wood,P.reveal,X,y+1.5,F+.32,W,3.9,.77);
  for(let i=0;i<7;i++){const q=X-W*.46+i*(W*.92/6);prism(b.wood,i===3?P.gold:P.ochre,q,y+1.44,F+.76,.15,3.3,.29);}
  prism(b.wood,P.brass,X,y+.51,F+.81,W+.22,.16,.49);prism(b.wood,P.ochre,X,y+1.01,F+.80,W+.18,.12,.31);
  circleOnFront(b.metal,P.brass,X,y+1.08,F+1.01,.31,10);
  // Soft, unobtrusive canopy folds with alternate pink, tawny and near-black cloth.
  const n=26,cc=j===5?P.yellow:j%3===0?P.coral:j%3===1?P.ochre:P.mat;
  for(let i=0;i<n;i++){const q=X+W*((i+.0)/n-.5),q1=X+W*((i+1)/n-.5);
   const E=(x,k)=>[x,y+3.9-.24*cos(k*pi*.68),F+1.35+.09*sin(k*pi*.91)];
   const A=E(q,i),B=E(q1,i+1),C=[q1,y+4.25,F+.16],D=[q,y+4.25,F+.16];b.cloth.face([A,B,C,D],tint(cc,.82+.14*cos(i*2)),[0,1,0]);
   b.cloth.face([A,B,add(B,[0,-.46,0]),add(A,[0,-.46,0])],tint(cc,.89+.08*cos(i*2)),[0,0,1]);}
 }
 for(const x of [-41,-34,-27,-21,2,9,16,22]){const z=15.1;const y=117.9;circleOnFront(b.metal,P.brass,x,y,z+.10,1.03,24);circleOnFront(b.wood,P.ochre,x,y,z+.113,.68,22);circleOnFront(b.metal,P.gilt,x,y,z+.13,.22,16);for(let q=0;q<8;q++){const a=q*tau/8;rod(b.metal,P.gilt,[x+cos(a)*.22,y+sin(a)*.22,z+.14],[x+cos(a)*.79,y+sin(a)*.79,z+.14],.041,4); }}
 // Strong, almost blank south retaining / thangka-display wall with windows
 // concentrated towards its head. Offset smaller multi-window tower at the east end.
 house(b,{x:-12.5,z:23.7,w:91,d:21.3,base:42,top:88.0,s:38,rows:[3,2,2,2],smallBottom:1,fh:4.10,step:4.65,band:1.36,taper:2.65});
 house(b,{x:37,z:21.3,w:18,d:24,base:46,top:98,s:35,rows:6,smallBottom:1,fh:3.82,step:3.65,taper:2.6,band:1.9});
 house(b,{x:25,z:-33,w:31,d:25,base:60,top:107,s:41,rows:4,fh:4.3,taper:2.65});
 // Rear White Palace has long contiguous blind walls with top-storey fenestration.
 house(b,{x:-12,z:-37,w:73,d:19,base:39,top:93.5,s:40,rows:[3,3,4,3],smallBottom:1,fh:4.3,taper:2.5});
 for(const [x,y,z,w,d,h,A] of [[-34,121.5,-18,22,14.4,4.65,.012],[-4.5,122.2,-19,14.6,11.6,4.0,-.016],[14,122.2,-26.3,15.3,11.1,3.8,.032],[-46,111.3,-1.5,14.8,11.3,3.75,-.02],[18.8,119.0,-1.3,10.8,8.3,2.35,0],[-22,121.5,-28.5,10.7,8.4,3.0,.01],[-4,119.0,5.7,10.0,7.5,2.85,0]])pavilion(b,x,y,z,w,d,h,A);
 // Banner poles and Tibetan cylindrical ornaments around the flat roofline.
 for(const[x,y,z] of [[-47,119,15],[-30,119,15],[-18,119,15],[0,119,15],[11,119,15],[25,119,15],[-52,121.5,-8.6],[-40,121.5,-8],[-25,121.5,-5],[-15,121.5,-5],[1,122.2,-9.2],[13,122.2,-9],[22,122.2,-9],[-45,93,1]]){
  finial(b,x,y,z,.77,false);if(hash(floor(x),floor(y),32)<.28)rod(b.wood,P.oak,[x,y+1.5,z],[x+.025,y+5,z+.04],.075,6,.035);}
}
function paintedBay(b,x,y,z,w,stories,step=3.8){
 for(let i=0;i<stories;i++){const yy=y+i*step;prism(b.wood,P.charcoal,x,yy+step*.47,z,w,step*.97,.78);
  for(let j=0;j<4;j++){const q=x-w*.37+w*.25*j;prism(b.glass,tint(j%2?P.pane:P.skyGlass,.82),q,yy+step*.48,z+.43,w*.19,step*.63,.12);prism(b.wood,P.ochre,q,yy+step*.48,z+.52,.09,step*.64,.12);
   prism(b.wood,P.linen,q,yy+step*.64,z+.54,w*.19,.09,.12);prism(b.wood,P.ochre,q,yy+step*.4,z+.55,w*.19,.11,.12);}
  prism(b.wood,P.pema,x,yy+step*.91,z+.47,w+.49,.30,.83);prism(b.wood,P.cream,x,yy+step*.94,z+.62,w+.61,.105,.82);
  for(let j=0;j<5;j++){const xx=x-w*.45+w*.225*j;prism(b.wood,P.indigo,xx,yy+step*.1,z+.51,w*.12,.4,.15);circleOnFront(b.metal,P.brass,xx,yy+step*.1,z+.61,.15,8);}}
}
function palaceEast(b){
 const a=[
 [60,-2,35,34,48,103.8,5,'white',-.034],[86,-5,38,32,40,99.4,4,'lime',-.048],
 [108,-6,23,22,28,88.2,3,'lime',-.057],[117,-17,26,27,28,85.2,3,'white',-.062],
 [67,-23,45,22,57,106.4,4,'white',-.03],[44,-19,19,25,74,111.3,4,'ochre',-.03],
 [69,-19,24,17,96,111.9,2,'ochre',-.035],[47,-4,13.5,18.4,83,106.1,3,'ochre',-.01],
 [92,18,36,17,31,87.6,3,'lime',-.068],[72,21,32,19,35,89.9,4,'white',-.045],
 [122,17,23,14,30,76,2,'lime',-.07],[140,-9,19,17,22,61,2,'lime',-.10],
 [85,-42,29,15,35,84,2,'white',-.08],[54,-41,32,17,47,93.3,3,'lime',-.03]];
 a.forEach(([x,z,w,d,base,top,rows,color,A],i)=>house(b,{x,z,w,d,base,top,rows,color,a:A,s:50+i,step:i===0?4.1:4.72,smallBottom:rows>3?1:0,fh:4.29,band:color==='ochre'?1.55:1.10,taper:min(2.7,(top-base)*.047)}));
 // Southeastern upper oriel: a narrower timber-and-glass bay instead of reusing the punched wall.
 paintedBay(b,35.1,86.3,32.62,6.2,3,3.55);
 // East upper loggia is shorter and lighter than the central shrine loggia.
 paintedBay(b,64.5,99.2,13.2,8.5,1,3.64);
 // An open rectangular roof court with low porch wings at the east shoulder.
 const X=100,Z=-24.0,Y=89.5;house(b,{x:X,z:Z,w:23.4,d:12.4,base:50,top:Y-.15,color:'lime',a:-.04,rows:1,taper:.54,band:.46,fh:3.2,step:3.65,s:186});prism(b.masonry,lerp(P.ochre,P.loam,.72),X,Y,Z,23,.32,12,-.04);
 for(const [dx,dz,w,d] of [[0,-5.2,23,2.65],[10.45,0,2.1,10.2],[-10.4,-.55,2,9.0]]){prism(b.plaster,P.white,X+dx,Y+.72,Z+dz,w,1.25,d,-.038);prism(b.roof,P.pema,X+dx,Y+1.47,Z+dz,w+.30,.25,d+.30,-.038);}
 pavilion(b,70,111.9,-19,17,8.7,2.6,-.035);finial(b,48,111.3,-18,1);
}


function switchback(b,coords,width,seed,red=true){
 // Screen-height and true tread geometry are distinct: long granite runs are
 // framed by stepped white retaining walls with a deep madder coping.
 const path=coords.map(([x,z,aim])=>[x,max(aim??0,hill(x,z)+.40),z]);
 for(let i=0;i<path.length-1;i++){const A=path[i],B=path[i+1],dx=B[0]-A[0],dz=B[2]-A[2],len=hypot(dx,dz),u=[dx/len,0,dz/len],v=[-dz/len,0,dx/len],n=max(1,ceil(len/.92)),
   point=(t,s,ht)=>[A[0]+dx*t+v[0]*s,ht,A[2]+dz*t+v[2]*s],
   // Arc rises conservatively over local rock; endpoints continuous and landing anchored.
   base=t=>{const p=point(t,0,0);return max(mix(A[1],B[1],t),hill(p[0],p[2])+.28);};
  for(let j=0;j<n;j++){const t=j/n,T=(j+1)/n,y=base(t),Y=base(T);
   const l=-width*.5,r=width*.5;b.masonry.face([point(t,l,y),point(T,l,y),point(T,r,y),point(t,r,y)],tint(P.paleStone,.88+.13*hash(j,i,seed)),[0,1,0]);
   if(abs(Y-y)>.006)b.masonry.face([point(T,l,y),point(T,r,y),point(T,r,Y),point(T,l,Y)],tint(P.stone,.85),mul(u,Y>y?-1:1));
  }
  const wallSections=max(1,ceil(len/5.2));for(const dir of [-1,1])for(let j=0;j<wallSections;j++){
   const t=j/wallSections,T=(j+1)/wallSections,top=max(base(t),base(T))+1.3;
   const inside=dir*(width*.5-.23),outside=dir*(width*.5+.59);
   const ground=(t,q)=>{const p=point(t,q,0);return min(base(t)-.18,hill(p[0],p[2])-.32);};
   for(const [s,nrm] of [[outside,mul(v,dir)],[inside,mul(v,-dir)]]){const p=point(t,s,ground(t,s)),q=point(T,s,ground(T,s)),r=point(T,s,top),f=point(t,s,top);
    b.plaster.face([p,q,r,f],tint(P.white,.94+.045*hash(j,i+seed,5)),nrm);
    b.roof.face([point(t,s+dir*.08,top-.36),point(T,s+dir*.08,top-.36),point(T,s+dir*.08,top+.03),point(t,s+dir*.08,top+.03)],red?P.pema:P.loam,nrm);}
   for(const v0 of [t,T])b.plaster.face([point(v0,inside,ground(v0,inside)),point(v0,outside,ground(v0,outside)),point(v0,outside,top),point(v0,inside,top)],P.cream,mul(u,v0===t?-1:1));
   b.roof.face([point(t,inside-dir*.05,top+.05),point(T,inside-dir*.05,top+.05),point(T,outside+dir*.08,top+.05),point(t,outside+dir*.08,top+.05)],red?P.pema:P.loam,[0,1,0]);
  }
 }
}
// Deep entrance porches make both switchbacks terminate at a real threshold.
function portal(b,x,y,z,w,d){
 const panel=w*.53,side=(w-panel)*.5,ht=w*.74,dep=d*.78,yy=y+ht;
 const f=hill(x,z);prism(b.masonry,lerp(P.stone,P.cream,.45),x,(y+min(f-.25,y-.15))/2,z,w+.4,max(.33,y-min(f-.25,y-.15)),d+.28);
 for(const s of [-1,1]){prism(b.plaster,P.lime,x+s*(panel/2+side/2),y+ht*.5,z,side,ht,d);
  prism(b.wood,P.pema,x+s*(panel*.5+.13),y+ht*.45,z+d*.53,.33,ht*.89,.7);}
 prism(b.wood,P.reveal,x,y+ht*.40,z-d*.04,panel,ht*.82,.48);
 for(let i=0;i<9;i++)prism(b.wood,tint(P.oak,.69+.13*hash(i,31)),x+panel*(i/9-.44),y+ht*.39,z-d*.04+.27,panel/10,ht*.76,.13);
 for(let i=0;i<3;i++)prism(b.wood,tint(P.bronze,.71),x,y+ht*(.18+.18*i),z-d*.04+.37,panel,.12,.14);
 prism(b.wood,P.ochre,x,yy-.36,z,w+.39,.80,d+.47);prism(b.roof,P.pema,x,yy+.19,z,w+.66,.4,d+.72);
 prism(b.cloth,P.indigo,x,yy-.94,z+d*.48,panel+.55,.31,.65);prism(b.wood,P.cream,x,yy-.65,z+d*.53,w+.4,.10,.25);
 for(let i=0;i<7;i++)prism(b.wood,i%2?P.cream:P.ochre,x+w*(i-3)/7.5,yy-.88,z+d*.55,.18,.22,.15);
}
function foothills(b){
 switchback(b,eastRoute,5.0,72);
 switchback(b,westRoute,3.9,71);
 switchback(b,[[-44,64,30],[-81,48,44],[-54,44,54],[-56,34,62]],3.5,74);
 switchback(b,backRoute,3.8,17);
 portal(b,81.6,67.2,29.5,9.7,6.0);portal(b,-59.0,72.0,23.8,6.5,4.1);
 // A compact portion of the settlement at the foot, deliberately cropped before
 // modern roads/square. Low houses are in courtyards, not a regular prefab grid.
 const small=[[-127,66,21,10,2,'lime',.16],[-103,73,22,11,2,'white',.12],[-86,76,11,9,1,'ochre',.08],
 [-69,76,18,9,2,'lime',.09],[-46,82,21,9,2,'lime',.05],[-31,75,12,8,1,'white',.16],
 [0,72,19,9,2,'ochre',.045],[22,76,17,9,2,'ochre',.025],[45,80,12,7,1,'white',-.07],
 [62,78,19,8,2,'white',-.05],[81,82,13,9,1,'ochre',-.085],[103,76,18,10,2,'lime',-.06],
 [-113,44,16,7,1,'lime',.07],[-89,43,18,7,1,'white',.04],
 [60,54,11,7,1,'ochre',.07],[124,45,14,9,2,'white',-.13],[134,29,11,10,2,'lime',-.10],
 [15,48,17,7,2,'ochre',-.05],[-7,46,12,6,1,'ochre',0],[146,-37,12,9,2,'white',-.12],
 [-117,-53,14,9,2,'white',-.14],[-137,-48,10,8,1,'lime',.03],[124,-48,13,8,1,'lime',-.05]];
 for(let i=0;i<small.length;i++){const[x,z,w,d,rows,color,a]=small[i],H=hill(x,z);house(b,{x,z,w,d,base:max(.5,H-4.8),top:H+4.2+2.6*(rows-1),color,rows,a,taper:.54,band:.61,step:3.32,fh:2.6,s:120+i});}
 // Short white enclosure at the foot, with a simple gateway and open forecourt.
 const pp=[[-131,84],[-94,89],[-52,93],[-11,95],[23,94],[50,92],[80,92],[104,87],[133,76]];
 for(let i=0;i<pp.length-1;i++){const[x,z]=pp[i],[X,Z]=pp[i+1],dx=X-x,dz=Z-z,L=hypot(dx,dz),n=ceil(L/5.3);
  for(let j=0;j<n;j++){const t=j/n,s=(j+1)/n,px=x+dx*t,pz=z+dz*t,qx=x+dx*s,qz=z+dz*s;
   if((px>17&&px<27)||(px< -62&&px> -68))continue;
   const y0=hill(px,pz)-.35,y1=hill(qx,qz)-.35,h=2.65;
   for(const offset of [-.45,.45]){b.plaster.face([[px,y0,pz+offset],[qx,y1,qz+offset],[qx,y1+h,qz+offset],[px,y0+h,pz+offset]],P.lime,[0,0,Math.sign(offset)]);}
   b.roof.face([[px,y0+h,pz-.52],[qx,y1+h,qz-.52],[qx,y1+h,qz+.52],[px,y0+h,pz+.52]],P.pema,[0,1,0]);}}
}
function greens(b){
 function bush(x,z,size,i,tree=false){
  const y=hill(x,z)-.15;
  if(tree){const H=size*1.45;rod(b.green,P.bark,[x,y,z],[x-.13,y+H*1.1,z+.11],size*.085,6,size*.04);
   for(let q=0;q<3;q++){const a=hash(i,q,55)*tau;rod(b.green,tint(P.bark,.82),[x,y+H*.49,z],[x+cos(a)*size*.56,y+H*1.16,z+sin(a)*size*.48],size*.053,4,size*.016);}}
  const n=tree?6:4,cy=tree?y+size*1.49:y+size*.37,baseC=tint(lerp(P.leaf,P.sage,hash(i,0,29)*.74),.76);
  for(let l=0;l<n;l++){const th=tau*(l+.37)/n,amp=l===0?.0:tree?.51:.61,cx=x+size*amp*cos(th),cz=z+size*amp*sin(th),Cy=cy+size*(l===0?.23:.01),w=size*(.48+.34*hash(i,l,11)),h=w*(tree?1.08:.82);
   const ringLo=[],ringHi=[],m=7;for(let j=0;j<m;j++){const a=tau*j/m+.22*hash(i,l,373),r=w*(.80+.23*hash(i+j,l,16));ringLo.push([cx+r*cos(a),Cy-h*.16+.21*h*hash(i,l+j,66),cz+r*sin(a)]);ringHi.push([cx+r*.71*cos(a+.21),Cy+h*(.47+.16*hash(i,l+j,38)),cz+r*.71*sin(a+.21)]);}
   const peak=[cx+w*.07,Cy+h*.83,cz-w*.05],low=[cx,Cy-h*.60,cz],sm=p=>unit([(p[0]-cx)/w,(p[1]-Cy)/h,(p[2]-cz)/w]);for(let j=0;j<m;j++){const k=(j+1)%m,c=tint(baseC,.74+.33*hash(i+l,j,14));b.green.face([low,ringLo[k],ringLo[j]],tint(c,.75),[ringLo[j][0]-cx,-.4,ringLo[j][2]-cz]);
    const f=[ringLo[j],ringLo[k],ringHi[k],ringHi[j]];b.green.face(f,c,[ringLo[j][0]-cx,.2,ringLo[j][2]-cz],f.map(sm));const g=[ringHi[j],ringHi[k],peak];b.green.face(g,tint(c,1.09),[0,1,0],g.map(sm));}}
 }
 // Dense, irregular groves below retaining terraces, interspersed with exposed rock.
 const patches=[[-149,39,20,13,17],[-112,57,24,8,22],[-75,65,18,9,17],[-45,58,18,7,20],[-6,57,22,10,30],[27,59,23,7,15],[56,63,13,6,12],[135,49,15,8,19],[153,19,13,12,16],[-155,-26,21,13,24],[98,-60,31,9,20],[35,-71,24,8,20]];
 let serial=1453;for(const [x,z,w,d,num] of patches)for(let j=0;j<num;j++){const ii=serial++,ph=hash(ii,0,121)*tau,r=sqrt(hash(ii,1,121)),X=x+cos(ph)*w*r,Z=z+sin(ph)*d*r;const tall=hash(ii,2,121)>.34;bush(X,Z,tall?1.28+hash(ii,3,121)*2.08:.73+hash(ii,4,121)*.95,ii,tall);}
 for(let i=0;i<480;i++){const a=hash(i,2,81)*tau,r=.57+.39*hash(i,3,81),[X,Z]=landBoundary(a),x=X*r,z=Z*r,H=hill(x,z);
  if(H<2.1|| (z>64&&z<86&&abs(x)<141)|| (abs(x)<152&&abs(z)<27))continue;
  // Keep the south switchback clear; trees mostly around the foothill belt.
  if(x>25&&x<147&&z>31&&z<72&&H>23)continue;
  if(x< -65&&x>-144&&z>26&&z<63&&H>20)continue;
  if(hash(i,0,112)<.32&&H<12)bush(x,z,1.7+hash(i,1,112)*2.0,i,true);
  else bush(x,z,.45+hash(i,1,113)*1.18,i,false);
 }
}
export async function createModel(){
 if(typeof document==='undefined'&&typeof process!=='undefined'&&process.versions?.node){const {installNodePixels}=await import('./node-pixels.js');installNodePixels();}
 const root=new T.Group();root.name='PotalaPalace_MarpoRi';const mats={};for(const k in materialDefs)mats[k]=matFor(k);
 for(const [name,fn] of [['MarpoRi_rock_and_earth',terrain],['Western_monastic_terraces',palaceWest],['Red_Palace_and_sunning_wall',palaceCore],['Eastern_White_Palace',palaceEast],['Snow_Village_and_switchbacks',foothills],['Highland_vegetation',greens]]){
  const b=archBatch();fn(b);const group=new T.Group();group.name=name;for(const [k,g] of Object.entries(b))if(g.i.length)group.add(g.mesh(name+'_'+k,mats[k]));root.add(group);
 }
 root.scale.setScalar(.010);return {root};
}

