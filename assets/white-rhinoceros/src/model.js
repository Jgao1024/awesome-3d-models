import * as T from 'three';import {surface,E,L,EL,loft,kit,terrain,eye,C,lerp,smooth,grain,H,TAU} from './sculpt.js';
export function createModel(){
 const root=new T.Group(),B=kit(root,{iris:[0x564a3b,.28],pupil:[0x27231f,.19],shine:[0xded9cb,.3],nail:[0x6a6258,.80],nose:[0x675f55,.77],fold:[0x6e665c,.92],ear:[0x6e665c,.9],grass:[0x83854c,.94,0,true],stone:[0xa2937a,.93]});
 terrain(root,B,1.83,.98,(x,z)=>lerp(C(0xa79878),C(0x86885a),.35+.14*Math.sin(x*11+z*12)),{height:.15});
 const S=[E([-.33,1.17,0],[.87,.65,.57]),E([.39,1.23,0],[.59,.65,.53]),E([.63,1.45,0],[.41,.48,.40]),EL([.78,1.23,0],[1.14,.98,0],.38,.33,.16),E([1.22,.95,0],[.45,.36,.31]),E([1.59,.82,0],[.28,.22,.30]),E([1.71,.74,0],[.16,.14,.28])];
 for(let s of [-1,1]){let z=s*.37,d=s*.11;S.push(EL([.48,1.08,z],[.53,.64,z],.235,.20,.15),EL([.53,.67,z],[.60+d,.30,z],.146,.15,.12),E([.62+d,.27,z],[.185,.13,.17]),EL([-.79,1.03,z],[-.82,.64,z],.25,.21,.13),EL([-.82,.66,z],[-.82-d,.30,z],.161,.154,.09),E([-.80-d,.27,z],[.18,.13,.17]));}
 function hide(x,y,z){let w=.35+.04*Math.sin(x*22+y*16+1.2*Math.sin(z*18))+.033*grain(x,y,z);return lerp(C(0x736b60),C(0x9d9486),w);}
 surface(root,'Heavy white rhinoceros with low square grazing head',S,{step:.034,blend:.085,fur:.0008,roughness:.95,bounds:[[-1.26,.13,-.69],[1.91,1.98,.69]]},hide);
 for(let s of [-1,1]){loft(root,'Rhino rounded tapered ears',[[.95,1.28,s*.25,.094,.069],[.90,1.46,s*.32,.10,.073],[.87,1.64,s*.36,.06,.043],[.86,1.70,s*.36,.009,.009]],[1,0,0],hide,{steps:27,sides:24,roughness:.9});B.sph('ear',[.966,1.48,s*.35],[.043,.109,.055]);eye(B,[1.32,1.095,s*.277],[.28,.06,s],.030,'iris','pupil','shine',[1,.78,.58]);B.sph('nose',[1.815,.816,s*.15],[.034,.038,.069]);B.tube('fold',[[1.45,.72,s*.282],[1.65,.698,s*.288],[1.84,.711,s*.148]],.009,24);
 for(let x of [.62+s*.11,-.80-s*.11])for(let i=-1;i<=1;i++)B.sph('nail',[x+.147,.232,s*.37+i*.088],[.055,.052,.041]);}
 for(let [x,y,h,r] of [[1.61,1.00,.60,.138],[1.24,1.22,.34,.121]])loft(root,'Keratin tapering natural horn',[[x,y,0,r,r*.86],[x-.035,y+h*.34,0,r*.74,r*.72],[x-.11,y+h*.75,0,r*.35,r*.33],[x-.17,y+h,0,.006,.006]],[0,0,1],(x,y,z,t)=>lerp(C(0x877f6e),C(0xbcb09b),smooth(.05,.93,t)),{steps:43,sides:29,roughness:.79});
 loft(root,'Rhino thin drooping tail',[[-1.0,1.35,0,.05,.05],[-1.21,1.02,.01,.032,.03],[-1.27,.67,.09,.020,.023],[-1.21,.50,.13,.009,.01]],[0,0,1],hide,{steps:36,sides:20});B.sph('fold',[-1.20,.47,.14],[.043,.085,.04]);
 for(let i=0;i<16;i++){let x=(H(i,8)-.5)*3.3,z=(H(i,4)-.5)*1.7;if(Math.abs(z)<.55)continue;for(let k=0;k<3;k++)B.leaf('grass',[x,.15,z],[x+.07*Math.cos(k*2),.25+.12*H(i,k),z+.07*Math.sin(k*2)],.013,.02);}B.finish();return root;
}
