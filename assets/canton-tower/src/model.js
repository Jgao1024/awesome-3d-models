import * as THREE from 'three';

// Guangzhou Canton Tower | original parametric exterior study, not survey/CAD.
// Dimensions in metres (+Y up); root uses the same 1:100 display scale as
// the gallery's Oriental Pearl Tower. Architectural design: IBA; structure: Arup.
// 600 m total / 450 m tower / 150 m aerial; 24 columns, 46 rings and a
// one-direction diagonal web: https://www.eguangzhou.gov.cn/exploreguangzhouworldroutes/content/post_31124.html
// Two offset, relatively rotated ellipses joined by straight generators:
// https://www.archdaily.com/89849/canton-tower-information-based-architecture
// Stair treads, podium, interior floors, mast equipment and materials are interpreted.
const {sin, cos, PI, abs}=Math, TAU=2*PI, DEG=PI/180;
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const lerp=(a,b,t)=>a+(b-a)*t;
const col=(x)=>new THREE.Color(x);
const yUp=(p,d)=>V(p.x,p.y+d,p.z);
const along=(p,q,t)=>p.clone().lerp(q,t);

class Batch {
  p=[]; n=[]; ind=[];
  v(p,n){ const i=this.p.length/3;this.p.push(p.x,p.y,p.z);this.n.push(n.x,n.y,n.z);return i; }
  face(...points){
    const n=points[1].clone().sub(points[0]).cross(points[2].clone().sub(points[0])).normalize();
    const ids=points.map(p=>this.v(p,n));
    this.ind.push(ids[0],ids[1],ids[2]);
    if(ids.length===4)this.ind.push(ids[0],ids[2],ids[3]);
  }
  grid(a,b){
    for(let k=0;k<a.length;k++){const l=(k+1)%a.length;this.ind.push(a[k],a[l],b[k],a[l],b[l],b[k]);}
  }
  mesh(name,mat) {
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));
    g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));
    g.setIndex(this.ind);
    const mesh=new THREE.Mesh(g,mat);mesh.name=name;mesh.castShadow=true;return mesh;
  }
}
function paint(name,color,metalness,roughness){
  const m=new THREE.MeshStandardMaterial({color:col(color),metalness,roughness});m.name=name;return m;
}
// A swept tube. Fixed framing on ring curves makes the seam identical.
// Normal/slope is exact for straight tapered tubes. No coincident cap fans.
function tube(b,pts,r,n=6,loop=false,cap=false){
  const rr=typeof r==='number'?pts.map(()=>r):r;
  const frames=[]; const L=pts.length;
  for(let j=0;j<L;j++){
    const prev=pts[loop?(j+L-1)%L:Math.max(0,j-1)], next=pts[loop?(j+1)%L:Math.min(L-1,j+1)];
    const d=next.clone().sub(prev).normalize(), ref=loop||abs(d.y)<.85?V(0,1,0):V(1,0,0);
    const x=ref.cross(d).normalize(), z=d.clone().cross(x);
    const slope=L===2?(rr[1]-rr[0])/pts[0].distanceTo(pts[1]):0;
    const ring=[];
    for(let k=0;k<n;k++){
      const norm=x.clone().multiplyScalar(cos(TAU*k/n)).addScaledVector(z,sin(TAU*k/n));
      ring.push(b.v(pts[j].clone().addScaledVector(norm,rr[j]),norm.addScaledVector(d,-slope).normalize()));
    }
    frames.push(ring);if(j)b.grid(frames[j-1],ring);
  }
  if(loop)b.grid(frames[L-1],frames[0]);
  if(cap)for(const j of [0,L-1]){
    const rim=frames[j].map(i=>V(...b.p.slice(i*3,i*3+3)));
    for(let i=1;i<n-1;i++){const A=rim[0],B=rim[i],C=rim[i+1];if(j)b.face(A,B,C);else b.face(A,C,B);}
  }
}
const rod=(b,p,q,r,t=r,n=6,cap=false)=>tube(b,[p,q],[r,t],n,false,cap);
const points=(n,fn)=>Array.from({length:n},(_,i)=>fn(TAU*i/n,i));
function ring(b,fn,r,n=48,sides=6){tube(b,points(n,fn),r,sides,true);}
function wall(b,lo,hi,n=48,kind=()=>b){
  for(let i=0;i<n;i++){const a=TAU*i/n,k=TAU*(i+1)/n;kind(i).face(lo(a),hi(a),hi(k),lo(k));}
}
function annulus(b,out,inn,n=48){
  for(let i=0;i<n;i++){const a=TAU*i/n,k=TAU*(i+1)/n;b.face(out(a),inn(a),inn(k),out(k));}
}
const ellipse=(a,y,rx,rz,x=0,z=0)=>V(x+rx*cos(a),y,z+rz*sin(a));
function roundDeck(b,center,rx,rz,depth,n=48){
  const lo=a=>ellipse(a,center.y,rx,rz,center.x,center.z), hi=a=>yUp(lo(a),depth);
  wall(b,lo,hi,n);
  const c=yUp(center,depth);
  for(let i=0;i<n;i++){const a=TAU*i/n,k=TAU*(i+1)/n;b.face(c,hi(k),hi(a));b.face(center,lo(a),lo(k));}
}
function turn(v,angle){return V(v.x*cos(angle)-v.z*sin(angle),v.y,v.x*sin(angle)+v.z*cos(angle));}
function anchors(a){
  const b=ellipse(a,3.1,40,25);
  const t=turn(ellipse(a+173*DEG,450,27.5,20.5),-45*DEG);t.x-=.8;t.z+=1.1;
  return [b,t];
}
const grade=p=>.230*p.x-.116*p.z;
// Intersect a level/sloping ring plane with the same ruled column lines.
// Unlike rotating sampled floor plates, all 24 main load paths stay straight.
function skin(a,h,s=1,inset=1){
  const [b,t]=anchors(a);
  const u=(h-b.y+s*grade(b))/((t.y-b.y)-s*(grade(t)-grade(b)));
  const p=along(b,t,u);p.x*=inset;p.z*=inset;return p;
}
const rims=Array.from({length:46},(_,j)=>14+436*j/45);
function exoskeleton(b) {
  for(let k=0;k<24;k++){
    const a=TAU*k/24, foot=skin(a,3.1,0), cap=skin(a,450);
    rod(b.pearl,foot,cap,1.00,.65,12,true);
    const shoulder=along(foot,cap,.014);
    rod(b.satin,foot,shoulder,1.42,1.10,10,true);
    roundDeck(b.stone,V(foot.x,2.60,foot.z),1.8,1.8,.55,12);
  }
  for(const [j,h] of rims.entries()){
    ring(b.satin,a=>skin(a,h,1,.993),j===45?.61:.45,48,7);
    if(j===45)break;
    // One diagonal family, attached between consecutive hoop nodes, opposite
    // to the local column lean. Two opposing families would erase the weave.
    for(let k=0;k<24;k++) {
      const a=TAU*k/24, d=TAU*(k-1)/24;
      rod(b.web,skin(a,h,1,.969),skin(d,rims[j+1],1,.969),.285,.285,6);
    }
  }
}
function interior(b) {
  const core=(a,y,s=1)=>ellipse(a,y,8.0*s,6.35*s);
  wall(b.core,a=>core(a,3.6),a=>core(a,448),32);
  for(let k=0;k<12;k++){const a=TAU*k/12;rod(b.fins,core(a,5,1.008),core(a,448,1.008),.135,.135,5);}
  // Occupied bands alternate with open air. Waist deliberately has no glass
  // curtain: the skywalk and the fixed central core are visible through it.
  for(const [lo,hi,frac,stories] of [[5,34,.90,6],[83,107,.87,5],[134,163,.84,6],[336,355,.83,4],[361,423,.86,12],[424,444,.895,5]]){
    for(let j=0;j<stories;j++){
      const bot=lerp(lo,hi,j/stories), top=lerp(lo,hi,(j+1)/stories);
      const pp=(a,y,fac=frac)=>skin(a,y,0,fac);
      wall(b.glass,a=>pp(a,bot),a=>pp(a,top),48,i=>i%13===3||i%13===4?b.glassLight:b.glass);
      wall(b.fins,a=>pp(a,bot,frac+.008),a=>pp(a,bot+.4,frac+.008),48);
    }
    for(let k=0;k<24;k++){const a=TAU*(k+.25)/24;rod(b.fins,skin(a,lo,0,frac+.003),skin(a,hi,0,frac+.003),.095,.095,5);}
  }
  for(const [y,w] of [[34,.9],[107,.87],[163,.84],[355,.83],[423,.88],[429,.90],[434,.90],[443,.90]]){
    ring(b.satin,a=>skin(a,y,0,w),y>420?.38:.25,48,6);
  }
  // A folded ribbon for the exposed 170–334 m spiral skywalk. The outlines
  // and paired handrails read from afar; the steps resolve when zoomed in.
  const L=264, steps=2.92;
  const stair=(t,r,dy=0)=>{const a=TAU*(.18+steps*t);return V(9.08*r*cos(a),170+164*t+dy,7.47*r*sin(a));};
  for(let j=0;j<L;j++){
    const t=j/L,u=(j+1)/L, inc=164/L;
    const ii=stair(t,1),oo=stair(t,1.29), ie=yUp(stair(u,1),-inc),oe=yUp(stair(u,1.29),-inc);
    b.step.face(ii,ie,oe,oo);b.warm.face(ie,stair(u,1),stair(u,1.29),oe);
    if(j%3===0)rod(b.chrome,oo,yUp(oo,1.32),.07,.07,5);
  }
  for(const [r,y,batch,rad] of [[1.29,1.32,b.chrome,.095],[1.29,-.12,b.warm,.17],[1,-.14,b.warm,.17]]){
    tube(batch,Array.from({length:L+1},(_,i)=>stair(i/L,r,y)),rad,5);
  }
}
function crown(b){
  const roof=(a,d=0,s=.981)=>yUp(skin(a,450,1,s),d);
  wall(b.satin,a=>roof(a,-2.0),a=>roof(a,-.55));
  wall(b.glassLight,a=>roof(a,-.56),a=>roof(a,0));
  annulus(b.stone,a=>roof(a,0),a=>roof(a,0,.32));
  for(const [s,h,r] of [[.985,.22,.24],[.958,1.32,.12],[.890,.42,.22],[.835,.42,.22]])ring(b.chrome,a=>roof(a,h,s),r,72,6);
  for(let j=0;j<72;j++){const a=TAU*j/72;rod(b.chrome,roof(a,0,.958),roof(a,1.32,.958),.078,.078,5);}
  // Sixteen level glass capsules follow the inclined perimeter, never a
  // vertical observation wheel. Separate roof, belt, glazing and bogie.
  for(let j=0;j<16;j++){
    const a=TAU*(j+.28)/16, p=roof(a,0,.862);
    const f=(t,y,r)=>ellipse(t,p.y+y,r,r,p.x,p.z);
    // Tilt belongs to the track, not to each cabin. Glass wraps a near-
    // spherical shell with thin curved meridians and a small crown vent.
    roundDeck(b.satin,yUp(p,.45),1.10,1.10,.51,14);
    const globe=(t,phi,pad=0)=>f(t,2.70+(1.87+pad)*sin(phi),(1.90+pad)*cos(phi));
    for(const [lo,hi,finish] of [[-70,-50,b.warm],[-50,-32,b.warm],[-32,-13,b.pod],[-13,12,b.pod],[12,35,b.pod],[35,54,b.pod],[54,71,b.glassLight]]){
      wall(finish,t=>globe(t,lo*DEG),t=>globe(t,hi*DEG),24,i=>finish===b.pod&&i%12===3?b.glassLight:finish);
    }
    ring(b.chrome,t=>globe(t,-32*DEG,.015),.043,24,5);
    ring(b.chrome,t=>globe(t,12*DEG,.015),.025,24,5);
    for(let k=0;k<8;k++){
      const t=TAU*k/8;
      tube(b.chrome,[-32,-13,12,35,54,71].map(deg=>globe(t,deg*DEG,.023)),.045,5);
    }
    roundDeck(b.pearl,yUp(p,4.44),.64,.64,.09,16);

  }
}
function aerial(b){
  const profile=[[444,6.4],[458,6.1],[482,4.24],[492.3,3.3],[506.6,2.65]];
  const aP=(a,y,r)=>ellipse(a,y,r,r,-.60,.80);
  for(let j=0;j<profile.length-1;j++){
    const [y,r]=profile[j],[Y,R]=profile[j+1], bays=Math.ceil((Y-y)/5);
    for(let k=0;k<8;k++){
      const a=TAU*(k+.5)/8;rod(b.pearl,aP(a,y,r),aP(a,Y,R),.34,.23,7);
      for(let n=0;n<bays;n++){
        const t=n/bays,u=(n+1)/bays, h=lerp(y,Y,t), rad=lerp(r,R,t);
        const p=aP(a,h,rad);
        rod(b.web,p,aP(a+TAU/8,lerp(y,Y,u),lerp(r,R,u)),.145,.145,5);
        rod(b.satin,p,aP(a+TAU/8,h,rad),.17,.17,5);
      }
    }
  }
  // Upper observation/service landings, then the segmented broadcast radome.
  for(const [y,r] of [[452,8.1],[455,6.7],[482,5.56],[487.2,5.40],[505.7,3.24]]){
    roundDeck(b.satin,V(-.6,y,.8),r,r,.60,24);
    ring(b.chrome,a=>aP(a,y+1.44,r*.96),.105,24,5);
    for(let i=0;i<12;i++){const a=TAU*i/12;rod(b.chrome,aP(a,y+.5,r*.96),aP(a,y+1.44,r*.96),.085,.085,5);}
  }
  const mast=[[449,3.35],[482,2.70],[499,2.23],[507,2.57],[524,2.25],[538.6,2.03],[541.4,1.91],[554.2,1.75],[564.4,1.52],[574,1.30],[580.2,1.0],[589.6,.63],[598,.29],[600,.12]];
  for(let j=0;j<mast.length-1;j++){
    const [y,r]=mast[j],[Y,R]=mast[j+1],m= j<2?b.core:j===7||j===10?b.signal:b.pearl;
    rod(m,aP(0,y,0),aP(0,Y,0),r,R,j<9?16:12,true);
    if(j>=3&&j<=9)ring(b.satin,a=>aP(a,y+.18,r+.035),.09,24,5);
  }
  for(let i=0;i<6;i++){const a=TAU*i/6;rod(b.fins,aP(a,508,2.56),aP(a,538,2.04),.105,.09,5);}
}
function plaza(b){
  // Low water-smoothed stone terraces, radial inset line and garden beds;
  // consciously subordinate to the tower rather than a miniature city scene.
  roundDeck(b.basalt,V(0,0,0),55,37,.53,72);
  roundDeck(b.stone,V(0,.53,0),54.3,36.3,.62,72);
  roundDeck(b.basalt,V(0,1.15,0),48.6,32.0,.27,72);
  roundDeck(b.stone,V(0,1.42,0),47.7,31.2,1.18,72);
  for(const [rx,rz,y] of [[52.8,35.2,1.19],[46.1,29.65,2.65]])ring(b.satin,a=>ellipse(a,y,rx,rz),.12,72,5);
  for(let j=0;j<8;j++){
    const a=TAU*j/8+.12;
    for(let i=0;i<7;i++){
      const k=a+i*.041, n=k+.041;
      b.green.face(ellipse(k,1.177,53.0,35.0),ellipse(k,1.177,50.1,33.2),
        ellipse(n,1.177,50.1,33.2),ellipse(n,1.177,53.0,35.0));
    }
  }
}

export function createModel(){
  const m={
    pearl:paint('Pearl-white tubular steel',0xe3ddd0,.36,.34),
    satin:paint('Satin nickel hoops',0x9fadae,.44,.40),
    web:paint('Brushed diagonal steel',0x80939a,.38,.43),
    glass:paint('Petrol-blue curtain glass',0x2a5865,.47,.25),
    glassLight:paint('Glacier reflective glass',0x416f7b,.48,.26),
    pod:paint('Blue-green capsule glazing',0x216478,.47,.21),
    core:paint('Mineral concrete core',0xa1a4a0,.13,.63),
    fins:paint('Gunmetal screen fins',0x536772,.40,.45),
    chrome:paint('Pale aluminium trim',0xcbd3cf,.48,.32),
    warm:paint('Copper and vermilion enamel',0xaf573c,.30,.42),
    step:paint('Skywalk treads',0x8e9694,.31,.47),
    stone:paint('Warm limestone',0xd2c7ae,.05,.81),
    basalt:paint('Basalt plinth reveal',0x59686a,.12,.72),
    green:paint('Planted terraces',0x627a5e,0,.91),
    signal:paint('Muted aviation red',0xaa4437,.29,.39)
  };
  const root=new THREE.Group();root.name='CantonTower';
  for(const [name,draw] of [['RiverTerraces',plaza],['RuledDiagrid24x46',exoskeleton],['CoreFloorsAndSkywalk',interior],['InclinedRoofAnd16Capsules',crown],['BroadcastSpire',aerial]]){
    const group=new THREE.Group();group.name=name;
    const batches=Object.fromEntries(Object.keys(m).map(k=>[k,new Batch()]));
    draw(batches);
    for(const [k,b] of Object.entries(batches))if(b.ind.length)group.add(b.mesh(name+'_'+k,m[k]));
    root.add(group);
  }
  root.scale.setScalar(.01);
  return {root};
}
