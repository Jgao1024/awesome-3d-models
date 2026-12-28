import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
const PI=Math.PI,TAU=2*PI,sin=Math.sin,cos=Math.cos,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),mix=(a,b,t)=>a+(b-a)*t,clamp=(a,b,c)=>Math.max(b,Math.min(c,a));
const PALETTE={
 black:['Deep charcoaled rubber',0x171a1b,.86,.01],rubber:['Tire sidewall rubber',0x303234,.83,.02],tread:['Tread rubber',0x242729,.91,.015],carbon:['Graphite composite',0x2e343a,.52,.15],dark:['Deep inset',0x171d21,.75,.13],steel:['Satin machined steel',0x9aa1a7,.42,.76],iron:['Gunmetal steel',0x4d555c,.62,.67],silver:['Brushed aluminum',0xc1c9cd,.37,.64],chrome:['Bright polished metal',0xe2e6e8,.22,.91],glass:['Deep tinted automotive glass',0x294958,.19,.36],glass2:['Cool road-light glass',0x49707f,.21,.32],trim:['Black satin trim',0x2a3035,.52,.12],red:['Signal vermilion',0xb92e2d,.42,.24],white:['Warm enamel',0xe6e7df,.4,.10],blue:['Ocean metallic paint',0x1c5890,.36,.44],navy:['Midnight navy paint',0x263e56,.36,.42],orange:['Construction saffron paint',0xe9a233,.46,.24],yellow:['Warm amber paint',0xf2bf53,.43,.22],gold:['Brass-toned metal',0xbaa05d,.45,.58],green:['Deep sage enamel',0x53764a,.45,.24],cream:['Vintage ivory enamel',0xe7d6ac,.50,.08],wood:['Warm walnut finish',0x74553a,.75,.02],leather:['Dark brown seat leather',0x563b2e,.84,.02],light:['Pale headlamp glass',0xdce9e7,.27,.27],tail:['Deep red lens',0xad292a,.22,.22],amber:['Amber lens',0xde8e28,.26,.2],pad:['Cool neutral plinth',0xb9c0c2,.81,.02],pave:['Asphalt and concrete',0x858b8f,.93,.02],white2:['Off-white panel',0xc7c9c3,.46,.12],accent:['Original mint teal paint',0x328d82,.40,.30],darkblue:['Dark cobalt enamel',0x25466b,.45,.30]
};
function make(name,scale=1,palette={}){
 const root=new T.Group();root.name=name;root.scale.setScalar(scale);
 const mats={};for(const [k,p] of Object.entries({...PALETTE,...palette})){const [n,c,r=.7,m=.03]=p;mats[k]=new T.MeshStandardMaterial({name:n,color:c,roughness:r,metalness:m,side:T.DoubleSide});}
 let group,buckets;
 function finish(){if(!group)return;for(const [k,b] of buckets){const {p,n,i}=b;if(!i.length)continue;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setIndex(i);g.computeBoundingSphere();const mesh=new T.Mesh(g,mats[k]);mesh.name=group.name+'_'+k;group.add(mesh);}group=null;}
 function part(n){finish();group=new T.Group();group.name=n;root.add(group);buckets=new Map();}
 function add(key,geo,x=0,y=0,z=0,rot=null,scale=null){if(!group)part('Geometry');geo=geo.clone();if(scale)geo.scale(...scale);if(rot){const m=new T.Matrix4();if(rot.isQuaternion)m.makeRotationFromQuaternion(rot);else m.makeRotationFromEuler(new T.Euler(...rot));geo.applyMatrix4(m);}geo.translate(x,y,z);
  let a=geo.attributes.position,n=geo.attributes.normal;if(!n){geo.computeVertexNormals();n=geo.attributes.normal;}const idx=geo.index;let b=buckets.get(key);if(!b){b={p:[],n:[],i:[],map:new Map()};buckets.set(key,b);}const ii=idx?.array??Array.from({length:a.count},(_,j)=>j),used=new Map();const A=V(),B=V(),C=V(),D=V();function ins(j){let i=used.get(j);if(i!==undefined)return i;const p=[a.getX(j),a.getY(j),a.getZ(j)],v=V(n.getX(j),n.getY(j),n.getZ(j)).normalize();if(v.lengthSq()<.5)v.set(0,1,0);const k=p.map(t=>Math.round(t*1e6)).concat([v.x,v.y,v.z].map(t=>Math.round(t*1e5))).join('/');i=b.map.get(k);if(i===undefined){i=b.p.length/3;b.map.set(k,i);b.p.push(...p);b.n.push(v.x,v.y,v.z);}used.set(j,i);return i;}
  for(let j=0;j<ii.length;j+=3){A.fromBufferAttribute(a,ii[j]);B.fromBufferAttribute(a,ii[j+1]).sub(A);C.fromBufferAttribute(a,ii[j+2]).sub(A);if(D.crossVectors(B,C).lengthSq()<1e-14)continue;const p=ins(ii[j]),q=ins(ii[j+1]),r=ins(ii[j+2]);if(p!==q&&q!==r&&r!==p)b.i.push(p,q,r);}
 }
 function custom(m,pts,indices){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts.flatMap(p=>p.isVector3?p.toArray():p),3));g.setIndex(indices);g.computeVertexNormals();add(m,g);}
 function quad(m,a,b,c,d){custom(m,[a,b,c,d],[0,1,2,0,2,3]);}
 function tri(m,a,b,c){custom(m,[a,b,c],[0,1,2]);}
 function box(m,x,y,z,w,h,d,r=0,rot=null){if(w<=0||h<=0||d<=0)return;add(m,r>0?new RoundedBoxGeometry(w,h,d,2,Math.min(r,w*.49,h*.49,d*.49)):new T.BoxGeometry(w,h,d),x,y,z,rot);}
 function ell(m,x,y,z,rx,ry,rz,nu=28,nv=16,rot=null){add(m,new T.SphereGeometry(1,nu,nv),x,y,z,rot,[rx,ry,rz]);}
 function cyl(m,x,y,z,rt,rb,h,n=32,rot=null){add(m,new T.CylinderGeometry(rt,rb,h,n,1,false),x,y,z,rot);}
 function rod(m,a,b,r0,r1=r0,n=12){a=a.isVector3?a:V(...a);b=b.isVector3?b:V(...b);const d=b.clone().sub(a),h=d.length();if(h<.00001)return;const q=new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()),c=a.clone().add(b).multiplyScalar(.5);add(m,new T.CylinderGeometry(r1,r0,h,n,1,false),...c.toArray(),q);}
 function tube(m,pts,r=.025,n=10){const p=pts.map(a=>a.isVector3?a:V(...a));if(p.length<2)return;const curve=new T.CatmullRomCurve3(p,false,'centripetal');add(m,new T.TubeGeometry(curve,Math.max(10,p.length*6),r,n,false));}
 function tor(m,x,y,z,r,t,ax='z',radial=12,tubular=48){const rot=ax==='x'?[0,PI/2,0]:ax==='y'?[PI/2,0,0]:null;add(m,new T.TorusGeometry(r,t,radial,tubular),x,y,z,rot);}
 function lathe(m,x,y,z,profile,axis='y',n=48){const rot=axis==='x'?[0,0,-PI/2]:axis==='z'?[PI/2,0,0]:null;add(m,new T.LatheGeometry(profile.map(([r,a])=>new T.Vector2(r,a)),n),x,y,z,rot);}
 function beam(m,a,b,w,h,round=.015){a=a.isVector3?a:V(...a);b=b.isVector3?b:V(...b);let d=b.clone().sub(a),center=a.clone().add(b).multiplyScalar(.5);const q=new T.Quaternion().setFromUnitVectors(V(0,0,1),d.clone().normalize());add(m,new RoundedBoxGeometry(w,h,d.length(),2,Math.min(round,w*.48,h*.48)),...center.toArray(),q);}
 // Original cross-section loft, longitudinal Z; station [z, bottomY, topY, halfWidth, n].
 function loft(m,sections,x=0,zOffset=0,N=36){let pts=[],I=[];for(let j=0;j<sections.length;j++){const [z,y0,y1,w,n=2.4]=sections[j];for(let i=0;i<N;i++){const t=i*TAU/N,co=cos(t),si=sin(t);pts.push([x+w*Math.sign(co)*Math.abs(co)**(2/n),(y0+y1)/2+(y1-y0)/2*Math.sign(si)*Math.abs(si)**(2/n),z+zOffset]);}}for(let j=0;j<sections.length-1;j++)for(let i=0;i<N;i++){const k=j*N+i,l=j*N+(i+1)%N;I.push(k,l,l+N,k,l+N,k+N);}for(const j of [0,sections.length-1]){const [z,y0,y1]=sections[j],c=pts.length;pts.push([x,(y0+y1)/2,z+zOffset]);for(let i=0;i<N;i++){const a=j*N+i,b=j*N+(i+1)%N;I.push(c,...(j===0?[b,a]:[a,b]));}}custom(m,pts,I);}
 function sheet(m,pts,th=.022){const a=pts.map(p=>V(...p));const normal=a[1].clone().sub(a[0]).cross(a[2].clone().sub(a[0])).normalize(),p=a.concat(a.map(q=>q.clone().addScaledVector(normal,th))),n=a.length;const coords=a.map(q=>new T.Vector2(q.x,q.z));let inds=[];for(let i=1;i<n-1;i++){inds.push(0,i,i+1,n,n+i+1,n+i);}for(let i=0;i<n;i++){const j=(i+1)%n;inds.push(i,j,j+n,i,j+n,i+n);}custom(m,p,inds);}
 function extrudeXY(m,pts,z,depth,bevel=0){const shape=new T.Shape(pts.map(p=>new T.Vector2(p[0],p[1])));add(m,new T.ExtrudeGeometry(shape,{depth,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,curveSegments:10,steps:1}),0,0,z-depth/2);}
 function extrudeYZ(m,pts,x,width,bevel=0){const shape=new T.Shape(pts.map(p=>new T.Vector2(-p[1],p[0])));const g=new T.ExtrudeGeometry(shape,{depth:width,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,curveSegments:10,steps:1});add(m,g,x-width/2,0,0,[0,PI/2,0]);}
 function wheel(x,y,z,r=.45,w=.24,style='road',rim='silver',tread=36){
  const s=x>=0?1:-1,d=w/2;lathe('black',x,y,z,[[r*.52,-d*.89],[r*.73,-d],[r*.92,-d*.97],[r*.99,-d*.72],[r,-d*.5],[r,d*.5],[r*.99,d*.72],[r*.92,d*.97],[r*.73,d],[r*.52,d*.89],[r*.52,-d*.89]],'x',48);
  for(const ss of [-1,1]){let xx=x+ss*d*.96;tor('rubber',xx,y,z,r*.84,r*.011,'x',8,48);tor('rubber',xx,y,z,r*.72,r*.008,'x',8,48);}
  if(style!=='slick')for(let j=0;j<tread;j++){let t=j*TAU/tread;for(const ss of [-1,1]){let xx=x+ss*w*.22;box('tread',xx,y+r*.977*cos(t),z+r*.977*sin(t),w*.40,r*.047,r*.115,.012,[t,0,ss*.22]);}}
  let fx=x+s*d*1.01;
  cyl('iron',x,y,z,r*.57,r*.57,w*.91,36,[0,0,PI/2]);tor(rim,fx,y,z,r*.60,r*.035,'x',9,48);cyl('dark',fx-s*.017,y,z,r*.54,r*.54,.030,40,[0,0,PI/2]);
  for(let i=0;i<(style==='work'?8:6);i++){let t=i*TAU/(style==='work'?8:6);const f=(rr,ang)=>V(fx+s*.02,y+rr*cos(ang),z+rr*sin(ang));beam(rim,f(r*.15,t),f(r*.53,t+.065),r*.075,r*.082,r*.018);}
  cyl(rim,fx+s*.034,y,z,r*.16,r*.16,.075,24,[0,0,PI/2]);
  for(let i=0;i<5;i++){let t=i*TAU/5;rod('iron',V(fx+s*.048,y+r*.245*cos(t),z+r*.245*sin(t)),V(fx+s*.074,y+r*.245*cos(t),z+r*.245*sin(t)),r*.035,r*.035,6);}
 }
 function track(x,y,z,l=3.2,h=.76,w=.48){const r=h/2,span=l-2*r;const samples=Math.ceil((2*span+TAU*r)/.14),dist=2*span+TAU*r;let map=d=>{if(d<span)return [y+r,z-span/2+d,0];d-=span;if(d<PI*r){const a=d/r;return[y+r*cos(a),z+span/2+r*sin(a),a];}d-=PI*r;if(d<span)return[y-r,z+span/2-d,PI];d-=span;const a=d/r+PI;return[y+r*cos(a),z-span/2+r*sin(a),a];};
  box('iron',x,y,z,w*.82,h*.62,span+r,.12);
  for(let i=0;i<samples;i++){const [yy,zz,a]=map(i*dist/samples);box(i%5?'iron':'steel',x,yy,zz,w,.081,dist/samples*.94,.011,[a,0,0]);box('steel',x,yy+(yy-y)*.052,zz,w*.72,.033,dist/samples*.40,.006,[a,0,0]);}
  for(let j=0;j<7;j++){let zz=z-span/2+span*j/6;let rr=j===0||j===6?r*.81:r*.55;let yy=j===0||j===6?y:y-r*.25;cyl('dark',x,yy,zz,rr,rr,w*.88,30,[0,0,PI/2]);for(const s of [-1,1]){cyl('iron',x+s*w*.48,yy,zz,rr*.82,rr*.82,.05,26,[0,0,PI/2]);cyl('steel',x+s*w*.51,yy,zz,rr*.32,rr*.32,.07,16,[0,0,PI/2]);}}}
 function plate(m,x,y,z,w,h,rot=null){box(m,x,y,z,w,h,.023,.004,rot);}
 return {root,part,finish,add,custom,quad,tri,box,ell,cyl,rod,tube,tor,lathe,beam,loft,sheet,extrudeXY,extrudeYZ,wheel,track,plate,mats};
}


// Shared original car construction primitives; all shape profiles and detail patterns are model-specific.
function carBody(G,m,stations,axles,r,w,N=48){
 const pts=[],ix=[],zmin=stations[0][0],zmax=stations.at(-1)[0], nz=Math.ceil((zmax-zmin)/.052);
 const sample=z=>{let j=0;while(j<stations.length-2&&z>stations[j+1][0])j++;const a=stations[j],b=stations[j+1],t=clamp((z-a[0])/(b[0]-a[0]),0,1);return a.slice(1).map((v,i)=>mix(v,b[i+1],t));};
 for(let j=0;j<=nz;j++){let z=mix(zmin,zmax,j/nz);let [bot,top,hw,n]=sample(z);let arch=bot;
 for(const az of axles){let dz=z-az,R=r+.052;if(Math.abs(dz)<R)arch=Math.max(arch,r+Math.sqrt(R*R-dz*dz));}
 for(let k=0;k<N;k++){let a=k*TAU/N,c=cos(a),s=sin(a),x=hw*Math.sign(c)*Math.abs(c)**(2/n),y=(bot+top)/2+(top-bot)/2*Math.sign(s)*Math.abs(s)**(2/n);
 if(s<.24&&arch>bot){const t=clamp((Math.abs(c)-.10)/.52,0,1)*clamp((.24-s)/.26,0,1);y=mix(y,Math.max(y,Math.min(arch,top-.026)) ,t);}
 pts.push([x,y,z]);}}
 for(let j=0;j<nz;j++)for(let k=0;k<N;k++){let a=j*N+k,b=j*N+(k+1)%N;ix.push(a,b,b+N,a,b+N,a+N);}
 for(const j of [0,nz]){const [bot,top]=sample(mix(zmin,zmax,j/nz)),p=pts.length;pts.push([0,(bot+top)/2,mix(zmin,zmax,j/nz)]);for(let k=0;k<N;k++){let a=j*N+k,b=j*N+(k+1)%N;ix.push(p,...(j===0?[b,a]:[a,b]));}}
 G.custom(m,pts,ix);
 // dark inner wells and thin explicitly separate arch trim in the same exterior shape.
 for(const s of [-1,1])for(const az of axles){let q=[];for(let j=0;j<=20;j++){const a=PI*j/20,z=az+(r+.066)*cos(a),y=r+(r+.066)*sin(a),[b,t,hw]=sample(clamp(z,zmin,zmax));q.push([s*(hw+.007),Math.min(y,t-.012),z]);}G.tube('trim',q,.020,8);}
}
function carWheels(G,axles,x,y,r,wd,style='road',rim='silver'){for(const s of [-1,1])for(const z of axles)G.wheel(s*x,y,z,r,wd,style,rim,style==='work'?34:28);}
function canopy(G,m,p,roof,pillars=[]){
 // glass shell; a sculpted thin solid metal roof cap with separate rigid pillars.
 G.loft('glass',p,0,0,52);
 G.loft(m,roof,0,0,48);
 for(const [z0,z1,y0,y1,x0,x1] of pillars)for(const s of [-1,1])G.beam(m,[s*x0,y0,z0],[s*x1,y1,z1],.045,.035,.012);
}
function carDoor(G,x,y,z1,z2,h,m='trim'){for(const s of [-1,1]){G.tube(m,[[s*x,y,z1],[s*x,y-.02,(z1+z2)/2],[s*x,y,z2]],.010,6);for(const z of [z1,z2])G.rod(m,[s*x,y,z],[s*x,y+h,z],.008,.008,6);G.box('steel',s*(x+.010),y+h-.025,z2+.08,.030,.035,.17,.010);}}
function carMirror(G,m,x,y,z){for(const s of [-1,1]){G.rod('trim',[s*(x-.07),y-.09,z],[s*x,y,z],.021,.021,10);G.ell(m,s*(x+.035),y,z,.13,.062,.093,20,12);G.box('glass2',s*(x+.04),y,z-.073,.17,.073,.014,.006);}}
function roundLamp(G,x,y,z,r=.115,m='chrome',back=false){G.cyl(m,x,y,z,r*1.13,r*1.13,.043,28,[PI/2,0,0]);G.cyl(back?'tail':'light',x,y,z+(back?-1:1)*.028,r,r,.022,32,[PI/2,0,0]);G.ell(back?'tail':'light',x,y,z+(back?-1:1)*.040,r*.80,r*.80,.025,24,12);}
function vents(G,x,y,z,w,h,n=7,m='dark'){for(let i=0;i<n;i++)G.box(m,x,y+(i-(n-1)/2)*h/n,z,w,h/n*.53,.027,.006);}
function plateNumber(G,x,y,z,rot=null){G.box('white',x,y,z,.39,.30,.014,.02,rot);}

export function createModel(){
const G=make('Classic Rounded Beetle Type Automobile',1.24,{cream:['Vintage pale pistachio paint',0x9dbcb0,.4,.29],white:['Warm wheel ivory',0xe7e4d2,.50,.13]});const{root,part,box,loft,ell,tube,cyl,rod,beam,tor}=G;root.userData={subject:'Classic 1950s–60s Beetle-inspired compact saloon',scope:'Approximate historical silhouette, original geometry and unbranded exterior'};
part('01_Rounded_Compact_Bonnet_Rear_Engine_Cover_and_Bubble_Roof');
carBody(G,'cream',[[-1.85,.33,.52,.42,2.1],[-1.66,.27,.79,.54,2.0],[-1.30,.24,1.01,.62,2.1],[-.82,.24,1.00,.65,2.3],[-.16,.24,1.00,.64,2.45],[.50,.24,.99,.63,2.2],[1.10,.25,.87,.59,2.1],[1.43,.26,.71,.49,2],[1.71,.33,.50,.35,2]],[-1.06,1.08],.335,.21,60);
canopy(G,'cream',[[-1.42,.73,.84,.45,2],[-1.13,.79,1.15,.54,2.1],[-.74,.84,1.46,.59,2.1],[-.30,.84,1.60,.60,2.1],[.16,.85,1.57,.58,2.2],[.55,.83,1.43,.57,2.1],[.83,.80,1.21,.51,2],[1.04,.78,.90,.46,2]], [[-1.20,1.02,1.14,.23,2],[-.86,1.29,1.40,.38,2],[-.51,1.42,1.58,.47,2.6],[-.19,1.49,1.63,.52,2.6],[.19,1.47,1.60,.50,2.6],[.52,1.32,1.47,.42,2.45],[.69,1.20,1.31,.31,2.1]], [[.74,.57,.95,1.37,.50,.37],[-.99,-.79,.98,1.38,.52,.43],[-.20,-.20,.99,1.53,.60,.49]]);
// Separate rounded fenders formed around each tire, intentionally exposed from the central body.
for(const s of [-1,1])for(const z of [-1.06,1.08]){
 let p=[],I=[],n=36;for(let j=0;j<=n;j++){let a=-.15+3.44*j/n,yy=.335+.400*sin(a),zz=z+.465*cos(a);for(let k=0;k<=12;k++){let u=k/12,xx=s*(.47+.35*sin(PI*u/2)),dy=.105*sin(PI*u);p.push([xx,yy+dy,zz]);}}for(let j=0;j<n;j++)for(let k=0;k<12;k++){let a=j*13+k;I.push(a,a+1,a+14,a,a+14,a+13);}G.custom('cream',p,I);
 tube('chrome',Array.from({length:25},(_,i)=>{let a=.03+PI*i/24;return[s*.805,.335+.40*sin(a),z+.465*cos(a)];}),.012,7);
}
part('02_Rounded_Tires_Hubcaps_Bumpers_and_Running_Boards');carWheels(G,[-1.06,1.08],.63,.335,.335,.23,'road','white');
for(const s of [-1,1]){for(const z of [-1.06,1.08]){cyl('white',s*.753,.335,z,.222,.222,.019,48,[0,0,PI/2]);ell('chrome',s*.773,.335,z,.055,.13,.13,28,18);}box('trim',s*.663,.25,0,.19,.085,1.37,.027);tube('chrome',[[s*.61,.87,-1.49],[s*.65,.90,-.59],[s*.64,.90,.65],[s*.54,.78,1.5]],.015,8);tube('chrome',[[s*.58,.39,1.6],[s*.42,.39,1.80],[0,.39,1.85]],.036,12);tube('chrome',[[s*.62,.39,-1.62],[s*.45,.39,-1.86],[0,.39,-1.89]],.037,12);box('chrome',s*.36,.43,1.79,.055,.18,.07,.015);box('chrome',s*.36,.43,-1.83,.055,.19,.07,.015);}
part('03_Classic_Round_Headlamps_Oval_Tails_and_Chrome_Detail');for(const s of [-1,1]){roundLamp(G,s*.61,.69,1.41,.133);ell('amber',s*.64,.88,1.01,.070,.036,.07,18,12);ell('tail',s*.60,.62,-1.46,.079,.128,.054,24,14);box('chrome',s*.654,1.0,-.21,.036,.043,.18,.013);rod('black',[s*.14,.99,.96],[s*.35,1.18,.81],.010,.010,9);}
for(let j=0;j<9;j++)box('trim',-.20+j*.05,.89,-1.32,.023,.028,.15,.007,[.34,0,0]);tube('chrome',[[0,.65,1.51],[0,.75,1.32],[0,.85,1.03]],.014,9);carMirror(G,'chrome',.62,1.07,.52);
G.finish();return {root};}
