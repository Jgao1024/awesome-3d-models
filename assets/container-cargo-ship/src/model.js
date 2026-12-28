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



// Original static display hull: sections describe stylized appearance, not naval engineering.
function shipHull(G,stations,lower,upper,deck,wl=.38,N=14){
 let data=[[],[]], idx=[[],[]], ns=stations.length;const P=(s,t)=>{let[z,w,k,d]=s,y=mix(k,d,t),x=w*(.10+.90*Math.pow(Math.sin(t*PI*.5),.70));return[x,y,z];};
 for(let layer=0;layer<2;layer++){let p=data[layer],ii=idx[layer];for(const st of stations){let mid=clamp((wl-st[2])/(st[3]-st[2]),.06,.94);for(let j=0;j<=N*2;j++){let a=j/N-1,t=mix(layer?mid:0,layer?1:mid,Math.abs(a)),p0=P(st,t);p.push([p0[0]*(a<0?-1:1),p0[1],p0[2]]);}}
 // lower and upper each side independently; duplicate inner points are eliminated by weld.
 for(let j=0;j<ns-1;j++)for(let k=0;k<2*N;k++){if(k===N-1||k===N)continue;let a=j*(2*N+1)+k,b=a+1;ii.push(a,b,b+2*N+1,a,b+2*N+1,a+2*N+1);}
 // Add the missing strip near center per side on a separate explicit bottom/mid surface.
 for(let j=0;j<ns-1;j++)for(const s of [-1,1]){const a=stations[j],b=stations[j+1],ma=clamp((wl-a[2])/(a[3]-a[2]),.06,.94),mb=clamp((wl-b[2])/(b[3]-b[2]),.06,.94);let aa=P(a,layer?ma:0),bb=P(b,layer?mb:0);let a1=P(a,mix(layer?ma:0,layer?1:ma,1/N)),b1=P(b,mix(layer?mb:0,layer?1:mb,1/N));G.quad(layer?upper:lower,[s*aa[0],aa[1],aa[2]],[s*a1[0],a1[1],a1[2]],[s*b1[0],b1[1],b1[2]],[s*bb[0],bb[1],bb[2]]);}
 G.custom(layer?upper:lower,p,ii);}
 for(let j=0;j<ns-1;j++){let a=stations[j],b=stations[j+1];G.quad(deck,[-a[1],a[3],a[0]],[a[1],a[3],a[0]],[b[1],b[3],b[0]],[-b[1],b[3],b[0]]);G.quad(lower,[-a[1]*.10,a[2],a[0]],[a[1]*.10,a[2],a[0]],[b[1]*.10,b[2],b[0]],[-b[1]*.10,b[2],b[0]]);}
 for(const st of [stations[0],stations.at(-1)]){let mid=clamp((wl-st[2])/(st[3]-st[2]),.06,.94);for(let j=0;j<2;j++){let a=P(st,j?mid:0),b=P(st,j?1:mid);G.quad(j?upper:lower,[-a[0],a[1],a[2]],[a[0],a[1],a[2]],[b[0],b[1],b[2]],[-b[0],b[1],b[2]]);}}
 for(const s of [-1,1])G.tube('trim',stations.map(a=>[s*a[1],a[3]+.008,a[0]]),.018,9);
}
function hullRails(G,stations,m='steel',height=.13,spacing=.24){let n=0;for(const s of [-1,1]){const path=stations.map(a=>[s*a[1]*.96,a[3]+height,a[0]]);G.tube(m,path,.010,8);G.tube(m,path.map(a=>[a[0],a[1]-height*.48,a[2]]),.008,7);for(let j=0;j<stations.length-1;j++){let a=stations[j],b=stations[j+1],N=Math.max(1,Math.ceil((b[0]-a[0])/spacing));for(let k=0;k<N;k++){let t=k/N,x=s*mix(a[1],b[1],t)*.96,y=mix(a[3],b[3],t),z=mix(a[0],b[0],t);G.rod(m,[x,y+.01,z],[x,y+height,z],.008,.008,7);}}}}

export function createModel(){
const G=make('Original Ocean Container Cargo Ship',.83,{red:['Oxide red hull coating',0x883d37,.62,.1],blue:['Deep ocean cargo side paint',0x315f7d,.48,.27],navy:['Dark hull band',0x27353d,.62,.16],white:['Marine off-white steel',0xd9d9ce,.52,.14],cream:['Weathered ochre container',0xbeaa7d,.65,.15]});const{root,part,box,loft,ell,cyl,rod,tube,beam,quad}=G;root.userData={subject:'Original modern container cargo vessel, merchant ship exterior',scope:'Static artistic exterior; not a shipbuilding, propulsion or cargo-loading design'};
const S=[[-3.78,.12,.19,.94],[-3.55,.50,.13,.94],[-3.13,.75,.10,.92],[-2.59,.83,.09,.92],[-1.70,.84,.09,.92],[-.7,.84,.09,.92],[.6,.84,.09,.92],[1.70,.84,.09,.92],[2.55,.78,.11,.98],[3.14,.60,.16,1.05],[3.56,.37,.26,1.13],[3.79,.08,.40,1.20]];
part('01_Long_Merchant_Hull_With_Oxide_Red_Bottom_and_High_Bow');shipHull(G,S,'red','blue','navy',.42,18);hullRails(G,S,'steel',.125,.31);
part('02_Independent_Corrugated_Container_Stacks');
const colors=['blue','red','cream','white2','green','navy','orange'];for(let j=0;j<8;j++)for(let i=0;i<4;i++){let x=(i-1.5)*.347,z=-2.23+j*.626,H=(j===0?2:(j>=6?2+(j%2):3+((i+j)%3===0?1:0)));for(let k=0;k<H;k++){let y=1.04+k*.276,m=colors[(i*4+j*3+k*2)%colors.length];box(m,x,y,z,.332,.263,.593,.009);for(let q=0;q<7;q++)for(const s of [-1,1])box(m,x+s*.170,y,z-.249+q*.083,.023,.23,.025,0);for(const s of [-1,1]){box('iron',x+s*.133,y,z+.298,.022,.24,.019,0);box('iron',x+s*.133,y,z-.298,.022,.24,.019,0);}box('iron',x,y+.132,z,.327,.018,.59,0);}}
part('03_Aft_Wheelhouse_Bridge_Funnel_and_Mast');
box('white',0,1.25,-2.93,1.23,.55,.70,.055);box('white',0,1.78,-2.91,1.30,.56,.68,.044);box('white',0,2.04,-2.85,1.46,.23,.62,.043);box('white',0,2.29,-2.85,1.48,.28,.65,.045);box('white',0,2.47,-2.86,1.58,.11,.72,.031);
for(let j=0;j<7;j++)box('glass',-.59+j*.195,2.29,-2.516,.15,.19,.045,.017);
for(const s of [-1,1]){for(let j=0;j<5;j++)for(const y of [1.32,1.83])box('glass2',s*(y>1.5?.66:.62),y,-3.20+j*.135,.035,.096,.10,.006);for(let j=0;j<3;j++)box('glass',s*.76,2.29,-3.08+j*.20,.038,.18,.16,.011);}
box('navy',0,2.43,-3.27,.56,.58,.36,.045);box('blue',0,2.69,-3.27,.57,.13,.36,.025);for(const s of [-1,1])cyl('iron',s*.12,2.76,-3.27,.07,.07,.15,20);
rod('white',[0,2.52,-2.85],[0,3.17,-2.85],.027,.029,12);rod('steel',[-.36,2.96,-2.85],[.36,2.96,-2.85],.018,.018,10);box('white',0,3.145,-2.85,.50,.043,.09,.012);
part('04_Bow_Deck_Ladders_Bollards_and_Exterior_Equipment');
for(const s of [-1,1]){for(const z of [-3.36,2.93,3.23]){cyl('iron',s*.38,1.07,z,.045,.045,.13,16);cyl('iron',s*.38,1.14,z,.065,.065,.043,16);}box('orange',s*.38,1.22,-3.35,.22,.18,.36,.06);for(let j=0;j<7;j++)box('steel',s*.70,1.03+j*.16,-2.72,.18,.025,.12,.005);}
box('navy',0,1.08,3.15,.51,.18,.39,.033);cyl('steel',0,1.27,3.11,.11,.11,.12,20,[0,0,PI/2]);rod('white',[0,1.11,3.48],[0,1.81,3.48],.020,.020,10);rod('steel',[-.18,1.67,3.48],[.18,1.67,3.48],.015,.015,8);
G.finish();return{root};}
