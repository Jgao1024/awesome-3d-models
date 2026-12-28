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
const G=make('Historic Boeing 747 Civil Airliner Exterior',.82,{white:['Ivory commercial aircraft enamel',0xe4e7e4,.36,.21],blue:['Original ocean blue civil stripe',0x23558b,.41,.28],navy:['Original midnight tail paint',0x2a4b72,.41,.25]});const{root,part,loft,ell,box,cyl,rod,tube,sheet,quad,lathe,tor}=G;root.userData={subject:'Boeing 747 recognizable civil passenger aircraft exterior, original unbranded livery',scope:'Historical type-inspired external appearance only; not exact engineering geometry, functional aerodynamics or operational specification'};
part('01_Long_Widebody_Fuselage_and_Recognizable_Upper_Deck_Hump');
const body=[[-4.10,1.60,1.76,.06,2],[-3.86,1.36,1.96,.30,2],[-3.35,1.03,2.10,.49,2],[-2.62,.87,2.14,.60,2],[-1.48,.87,2.15,.63,2.05],[.0,.87,2.15,.63,2.05],[1.46,.88,2.15,.64,2.05],[2.61,.90,2.13,.62,2.0],[3.15,.99,2.06,.55,2],[3.59,1.10,1.93,.43,2],[3.88,1.27,1.76,.25,2],[4.09,1.43,1.62,.07,2]];
loft('white',body,0,0,64);loft('white',[[.83,1.88,2.10,.26,2],[1.16,1.91,2.30,.40,2],[1.65,1.92,2.49,.47,2.1],[2.35,1.91,2.50,.48,2.1],[2.95,1.91,2.40,.44,2],[3.36,1.88,2.18,.36,2],[3.51,1.85,1.98,.25,2]],0,0,56);
for(const s of [-1,1]){for(let j=0;j<35;j++){let z=-2.63+j*.164;if(Math.abs(z-1.06)<.11||Math.abs(z+1.50)<.10)continue;box('glass',s*.602,1.70,z,.025,.106,.078,.026,[0,0,s*.24]);}
for(let j=0;j<11;j++){let z=1.43+j*.155;box('glass',s*.427,2.24,z,.026,.079,.072,.016,[0,0,s*.29]);}
tube('blue',[[s*.45,1.54,-3.28],[s*.59,1.46,-2.60],[s*.64,1.45,.0],[s*.64,1.45,2.53],[s*.50,1.49,3.57],[s*.26,1.50,3.88]],.026,10);
for(const z of [-2.45,-1.55,.78,2.85]){box('trim',s*.628,1.68,z,.024,.245,.137,.025);box('white2',s*.644,1.68,z,.016,.218,.109,.019);}
sheet('glass',[[s*.03,2.20,3.42],[s*.18,2.20,3.37],[s*.36,2.19,3.13],[s*.35,2.32,3.01],[s*.17,2.39,3.27],[s*.03,2.35,3.42]],.009);}
part('02_Swept_Main_Wings_Tailplane_and_Four_Visible_Nacelles');
for(const s of [-1,1]){
 const p=[ [s*.38,1.13,1.00],[s*.90,1.15,.80],[s*3.55,1.26,-1.13],[s*3.77,1.30,-1.62],[s*2.98,1.23,-1.62],[s*.74,1.12,-.72],[s*.38,1.12,-.66] ];sheet('white',p,.072);
 sheet('white',[[s*.22,1.76,-3.0],[s*.55,1.77,-3.12],[s*1.53,1.80,-3.83],[s*1.59,1.83,-4.07],[s*.36,1.76,-3.69]],.046);
 sheet('navy',[[s*3.62,1.28,-1.39],[s*3.78,1.28,-1.59],[s*3.72,1.66,-1.73],[s*3.60,1.55,-1.51]],.028);
 for(const [x,z] of [[1.34,.05],[2.45,-.58]]){box('white',s*x,1.02,z,.17,.37,.58,.065,[.10,0,0]);loft('white',[[z-.61,.55,1.08,.21,2.2],[z-.45,.49,1.14,.31,2.2],[z+.17,.49,1.13,.32,2.2],[z+.39,.57,1.07,.28,2.1]],s*x,0,44);cyl('iron',s*x,.81,z+.42,.253,.253,.045,40,[PI/2,0,0]);tor('silver',s*x,.81,z+.45,.265,.026,'z',12,48);cyl('dark',s*x,.81,z-.62,.18,.18,.035,32,[PI/2,0,0]);}
}
sheet('navy',[[0,1.91,-2.61],[0,3.10,-3.45],[0,3.67,-3.80],[0,3.68,-4.05],[0,1.95,-3.98]],.085);sheet('blue',[[0,2.59,-3.11],[0,3.32,-3.57],[0,3.40,-3.88],[0,3.12,-3.9]],.090);
part('03_Static_Extended_Landing_Gear_And_Exterior_Details');
for(const z of [-.40,.05])for(const s of [-1,1]){let x=s*(z<0?.34:1.02);rod('steel',[x,1.05,z],[x,.40,z],.045,.045,14);for(const dz of [-.14,.14])for(const dx of [-.09,.09]){cyl('black',x+dx,.235,z+dz,.22,.22,.09,28,[0,0,PI/2]);cyl('iron',x+dx,.235,z+dz,.105,.105,.11,24,[0,0,PI/2]);}}
rod('steel',[0,1.04,2.76],[0,.37,2.76],.045,.045,14);for(const x of [-.09,.09]){cyl('black',x,.17,2.76,.16,.16,.10,28,[0,0,PI/2]);cyl('iron',x,.17,2.76,.08,.08,.12,20,[0,0,PI/2]);}
ell('red',-3.75,1.30,-1.61,.045,.035,.053,12,8);ell('green',3.75,1.30,-1.61,.045,.035,.053,12,8);part('04_Visible_Upper_Deck_Passenger_Windows_and_Cockpit_Glazing');for(const s of [-1,1]){for(let j=0;j<10;j++){let z=1.52+j*.146;box('glass',s*(.46-.012*Math.abs(z-2.15)),2.205,z,.03,.074,.078,.015,[0,0,s*.20]);}G.sheet('glass',[[s*.025,2.14,3.48],[s*.14,2.16,3.43],[s*.26,2.17,3.35],[s*.32,2.28,3.16],[s*.25,2.34,3.15],[s*.10,2.30,3.38],[s*.025,2.26,3.44]],.009);G.rod('white',[s*.15,2.15,3.43],[s*.11,2.30,3.38],.009,.009,7); }G.finish();return{root};}
