import * as T from 'three';import {loft,kit,terrain,eye,C,lerp,smooth,grain,H,TAU} from './sculpt.js';
export function createModel(){
 const root=new T.Group(),B=kit(root,{iris:[0x526064,.27],pupil:[0x141c20,.20],shine:[0xaed0d2,.32],mouth:[0x30383b,.73],gill:[0x666e67,.81],stone:[0x668d90,.68],grass:[0x527b6e,.90,0,true]});
 terrain(root,B,1.63,1.43,(x,z)=>lerp(C(0x7b9a99),C(0x416e77),.36+.19*Math.sin(x*12+z*8)),{height:.12});B.ball('stone',[-.16,.43,.1],[.33,.35,.39],[],2);
 function sc(x,y,z,t,a){let c=lerp(C(0x202e36),C(0x415359),.43+.12*grain(x,y,z));let patch=(1-smooth(.18,.38,Math.abs(x-.32+Math.abs(z)*.19)))*smooth(.17,.31,Math.abs(z))*(1-smooth(.48,.78,Math.abs(z)));c.lerp(C(0xd4d7c9),patch*.83);return c.lerp(C(0xd4d6c5),1-smooth(.80,.95,y));}
 loft(root,'Manta central body',[[-.76,.94,0,.063,.10],[-.36,.96,0,.12,.29],[.0,.99,0,.175,.44],[.40,.99,0,.13,.43],[.71,.98,0,.095,.30],[.76,.98,0,.039,.25]],[0,1,0],sc,{steps:58,sides:38});
 for(let s of [-1,1]){
 loft(root,'Swept triangular pectoral wing',[[.30,.98,s*.16,.40,.14],[.08,.96,s*.48,.51,.10],[-.16,.91,s*.92,.405,.063],[-.45,.90,s*1.39,.28,.039],[-.67,1.00,s*1.79,.112,.024],[-.71,1.13,s*1.91,.009,.007]],[1,0,0],sc,{steps:72,sides:40,roughness:.74});
 loft(root,'Rolled cephalic lobe',[[.61,.98,s*.27,.108,.08],[.84,.96,s*.30,.091,.085],[1.01,1.00,s*.33,.065,.066],[1.08,1.08,s*.29,.017,.017]],[0,1,0],sc,{steps:42,sides:28,roughness:.72});
 eye(B,[.568,1.046,s*.42],[.21,.1,s],.036,'iris','pupil','shine',[1,.76,.63]);for(let i=0;i<5;i++){let x=.39-i*.09,z=s*(.16+i*.012);B.tube('gill',[[x,.848,z],[x-.035,.835,z+s*.08],[x-.068,.845,z+s*.15]],.008,15);}
 }
 B.tube('mouth',[[.75,.967,-.24],[.8,.948,-.12],[.804,.942,0],[.8,.948,.12],[.75,.967,.24]],.017,30);
 loft(root,'Fine long tail',[[-.67,.94,0,.062,.072],[-1.03,.91,.03,.031,.029],[-1.42,.83,.08,.018,.016],[-1.81,.79,.15,.009,.01],[-2.07,.84,.20,.0025,.0025]],[0,1,0],sc,{steps:52,sides:20});
 loft(root,'Small rear dorsal fin',[[-.51,1.04,0,.083,.047],[-.62,1.16,0,.056,.028],[-.75,1.17,0,.006,.006]],[1,0,0],sc,{steps:25,sides:22});
 for(let i=0;i<10;i++){let x=(H(i,6)-.5)*2.8,z=(H(i,4)-.5)*2.35;if(Math.hypot(x,z)<.8)continue;B.leaf('grass',[x,.13,z],[x+.12,.32+H(i,4)*.2,z+.06],.025,.03);} B.finish();return root;
}
