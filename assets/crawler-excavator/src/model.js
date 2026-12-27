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
const G=make('Crawler Excavator Exterior',.69,{orange:['Construction golden paint',0xe4a52f,.47,.25]});const {root,part,track,box,cyl,rod,tube,beam,extrudeYZ,ell,loft,plate,tor,quad}=G;root.userData={subject:'Generic civilian crawler excavator exterior inspired by publicly depicted 20-ton excavators',scope:'static visual exhibit; approximate proportions; no functional hydraulic design or manufacturing dimensions'};
part('01_Heavy_Steel_Crawler_Undercarriage');
for(const s of [-1,1])track(s*1.03,.46,0,3.55,.82,.61);
box('iron',0,.55,0,1.64,.42,2.92,.075);cyl('iron',0,1.00,0,.84,.84,.17,48);cyl('dark',0,1.07,0,.73,.73,.09,40);
part('02_Rotating_Upper_Engine_Housing_and_Operator_Cab');
box('orange',0,1.20,-.19,2.70,.44,3.37,.12);box('orange',.39,1.94,-.89,1.62,1.10,1.53,.19);box('orange',-.35,1.57,-1.18,1.64,.71,1.00,.21);
box('trim',.39,2.49,-.88,1.46,.10,1.44,.04);box('dark',.69,1.94,-1.665,.98,.52,.035,.025);for(let i=0;i<10;i++)box('iron',.69,1.70+i*.051,-1.697,.94,.019,.019,.003);
for(let i=0;i<11;i++)box('dark',1.216,1.72+i*.054,-.85,.018,.019,1.05,.003);
cyl('iron',.83,2.55,-.33,.062,.062,.40,20);cyl('dark',.83,2.77,-.33,.084,.084,.075,20);box('orange',.84,1.43,.49,.75,.40,.94,.07);
const cx=-.72,cz=.61;
box('trim',cx,1.56,cz,.96,.31,1.32,.045);box('orange',cx,2.86,cz,1.01,.16,1.41,.055);
for(const s of [-1,1])for(const zz of [-.61,.61])box('trim',cx+s*.46,2.24,cz+zz,.074,1.35,.081,.02);
box('glass',cx,2.23,cz+.59,.86,1.12,.060,.035);box('glass2',cx-.461,2.23,cz,.058,1.05,1.14,.022);box('glass',cx+.461,2.24,cz,.058,1.05,1.14,.022);box('glass',cx,2.24,cz-.59,.87,1.10,.058,.022);
box('trim',cx,1.92,cz+.628,.91,.057,.08,.013);box('trim',cx-.495,2.20,cz-.18,.04,1.18,.054,.012);box('trim',cx-.502,2.11,cz+.18,.045,.048,1.08,.012);
rod('iron',[cx-.51,1.74,cz+.40],[cx-.51,1.74,cz+.12],.022,.022,10);tube('iron',[[cx-.50,2.62,cz+.46],[cx-.67,2.65,cz+.58],[cx-.72,2.45,cz+.62]],.018,10);box('glass2',cx-.72,2.42,cz+.63,.19,.29,.056,.03);
for(const s of [-1,1]){box('light',s*.76,2.75,cz+.72,.23,.14,.09,.023);box('iron',s*1.31,1.26,.48,.28,.18,.62,.014);}
part('03_Sculpted_Boom_Stick_and_Articulated_Visual_Joints');
const A=[.13,1.75,.81],B=[.13,3.90,2.20],C=[.13,2.91,3.85],D=[.13,1.12,5.03];
extrudeYZ('orange',[[1.66,.73],[2.22,.74],[3.79,1.91],[4.04,2.22],[3.82,2.57],[3.49,2.37],[2.10,1.20]],.13,.44,.08);
extrudeYZ('orange',[[3.73,2.14],[4.01,2.27],[3.08,3.81],[2.79,3.96],[2.59,3.67],[3.36,2.42]],.13,.34,.052);
extrudeYZ('orange',[[2.95,3.60],[3.10,3.82],[1.17,5.00],[.98,4.87],[1.05,4.62],[2.67,3.61]],.13,.28,.045);
for(const p of [A,B,C,D]){cyl('iron',...p,.155,.155,.52,36,[0,0,PI/2]);for(const s of [-1,1])cyl('silver',p[0]+s*.28,p[1],p[2],.10,.10,.061,18,[0,0,PI/2]);}
function visualRam(a,b){const A=a,B=b,M=A.map((x,i)=>mix(x,B[i],.60));rod('orange',A,M,.10,.10,16);rod('chrome',M,B,.052,.052,16);for(const p of [A,B])cyl('iron',...p,.09,.09,.21,18,[0,0,PI/2]);}
for(const s of [-1,1])visualRam([.13+s*.29,1.42,.92],[.13+s*.29,3.21,1.80]);
visualRam([.13,3.96,2.05],[.13,3.13,3.67]);visualRam([.13,3.09,3.74],[.13,1.31,4.86]);
for(const s of [-1,1])tube('black',[[.13+s*.21,1.84,.82],[.13+s*.22,2.35,1.25],[.13+s*.22,3.74,2.06],[.13+s*.22,3.75,2.46],[.13+s*.22,2.90,3.82],[.13+s*.22,2.21,4.39]],.027,9);
part('04_Sculpted_Digging_Bucket_Weathered_Edges');
const pts=[[1.40,4.69],[.94,4.74],[.55,4.70],[.29,5.18],[.27,5.83],[.43,5.91],[.62,5.56],[.90,5.19]];
for(const s of [-1,1])extrudeYZ('iron',pts,.13+s*.49,.085,.018);
for(let i=1;i<pts.length-1;i++){const a=pts[i-1],b=pts[i];if(i>1&&i<5)beam('iron',[.13,a[0],a[1]],[.13,b[0],b[1]],.95,.10,.017);}
box('steel',.13,.32,5.72,.99,.10,.35,.025);for(let i=0;i<5;i++)box('steel',.13-.41+i*.205,.30,5.95,.15,.13,.36,.024,[.10,0,0]);
rod('iron',[-.41,1.09,4.99],[.67,1.09,4.99],.12,.12,24);part('05_Exterior_Service_Seams_Handrails_and_Cab_Steps');
for(let j=0;j<4;j++)box('iron',-1.30,1.04+j*.115,.54,.36,.042,.40,.012);
tube('iron',[[-1.27,1.40,1.17],[-1.39,1.79,1.12],[-1.40,2.15,.96],[-1.39,2.49,.91]],.025,10);
for(const y of [1.73,2.17]){box('iron',1.213,y,-.83,.019,.025,1.08,.007);box('iron',.68,y,-1.674,1.00,.023,.024,.004);}
for(const z of [-1.30,-.49])box('trim',1.221,1.90,z,.018,.65,.022,.004);
box('trim',.52,1.96,-1.696,.19,.055,.04,.007);
for(const s of [-1,1]){box('iron',s*1.30,1.16,-1.26,.15,.11,.4,.018);box('amber',s*1.20,1.39,-1.68,.24,.10,.04,.016);}

G.finish();return {root};}

