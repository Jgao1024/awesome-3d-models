import * as T from 'three';
import {surface,E,L,EL,loft,kit,terrain,eye,C,lerp,smooth,grain,H,TAU} from './sculpt.js';
export function createModel(){
 const root=new T.Group(),B=kit(root,{iris:[0xad7f39,.26],pupil:[0x191916,.20],shine:[0xe5dbc3,.25],nose:[0x232827,.42],mouth:[0x332c23,.75],ear:[0x9c6f54,.8],claw:[0x433a31,.85],twig:[0x6f5440,.92],leaf:[0x877d3d,.89,0,true],stone:[0x7b796e,.95]});
 terrain(root,B,1.63,.77,(x,z)=>lerp(C(0x6a7240),C(0x9a8065),.38+.2*Math.sin(x*14+z*7)),{height:.13});
 let S=[E([-.18,.92,0],[.62,.31,.265]),E([.32,.96,0],[.32,.33,.28]),E([-.61,.86,0],[.28,.31,.28]),EL([.35,.94,0],[.77,1.20,0],.227,.199,.14),E([.79,1.23,0],[.245,.237,.218]),E([.99,1.16,0],[.252,.134,.148]),E([1.145,1.12,0],[.12,.085,.099])];
 for(let s of [-1,1]){let z=s*.18,dx=s*.16;S.push(EL([.31,.91,z],[.39,.60,z],.124,.103,.08),L([.39,.62,z],[.36+dx,.26,z],.064,.042),E([.405+dx,.195,z],[.102,.067,.064]),EL([-.63,.84,z],[-.72,.60,z],.149,.127,.06),L([-.73,.62,z],[-.94+dx,.42,z],.080,.046),L([-.94+dx,.42,z],[-.79+dx,.22,z],.049,.045),E([-.76+dx,.191,z],[.098,.065,.064]));}
 function coat(x,y,z){let c=lerp(C(0x9d4724),C(0xc87637),.43+.29*Math.sin(x*3+y*5+z*5)+.15*grain(x,y,z));const white=(1-smooth(.64,.87,y))*smooth(-.48,.16,x)*(1-smooth(.13,.24,Math.abs(z)));c.lerp(C(0xe8d7b7),white);if(x>.77)c.lerp(C(0xf0dfc6),(1-smooth(1.12,1.21,y))*smooth(.86,1.14,x));if(y<.60)c.lerp(C(0x292725),1-smooth(.34,.61,y));return c;}
 surface(root,'Red fox continuous muscular silhouette',S,{step:.026,blend:.052,fur:.0028,roughness:.90,bounds:[[-1.09,.12,-.38],[1.28,1.5,.38]]},coat);
 for(let s of [-1,1]){
 loft(root,'Pointed fox pinna',[[.71,1.36,s*.13,.12,.082],[.67,1.48,s*.161,.10,.067],[.65,1.64,s*.186,.055,.035],[.66,1.75,s*.20,.005,.006]],[1,0,0],(x,y,z,t,a)=>lerp(C(0xa86336),C(0x432d23),smooth(.48,.98,t)),{steps:30,sides:24,roughness:.86});
 B.sph('ear',[.747,1.53,s*.178],[.048,.125,.062],[0,0,.24]);eye(B,[.925,1.272,s*.177],[.31,.1,s],.042,'iris','pupil','shine',[1,.75,.55]);B.tube('mouth',[[.97,1.109,s*.141],[1.12,1.072,s*.094],[1.23,1.102,s*.048]],.005,18);
 }
 B.sph('nose',[1.246,1.136,0],[.062,.044,.065]);loft(root,'Bushy red fox tail',[[ -.77,.94,0,.124,.138],[-1.09,.83,.08,.22,.21],[-1.38,.65,.15,.252,.235],[-1.63,.47,.12,.19,.18],[-1.80,.39,.06,.084,.084],[-1.86,.39,0,.012,.01]],[0,1,0],(x,y,z,t)=>lerp(lerp(C(0xaa5428),C(0xbd7543),.46+.17*grain(x,y,z)),C(0xe5d9c4),smooth(.51,.77,t)),{steps:59,sides:42,roughness:.90,ripple:.025});
 for(let i=0;i<13;i++){let x=(H(i,9)-.5)*3,z=(H(i,6)-.5)*1.27;if(Math.abs(z)<.35)continue;B.ball('stone',[x,.14,z],[.08,.034,.06],[0,i,0]);B.leaf('leaf',[x,.13,z],[x+.083,.18,z+.08],.021,.027);} B.finish();return root;
}
