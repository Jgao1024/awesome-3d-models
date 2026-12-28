import * as T from 'three';import {surface,E,loft,kit,terrain,eye,C,lerp,smooth,grain,H,TAU} from './sculpt.js';
export function createModel(){
 const root=new T.Group(),B=kit(root,{iris:[0x755c3b,.24],pupil:[0x222520,.18],shine:[0xe0e5d5,.3],leg:[0x505752,.81],bill:[0xa5a28a,.68],red:[0xbf4139,.79],black:[0x242d2e,.87],white:[0xeae6d9,.87],grass:[0x758f58,.94,0,true],water:[0xadceca,.6]});
 terrain(root,B,1.31,.83,(x,z)=>lerp(C(0x92b4ad),C(0xa5ad8f),.4+.14*Math.sin(x*13+z*10)),{height:.13});
 surface(root,'Crane white plumage body',[E([-.19,1.48,0],[.53,.32,.273],[0,0,-.10]),E([-.47,1.50,0],[.33,.23,.235]),E([.22,1.55,0],[.29,.29,.225])],{step:.027,blend:.056,fur:.002,roughness:.88,bounds:[[-.85,1.12,-.34],[.55,1.91,.34]]},(x,y,z)=>C(0xece8d8).multiplyScalar(1+.035*grain(x,y,z)));
 loft(root,'Graceful crane curved neck',[[.23,1.67,0,.128,.119],[.45,1.95,0,.095,.092],[.50,2.26,0,.071,.073],[.44,2.55,0,.057,.060],[.52,2.78,0,.068,.064],[.69,2.84,0,.076,.073]],[0,0,1],(x,y,z,t)=>lerp(C(0xe9e6dc),C(0x263032),smooth(.26,.45,x)*smooth(.10,.27,t)),{steps:90,sides:36,roughness:.88});
 B.sph('black',[.72,2.851,0],[.133,.103,.088],[],30);B.sph('white',[.606,2.873,0],[.086,.089,.071],[],27);B.sph('red',[.723,2.941,0],[.081,.023,.057],[],28);
 loft(root,'Long narrow pointed crane bill',[[.82,2.855,0,.061,.043],[1.00,2.821,0,.045,.028],[1.20,2.774,0,.016,.012],[1.26,2.765,0,.004,.004]],[0,1,0],(x,y,z,t)=>lerp(C(0xa4ad8d),C(0x8c8a72),smooth(.0,1,t)),{steps:40,sides:25,roughness:.66});
 for(let s of [-1,1]){eye(B,[.751,2.885,s*.075],[.12,.04,s],.024,'iris','pupil','shine',[1,1,.57]);for(let i=0;i<9;i++){let t=i/8;B.sph(i<4?'black':'white',[-.50+.60*t,1.43+.14*Math.sin(t*1.8),s*.218],[.29,.076,.047],[0,0,.10+t*.2],22);}
 let x=s<0?-.20:.14,z=s*.15;B.beam('leg',[x,1.39,z],[x-.09,.67,z],.039,.030,16);B.sph('leg',[x-.09,.67,z],[.035,.043,.033]);B.beam('leg',[x-.09,.67,z],[x+.01,.17,z],.031,.022,16);for(let i=-1;i<=1;i++)B.beam('leg',[x+.01,.165,z],[x+.18,.151,z+i*.058],.016,.007,12);}
 for(let i=0;i<21;i++){let x=(H(i,6)-.5)*2.4,z=(H(i,9)-.5)*1.37;if(Math.abs(z)<.35)continue;B.leaf('grass',[x,.13,z],[x+.05,.27+.2*H(i,5),z+.05],.014,.018);}
 B.finish();return root;
}
