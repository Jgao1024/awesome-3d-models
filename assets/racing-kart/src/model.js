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

export function createModel(){
const G=make('Original Racing Kart',2.52,{red:['Enamel coral red',0xc52e26,.40,.29],white:['Creamy ivory number-panel enamel',0xe6e1d6,.50,.13]});const {root,part,rod,tube,box,ell,cyl,tor,loft,beam,wheel,plate}=G;root.userData={subject:'Original open-frame racing kart rendered as static exhibit',scope:'exterior visual model only, not real-world engineering specification'};
part('01_Actual_Visible_Tubular_Chassis');
for(const s of [-1,1]){tube('red',[[s*.42,.22,-.74],[s*.54,.22,-.44],[s*.48,.18,.25],[s*.33,.18,.76],[s*.25,.20,.90]],.038,12);tube('red',[[s*.42,.24,-.70],[s*.63,.29,-.50],[s*.64,.29,.33],[s*.53,.25,.53]],.031,12);}
for(const z of [-.65,-.20,.32,.74])rod('red',[-.44,.20,z],[.44,.20,z],.034,.034,12);
box('carbon',0,.188,.32,.62,.045,.97,.035);box('iron',0,.22,-.78,.85,.10,.21,.025);
tube('red',[[-.54,.28,.77],[-.56,.28,1.00],[-.34,.28,1.10],[0,.28,1.13],[.34,.28,1.10],[.56,.28,1.00],[.54,.28,.77]],.035,12);
part('02_Slick_Tires_and_Visible_Axles');
for(const z of [.68,-.63])for(const s of [-1,1])wheel(s*.65,.22,z,z<0?.25:.22,z<0?.27:.19,'slick','silver',0);
rod('steel',[-.66,.22,-.63],[.66,.22,-.63],.032,.032,20);for(const s of [-1,1]){beam('iron',[s*.24,.23,.55],[s*.62,.23,.68],.066,.045);rod('steel',[s*.19,.21,.48],[s*.61,.21,.68],.012,.012,10);}
part('03_Bespoke_Rounded_Fairings_and_Racing_Seat');
loft('red',[[.72,.20,.35,.48,3],[.93,.19,.34,.48,3],[1.1,.18,.29,.32,2.8],[1.17,.19,.24,.07,2.1]]);
for(const s of [-1,1]){loft('red',[[-.42,.21,.36,.13,3],[-.33,.19,.39,.15,4],[.18,.19,.40,.15,4],[.46,.23,.36,.105,3]],s*.48);box('white',s*.61,.30,.04,.025,.105,.38,.01);box('navy',s*.61,.26,.04,.026,.035,.38,.005);}
loft('black',[[-.42,.23,.65,.11,3],[-.35,.21,.72,.24,3],[-.22,.19,.61,.25,2.5],[-.10,.18,.35,.22,3],[.18,.19,.29,.17,2.5]]);
for(const s of [-1,1])tube('rubber',[[s*.17,.35,-.39],[s*.23,.49,-.22],[s*.22,.29,-.07],[s*.17,.26,.13]],.025,10);
box('white',0,.35,.93,.20,.027,.44,.025);box('navy',0,.37,.91,.09,.014,.39,.005);
part('04_Steering_Wheel_and_Visible_Engine_Exterior');
rod('chrome',[0,.205,.54],[0,.63,.24],.019,.018,16);tor('black',0,.65,.22,.16,.026,'z',14,44);
for(const a of [PI/2,PI*7/6,PI*11/6])rod('silver',[0,.65,.22],[.145*cos(a),.65+.145*sin(a),.22],.014,.013,10);
cyl('dark',0,.65,.23,.042,.042,.035,18,[PI/2,0,0]);box('iron',.37,.36,-.43,.29,.24,.35,.045);box('dark',.36,.54,-.46,.24,.16,.21,.022);
for(let i=0;i<8;i++)box('silver',.36,.49+i*.016,-.46,.28,.010,.22,.002);cyl('iron',.38,.35,-.61,.11,.11,.125,28,[0,0,PI/2]);cyl('chrome',-.35,.31,-.56,.074,.074,.37,24,[PI/2,0,0]);
tube('iron',[[.43,.50,-.42],[.51,.46,-.61],[.44,.35,-.80],[.22,.35,-.87],[-.23,.35,-.87]],.028,12);
box('cream',-.23,.38,-.37,.18,.16,.28,.035);cyl('black',-.23,.475,-.32,.036,.036,.035,22);for(const s of [-1,1])plate('iron',s*.11,.245,.61,.09,.045,[PI/2,0,0]);
part('05_Small_Pedal_Assemblies_Cables_and_Visual_Fittings');
for(const s of [-1,1]){box('iron',s*.15,.232,.69,.104,.035,.21,.011);for(let j=0;j<4;j++)box('silver',s*.15,.253,.63+j*.047,.074,.011,.016,.002);tube('black',[[s*.18,.27,.63],[s*.30,.23,.41],[s*.37,.26,-.23],[s*.42,.40,-.47]],.009,7);}
for(let j=0;j<4;j++)box('iron',.36,.36,-.35+j*.06,.31,.018,.027,.004);
for(const s of [-1,1])rod('steel',[s*.45,.32,.91],[s*.45,.343,.91],.019,.019,8);

G.finish();return {root};}

