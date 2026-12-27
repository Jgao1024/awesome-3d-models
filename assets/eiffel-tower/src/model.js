import * as T from 'three';

// Tour Eiffel, Paris. Original daytime exterior study, c.2017, not an engineering survey.
// Dimensions below are in metres. One gallery unit represents 100 m.
// Primary references (facts only, not model geometry, photos, material maps or design drawings):
// https://www.toureiffel.paris/en/the-monument/key-figures
// https://www.toureiffel.paris/en/the-monument/history
// https://www.toureiffel.paris/en/news/history-and-culture/300-330-meters-story-towers-height
// https://www.toureiffel.paris/en/news/130-years/what-colors-has-tower-sported-over-years
// https://www.toureiffel.paris/en/news/130-years/what-eiffel-tower-made
// Exterior silhouette, ornamental construction, cabins and towerside facilities are interpreted,
// not a historical laser scan. The 1968–2019 coating over puddled iron is not bare shiny steel.
// The 324 m aerial belongs with the three-shade pre-2019 finish (not the 330 m DAB+ mast).
// Everything is generated: no downloaded mesh, image texture, nocturnal installation or custom shader.

const v=(x,y,z)=>new T.Vector3(x,y,z), UP=v(0,1,0), F=v(0,0,1), R=v(1,0,0);
const offset=(p,t,d)=>p.clone().addScaledVector(t,d), lerp=(a,b,t)=>a.clone().lerp(b,t);
const circle=Math.PI*2, sign=[-1,1];
const front=(i,x,y,z)=>[v(x,y,z),v(z,y,-x),v(-x,y,-z),v(-z,y,x)][i];
const normal=i=>front(i,0,0,1);
const sts=[[0,61.3,38.7],[6,58.9,36.8],[18,53.7,32.9],[30,48.4,29.1],[42,43.3,25.4],
  [52,38.9,22.5],[57,36.7,21.15],[69,32.35,18.4],[81,28.5,15.7],[93,24.8,13],[105,21.55,10.4],[115,19.1,8.9]];
const shaft=[[115,17.0],[124,15.8],[136,14.1],[148,12.65],[160,11.24],[172,10.03],
  [184,9.05],[196,8.19],[208,7.48],[220,6.86],[232,6.34],[244,5.93],[256,5.55],[268,5.23],[275,5.12]];
const val=(table,y,col=1)=>{let i=1;while(i<table.length-1&&y>table[i][0])i++;
  const a=table[i-1],b=table[i],s=Math.max(0,Math.min(1,(y-a[0])/(b[0]-a[0])));return a[col]+(b[col]-a[col])*s};
const out=y=>val(sts,y,1),inn=y=>val(sts,y,2),half=y=>(out(y)-inn(y))/2,center=y=>(out(y)+inn(y))/2,rad=y=>val(shaft,y);
const coat=y=>y<62?'base':y<152?'middle':'high';
const palette={
  base:[0x6d5b4b,.62,.09,'Lower | dark tower-brown enamel'],
  middle:[0x826e59,.57,.09,'Middle | muted bronze-brown enamel'],
  high:[0x96816b,.54,.10,'Upper | light tower-brown enamel'],
  recess:[0x51473d,.69,.065,'Recessed seams | shaded brown enamel'],
  rim:[0x8c7762,.47,.12,'Flange rims | satin paint'],
  brass:[0x94754b,.54,.39,'Frieze | muted gilding'],
  galvanized:[0x8c9292,.36,.66,'Lift rail | galvanized metal'],
  roof:[0x615b53,.74,.12,'Gallery roofs | weathered metal'],
  glass:[0x37484b,.20,.18,'Glazing | cool smoked grey'],
  lightglass:[0x687974,.25,.17,'Glazing | sky reflection'],
  red:[0x7c3d33,.49,.13,'First-floor pavilions | oxide red'],
  ochre:[0x9a6644,.53,.13,'Lift cars | warm enamel'],
  stone:[0xaa9e8a,.88,.015,'Limestone | warm buff'],
  s_dark:[0x83796b,.85,.018,'Masonry | joints and plinth'],
  ivory:[0xc3b9a4,.57,.18,'Aerial | weathered off-white composite and metal']
};
const material=k=>{const [color,roughness,metalness,name]=palette[k];const m=new T.MeshStandardMaterial({color,roughness,metalness});m.name=name;return m};
const rect=(a,b)=>[[-a/2,-b/2],[a/2,-b/2],[a/2,b/2],[-a/2,b/2]];
// Build a closed monolithic I section rather than intersecting cylinders or 3 overlaying boxes.
const isection=(w,d,t,f)=>[[-w/2,-d/2],[w/2,-d/2],[w/2,-d/2+f],[t/2,-d/2+f],[t/2,d/2-f],[w/2,d/2-f],[w/2,d/2],[-w/2,d/2],[-w/2,d/2-f],[-t/2,d/2-f],[-t/2,-d/2+f],[-w/2,-d/2+f]];
const triangulations=new Map();
function capFaces(poly){
  if(poly.length===4)return [[0,1,2],[0,2,3]];
  // Section dimensions may vary, but this rectilinear I outline always has the same valid ears.
  const key=poly.length===12?'I':poly.length===24?'I rolled edge':poly.map(q=>q.join(',')).join('/');
  if(!triangulations.has(key))triangulations.set(key,T.ShapeUtils.triangulateShape(poly.map(([x,y])=>new T.Vector2(x,y)),[]));
  return triangulations.get(key)
}
export function createModel(){
  const root=new T.Group();root.name='TourEiffel_Paris_2017';root.scale.setScalar(.01);
  const mats=new Map(),groups=new Map();let parts,group;
  function layer(name){group=new T.Group();group.name=name;root.add(group);parts=new Map();groups.set(group,parts)}
  function bucket(m){if(!parts.has(m))parts.set(m,{p:[],n:[],i:[]});return parts.get(m)}
  // Flat normals separate adjacent webs, precisely as a folded or riveted section catches light.
  function face(m,ps,outward){
    const b=bucket(m),a=ps[0],nn=new T.Vector3().crossVectors(ps[1].clone().sub(a),ps[2].clone().sub(a));
    if(nn.lengthSq()<1e-16)return;
    const reverse=outward&&nn.dot(outward)<0;if(reverse)nn.negate();nn.normalize();
    const j=b.p.length/3;for(const p of ps){b.p.push(p.x,p.y,p.z);b.n.push(nn.x,nn.y,nn.z)}
    for(let i=1;i<ps.length-1;i++)if(reverse)b.i.push(j,j+i+1,j+i);else b.i.push(j,j+i,j+i+1)
  }
  function axes(a,b,hint=F){
    const d=b.clone().sub(a).normalize();let n=hint.clone().addScaledVector(d,-d.dot(hint));
    if(n.lengthSq()<.00001){const other=Math.abs(d.x)<.90?R:UP;n=other.clone().addScaledVector(d,-d.dot(other))}
    n.normalize();const u=d.clone().cross(n).normalize();return {d,n,u}
  }
  function section(m,a,b,poly,hint=F,doCap=true){
    if(a.distanceToSquared(b)<1e-10)return;const {d,n,u}=axes(a,b,hint);
    const A=poly.map(([x,y])=>a.clone().addScaledVector(u,x).addScaledVector(n,y)),B=A.map(p=>p.clone().add(b).sub(a));
    for(let i=0;i<poly.length;i++){const j=(i+1)%poly.length,dy=poly[j][1]-poly[i][1],dx=poly[j][0]-poly[i][0];
      face(m,[A[i],A[j],B[j],B[i]],u.clone().multiplyScalar(dy).addScaledVector(n,-dx))}
    if(doCap){
      if(poly.length===4){face(m,A,d.clone().negate());face(m,B,d)}
      else for(const [pts,no] of [[A,d.clone().negate()],[B,d]]){
        const batch=bucket(m),j0=batch.p.length/3;
        for(const p of pts){batch.p.push(p.x,p.y,p.z);batch.n.push(no.x,no.y,no.z)}
        for(const tr of capFaces(poly)){
          const [i,j,k]=tr,correct=pts[j].clone().sub(pts[i]).cross(pts[k].clone().sub(pts[i])).dot(no)>0;
          batch.i.push(j0+i,j0+(correct?j:k),j0+(correct?k:j))}
      }
    }
  }
  function bar(m,a,b,width,depth=width,hint=F){section(m,a,b,rect(width,depth),hint)}
  function I(m,a,b,w,d,hint=F){
    let pp=isection(w,d,Math.max(.043,.21*w),Math.max(.044,.17*d));
    // On substantial rolled sections the narrow break at each edge catches a line of sunlight.
    if(w>.49){const before=pp,cut=.031*Math.min(w,d);
      pp=before.flatMap((pt,i)=>[before[(i+before.length-1)%before.length],before[(i+1)%before.length]].map(q=>{
        const dx=q[0]-pt[0],dy=q[1]-pt[1],a=Math.min(.24,cut/Math.hypot(dx,dy));return [pt[0]+a*dx,pt[1]+a*dy]}))}
    section(m,a,b,pp,hint)
  }
  function box(m,x,y,z,w,h,d){bar(m,v(x,y-h/2,z),v(x,y+h/2,z),w,d,F)}
  function conic(m,a,b,ra,rb,n=12,caps=true){
    const {d,n:nor,u}=axes(a,b,F),A=[],B=[],dirs=[];
    for(let i=0;i<n;i++){const ang=circle*i/n,dir=u.clone().multiplyScalar(Math.cos(ang)).addScaledVector(nor,Math.sin(ang));dirs.push(dir);A.push(offset(a,dir,ra));B.push(offset(b,dir,rb))}
    for(let i=0;i<n;i++){const j=(i+1)%n;face(m,[A[i],A[j],B[j],B[i]],dirs[i].clone().add(dirs[j]))}
    if(caps){face(m,A,d.clone().negate());face(m,B,d)}
  }
  function stud(p,n,r=.13){
    // A small, compressed hot-rivet dome. Smooth shared normals rather than tiny metal cubes.
    const b=bucket('rim'),axis=axes(p,offset(p,n,1),UP),N=7,start=b.p.length/3;
    const add=(p,n)=>{b.p.push(p.x,p.y,p.z);b.n.push(n.x,n.y,n.z)};
    for(const [radius,height,nx,ny] of [[1,0,1,.18],[.79,.48,.68,.74]]){
      for(let i=0;i<N;i++){const rad=axis.u.clone().multiplyScalar(Math.cos(i*circle/N)).addScaledVector(axis.n,Math.sin(i*circle/N));
        add(offset(offset(p,rad,r*radius),n,r*height),rad.clone().multiplyScalar(nx).addScaledVector(n,ny).normalize())}}
    add(offset(p,n,r*.74),n);const apex=start+2*N;
    for(let i=0;i<N;i++){const j=(i+1)%N;
      b.i.push(start+i,start+N+j,start+j, start+i,start+N+i,start+N+j, start+N+i,apex,start+N+j)}
  }
  function bandPoly(m,p0,p1){const n=p0.length;for(let i=0;i<n;i++){
    const j=(i+1)%n,mid=lerp(p0[i],p0[j],.5);face(m,[p0[i],p0[j],p1[j],p1[i]],v(mid.x,0,mid.z))}}
  function oct(r,bevel,y){const t=r-bevel;
    return [[-t,-r],[t,-r],[r,-t],[r,t],[t,r],[-t,r],[-r,t],[-r,-t]].map(([x,z])=>v(x,y,z))}
  function deck(m,y,h,r,bev,inner=0){
    const bottom=oct(r,bev,y-h),top=oct(r,bev,y);bandPoly(m,bottom,top);
    if(!inner){face(m,top,UP);face(m,bottom,UP.clone().negate());return}
    const ib=oct(inner,Math.min(inner*.21,bev),y-h),it=oct(inner,Math.min(inner*.21,bev),y);
    for(let i=0;i<top.length;i++){let j=(i+1)%top.length;face(m,[top[i],top[j],it[j],it[i]],UP);
      face(m,[bottom[i],bottom[j],ib[j],ib[i]],UP.clone().negate());
      const mid=lerp(ib[i],ib[j],.5);face(m,[ib[i],ib[j],it[j],it[i]],v(-mid.x,0,-mid.z))}
  }
  function balustrade(y,r,bev,height,interval=1.32,lower='middle'){
    const p=oct(r,bev,y);for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],n=v((a.x+b.x)/2,0,(a.z+b.z)/2).normalize();
      bar(lower,offset(a,UP,height),offset(b,UP,height),.14,.11,n);
      bar(lower,offset(a,UP,.43*height),offset(b,UP,.43*height),.075,.07,n);
      const count=Math.ceil(a.distanceTo(b)/interval);for(let j=0;j<count;j++){const c=lerp(a,b,j/count);bar(lower,c,offset(c,UP,height),.080,.085,n)}
    }
  }
  function girderFace(s,y0,r0,y1,r1,span0,span1,bays,w,secondary=false){
    const n=normal(s);
    const P=(u,y,r,sp,dd=0)=>front(s,u*sp,y,r+dd);
    const at=(u,k,dd=0)=>P(u,y0+(y1-y0)*k,r0+(r1-r0)*k,span0+(span1-span0)*k,dd);
    for(const k of [0,1])I(coat(y0),at(-1,k),at(1,k),w*1.22,w*1.34,n);
    for(let i=0;i<bays;i++){const a=-1+2*i/bays,b=-1+2*(i+1)/bays;
      for(const [a0,b0] of [[a,b],[b,a]]){const dep=a0===a?w*.31:-w*.31;
        bar(coat(y0),at(a0,0,dep),at(b0,1,dep),w*.80,w*.34,n)}
      bar(coat(y0),at(a,0),at(a,1),w*.52,w*.5,n);
      if(secondary)for(const j of [0,1]){
        const u=a+(b-a)*j/2,p=at(u,.5),q=at(u+(b-a)*.25,1);
        bar('recess',p,q,w*.32,w*.24,n);
        bar('recess',q,at(u+(b-a)*.5,.5),w*.32,w*.24,n)}
    }
  }

  // Build one rotational prototype for symmetric layers 01, 02, 03 and 07; instance these below.
  layer('01_Four_Masonry_Abutments');
  for(const sx of [1])for(const sz of [1]){
    const cx=50*sx,cz=50*sz;
    box('s_dark',cx,.20,cz,25,.40,25);box('stone',cx,.54,cz,24.5,.30,24.5);
    for(const ax of sign)for(const az of sign){
      const x=sx*(50+ax*10.15),z=sz*(50+az*10.15);
      box('s_dark',x,.94,z,4.25,.56,4.25);box('stone',x,1.70,z,3.95,1.00,3.95);
      box('stone',x,2.38,z,3.55,.36,3.55);box('recess',x,2.63,z,3.45,.15,3.45);
    }
    // Recessed gatehouse visible behind, not a solid block enclosing the iron feet.
    box('s_dark',cx,1.05,cz,11.8,.50,8.3);box('glass',cx,2.35,cz,10.8,2.15,7.5);
    box('roof',cx,3.55,cz,12.7,.39,8.8);
    for(const z of [-3.82,3.82])for(let x=-5;x<=5;x+=2.5)box('base',cx+x,2.35,cz+z,.17,2.2,.19)
  }
  layer('02_Four_Built_Up_Raking_Piers');
  const ys=[2.68,9,18,29,40,50,57,69,81,93,105,115];
  for(const sx of [1])for(const sz of [1]){
    const Q=(h,dx,dz)=>v(sx*(center(h)+half(h)*dx),h,sz*(center(h)+half(h)*dz));
    for(let j=0;j<ys.length-1;j++){
      const a=ys[j],b=ys[j+1],w=1.27-.55*(a/115),web=.67-.27*(a/115),m=coat(a);
      for(const ax of sign)for(const az of sign){
        const p=Q(a,ax,az),q=Q(b,ax,az),n=v(sx*ax,0,sz*az).normalize();
        I(m,p,q,w,w*.96,n);
        // The two rolled angle toes flank the main chord. Their different planes catch daylight.
        const sec=axes(p,q,n),u=sec.u;
        for(const k of sign)bar(m,offset(p,u,k*w*.44),offset(q,u,k*w*.44),w*.15,w*1.13,n);
        if(j<6&&(ax===1||az===1)){
          const count=Math.ceil(p.distanceTo(q)/1.18);
          for(let tick=0;tick<count;tick++){
            const cp=offset(lerp(p,q,(tick+.5)/count),sec.n,w*.486);
            for(const sg of sign)stud(offset(cp,u,sg*w*.29),sec.n,.061)}
        }
      }
      for(let f=0;f<4;f++){
        const fQ=(y,u)=>f===0?Q(y,u,1):f===1?Q(y,1,-u):f===2?Q(y,-u,-1):Q(y,-1,u);
        const n=[v(0,0,sz),v(sx,0,0),v(0,0,-sz),v(-sx,0,0)][f];
        const g=(y,u,dd=0)=>offset(fQ(y,u),n,dd);
        if(j!==0)I(m,g(a,-1),g(a,1),web*.94,web*.99,n);
        for(const dir of sign){
          const p=g(a,dir,dir*web*.24),q=g(b,-dir,dir*web*.24);
          bar(m,p,q,web,web*.54,n);
          // The external diagonals of the broad lower panels were themselves built up.
          if(j<7&&(f===0||f===1)){
            const cross=axes(p,q,n),u=cross.u;
            for(const k of sign)bar(m,offset(p,u,k*web*.65),offset(q,u,k*web*.65),web*.21,web*.69,n);
            if(j<5&&j%2===0){
              const count=Math.ceil(p.distanceTo(q)/1.28);
              for(let tick=0;tick<count;tick++){const cp=offset(lerp(p,q,(tick+.5)/count),cross.n,web*.275);
                for(const sg of sign)stud(offset(cp,u,sg*web*.29),cross.n,.055)}
            }
            const nn=7;for(let k=0;k<nn;k++){
              const t=k/nn,tt=(k+1)/nn,flip=k%2?1:-1;
              bar('recess',offset(lerp(p,q,t),u,flip*web*.60),offset(lerp(p,q,tt),u,-flip*web*.60),.108,.088,n)}
          }
        }
        // Reduced secondary chevrons within the larger panel, never a filled plane.
        const mid=(a+b)/2;
        for(const k of sign){
          bar(f<2?m:'recess',g(a,0,-.25),g(mid,k,-.25),web*.42,web*.33,n);
          bar(f<2?m:'recess',g(mid,k,-.25),g(b,0,-.25),web*.42,web*.33,n)}
        if((f===0||f===1)&&j<7){
          const p=g(a,0,.26),q=g(b,0,.26),axis=axes(p,q,n),u=axis.u;
          for(const k of sign){
            const cp=g(b,k*.95,.37);
            bar(m,offset(cp,UP,-.66),offset(cp,UP,.58),1.20,.14,n);
            for(const ll of sign)for(const hh of sign)stud(offset(offset(offset(cp,u,ll*.36),UP,hh*.38),n,.092),n,.115)}
        }
      }
    }
  }
  layer('03_Sauvestre_Arches_And_Pierced_Spandrels');
  for(let s=0;s<1;s++){
    const n=normal(s);
    // Outboard and inboard arch ribs follow the sloping face rather than living in one vertical plane.
    const arch=(t,h,depth=0)=>{const x=(43.0+h*.46)*Math.sin(t),y=4.1+(39.0+h)*Math.cos(t);return front(s,x,y,out(y)+.42+depth)};
    const count=36,lo=-1.345,step=2.69/count;
    for(let j=0;j<count;j++){
      const t=lo+j*step,u=t+step,h=(t+u)/2;
      for(const dep of [0,-1.62]){
        I('base',arch(t,0,dep),arch(u,0,dep),.58,.58,n);
        I('base',arch(t,2.25,dep),arch(u,2.25,dep),.55,.57,n);
        bar('rim',arch(t,1.85,dep+.18),arch(u,1.85,dep+.18),.162,.19,n);
        bar('base',arch(t,.13,dep),arch(u,2.12,dep),.233,.22,n);
        bar('base',arch(u,.13,dep),arch(t,2.12,dep),.233,.22,n);
        bar('base',arch(t,.10,dep),arch(t,2.15,dep),.172,.20,n);
      }
      for(const hh of [.09,2.17])bar('recess',arch(t,hh),arch(t,hh,-1.62),.23,.24,n);
      if(j%2===0)bar('base',arch(t,.15),arch(u,2.10,-1.62),.20,.24,n);
      if(j%3===0)stud(offset(arch(t,.04),n,.38),n,.13);
    }
    // The beaded arch is edged with little round-headed openings; real open air, no black dots.
    // Small arcade spans the central portion; its solid-looking edge is a pair of thin chords.
    const arcN=20,limit=.91;
    const holes=[];
    for(let j=0;j<=arcN;j++){const t=-limit+2*limit*j/arcN;
      const p=arch(t,2.26,.07);
      let hp=1.55+2.25*Math.pow(Math.abs(t)/limit,1.65);
      holes.push({p,h:hp,t});
    }
    for(let j=0;j<arcN;j++){
      const a=holes[j],b=holes[j+1],ap=a.p,bp=b.p,mid=lerp(ap,bp,.5);
      const crown=(a.h+b.h)*.5;
      let prev=offset(ap,UP,.08);
      for(let k=1;k<=8;k++){const t=k/8,cur=offset(lerp(ap,bp,t),UP,.08+crown*Math.sqrt(Math.max(0,1-(2*t-1)**2)));
        const u0=(k-1)/8,ceiling=t=>offset(lerp(ap,bp,t),UP,a.h+(b.h-a.h)*t+.54);
        const top0=ceiling(u0),top1=ceiling(t),back=-.16;
        // Solid between the arch crowns is real geometry: each cut-out remains visibly open.
        face('base',[prev,cur,top1,top0],n);
        face('base',[offset(prev,n,back),offset(top0,n,back),offset(top1,n,back),offset(cur,n,back)],n.clone().negate());
        face('recess',[prev,offset(prev,n,back),offset(cur,n,back),cur],UP.clone().negate());
        bar('base',prev,cur,.24,.24,n);prev=cur}
      bar('base',offset(ap,UP,.1),offset(ap,UP,a.h+.52),.27,.28,n);
      bar('base',offset(ap,UP,a.h+.42),offset(bp,UP,b.h+.42),.44,.42,n);
      if(j%2===0)stud(offset(offset(mid,UP,crown+.29),n,.23),n,.105)
    }
    // Connect the ornamental curve to the straight first-floor girders with open spandrel
    // ironwork. Without this web, the four arches would look unnaturally suspended.
    const bridge=(i,deep=0)=>{
      const h=holes[i],x=(43+2.26*.46)*Math.sin(h.t);
      return {lo:offset(offset(h.p,UP,h.h+.54),n,deep),hi:front(s,x,50.37,out(50.37)+.14+deep)}};
    for(let j=0;j<arcN;j++){
      const a=bridge(j),b=bridge(j+1),da=bridge(j,-.88),db=bridge(j+1,-.88);
      if(j%2===0){
        I('base',a.lo,a.hi,.33,.36,n);I('base',da.lo,da.hi,.27,.31,n);
        bar('base',a.lo,b.hi,.35,.27,n);bar('base',da.lo,db.hi,.26,.20,n);
        bar('base',a.hi,da.lo,.24,.24,n)
      }else{bar('base',a.hi,b.lo,.35,.27,n);bar('base',da.hi,db.lo,.26,.20,n)}
    }
    girderFace(s,50.4,out(50.4)+.12,55.05,36.54,38.7,36.05,16,.55,true);
  }
  layer('04_57m_Open_First_Floor');
  deck('recess',56.16,1.12,35.34,2.20,15.0);
  deck('middle',57,.84,35.73,2.36,15.3);deck('rim',57.12,.13,36.10,2.45,15.0);
  balustrade(57.13,35.69,2.73,1.34,1.05,'middle');balustrade(57.10,15.55,1.9,1.27,1.1,'base');
  // Frieze: 18 repeated bays per facade, not invented text at this LOD.
  for(let s=0;s<4;s++){const n=normal(s),w=65.6/18;
    for(let j=0;j<18;j++){const x=-32.8+(j+.5)*w;
      const p=front(s,x,55.68,35.52);bar('base',offset(p,UP,-.43),offset(p,UP,.48),w*.95,.26,n);
      bar('brass',front(s,x-w*.31,55.73,35.68),front(s,x+w*.31,55.73,35.68),.15,.08,n);
      I('middle',front(s,x-w*.5,55.27,35.42),front(s,x-w*.5,57.43,35.96),.23,.31,n);
      bar('middle',front(s,x,57.08,35.14),front(s,x,61.38,35.56),.24,.25,n);
      bar('middle',front(s,x,60.10,35.46),front(s,x+w*.25,61.49,35.62),.12,.14,n)}
  }
  deck('roof',61.61,.29,36.05,2.55,31.8);deck('rim',61.72,.13,36.18,2.59,31.88);
  // Set-back, oxide-red edge trims and inclined glazing suggest the 2014 pavilions; central void stays open.
  for(let s of [0,1,2]){const n=normal(s),len=s===1?8.5:11;
    for(let i=0;i<9;i++){const t0=-len+2*len*i/9,t1=-len+2*len*(i+1)/9;
      const pts=[front(s,t0,57.14,28.3),front(s,t1,57.14,28.3),front(s,t1,60.93,29.15),front(s,t0,60.93,29.15)];
      face(i%4===1?'lightglass':'glass',pts,n);bar('red',pts[0],pts[3],.14,.18,n);
      bar('red',front(s,t0,61.05,29.24),front(s,t1,61.05,29.24),.28,.32,n)}
    for(const end of sign)bar('red',front(s,end*len,57.25,27.49),front(s,end*len,61.13,29.34),.31,.31,n);
  }
  layer('05_Inclined_Lifts_And_Stairs');
  let which=0;
  for(const sx of sign)for(const sz of sign){
    const trans=v(sz,0,-sx).normalize(),across=v(sx,0,sz).normalize();
    const C=y=>v(sx*center(y),y,sz*center(y));
    const ra=(y,d)=>offset(C(y),trans,d);
    for(let j=0;j<ys.length-1;j++){const a=ys[j],b=ys[j+1];
      for(const k of sign){bar('recess',ra(a,k*1.85),ra(b,k*1.85),.56,.46,across);
        bar('galvanized',offset(ra(a,k*1.85),UP,.20),offset(ra(b,k*1.85),UP,.20),.18,.21,across)}
      const rungs=Math.ceil((b-a)/2.25);
      for(let i=0;i<rungs;i++){const h=a+(b-a)*i/rungs;bar('base',ra(h,-2.08),ra(h,2.08),.22,.20,across)}
    }
    if(which<3){
      // A paused double-deck passenger car on its own rails, with the floors kept horizontal.
      const y=[21,47.2,83.4][which],c=C(y),long=across,wide=trans;
      for(let level=0;level<2;level++){
        const base=offset(c,UP,1.97*level);
        bar('ochre',offset(base,long,-2.9),offset(base,long,2.9),3.65,.48,UP);
        const boxA=offset(offset(base,UP,1.00),long,-2.66),boxB=offset(offset(base,UP,1.00),long,2.66);
        bar('glass',boxA,boxB,3.49,1.49,UP);
        for(const k of sign){const f=offset(base,wide,k*1.79);
          for(const u of [-2.5,-.83,.83,2.5])bar('ochre',offset(f,long,u),offset(offset(f,long,u),UP,1.83),.14,.15,wide);
          bar('ochre',offset(offset(f,long,-2.73),UP,1.79),offset(offset(f,long,2.73),UP,1.79),.19,.11,wide)}
      }
      bar('roof',offset(offset(c,UP,4.03),long,-3.06),offset(offset(c,UP,4.03),long,3.06),3.88,.26,UP)
    }
    // Flights turn back at landings. Compact but open, rather than painting stairs on the piers.
    if(which===3)for(let l=0;l<15;l++){
      const a=4.5+l*3.40,b=a+3.4,sh=l%2?1:-1,p=offset(C(a),trans,-sh*3.15),q=offset(C(b),trans,sh*3.15);
      for(const k of sign){const pp=offset(p,across,k*.87),qq=offset(q,across,k*.87);
        bar('base',pp,qq,.18,.22,across);bar('middle',offset(pp,UP,1),offset(qq,UP,1),.067,.067,across)}
      for(let j=0;j<16;j++){const t=j/16,cen=lerp(p,q,t);bar('roof',offset(cen,across,-.92),offset(cen,across,.92),.45,.105,UP)}
      bar('roof',offset(q,across,-1),offset(q,across,1),1.70,.14,UP)}
    which++;
  }
  layer('06_115m_Double_Gallery');
  for(let s=0;s<4;s++)girderFace(s,109.6,20.1,114.2,20.34,19.1,19.53,8,.55);
  deck('base',114.65,.60,20.43,1.55,5.6);deck('middle',115.0,.35,20.55,1.62,5.3);
  balustrade(115,20.37,1.60,1.33,1.07,'middle');
  // Enclosed belt inset from the second-level promenade. Slim mullions and double eaves.
  for(let s=0;s<4;s++){const n=normal(s),r=16.29,len=15.6,N=11;
    for(let j=0;j<N;j++){const p=-len+2*len*j/N,q=-len+2*len*(j+1)/N;
      const rect=[front(s,p,115.36,r),front(s,q,115.36,r),front(s,q,119.14,r+.35),front(s,p,119.14,r+.35)];
      face(j%4===2?'lightglass':'glass',rect,n);bar('middle',rect[0],rect[3],.19,.19,n);
      bar('middle',front(s,p,119.28,r+.3),front(s,q,119.28,r+.3),.42,.48,n);
      if(j%2===0){const mid=(p+q)/2;I('middle',front(s,mid,115.10,19.59),front(s,mid,119.92,20.24),.27,.29,n)}
    }
  }
  deck('roof',119.86,.43,20.72,1.67,5.05);deck('rim',120.02,.18,20.96,1.71,5.05);
  balustrade(120.04,19.77,1.6,1.10,1.31,'middle');

  layer('07_Tapering_Upper_Pylon');
  for(let i=0;i<shaft.length-1;i++){
    const a=shaft[i][0],b=shaft[i+1][0],ra=rad(a),rb=rad(b),t=(a-115)/160;
    const width=1.00-.43*t,di=.78-.48*t,m=coat(a);
    for(const xx of [1])for(const zz of [1]){
      const p=v(xx*ra,a,zz*ra),q=v(xx*rb,b,zz*rb),n=v(xx,0,zz).normalize();
      I(m,p,q,width,width*1.09,n);
      const {u}=axes(p,q,n);for(const k of sign)bar(m,offset(p,u,k*width*.43),offset(q,u,k*width*.43),.15*width,1.19*width,n);
    }
    for(let s=0;s<1;s++){const n=normal(s);
      const P=(y,u,depth=0)=>front(s,u*rad(y),y,rad(y)+depth);
      I(m,P(a,-1),P(a,1),di*.92,di*1.05,n);
      // Broad X and a narrow array of internal K braces; a central vertical divides each panel.
      for(const k of sign){
        const p=P(a,k,k*di*.24),q=P(b,-k,k*di*.24);
        bar(m,p,q,di,di*.52,n);
        if(i<10){const mid=(a+b)/2;
          bar(m,P(a,0,-.17),P(mid,k,-.17),di*.43,di*.32,n);
          bar(m,P(mid,k,-.17),P(b,0,-.17),di*.43,di*.32,n)}
      }
      bar(m,P(a,0,-.31),P(b,0,-.31),di*.56,di*.64,n);
      if(i%2===0){for(const k of sign){const p=P(a,k*.96,.18);
        bar(m,offset(p,UP,-.42),offset(p,UP,.52),di*1.65,.14,n);
        if(i<9)for(const q of sign)stud(offset(offset(p,UP,q*.25),n,.105),n,.108)}}
    }
  }
  layer('08_Vertical_Lift_And_Summit');
  for(const sx of sign)for(const sz of sign)bar('recess',v(sx*1.02,120,sz*1.40),v(sx*1.02,271,sz*1.40),.24,.26);
  for(let y=126;y<270;y+=5.3){bar('recess',v(-1.1,y,-1.38),v(1.1,y,1.38),.18,.21);bar('recess',v(-1.1,y,1.38),v(1.1,y,-1.38),.18,.21)}
  for(let s=0;s<4;s++){
    const n=normal(s);
    for(const k of [-1,0,1]){
      I('high',front(s,k*5.26,264.4,5.29),front(s,k*7.78,270.5,8.93),.48,.57,n);
      bar('high',front(s,k*5.2,265,5.36),front(s,k*7.20,270.13,8.3),.21,.33,n)}
  }
  deck('middle',270.25,.66,8.88,1.94);
  deck('rim',270.52,.29,9.29,2.06);
  // Eight-sided lower panoramic lounge, under an open-air fenced promenade.
  const lower=oct(7.85,1.88,270.61),upper=oct(8.0,2,274.54);
  for(let i=0;i<8;i++){
    const a=lower[i],b=lower[(i+1)%8],c=upper[(i+1)%8],d=upper[i],n=v(a.x+b.x,0,a.z+b.z).normalize();
    const number=Math.max(2,Math.ceil(a.distanceTo(b)/1.65));for(let j=0;j<number;j++){
      const t=j/number,tt=(j+1)/number,p=lerp(a,b,t),q=lerp(a,b,tt),r=lerp(d,c,tt),s=lerp(d,c,t);
      face(j%4===2?'lightglass':'glass',[p,q,r,s],n);bar('high',p,s,.13,.15,n)}
  }
  deck('roof',275.12,.63,9.04,2.11);deck('high',276.0,.87,9.30,2.15);
  balustrade(276,9.07,2.1,1.72,.82,'high');
  const rim1=oct(9.04,2.11,276.08),rim2=oct(8.67,2.0,279.49);
  for(let i=0;i<8;i++){
    const j=(i+1)%8;bar('high',rim1[i],rim2[i],.21,.21);bar('high',rim2[i],rim2[j],.23,.26);
    const cols=Math.ceil(rim1[i].distanceTo(rim1[j])/1.5);for(let q=0;q<cols;q++){
      const a=lerp(rim1[i],rim1[j],q/cols),b=lerp(rim2[i],rim2[j],(q+1)/cols);bar('middle',a,b,.093,.085);
    }
  }
  conic('roof',v(0,278.0,0),v(0,281.0,0),5.63,5.38,12);
  conic('high',v(0,281.0,0),v(0,282.1,0),5.54,4.32,12);
  layer('09_Pre2022_Broadcast_Aerial');
  const levels=[[281.1,4.13],[285.6,3.62],[289.8,2.91],[294,2.20],[298.5,1.75],[303.0,1.30],[306.5,1.06]];
  for(let j=0;j<levels.length-1;j++){
    const [a,ra]=levels[j],[b,rb]=levels[j+1];
    for(let s=0;s<4;s++){const n=normal(s),p=front(s,-ra,a,ra),q=front(s,ra,a,ra),r=front(s,rb,b,rb),t=front(s,-rb,b,rb);
      bar('high',p,t,.33,.32,n);bar('middle',p,q,.26,.27,n);bar('high',p,r,.20,.18,n);bar('high',q,t,.20,.18,n)}
    if(j===0||j===2||j===4){
      conic('roof',v(0,b-.35,0),v(0,b,0),rb+1.06,rb+1.09,16);
      conic('rim',v(0,b,0),v(0,b+.15,0),rb+1.12,rb+1.12,16);
      for(let i=0;i<8;i++){const th=circle*i/8,dd=v(Math.cos(th),0,Math.sin(th)),p=offset(v(0,b,0),dd,rb+.83);
        bar('high',p,offset(p,UP,1.0),.114,.11,dd)}
    }
  }
  conic('galvanized',v(0,303.5,0),v(0,310.5,0),.86,.76,14);
  for(let y=305.6;y<311;y+=1.2)conic('ivory',v(0,y,0),v(0,y+.25,0),.90,.89,12);
  conic('ivory',v(0,310.35,0),v(0,317.0,0),.67,.54,14);
  conic('red',v(0,317.0,0),v(0,317.92,0),.55,.51,14);
  conic('ivory',v(0,317.92,0),v(0,322.2,0),.51,.37,14);
  conic('galvanized',v(0,322.2,0),v(0,324.0,0),.25,.11,12);
  // Meshes are merged by physical material and semantic part. No per-rivet draw calls,
  // physics code, texture fetches, random generator, or viewer-dependent assets.
  for(const [g,batches] of groups)for(const [key,b] of batches){
    if(!mats.has(key))mats.set(key,material(key));const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(b.p,3));geo.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));
    geo.setIndex(b.i);geo.computeBoundingBox();geo.computeBoundingSphere();
    const obj=new T.Mesh(geo,mats.get(key));obj.name=g.name+'_'+key;obj.castShadow=true;obj.receiveShadow=true;g.add(obj)
  }
  // The monument has four rotationally repeated faces. Reuse vertex/index buffers, not four
  // copies of near-identical geometry. Kept as standard glTF node instances (no runtime extension).
  for(const g of groups.keys())if(['01','02','03','07'].includes(g.name.slice(0,2))){
    for(let turn=1;turn<4;turn++){const c=g.clone();c.name=g.name+'_Quarter'+turn;c.rotation.y=turn*Math.PI/2;
      c.traverse(o=>{if(o.isMesh)o.name+='_Q'+turn});root.add(c)}
  }
  return {root};
}
