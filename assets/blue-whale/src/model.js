import * as T from 'three';import {loft,kit,terrain,eye,C,lerp,smooth,grain,H,TAU} from './sculpt.js';
export function createModel(){
 const root=new T.Group(),B=kit(root,{iris:[0x343939,.2],pupil:[0x171d21,.16],shine:[0xc3dce1,.33],line:[0x465f69,.71],groove:[0x57737d,.80],stand:[0x4d8491,.42,.10],foam:[0xd1e2dd,.62]});
 terrain(root,B,2.43,1.04,(x,z)=>lerp(C(0x4b7485),C(0x8eaeb5),.35+.13*Math.sin(x*16+Math.cos(z*9))),{height:.14});B.ball('stand',[-.44,.35,0],[.66,.26,.33],[0,.2,0],2); B.ball('stand',[.12,.36,.05],[.46,.26,.27],[0,.2,0],2);
 let rows=[[-2.07,.88,0,.068,.058],[-1.85,.91,0,.145,.123],[-1.38,1.00,0,.30,.29],[-.78,1.17,0,.44,.44],[.04,1.27,0,.53,.545],[.81,1.29,0,.53,.55],[1.42,1.27,0,.405,.54],[1.94,1.235,0,.22,.45],[2.28,1.19,0,.115,.24],[2.39,1.18,0,.016,.027]];
 function skin(x,y,z,t,a){let belly=1-smooth(-.62,-.02,(y-1.19)/.50),m=.34+.18*grain(x*.32,y*.42,z*.35)+.15*grain(x*1.7,y*1.7,z*1.7);return lerp(lerp(C(0x2c5269),C(0x7899a1),m),C(0xa2b5b5),belly*.48);}
 loft(root,'Long streamline blue whale body with flattened broad rostrum',rows,[0,1,0],skin,{steps:118,sides:52,roughness:.65});
 for(let s of [-1,1]){
 loft(root,'Large horizontal tail fluke',[[-1.95,.89,s*.05,.145,.070],[-2.04,.90,s*.36,.213,.053],[-2.20,.90,s*.71,.178,.036],[-2.36,.94,s*.99,.07,.025],[-2.48,.98,s*1.12,.007,.008]],[1,0,0],skin,{steps:55,sides:30,roughness:.65});
 loft(root,'Long tapering pectoral flipper',[[.69,1.02,s*.38,.195,.10],[.40,.87,s*.68,.209,.083],[.09,.74,s*.94,.141,.043],[-.27,.72,s*1.06,.014,.010]],[1,0,0],skin,{steps:46,sides:32,roughness:.67});
 eye(B,[1.55,1.18,s*.50],[.02,.03,s],.029,'iris','pupil','shine',[1,.85,.5]);B.tube('line',[[.98,1.04,s*.533],[1.40,1.07,s*.526],[1.83,1.10,s*.397],[2.15,1.135,s*.29],[2.36,1.16,s*.076]],.007,44);
 // Throat pleats follow bottom of sculpted body from mouth toward belly. Pure visual curves.
 for(let i=1;i<=6;i++){let a=i/7*.96,pts=[];for(let j=0;j<=24;j++){let t=j/24,x=.14+1.8*t,ry=.51*(1-.54*smooth(.65,1,t)),rz=.54*(1-.39*smooth(.72,1,t));pts.push([x,1.27-ry*Math.sqrt(1-a*a),s*rz*a]);}B.tube('groove',pts,.0055,40);}
 }
 loft(root,'Small rear dorsal fin',[[-.92,1.51,0,.14,.085],[-1.00,1.64,0,.094,.042],[-1.17,1.77,0,.012,.007]],[1,0,0],skin,{steps:30,sides:24});
 for(let i=0;i<12;i++){let x=(H(i,9)-.5)*4.6,z=(H(i,3)-.5)*1.8;if(Math.abs(z)<.36)continue;B.tube('foam',[[x,.142,z],[x+.13,.152,z+.02],[x+.25,.141,z-.015]],.009,16);}B.finish();return root;
}
