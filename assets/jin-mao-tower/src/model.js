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


// 421 m / 88 storeys as cited by SOM. The annotated tier heights follow the
// published 16/14/12/10 and 8..1 arithmetic, not invented equal-height slabs.
const P=palette;
const floors=[16,14,12,10,8,7,6,5,4,3,2,1];
const a=[29.0,28.45,27.6,26.5,25.2,23.8,22.45,20.8,19.0,17.0,14.8,12.8];
const H=[0];for(const n of floors)H.push(H.at(-1)+n*4.08);
function contour(r){
 // Chamfered eight-faced core, four symmetrically repeated projecting bay pairs.
 // The orthogonal flat parts do not turn when a tier is set back.
 let f=[];const q=[[-r*.72,r-.28],[-r*.31,r-.28],[-r*.31,r-1.46],[-r*.056,r-1.46],[-r*.056,r+.72],[r*.056,r+.72],[r*.056,r-1.46],[r*.31,r-1.46],[r*.31,r-.28],[r*.72,r-.28]];
 for(let k=0;k<4;k++){const a=k*PI/2;for(const [x,z] of q)f.push([x*cos(a)+z*sin(a),-x*sin(a)+z*cos(a)]);}
 return f;
}
const pt=(p,y)=>[p[0],y,p[1]];
const walls=(b,r,y,Y,cc)=>{const c=contour(r);for(let i=0;i<c.length;i++){const j=(i+1)%c.length,p=c[i],q=c[j];b.face([pt(p,y),pt(q,y),pt(q,Y),pt(p,Y)],cc,[p[0]+q[0],0,p[1]+q[1]]);}};
function cap(b,r,R,y,Y,cc){const c=contour(r),d=contour(R);for(let i=0;i<c.length;i++){const j=(i+1)%c.length;b.face([pt(c[i],y),pt(c[j],y),pt(d[j],Y),pt(d[i],Y)],cc,[0,1,0]);}}
function tower(b){
 const glass=(f,i,k)=>{const z=f/88,t=.50+.075*sin(5*z+.4)+.095*sin(.39*i+.13*k)+.048*(hash(f,i,k)-.5);const base=lerp(P.midnight,P.blue,clamp(t));return tint(base,.87+.10*hash(i,f,54));};
 let ff=0;
 for(let s=0;s<floors.length;s++){const radius=a[s],bottom=H[s]+(s===0?.1:0),top=H[s+1],poly=contour(radius),num=floors[s];
  // Dark solid substrate behind separated strips removes gaps at oblique viewing.
  walls(b.dark,radius-.30,bottom,top,tint(P.midnight,.71));
  for(let f=0;f<num;f++,ff++){
   const y=L(bottom,top,f/num),Y=L(bottom,top,(f+1)/num);
   for(let k=0;k<poly.length;k++){const q=poly[k],Q=poly[(k+1)%poly.length];const A=pt(q,y),B=pt(Q,y),vec=sub(B,A),width=hypot(vec[0],vec[2]),d=norm([vec[2],0,-vec[0]]),nn=dot(d,[q[0]+Q[0],0,q[1]+Q[1]])>=0?d:mul(d,-1);
    const q0=(u,v,pad=0)=>add(lerp(pt(q,v),pt(Q,v),u),mul(nn,pad));
    const id=k%10,side=id===9,small=width<1.02,centerRib=id===4,flankRib=small||id===1||id===3||id===5||id===7;
    // Corner cuts carry broader silver diagonal vertical strips. Slender subdivisions
    // are drawn with independent glass panels, knife fins and spandrel bands.
    const N=max(1,ceil(width/(side?2.0:1.72)));
    if(small||centerRib||id===1||id===3||id===5||id===7){const c=centerRib?P.stainless:tint(P.silver,.83);b.frame.face([q0(0,y,.06),q0(1,y,.06),q0(1,Y,.06),q0(0,Y,.06)],c,nn);
      if(centerRib)for(const u of [.15,.86])b.dark.face([q0(u-.018,y,.08),q0(u+.018,y,.08),q0(u+.018,Y,.08),q0(u-.018,Y,.08)],P.seam,nn);
      continue;}
    for(let i=0;i<N;i++){
      const u=i/N,U=(i+1)/N,g=(U-u)*.046,y0=y+.58,Y0=Y-.18,co=glass(ff,k*17+i,s),co2=tint(co,.93+.08*hash(ff,i,k));
      b.glass.face([q0(u+g,y0),q0(U-g,y0),q0(U-g,Y0),q0(u+g,Y0)],[co2,co, tint(co,1.02),tint(co2,1.03)],nn);
      b.silverGlass.face([q0(u+g,y+.10,.014),q0(U-g,y+.10,.014),q0(U-g,y0,.014),q0(u+g,y0,.014)],tint(P.gray,.84+.16*hash(k,ff,10)),nn);
      const fin=(side?.097:.112)/width,ext=side?.23:.44;
      b.frame.face([q0(u-fin,y,.055),q0(u+fin,y,.055),q0(u+fin,Y,.055),q0(u-fin,Y,.055)],tint(P.silver,.91),nn);
      b.frame.face([q0(u-.048/width,y,.055),q0(u-.048/width,y,ext),q0(u-.048/width,Y,ext),q0(u-.048/width,Y,.055)],tint(P.stainless,.78));
      b.frame.face([q0(u-.048/width,y,ext),q0(u+.048/width,y,ext),q0(u+.048/width,Y,ext),q0(u-.048/width,Y,ext)],P.bright,nn);
      if((ff%8===0||f===num-1)&&i<N-1){const inset=.29/width,y1=Y-.66;b.frame.face([q0(u+g,y1,.11),q0(U-g,y1,.11),q0(U-g,y1+.19,.11),q0(u+g,y1+.19,.11)],tint(P.stainless,.93),nn);}
    }
    for(const [y0,ht,color,pad] of [[y,.13,P.seam,.034],[y+.50,.086,P.silver,.08],[Y-.19,.115,P.stainless,.09]])b.frame.face([q0(0,y0,pad),q0(1,y0,pad),q0(1,y0+ht,pad),q0(0,y0+ht,pad)],color,nn);
    if(flankRib){const u=0.045,rr=min(.16,.23/width);b.frame.face([q0(u-rr,y,.16),q0(u+rr,y,.16),q0(u+rr,Y,.16),q0(u-rr,Y,.16)],P.bright,nn);}
    if(ff>=52&&(ff===52||ff===53||ff===77||ff===84)){for(let j=0;j<4;j++){const V=y+.96+j*.48;b.service.face([q0(.02,V,.055),q0(.98,V,.055),q0(.98,V+.085,.055),q0(.02,V+.085,.055)],tint(P.dark,.88),nn);}}
   }
  }
  // A visible landing terrace between segments. Its perimeter tilts outward and
  // brighter spandrels collect light, characteristic of the pagoda silhouette.
  walls(b.frame,radius+.55,top-.66,top-.12,P.stainless);
  cap(b.roof,radius+.55,s===floors.length-1?12.1:a[s+1]+.12,top-.12,top+.05,tint(P.stainless,.78));
  for(let k=0;k<poly.length;k++){if(k%10!==0&&k%10!==8&&k%10!==9)continue;const A=pt(poly[k],top-.95),B=pt(poly[(k+1)%poly.length],top-.95),d=norm([A[0]+B[0],0,A[2]+B[2]]);let n=max(2,ceil(hypot(...sub(A,B))/1.8));
    for(let j=0;j<n;j++){const q=add(lerp(A,B,(j+.2)/n),mul(d,.50));rod(b.frame,P.silver,q,add(q,[0,1.34,0]),.17,4,.11);}
  }
 }
}
function crown(b){
 const rings=[[359.04,12.05,368.0],[368.0,10.05,376.5],[376.5,7.6,384.75],[384.75,5.2,393.05],[393.05,2.92,401.0]];
 for(let j=0;j<rings.length;j++){const [y,r,Y]=rings[j],R=r*.91,p=contour(r),q=contour(R);
  for(let i=0;i<p.length;i++){const n=(i+1)%p.length,A=pt(p[i],y),B=pt(p[n],y),C=pt(q[n],Y),D=pt(q[i],Y),nn=norm([A[0]+B[0],0,A[2]+B[2]]);
   b.silverGlass.face([A,B,C,D],tint(P.slate,.66+.17*hash(i,j)),nn);
   for(let k=1;k<=3;k++){const u=k/4,AA=lerp(A,B,u),DD=lerp(D,C,u);rod(b.frame,P.stainless,add(AA,mul(nn,.20)),add(DD,mul(nn,.20)),.19,4,.105);}
   for(let j=0;j<3;j++){const t=(j+.13)/3,U=(j+.25)/3;b.frame.face([add(lerp(A,D,t),mul(nn,.09)),add(lerp(B,C,t),mul(nn,.09)),add(lerp(B,C,U),mul(nn,.09)),add(lerp(A,D,U),mul(nn,.09))],P.silver,nn);}
  }
  cap(b.frame,R,j===rings.length-1?1.76:rings[j+1][1],Y,Y+.16,P.stainless);
  cap(b.roof,R+.13,R-.22,Y-.24,Y+.03,tint(P.stainless,.93));for(let k=0;k<8;k++){const p=k*tau/8;rod(b.frame,P.silver,[sin(p)*R,Y-.8,cos(p)*R],[sin(p)*(R+.25),Y+.66,cos(p)*(R+.25)],.18,5,.10);}
  for(let k=0;k<8;k++){const ph=k*tau/8,A=[sin(ph)*r*.94,y,cos(ph)*r*.94],B=[sin(ph)*R*.96,Y+.5,cos(ph)*R*.96];rod(b.frame,P.bright,A,B,.26,5,.19);}
 }
 for(let k=0;k<4;k++){const ph=k*tau/4;const path=[[0,387],[5.4,390.5],[7,398.1],[5.6,400.3],[3.35,400.3]];
  for(let j=0;j+1<path.length;j++){const A=path[j],B=path[j+1];rod(b.frame,P.silver,[sin(ph)*A[0],A[1],cos(ph)*A[0]],[sin(ph)*B[0],B[1],cos(ph)*B[0]],.28,6,.19);}
  rod(b.frame,P.silver,[sin(ph)*5.4,390.5,cos(ph)*5.4],[sin(ph)*5.25,399.2,cos(ph)*5.25],.17,5);
 }
 rod(b.frame,P.bright,[0,399.2,0],[0,405.4,0],1.35,12,.63);rod(b.frame,P.bright,[0,404.6,0],[0,414.4,0],.65,12,.27);rod(b.frame,P.bright,[0,414.4,0],[0,420.5,0],.27,10,.025);
}
function entry(b,sign=1){
 const z=29.4*sign,P=palette,base=3.2,width=15.2,R=width/2,depth=13.8,dy=3.8;
 const curve=u=>[R*u,10.35+dy*(1-u*u),z];
 for(const x of [-7.15,7.15]){box(b.stone,P.stone,x,5.55,z+sign*7.7,1.65,10.9,1.75);
  for(const y of [1.0,4.7,9.4,10.5])box(b.stone,tint(P.band,.65),x,y,z+sign*7.7,1.71,.21,1.82);}
 for(let j=0;j<14;j++){const za=z+sign*(depth*j/14),zz=z+sign*(depth*(j+1)/14);
  for(let i=0;i<23;i++){const u=L(-1,1,i/23),v=L(-1,1,(i+1)/23),A=curve(u),B=curve(v);
   b.canopy.face([[A[0],A[1],za],[B[0],B[1],za],[B[0],B[1],zz],[A[0],A[1],zz]],tint(P.gray,.94+.041*(j%2)),[0,1,0]);}
  for(let i=0;i<20;i++){const A=curve(L(-1,1,i/20)),B=curve(L(-1,1,(i+1)/20));rod(b.frame,P.silver,[A[0],A[1]-.10,za],[B[0],B[1]-.10,za],j===0||j===13?.29:.145,5);}
 }
 for(const i of [-1,-.66,-.33,0,.33,.66,1]){const Q=curve(i);rod(b.frame,P.stainless,[Q[0],Q[1]-.16,z],[Q[0],Q[1]-.16,z+sign*depth],.12,5);}
 // Moon-ring glass entry and bronze gridded screens, drawn as actual ring frames.
 const z0=z+sign*.74,h=9.2;box(b.lobby,tint(P.midnight,.82),0,h/2,z0,12.8,h,1.0);
 const r=4.1,m=5.1;for(let i=0;i<44;i++){const a=tau*i/44,B=tau*(i+1)/44;rod(b.bronze,P.gold,[r*cos(a),m+r*sin(a),z0+sign*.66],[r*cos(B),m+r*sin(B),z0+sign*.66],.16,6);}
 for(let i=-6;i<=6;i++){box(b.bronze,P.bronze,i*.94,4.5,z0+sign*.60,.085,8.85,.22);}
 for(let j=1;j<=10;j++)box(b.bronze,P.bronze,0,j*.83,z0+sign*.62,12.5,.085,.22);
 box(b.dark,P.dark,0,1.85,z0+sign*.82,4.1,3.7,.38);for(const x of [-2.1,-.67,.67,2.1])box(b.bronze,P.gold,x,1.85,z0+sign*1.05,.085,3.6,.20);
}
function base(b){
 terrace(b,137,127,0,-4);box(b.ground,P.asphalt,0,.06,47,75,.12,13);box(b.ground,P.asphalt,0,.062,-50,90,.12,13);
 lowPavilion(b,-41.0,-10.2,24,57,21,P.slate);lowPavilion(b,40.2,-9,25,54,23,P.gray);
 box(b.stone,P.stone,-43.8,8.4,-36.5,24,16.6,4.5);
 box(b.stone,P.stone,42,8.4,-35,24,16.6,4.2);
 // Dark stone base panels beneath the glass tick marks; hotel lobby has bronze-ring canopy.
 for(const sign of [-1,1])for(const side of [-1,1]){for(let k=0;k<5;k++){const l=sign*(6+k*3.4),z=side*29.5;box(b.stone,tint(P.stone,.65+.065*hash(sign,k,side)),l,1.9,z,3.28,3.62,.42);box(b.bronze,P.dark,l,3.64,z,3.2,.17,.48);}}
 entry(b,1);
 for(const [x,z] of [[-45.8,35],[45.8,35],[-52,-47],[53,-46],[-56,47],[56,47],[-49,53],[46,55]]){
  box(b.stone,tint(P.dark,.72),x,.62,z,13.4,1.23,7.7);box(b.green,P.moss,x,1.17,z,12.8,.23,7.12);for(let j=0;j<3;j++)ellipsoid(b.green,tint(P.olive,.86+.12*hash(x,j)),x-3.9+j*3.9,1.95,z,2.5,.90,2.7,j+7);}
 for(let i=0;i<6;i++){const x=-56+i*22.4;tree(b,x,-56,4.3+hash(i,99)*.8,i+32);}
}
export function createModel(){const root=new T.Group();root.name='JinMaoTower';const m=mats();group(root,m,'PagodaCurtainwallSetbacks',tower);group(root,m,'StainlessSteelCrownAndSpire',crown);group(root,m,'GraniteLobbyRetailPodium',base);root.scale.setScalar(.005);return{root};}

