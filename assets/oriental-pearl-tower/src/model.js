import * as THREE from 'three';

// Heights and offsets are in metres, +Y is up and the main stair faces +Z.
// This exterior study uses the 68–118 m and 250–295 m sphere envelopes.
// Panel layout, podium landscaping, aerial equipment and finishes are interpretive.
const {sin, cos, sqrt, PI} = Math;
const tau = 2*PI, degree=PI/180;
const vec=(x,y,z)=>new THREE.Vector3(x,y,z);
const polar=(a,r,y)=>vec(r*sin(a),y,r*cos(a));
const offset=(a,x,y,z)=>vec(x*cos(a)+z*sin(a),y,z*cos(a)-x*sin(a));
const tint=(hex,k=1)=>new THREE.Color(hex).multiplyScalar(k);
const variation=(i,j=0)=> {
  const n=sin(i*437.71+j*531.918)*12657.8;
  return n-Math.floor(n);
};

// A batch contains one finish. Attribute arrays have independent lifetimes
// per factory call. All shading is standard glTF metal/roughness + vertex RGB.
class Batch {
  p=[]; n=[]; c=[]; indices=[];
  vertex(p,normal,c) {
    this.p.push(p.x,p.y,p.z);
    this.n.push(normal.x,normal.y,normal.z);
    this.c.push(c.r,c.g,c.b);
    return this.p.length/3-1;
  }
  face(c,...points) {
    const [a,b,d]=points;
    const n=b.clone().sub(a).cross(d.clone().sub(a)).normalize();
    const i=this.p.length/3;
    for(const p of points) this.vertex(p,n,c);
    this.indices.push(i,i+1,i+2);
    if(points.length===4) this.indices.push(i,i+2,i+3);
  }
  strip(count,at) {
    for(let j=0;j<=count;j++){
      const [p,q,n,c,d=c]=at(j/count,j);
      const i=this.vertex(p,n,c);
      this.vertex(q,n,d);
      if(j) this.indices.push(i-2,i,i-1, i,i+1,i-1);
    }
  }
  mesh(mat) {
    const g=new THREE.BufferGeometry();
    for (const [name,values] of [['position',this.p],['normal',this.n],['color',this.c]])
      g.setAttribute(name,new THREE.Float32BufferAttribute(values,3));
    g.setIndex(this.indices);
    const mesh=new THREE.Mesh(g,mat);
    mesh.name=mat.name;
    mesh.castShadow=true;
    return mesh;
  }
}

function section(name,materials,draw) {
  const group=new THREE.Group();
  group.name=name;
  const batches=Object.fromEntries(Object.keys(materials).map(k=>[k,new Batch()]));
  draw(batches);
  for(const [k,b] of Object.entries(batches)) if(b.p.length) {
    const mesh=b.mesh(materials[k]);
    mesh.name=name+'_'+k;
    group.add(mesh);
  }
  return group;
}

// Profile goes up the exterior. Horizontal runs form annular soffits / ledges.
function lathe(b,c,profile,n=64,start=0,sweep=tau) {
  for(let j=1;j<profile.length;j++){
    const [r,y,m=1]=profile[j-1], [R,Y,M=1]=profile[j];
    const low=c.clone().multiplyScalar(m), high=c.clone().multiplyScalar(M);
    if(r===0 || R===0){
      const tip=vec(0,r===0?y:Y,0);
      for(let i=0;i<n;i++){
        const a=start+sweep*i/n, t=a+sweep/n;
        if(!r) b.face(high,tip,polar(t,R,Y),polar(a,R,Y));
        else b.face(low,polar(a,r,y),polar(t,r,y),tip);
      }
    } else b.strip(n,u=>{
      const a=start+u*sweep;
      return [polar(a,r,y),polar(a,R,Y),polar(a,Y-y,r-R).normalize(),low,high];
    });
  }
}
const band=(b,c,r,y,h,n=64,w=.18)=>lathe(b,c,[
  [r-w,y,.64],[r,y,.7],[r,y+h],[r-w,y+h]],n);

// An oriented tube with optional end plates, also used for portholes.
function tube(b,c,p,q,r,n=8,closed=false) {
  const up=q.clone().sub(p).normalize();
  const x=vec(0,Math.abs(up.y)>.96?0:1,Math.abs(up.y)>.96?1:0).cross(up).normalize();
  const z=x.clone().cross(up);
  const circle=u=>x.clone().multiplyScalar(sin(tau*u)).addScaledVector(z,cos(tau*u));
  b.strip(n,u=>{
    const normal=circle(u);
    return [p.clone().addScaledVector(normal,r),q.clone().addScaledVector(normal,r),normal,c];
  });
  if(closed) for(let i=0;i<n;i++){
    const a=circle(i/n).multiplyScalar(r), d=circle((i+1)/n).multiplyScalar(r);
    b.face(c,p,p.clone().add(a),p.clone().add(d));
    b.face(c,q,q.clone().add(d),q.clone().add(a));
  }
}

function box(b,c,a,x,y,z,w,h,d) {
  const p=[];
  for(const k of [-.5,.5]) for(const j of [-.5,.5]) for(const i of [-.5,.5])
    p.push(offset(a,x+w*i,y+h*j,z+d*k));
  for(const ids of [[4,5,7,6],[1,0,2,3],[0,4,6,2],[5,1,3,7],[6,7,3,2],[0,1,5,4]])
    b.face(c,...ids.map(i=>p[i]));
}

const alloy=tint(0xabb6c2), silver=tint(0xd6d9dc), dark=tint(0x364154);
const chalk=tint(0xc8c5c1), ivory=tint(0xe4e0dc), red=tint(0xc83846);
const blue=tint(0x39607b);

// The staggered vertex rows share precise corner coordinates. Each triangle
// has a flat mirror, a recessed dark gasket and a narrow metallic border.
function curtain({glass,metal},r,y,low,high,rows,count,small=false) {
  function point(i,j) {
    const a=(i+(j%2)*.5)*tau/count;
    const t=degree*(low+(high-low)*j/rows);
    return polar(a,r*cos(t),y+r*sin(t));
  }
  const frame=tint(0xc0a7b3), seal=tint(0x43273e);
  function facet(p,q,t,i,j) {
    const mid=p.clone().add(q).add(t).multiplyScalar(1/3);
    const face=[p,q,t];
    const inner=face.map(v=>v.clone().lerp(mid,small?.105:.069));
    const pane=inner.map(v=>v.clone().lerp(mid,.045));
    for(let k=0;k<3;k++){
      const l=(k+1)%3;
      metal.face(frame,face[k],face[l],inner[l],inner[k]);
      metal.face(seal,inner[k],inner[l],pane[l],pane[k]);
    }
    const h=(mid.y-y)/r;
    const c=tint(0x9a285e).lerp(tint(0xd85779),.17+.62*variation(i,j));
    c.lerp(tint(0xebaccc),Math.max(0,h)*.45);
    c.lerp(tint(0x442444),Math.min(1,Math.max(0,-h)*1.1));
    c.multiplyScalar(.88+.26*variation(i*71,j));
    glass.face(c,...pane);
  }
  for(let j=0;j<rows;j++) for(let i=0;i<count;i++){
    const s=i+j%2;
    const p=point(i,j),q=point(i+1,j),t=point(s,j+1),v=point(s+1,j+1);
    facet(p,q,t,2*i,j);
    facet(q,v,t,2*i+1,j);
  }
}


// Cylindrical or sloped panoramic glazing, broken by raised vertical mullions.
function ribbon({metal,glass},a,b,r1,r2,count,palette=blue) {
  for(let i=0;i<count;i++) {
    const u=i*tau/count,v=(i+1)*tau/count;
    const c=palette.clone().multiplyScalar(.67+.53*variation(i,a));
    glass.face(c,polar(u,r1,a),polar(v,r1,a),polar(v,r2,b),polar(u,r2,b));
    tube(metal,alloy,polar(u,r1,a),polar(u,r2,b),.071,5);
  }
}
function portlights({metal,glass},r,y,count,rad,angle) {
  for(let i=0;i<count;i++){
    const a=(i+.5)*tau/count;
    const p=polar(a,r,y);
    const axis=polar(a,cos(angle),sin(angle));
    const at=t=>p.clone().addScaledVector(axis,t);
    tube(metal,silver,at(-.31),at(.13),rad,16,true);
    tube(metal,dark,at(.1),at(.195),rad*.86,16,true);
    tube(glass,blue,at(.19),at(.205),rad*.71,16,true);
  }
}

function globe(b,r,y,upper) {
  const {metal,concrete}=b;
  const low=upper?-11:-18, high=upper?75:54;
  const n=48;
  curtain(b,r,y,low,high,upper?13:11,n);
  function arc(bottom,top,count,scale=1) {
    const p=[];
    for(let i=0;i<=count;i++) {
      const a=degree*(bottom+(top-bottom)*i/count);
      p.push([r*cos(a),y+r*sin(a),scale*(.86+.14*i/count)]);
    }
    return p;
  }
  const [R,H]=arc(low,low,1)[0], [U,V]=arc(high,high,1)[0];
  lathe(metal,alloy,[[R-.9,H-.32],[R+.02,H-.2],[R+.02,H+.06],[R-.55,H+.06]],n);
  lathe(metal,silver,[[U-.5,V-.13],[U+.05,V-.1],...arc(high,89,7),[0,y+r]],n);
  band(metal,dark,U+.12,V-.15,.14,n);
  if(upper) {
    // Continuous viewing level, service ring and projecting glazed skywalk.
    lathe(metal,silver,[[21.22,266.84],[21.96,267.18],[22.22,H-.17],[R-.5,H-.11]],96);
    ribbon(b,263.32,266.96,20.7,21.66,96,tint(0x67415a));
    band(metal,alloy,21.34,265,.14,96,.5);
    lathe(concrete,ivory,[[20.4,262.58],[21.06,262.77],[21.06,263.44],[20.4,263.44]],96);
    ribbon(b,259.31,262.75,20.07,20.76,96);
    band(metal,silver,20.53,260.37,.12,96,.5);
    lathe(metal,alloy,[[17.05,258.05,.48],[20.56,258.76],[20.56,259.36],[19.4,259.36]],96);
    lathe(concrete,chalk,[[0,250,.45],...arc(-85,-37,12,.84),[18.45,258.61]],96);
    portlights(b,16.68,257.38,36,.54,-.735);
    band(metal,dark,6.05,294.1,.29,64,.7);
  } else {
    // Pale supporting bowl cut by two different types of opening.
    lathe(concrete,ivory,[[0,68,.51],...arc(-85,-38,10,.79),[20.4,78,.85]],96);
    band(metal,alloy,20.91,77.57,.56,96,1.3);
    ribbon(b,78.11,80.94,20.56,22.05,96);
    band(metal,silver,21.28,79,.16,96,.5);
    lathe(concrete,ivory,[[21.6,80.88],[22.28,80.92],[23.87,H-.2],[22.5,H-.15]],96);
    portlights(b,23.02,83.03,48,.93,-.385);
    band(metal,alloy,22.63,81.05,.23,96,.67);
    band(metal,silver,15.02,113.04,.34,96,.66);
  }
}

function pod(b,r,base=false) {
  const {metal,concrete}=b;
  const steps=base?24:20;
  curtain(b,r,0,-12,60,base?5:4,steps,true);
  lathe(concrete,chalk,[[0,-r],[.36*r,-.91*r,.68],[.64*r,-.755*r,.78],
    [.82*r,-.57*r],[.9*r,-.43*r]],steps);
  ribbon(b,-.43*r,-.21*r,.9*r,.982*r,steps);
  band(metal,silver,.996*r,-.23*r,.17,steps,.42);
  lathe(metal,silver,[[.46*r,.84*r],[r*.51,.86*r],[r*.32,.947*r],[0,r]],steps);
  if(!base) lathe(metal,dark,[[1.03,r-.22],[1.03,r+.04],[0,r+.04]],steps);
}

// Three main cylinders are on a triangular pitch, alternating with the inclined
// supports. Each leg is modelled once, including the base pearl on its axis.
function leg(b) {
  const {metal,concrete}=b;
  const c=-10.1;
  const axis=y=>vec(0,y,c);
  const visible=[[14,82],[105,261]];
  for(const [lo,hi] of visible){
    // Interpolated shadows from neighbouring columns and crossbeams.
    const levels=[lo,lo+7];
    if(lo>100) for(let y=132;y<=236;y+=26)
      levels.push(y-4,y-2.75,y+2.75,y+4);
    levels.push(hi-11,hi);
    function point(a,y) {
      const p=polar(a,4.5,y);p.z+=c;return p;
    }
    function shade(a,y) {
      const inside=Math.max(0,cos(a));
      const end=Math.min(1,(hi-y+1)/10,(y-lo+1)/8);
      const rib=Math.max(0,1-Math.abs(Math.abs(cos(a))-.88)*5);
      const ring=lo>100 && y>=129&&y<=239 && Math.abs((y-119)%26-13)<3 ? .45:0;
      return tint(0xbebcbd,(1-inside*(.51+ring*.54))*(.61+.39*end)*(1-.08*rib));
    }
    for(let j=1;j<levels.length;j++)concrete.strip(48,u=>{
      const a=u*tau,l=levels[j-1],h=levels[j];
      return [point(a,l),point(a,h),polar(a,1,0),shade(a,l),shade(a,h)];
    });
    for(const a of [PI-.33,PI+.33]){
      tube(metal,alloy,point(a,lo),point(a,hi),.081,6);
    }
    for(let y=lo>100?120:23;y<hi-6;y+=6.5)
      tube(concrete,tint(0xb3b1b2),axis(y),axis(y+.074),4.512,40);
  }
  const p=y=>vec(0,y,(93-y)*.582);
  tube(concrete,chalk,p(9),p(89),3.5,36);
  for(let y=30;y<77;y+=6.5)
    tube(concrete,tint(0xb8b4b2),p(y),p(y+.093),3.512,36);
  tube(metal,alloy,p(24.7),p(25.15),3.63,36);
}
function connection(b) {
  const {metal,concrete}=b;
  pod(b,6.12);
  for(let i=0;i<3;i++){
    const a=tau*i/3;
    for(const sign of [-1,1]){
      box(concrete,tint(0xaaaab1),a,sign*5.55,0,5.05,5.7,5.74,1.67);
      box(metal,alloy,a,sign*5.55,2.87,5.05,5.7,.19,1.95);
      box(metal,dark,a,sign*5.55,-2.78,5.05,5.7,.14,1.81);
    }
  }
}


function aerial(b) {
  const {metal,concrete,signal}=b;
  lathe(concrete,chalk,[[4,288,.59],[4,310],[3.5,337]],48);
  // Service decks and vertical antenna arrays along the concrete neck.
  for(const y of [297.8,306.4,315.5,324,331.7]){
    const rad=y<310?4.95:4.55;
    band(metal,dark,rad,y-.22,.19,48,1.5);
    band(metal,silver,rad+.1,y,.45,48,1.5);
    band(metal,alloy,rad,y+1.22,.094,48,.14);
    for(let i=0;i<20;i++) {
      const a=tau*i/20;
      tube(metal,alloy,polar(a,rad,y),polar(a,rad,y+1.27),.053,4);
    }
  }
  for(let i=0;i<12;i++){
    const a=tau*i/12;
    for(const y of [300,309,318,326]) box(metal,ivory,a,0,y+1.77,y<314?4:3.81,.53,3.65,.48);
  }
  lathe(concrete,silver,[[3,334],[4.47,335.4],[6.82,337.82],[7.5,339.16]],48);
  ribbon(b,339.12,341.72,7.51,8,48);
  band(metal,silver,8.15,341.63,.26,48,.46);
  curtain(b,8,342,-1,61,5,30);
  lathe(metal,silver,[[3.7,348.85],[3.97,349.04],[2.93,350],[1.7,350]],48);
  // Red and white antenna bays with taper, access rings and inner mast.
  for(const [y,Y,r,R,count] of [[349.5,388,2.27,1.64,4],[388,418,1.52,1.3,3],
      [418,445,1.17,.86,3],[445,466,.72,.48,3]]){
    const edge=i=>r+(R-r)*i/count;
    const h=(Y-y)/count;
    for(let i=0;i<count;i++){
      const s=y+h*i,t=s+h;
      const c=((i+(y===418?1:0))%2?ivory:red);
      const l=edge(i),u=edge(i+1);
      lathe(metal,c,[[l,s,.8],[u,t]],16);
      for(let j=0;j<8;j++){
        const a=j*tau/8;
        tube(metal,c,polar(a,l,s),polar(a,u,t),.075,5);
        if(y<418){
          const m=tau/8;
          tube(metal,c,polar(a,l,s),polar(a+m,(l+u)/2,s+h/2),.069,4);
          tube(metal,c,polar(a+m,(l+u)/2,s+h/2),polar(a,u,t),.069,4);
        }
      }
      band(metal,c,u+.15,t-.23,.25,24,.38);
    }
    band(metal,alloy,r+.6,y,.39,24,.97);
    for(let i=0;i<4;i++){
      const a=i*PI/2;
      tube(signal,red,polar(a,r+.33,y+.37),polar(a,r+.33,y+.88),.175,6,true);
    }
  }
  lathe(metal,ivory,[[.5,465.88],[.46,466.34],[.23,466.34],[.23,467.38]],16);
  lathe(signal,red,[[.31,467.35],[.31,467.78],[.2,468],[0,468]],12);
}

function podium(b) {
  const {stone,metal,concrete,glass}=b;
  const grey=tint(0x85898f);
  lathe(stone,grey,[[0,0],[86,0],[86,.65],[85.62,.88],[0,.88]],144);
  lathe(stone,chalk,[[78,.85],[78,1.4],[79,1.4],[79,1.68],[75,1.68],[75,2]],144);
  ribbon(b,1.56,5.45,74,74,144);
  lathe(concrete,ivory,[[73,5.31,.66],[77,5.45],[77,6.07],[72,6.07],
      [72,6.75],[68,6.75]],144);
  ribbon(b,6.65,10.32,67.5,67.5,144);
  lathe(stone,chalk,[[67,10.24,.56],[68.65,10.34],[68.65,10.93],[68.6,11.16],[0,11.16]],144);
  for(let i=0;i<72;i++){
    const a=tau*i/72;
    box(concrete,silver,a,0,3.37,75.35,.69,4.02,1.04);
    box(concrete,ivory,a,0,8.56,67.7,.51,3.82,.7);
  }
  // Grass terraces separated by three radial pedestrian routes.
  for(let i=0;i<3;i++){
    const a=tau*i/3;
    for(const s of [-1,1]){
      const start=a+(s>0?.281:-PI/3+.129),span=PI/3-.41;
      lathe(stone,silver,[[51,11],[51,11.78],[65,11.78],[65,11]],20,start,span);
      lathe(stone,tint(0x627f50),[[64.74,11.71],[64.74,11.89],[51.25,11.89]],20,start,span);
      for(let j=0;j<10;j++){
        const t=start+span*(j+.5)/10;
        const h=1.75+.8*variation(i,j);
        tube(metal,dark,polar(t,61,11.81),polar(t,61,13.44),.18,6);
        const leaf=tint(0x325c47,.78+.55*variation(j));
        const centre=polar(t,61,12.83);
        for(const [y,v,Y,V] of [[0,.18,.25,1.2],[.25,1.2,.63,1.31],[.63,1.31,.93,.77],[.93,.77,1,.035]]) {
          stone.strip(8,u=>{
            const a=tau*u;
            return [polar(a,v,y*h).add(centre),polar(a,V,Y*h).add(centre),
              polar(a,(Y-y)*h,v-V).normalize(),leaf.clone().multiplyScalar(.65+y*.51),leaf];
          });
        }
      }
    }
    // Fill the stair cheeks and bridge the curved landing to the last tread.
    box(stone,chalk,a,0,10.92,67.37,23.8,.51,3.34);
    for(let j=0;j<29;j++){
      const y=1.24+j*.356;
      box(stone,chalk,a,0,(y+.81)*.5,85.4-.58*j,23,y-.81,.587);
      for(const x of [-11.6,11.6])
        box(stone,grey,a,x,(y+1.18)*.5,85.4-.58*j,.69,y-.42,.587);
    }
    for(const x of [-11.6,-4,4,11.6]){
      tube(metal,silver,offset(a,x,2.38,85.56),offset(a,x,12.6,68.95),.117,6,true);
      for(let j=0;j<10;j++){
        const p=offset(a,x,1+j*1.068,85.4-1.74*j);
        tube(metal,alloy,p,p.clone().add(vec(0,1.44,0)),.093,5);
      }
    }
  }
  ribbon(b,11,16.48,30,30,96);
  lathe(metal,alloy,[[28,16,.44],[32,16.23],[31.99,16.87],[24,19.74],[0,19.74]],96);
  for(let i=0;i<48;i++){
    const a=tau*i/48;
    tube(metal,silver,polar(a,32,16.87),polar(a,24,19.74),.136,6);
    tube(concrete,ivory,polar(a,30.45,11),polar(a,30.45,16.4),.17,8);
  }
  for(let i=0;i<3;i++){
    const a=PI/3+i*tau/3;
    box(metal,alloy,a,0,15.23,32,16,.32,7);
    box(glass,blue,a,0,13.17,30.1,13.15,4,.78);
    for(let j=-4;j<=4;j++) box(metal,silver,a,j*1.62,13.19,30.6,.15,4.03,.26);
    for(const x of [-7.4,7.4]) tube(metal,silver,offset(a,x,11,34.99),offset(a,x,15.14,34.99),.128,8);
  }
}

export function createModel() {
  const root=new THREE.Group();
  root.name='OrientalPearlTower';
  const finish=(name,metalness,roughness,emissive=0)=>new THREE.MeshStandardMaterial({
    name,vertexColors:true,metalness,roughness,emissive
  });
  const m={
    glass:finish('ReflectiveGlazing',.52,.235),
    metal:finish('AnodisedAluminium',.48,.34),
    concrete:finish('PaleConcrete',.06,.71),
    stone:finish('Terraces',0,.88),
    signal:finish('AviationBeacon',.18,.3,0x9c1d10)
  };
  const part=(name,fn)=>section(name,m,fn);
  const main=part('Tripod',leg);
  const foot=part('FootPearl',b=>pod(b,7.31,true));
  foot.position.set(0,18.1,(93-18.1)*.582);
  main.add(foot);
  for(let i=0;i<3;i++){
    const sector=main.clone();
    sector.rotation.y=i*tau/3;
    sector.name='Sector_'+i;
    root.add(sector);
  }
  const hub=part('SkyHotel',connection);
  for(let i=0;i<5;i++){
    const floor=hub.clone();
    floor.name='SkyHotel_'+i;
    floor.position.y=132+i*26;
    root.add(floor);
  }
  root.add(part('LowerSphere',b=>globe(b,25,93,false)),
    part('UpperSphere',b=>globe(b,22.5,272.5,true)),
    part('SpaceModuleAndMast',aerial),part('Plaza',podium));
  root.scale.setScalar(.01);
  return {root};
}
