import * as T from 'three';
const {sin,cos,abs,min,max,floor,ceil,hypot,sqrt,PI,atan2}=Math;
const tau=PI*2, clamp=(x,a=0,b=1)=>max(a,min(b,x)),L=(a,b,t)=>a+(b-a)*t;
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,t)=>a.map(v=>v*t),lerp=(a,b,t)=>a.map((v,i)=>L(v,b[i],t)),dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>mul(a,1/(hypot(...a)||1));
function hash(x,y=0,z=0){let n=Math.imul(x|0,0x4b5f6341)^Math.imul(y|0,0x91ce3c9f)^Math.imul(z|0,0x6e223f89)^0x4e67c6a7;n=Math.imul(n^(n>>>15),0x2c1b3c6d);n=Math.imul(n^(n>>>12),0x297a2d39);return((n^(n>>>15))>>>0)/4294967296;}
const C=x=>new T.Color(x).toArray(), tint=(x,v)=>mul(x,v);
const palette={
 silver:C(0xb5bab9), bright:C(0xd0d4d0), stainless:C(0xa5afb0), midnight:C(0x40515c), blue:C(0x627f95), cool:C(0x677d87), slate:C(0x304b59), seam:C(0x46515a), gray:C(0x788991), shade:C(0x40565f),stone:C(0xadaaa2),paving:C(0xbcb8ae),band:C(0x7b827f),cream:C(0xd0c6ae),moss:C(0x607959),olive:C(0x708764),bark:C(0x827466),bronze:C(0x977c54),gold:C(0xb8a27e),amber:C(0xbd9562),dark:C(0x323c3e), asphalt:C(0x555b5a),white:C(0xe5e6dd)
};
const materialDefs={
 glass:['Reflective gray-blue low-E facade glazing',.165,.72], silverGlass:['Silver blue facade glazing',.20,.74], frame:['Brushed stainless steel and aluminum',.30,.72], dark:['Recessed shadow and panel joints',.62,.35], bronze:['Anodized bronze entrance fittings',.36,.56], roof:['Metal roof panels',.59,.45], stone:['Architectural grey granite',.91,0], ground:['Pavement and asphalt',.94,0], green:['Landscape planting',.92,0],
 lobby:['Smoked glass entry walls',.32,.35], canopy:['Satin glass and canopy',.28,.35], service:['Mechanical ventilation grilles',.55,.30]
};
class Batch{
 constructor(){this.p=[];this.n=[];this.c=[];this.i=[];this.cache=new Map();}
 vertex(p,n,c){const col=c.map(x=>Math.round(clamp(x)*255)),q=(x,a)=>Math.round(x*a),key=[...p.map(x=>q(x,5000)),...n.map(x=>q(x,2000)),...col].join(';');const found=this.cache.get(key);if(found!==undefined)return found;const id=this.p.length/3;this.p.push(...p);this.n.push(...n);this.c.push(...col);this.cache.set(key,id);return id}
 face(points,color,normal=null){let n=norm(cross(sub(points[1],points[0]),sub(points[2],points[0])));if(hypot(...n)<.5)return;
 const rev=normal&&dot(n,normal)<0;if(rev)n=mul(n,-1);const col=Array.isArray(color[0])?color:points.map(()=>color);const a=points.map((p,i)=>this.vertex(p,n,col[i]));
 for(let j=1;j+1<a.length;j++)this.i.push(a[0],a[rev?j+1:j],a[rev?j:j+1]);}
 finish(name,mat){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('color',new T.Uint8BufferAttribute(this.c,3,true));g.setIndex(this.i);g.computeBoundingSphere();const m=new T.Mesh(g,mat);m.name=name;return m;}
}
const newB=()=>Object.fromEntries(Object.keys(materialDefs).map(k=>[k,new Batch()])),mats=()=>Object.fromEntries(Object.entries(materialDefs).map(([k,[name,roughness,metalness]])=>[k,new T.MeshStandardMaterial({name,roughness,metalness,vertexColors:true})]));
function box(b,c,x,y,z,w,h,d,ang=0){
 const p=[];for(const Z of [-.5,.5])for(const Y of [-.5,.5])for(const X of [-.5,.5])p.push([x+X*w*cos(ang)+Z*d*sin(ang),y+Y*h,z-X*w*sin(ang)+Z*d*cos(ang)]);
 for(const t of [[4,5,7,6],[1,0,2,3],[0,4,6,2],[5,1,3,7],[6,7,3,2],[0,1,5,4]])b.face(t.map(i=>p[i]),c);
}
function rod(b,c,A,B,r,n=8,R=r){const d=norm(sub(B,A)),u=norm(cross(abs(d[1])<.9?[0,1,0]:[0,0,1],d)),v=cross(d,u),at=(p,r,a)=>add(p,add(mul(u,r*cos(a)),mul(v,r*sin(a))));for(let i=0;i<n;i++){const a=i*tau/n,t=(i+1)*tau/n;b.face([at(A,r,a),at(A,r,t),at(B,R,t),at(B,R,a)],c);}if(r>0){for(let i=0;i<n;i++){let a=i*tau/n,t=(i+1)*tau/n;b.face([A,at(A,r,a),at(A,r,t)],c,mul(d,-1));}}if(R>0){for(let i=0;i<n;i++){let a=i*tau/n,t=(i+1)*tau/n;b.face([B,at(B,R,t),at(B,R,a)],c,d);}}}
function disk(b,c,x,y,z,r,n=32){for(let i=0;i<n;i++){let a=i*tau/n,t=(i+1)*tau/n;b.face([[x,y,z],[x+r*cos(a),y,z+r*sin(a)],[x+r*cos(t),y,z+r*sin(t)]],c,[0,1,0]);}}
function ellipsoid(b,c,x,y,z,rx,ry,rz,seed=1){const p=(k,j)=>{const a=tau*k/12,s=PI*j/7,r=1+.09*(hash(k,j,seed)-.5);return[x+rx*cos(a)*sin(s)*r,y+ry*cos(s)*r,z+rz*sin(a)*sin(s)*r];};
 for(let i=0;i<12;i++)for(let j=0;j<7;j++){const A=p(i,j),B=p((i+1)%12,j),D=p(i,j+1),E=p((i+1)%12,j+1),cc=tint(c,.85+.21*hash(i,j,seed));let ps=j===0?[A,D,E]:j===6?[A,D,B]:[A,D,E,B];b.face(ps,cc,sub(lerp(A,E,.5),[x,y,z]));}}
function tree(b,x,z,s,seed){rod(b.green,palette.bark,[x,.35,z],[x+.2,s,z],.18,6,.08);for(let i=0;i<4;i++){const a=i*tau/4;ellipsoid(b.green,tint(palette.moss,.87+hash(i,seed)*.25),x+cos(a)*s*.19,s*.93+hash(i,seed,4)*.8,z+sin(a)*s*.18,s*.27,s*.43,s*.27,seed+i);}}
function terrace(b,W,D,offsetX=0,offsetZ=0){const P=palette;
 box(b.ground,P.paving,offsetX,-.95,offsetZ,W,1.8,D);box(b.stone,tint(P.stone,.8),offsetX,-1.83,offsetZ,W+.9,.35,D+.9);
 for(let i=0;i<Math.round(W/3.6);i++){const x=offsetX-W/2+(i+.5)*3.6;box(b.ground,tint(P.band,.76),x,.01,offsetZ,.034,.04,D);}
 for(let i=0;i<Math.round(D/3.6);i++){const z=offsetZ-D/2+(i+.5)*3.6;box(b.ground,tint(P.band,.76),offsetX,.012,z,W,.04,.034);}
}
function lowPavilion(b,x,z,w,d,h,color=palette.gray){const P=palette;box(b.dark,P.dark,x,h/2,z,w-.15,h,d-.15);
 for(const sign of [-1,1])for(const k of [0,1]){const span=k?d:w,face=k?w/2:d/2,n=max(3,Math.round(span/2.4)),floors=max(1,Math.floor(h/4.15));
 const p=(u,Y,pad=0)=>k?[x+sign*(face+pad),Y,z-u*sign]:[x+u*sign,Y,z+sign*(face+pad)],norm=k?[sign,0,0]:[0,0,sign];
 for(let i=0;i<n;i++)for(let j=0;j<floors;j++){const u=L(-span/2,span/2,i/n),U=L(-span/2,span/2,(i+1)/n),y=.2+j*(h-.42)/floors,Y=.2+(j+1)*(h-.42)/floors;b.lobby.face([p(u+.09,y+.45),p(U-.09,y+.45),p(U-.09,Y-.12),p(u+.09,Y-.12)],tint(color,.86+.16*hash(i,j,7+k)),norm);
 b.frame.face([p(u+.07,y,.10),p(U-.03,y,.10),p(U-.03,y+.40,.10),p(u+.07,y+.40,.10)],P.stainless,norm);
 b.frame.face([p(u-.044,y,.12),p(u+.065,y,.12),p(u+.065,Y,.12),p(u-.044,Y,.12)],P.silver,norm);}}
 box(b.roof,P.stone,x,h+.14,z,w+.50,.32,d+.50);box(b.roof,tint(P.stainless,.78),x,h+.55,z,w*.92,.55,d*.92);
 for(const sg of [-1,1])for(const side of [-1,1]){box(b.stone,tint(P.stone,.83),x+sg*(w/2-.26),h*.5,z+side*(d/2-.28),.82,h,.86);box(b.roof,P.dark,x+sg*w*.24,h+.9,z+d*side*.24,w*.24,.36,d*.31);}
 for(let j=0;j<5;j++)box(b.roof,tint(P.stainless,.59),x-w*.27+j*w*.135,h+1.12,z+d*.24,w*.10,.51,d*.18);
}
function group(root,mat,name,fn){const b=newB();fn(b);const g=new T.Group();g.name=name;for(const [k,v] of Object.entries(b))if(v.i.length)g.add(v.finish(name+'_'+k,mat[k]));root.add(g);}


// From a 58 m square (CTBUH), a pair of opposing swept cuts produces a
// six-sided floor footprint; the diagonal axis is constant while the transverse
// dimension contracts almost to a knife edge. South-facing portal passes along Z.
const P=palette,HEIGHT=492,DIAG=58/Math.sqrt(2),H0=430.4,H1=474.0,W0=19.55,W1=29.25;
const thickness=y=>{const t=clamp(y/HEIGHT);return 3.3+(DIAG-3.3)*(1-Math.pow(t,2.18));};
const hw=y=>DIAG-thickness(y),hole=y=>L(W0,W1,clamp((y-H0)/(H1-H0)));
const front=(y,x,side,pad=0)=>[x,y,side*(thickness(y)+pad)];
function panelColor(y,u,k,i){const t=y/HEIGHT,cloud=.07*sin(t*7.6+2.7*u)+.028*sin(u*14+t*16.4)+.022*cos(t*38+u*6);
 const medium=clamp((k===0||k===1?.68:.20)+cloud+.055*(hash(i,k,floor(y/4.8))-.5));
 let base=lerp(P.slate,P.blue,medium);base=lerp(base,P.gray,.14+.06*sin(t*PI));return tint(base,(k===0||k===1?.92:.65)+.07*hash(i,k+12,floor(y/4.4)));}
function planarGlass(b,p,lo,hi,y,Y,k,seed=0){
 if(hi-lo<.22)return;const n=max(1,Math.round((hi-lo)/2.24)),span=hi-lo;
 for(let j=0;j<n;j++){const l=L(lo,hi,j/n),r=L(lo,hi,(j+1)/n),u=(l+.02),v=(r-.02),c=panelColor(y,(j+.5)/n,k,seed+j),c2=tint(c,.97+hash(j,seed,k)*.032);
  const A=p(u,y+.21),B=p(v,y+.21),C=p(v,Y-.14),D=p(u,Y-.14),nn=norm(cross(sub(B,A),sub(D,A)));
  if(hypot(...sub(B,A))>.1&&Y-y>.39)b.glass.face([A,B,C,D],[c2,c,tint(c,1.035),tint(c2,1.015)],nn);
  const q=(a,y)=>p(a,y,.045);
  b.frame.face([q(l,y),q(r,y),q(r,y+.10),q(l,y+.10)],tint(P.silver,.82),nn);
  b.silverGlass.face([q(l,y+.10),q(r,y+.10),q(r,y+.43),q(l,y+.43)],tint(P.gray,.90),nn);
  b.dark.face([q(l-.025,y+.10),q(l+.025,y+.10),q(l+.025,Y-.11),q(l-.025,Y-.11)],P.seam,nn);
  if((floor(y/4.86)+j)%137===73&&y<401)b.silverGlass.face([q(u+.08,Y-.62),q(v-.08,Y-.62),q(v-.08,Y-.33),q(u+.08,Y-.33)],tint(P.slate,.78),nn);
 }
}
function body(b){
 const controls=Array.from({length:102},(_,i)=>i*HEIGHT/101);
 controls.push(H0,H1,420.5,477.1,486.5,6.0,9.4,13.1);
 const ys=[...new Set(controls)].sort((a,b)=>a-b);
 const spanFace=(side,y,Y,xl,xr,Xl,Xr,k,seed)=>{
  if(max(xr-xl,Xr-Xl)<.035)return;
  const up=(Y-y);const p=(u,v,pad=0)=>{const t=clamp((v-y)/up),x=L(L(xl,xr,u),L(Xl,Xr,u),t);return front(v,x,side,pad);};
  const outward=[0,.05,side];b.dark.face([p(0,y,-.07),p(1,y,-.07),p(1,Y,-.07),p(0,Y,-.07)],tint(P.midnight,.73),outward);const span=(xr-xl+Xr-Xl)/2,n=max(1,ceil(span/2.28));
  for(let j=0;j<n;j++){
   const t=j/n,T=(j+1)/n,l=t+.015/n,r=T-.015/n,yg=min(.22,up*.12),Yg=min(.16,up*.09),cc=panelColor(y,(j+.5)/n,k,j+seed);
   const points=side===1?[p(l,y+yg),p(r,y+yg),p(r,Y-Yg),p(l,Y-Yg)]:[p(r,y+yg),p(l,y+yg),p(l,Y-Yg),p(r,Y-Yg)];
   b.silverGlass.face(points,[cc,cc,tint(cc,1.03),tint(cc,1.02)],outward);
   const xx=(t+T)/2;const d=.038/max(.30,span);b.dark.face([p(t-d,y,.018),p(t+d,y,.018),p(t+d,Y,.018),p(t-d,Y,.018)],tint(P.seam,.78),outward);
   b.frame.face([p(t,y,.065),p(T,y,.065),p(T,y+yg,.065),p(t,y+yg,.065)],tint(P.stainless,.84+.055*hash(j,seed,k)),outward);
   b.silverGlass.face([p(t,Y-Yg,.025),p(T,Y-Yg,.025),p(T,Y,.025),p(t,Y,.025)],tint(P.gray,.83),outward);
  }
 };
 for(let i=0;i+1<ys.length;i++){const y=ys[i],Y=ys[i+1],a=hw(y),A=hw(Y),portal=y>=H0-.001&&Y<=H1+.001;
  for(const side of [1,-1]){
   if(portal){
    spanFace(side,y,Y,-a,-hole(y),-A,-hole(Y),side>0?0:1,i*23);
    spanFace(side,y,Y,hole(y),a,hole(Y),A,side>0?0:1,i*23+77);
   }else spanFace(side,y,Y,-a,a,-A,A,side>0?0:1,i*23);
   // The two preserved square faces on each flank follow a true diagonal plane
   // in plan, clipped by the curved boundary. Glazing is separately faceted.
   for(const flank of [-1,1]){const q=(t,v,pad=0)=>{const W=thickness(v),X=DIAG-W*t,Z=W*t;
    return [flank*(X+pad*.7071),v,side*(Z+pad*.7071)];},span=(thickness(y)+thickness(Y))*Math.SQRT2/2,n=max(1,ceil(span/2.24)),out=[flank,0,side];
    b.dark.face([q(0,y,-.075),q(1,y,-.075),q(1,Y,-.075),q(0,Y,-.075)],tint(P.midnight,.70),out);
    for(let j=0;j<n;j++){const u=j/n,U=(j+1)/n,d=.019/n,w=Y-y,g0=min(.21,w*.1),g1=min(.16,w*.08),cc=panelColor(y,(j+.5)/n,flank*side===1?2:3,i*n+j);
     b.glass.face([q(u+d,y+g0),q(U-d,y+g0),q(U-d,Y-g1),q(u+d,Y-g1)],[tint(cc,.95),cc,tint(cc,1.015),tint(cc,.98)],out);
     b.frame.face([q(u,y,.063),q(U,y,.063),q(U,y+g0,.063),q(u,y+g0,.063)],tint(P.stainless,.85),out);
     b.dark.face([q(u-d,y,.027),q(u+d,y,.027),q(u+d,Y,.027),q(u-d,Y,.027)],P.seam,out);
     b.silverGlass.face([q(u,Y-g1,.014),q(U,Y-g1,.014),q(U,Y,.014),q(u,Y,.014)],tint(P.gray,.8),out);
    }
   }
  }
  if(y>12&&y<413&&([28,52,76,91].some(f=>Math.abs(y-f*HEIGHT/101)<.4))){for(const side of [-1,1]){
  const w=hw(y)*.73;if(w>1){for(let j=0;j<5;j++){const z=y+.64+j*.29;if(z<Y-.12)b.service.face([front(z,-w,side,.1),front(z,w,side,.1),front(z+.065,w,side,.1),front(z+.065,-w,side,.1)],tint(P.slate,.77),[0,0,side]);}}
 }} 
 // Knife-edge metal bead along the uninterrupted diagonal arrises only.
  for(const s of [-1,1]){rod(b.frame,tint(P.stainless,.97),[s*DIAG,y,0],[s*DIAG,Y,0],.145,4,.145);}
  // Edge trims mark where the curved cut intersects the original square prism.
  for(const z of [-1,1])for(const x of [-1,1]){
   const p=[x*hw(y),y,z*thickness(y)],q=[x*hw(Y),Y,z*thickness(Y)];
   rod(b.frame,P.silver,p,q,.13,5,.13);
  }
 }
 // Roof deck over the throat. The silhouette is a rectangular blade viewed
 // broadside; no cap extends beyond the geometric wedge.
 const y=HEIGHT,t=thickness(y),r=hw(y);
 const poly=[[-DIAG,0],[-r,t],[r,t],[DIAG,0],[r,-t],[-r,-t]];
 for(let j=0;j<poly.length;j++){const A=poly[j],B=poly[(j+1)%poly.length];b.roof.face([[0,y,0],[A[0],y,A[1]],[B[0],y,B[1]]],tint(P.stainless,.80),[0,1,0]);
  rod(b.frame,P.silver,[A[0],y,A[1]],[B[0],y,B[1]],.18,6);}
}
function portal(b){
 // Actual four-sided hole: direct sightline through the building, plus proper
 // jamb returns, underside and top of lower observation deck.
 const y0=H0,y1=H1,depth=y=>thickness(y);
 const point=(s,y,z)=>[s*hole(y),y,z*depth(y)];
 for(const s of [-1,1]){const n=12;for(let i=0;i<n;i++){const y=L(y0,y1,i/n),Y=L(y0,y1,(i+1)/n),d=depth(y),D=depth(Y),norm=[-s,.02,0];for(let k=0;k<7;k++){const z=L(-1,1,k/7),Z=L(-1,1,(k+1)/7);
  const A=point(s,y,z),B=point(s,y,Z),C=point(s,Y,Z),Q=point(s,Y,z);const cc=tint(lerp(P.slate,P.stainless,.52),.88+.11*hash(i,k,s));
  b.roof.face([A,B,C,Q],cc,norm);
  if(k>0){const a=add(A,[-s*.07,0,0]),q=add(Q,[-s*.07,0,0]);rod(b.frame,P.stainless,a,q,.075,4);}
 }
 for(const z of [-1,1])rod(b.frame,P.silver,point(s,y,z),point(s,Y,z),.19,5,.17);
 }}
 for(const [y,sign] of [[y0,1],[y1,-1]]){const w=hole(y),d=depth(y),zmax=d-.03,n=24;
  for(let i=0;i<n;i++){const Lx=L(-w,w,i/n),Rx=L(-w,w,(i+1)/n);for(let j=0;j<8;j++){const z=L(-zmax,zmax,j/8),Z=L(-zmax,zmax,(j+1)/8);b.roof.face([[Lx,y,z],[Rx,y,z],[Rx,y,Z],[Lx,y,Z]],tint(P.stainless,.76+.09*hash(i,j,9)),[0,sign,0]);if(j>0)rod(b.frame,tint(P.bright,.78),[Lx,y+sign*.055,z],[Rx,y+sign*.055,z],.048,4);}}
  // Thin continuous metal sill/flashing terminates the edge around the portal.
  for(const z of [-1,1])rod(b.frame,P.bright,[-w,y,z*d],[w,y,z*d],.19,6);
 }
 // On the upper bridge the public observation band is framed by distinct
 // pale metal lines, and a charcoal service strip begins below the aperture.
 for(const s of [-1,1])for(const y of [420.8,423.2,425.5,478.5,481.8,486.9,490.34]){const w=hw(y)-1.1,n=28;
  for(let i=0;i<n;i++){const a=L(-w,w,i/n),A=L(-w,w,(i+1)/n),d=depth(y);
   b.frame.face([[a,y,s*(d+.105)],[A,y,s*(d+.105)],[A,y+.13,s*(d+.105)],[a,y+.13,s*(d+.105)]],tint(P.silver,.93),[0,0,s]);}
 }
}
function ground(b){
 terrace(b,145,137,-3,1);box(b.ground,P.asphalt,0,.054,51,85,.095,13);
 // Low, angular podium surrounding a curved glazed plan; one side is an oblique
 // roof edge rather than copying the tower's footprint.
 lowPavilion(b,-42.5,-7.8,28.5,54.5,15.5,tint(P.gray,.91));lowPavilion(b,43,-18,25.7,44,16.8,tint(P.slate,.94));
 const c=[-23,1,29.8],r=20.5;
 const cyl=(t,y,R=r)=>[c[0]+R*cos(t),y,c[2]+R*sin(t)];
 const n=44;
 // Low granite podium's solid rear slab closes the curved entry at the tower transition.
 box(b.stone,tint(P.stone,.82),-22,6.2,19.6,35,12.4,22);
 for(let i=0;i<n;i++){const t=L(-.13,2.15,i/n),T=L(-.13,2.15,(i+1)/n);for(let j=0;j<3;j++){const y=.36+j*4.7,Y=y+4.55;
 const pts=[cyl(t,y),cyl(T,y),cyl(T,Y),cyl(t,Y)];b.lobby.face(pts,tint(P.cool,.88+.12*hash(i,j)),[cos((t+T)*.5),0,sin((t+T)*.5)]);
  rod(b.frame,P.stainless,cyl(t,y,r+.04),cyl(t,Y,r+.04),.09,4);rod(b.frame,P.stainless,cyl(t,Y,r+.08),cyl(T,Y,r+.08),.11,4);
 }
 b.roof.face([[c[0],14.72,c[2]],cyl(t,14.72),cyl(T,14.72)],P.stone,[0,1,0]);}
 // Entrance portals recessed behind a broad, tapered metallic canopy.
 for(const [xx,zz,w] of [[11,43,18.5],[-21,41,12.9]]){const front=zz+2.35;box(b.dark,P.dark,xx,4.55,zz-2.6,w,9.0,6.4);
  for(const k of [-1,-.5,0,.5,1])box(b.lobby,tint(P.blue,.58),xx+k*w*.39,4.32,front-.25,w*.165,8.6,.45);
  for(const k of [-1,-.6,-.2,.2,.6,1])box(b.frame,P.stainless,xx+k*w*.46,4.35,front-.02,.13,8.62,.36);
  const y=8.85;for(const [X,Z] of [[xx-w/2,zz],[xx+w/2,zz]])box(b.stone,P.stone,X,4.5,Z,1.4,9,1.4);
  b.roof.face([[xx-w/2-1.25,y,zz-2.8],[xx+w/2+.68,y,zz-2.8],[xx+w/2+1.35,y+.45,front+3.8],[xx-w/2-1.8,y+.45,front+3.8]],P.stainless,[0,1,0]);
  b.frame.face([[xx-w/2-1.8,y+.16,front+3.8],[xx+w/2+1.35,y+.16,front+3.8],[xx+w/2+1.35,y+.45,front+3.8],[xx-w/2-1.8,y+.45,front+3.8]],P.silver,[0,0,1]);
 }
 for(const [x,z] of [[-55,42],[50,39],[-57,-43],[39,-52],[-9,-52],[54,-36],[-51,56],[51,57]]){box(b.stone,P.band,x,.39,z,12.3,.75,7.4);box(b.green,P.moss,x,.75,z,11.7,.18,6.9);for(let j=0;j<3;j++){tree(b,x+j*3.5-3.5,z,3.7+hash(j,floor(x))*1.1,floor(x+j*3));}}
}
export function createModel(){const root=new T.Group();root.name='ShanghaiWorldFinancialCenter';const m=mats();group(root,m,'SweptSquareCurtainWall',body);group(root,m,'ThroughApertureAndSkywalk',portal);group(root,m,'CenturyAvenuePodium',ground);root.scale.setScalar(.005);return{root};}

