import * as T from 'three';
import {E,L,EL,surface,kit,terrain,eye,C,lerp,smooth,grain,H,clamp,TAU} from './sculpt.js';
const white=C(0xe8e2cf),black=C(0x22282a),warm=C(0xaea28c);
export function createModel(){
 const root=new T.Group(),B=kit(root,{iris:[0x483a2c,.28],pupil:[0x121414,.18],shine:[0xc7d7d8,.25],nose:[0x24272a,.48],mouth:[0x302b2b,.75],inner:[0x55524c,.85],claw:[0x8d8d7f,.78],reed:[0x6b9450,.78],leaf:[0x35683a,.95,0,true],stem:[0x8f9b54,.75],stone:[0x877d6d,.94]});
 terrain(root,B,1.12,.88,(x,z,t)=>lerp(C(0x6b7150),C(0x9e8b6b),.26+.21*Math.sin(x*13+z*8)),{height:.16});
 const S=[E([0,.93,-.12],[.68,.70,.58]),E([0,1.35,.02],[.63,.46,.50]),E([0,1.79,.22],[.535,.445,.45]),E([0,1.65,.49],[.345,.255,.30]),E([0,1.69,.66],[.235,.16,.15]),E([0,1.45,.16],[.38,.35,.36])];
 for(let s of [-1,1]){
  S.push(E([s*.47,.58,.12],[.34,.37,.44]),E([s*.54,.37,.40],[.285,.205,.35]),E([s*.55,1.32,.14],[.215,.30,.26]),EL([s*.51,1.30,.13],[s*.48,1.05,.40],.205,.20,.10),EL([s*.48,1.05,.40],[s*.29,1.02,.61],.174,.16,.08),E([s*.29,1.04,.62],[.172,.158,.17]),E([s*.405,2.10,.16],[.173,.184,.122]));
 }
 const shade=(x,y,z)=>{
  let a=Math.abs(x),p=0;
  const ear=smooth(1.96,2.015,y)*smooth(.24,.33,a);
  const shoulder=(1-smooth(1.47,1.61,y))*smooth(1.15,1.28,y)*(1-smooth(.57,.73,z));
  const fore=(1-smooth(1.48,1.60,y))*smooth(.15,.34,a)*smooth(.22,.45,z);
  const hind=(1-smooth(.64,.77,y))*smooth(.28,.46,a)*smooth(-.22,.02,z);
  const dx=a-.224,dy=y-1.825,u=dx*.88+dy*.47,v=-dx*.47+dy*.88;
  const patch=(1-smooth(.78,1.05,Math.hypot(u/.169,v/.181)))*smooth(.34,.46,z);
  p=Math.max(ear,shoulder,fore,hind,patch);
  const c=lerp(white,black,p).multiplyScalar(1+grain(x,y,z)*.061);
  if(z>.61&&y<1.80&&y>1.54&&a<.22)c.lerp(warm,.10);
  return c;
 };
 surface(root,'Seated giant panda – continuous furred exterior',S,{step:.030,blend:.078,fur:.005,roughness:.9,bounds:[[-.96,.12,-.76],[.96,2.34,1.04]]},shade);
 for(let s of [-1,1]){
  eye(B,[s*.218,1.855,.615],[s*.22,.04,1],.050,'iris','pupil','shine',[1,.84,.72]);
  B.sph('inner',[s*.41,2.113,.252],[.106,.110,.031],[0,0,s*.15]);
  for(let i=-1;i<=1;i++)B.sph('claw',[s*.55+i*.083,.315,.709],[.019,.024,.042]);
 }
 B.sph('nose',[0,1.747,.794],[.098,.058,.044]);B.tube('mouth',[[0,1.712,.798],[0,1.674,.805],[-.065,1.653,.786]],.009);B.tube('mouth',[[0,1.674,.805],[.066,1.653,.786]],.009);
 // Bamboo in the paws; individual leaf blades, naturally sparse display foliage.
 const a=[-.20,.29,.78],b=[.20,1.68,.66];B.beam('reed',a,b,.022,.016,12);
 for(let i=0;i<6;i++){let t=.19+i*.137,p=a.map((v,j)=>v+(b[j]-v)*t);B.sph('stem',p,[.022,.027,.020]);for(let s of [-1,1]){const q=[p[0]+s*(.18+.07*H(i,s)),p[1]+.13+(i%2)*.03,p[2]+.11*s];B.beam('stem',p,q,.006,.004,7);B.leaf('leaf',q,[q[0]+s*.226,q[1]+.15,q[2]+.053],.060,.025);}}
 for(let j=0;j<4;j++){let x=-.88+j*.10,z=-.50+j*.025,h=.56+H(j,4)*.24;B.beam('stem',[x,.19,z],[x-.04,.19+h,z-.03],.009,.006,8);B.leaf('leaf',[x-.025,.19+h*.65,z],[x-.24,.19+h*.86,z+.03],.043,.03);}
 for(let j=0;j<7;j++){let x=(H(j,2)-.5)*1.9,z=(H(j,3)-.5)*1.36;if(Math.hypot(x,z)<.8)continue;B.ball('stone',[x,.18,z],[.08,.035,.065],[0,j,0]);}B.finish();return root;
}
