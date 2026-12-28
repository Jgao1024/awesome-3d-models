import * as T from 'three';import {surface,E,EL,loft,kit,terrain,eye,C,lerp,smooth,grain,H,TAU} from './sculpt.js';
export function createModel(){
 const root=new T.Group(),B=kit(root,{iris:[0x5b4a3c,.27],pupil:[0x24241f,.2],shine:[0xe5dfcc,.28],nose:[0x313537,.45],mouth:[0x54544b,.79],inner:[0x87857d,.9],claw:[0x685c4e,.81],wood:[0x76624f,.94],twig:[0x887b60,.94],leaf:[0x507c65,.92,0,true],stone:[0x8f8875,.94]});
 terrain(root,B,1.1,.87,(x,z)=>lerp(C(0x90866c),C(0x67805d),.42+.15*Math.sin(x*14+z*9)),{height:.14});
 loft(root,'Curving eucalyptus tree trunk',[[-.30,.12,-.03,.23,.20],[-.34,.66,-.07,.194,.18],[-.27,1.25,-.05,.169,.158],[-.41,1.90,-.09,.13,.12],[-.43,2.58,-.16,.09,.085],[-.38,2.88,-.22,.055,.055]],[0,0,1],(x,y,z,t,a)=>lerp(C(0x6c5b49),C(0xa89678),.43+.22*grain(x,y,z)+.2*Math.sin(a*9+y*4)),{steps:64,sides:32,roughness:.92});
 loft(root,'Supporting tree fork',[[ -.30,.92,-.03,.132,.13],[.03,1.07,.02,.105,.11],[.43,1.30,-.06,.073,.071],[.83,1.56,-.10,.039,.036]],[0,0,1],(x,y,z,t,a)=>lerp(C(0x80694e),C(0xa58e74),.39+.24*grain(x,y,z)),{steps:44,sides:26,roughness:.94});
 const S=[E([.06,1.40,.18],[.39,.49,.34],[0,0,-.11]),E([-.01,1.91,.23],[.39,.35,.35]),E([.02,1.80,.46],[.245,.18,.21]),E([-.34,2.10,.19],[.18,.21,.125]),E([.33,2.10,.18],[.18,.21,.125]),E([.25,1.18,.22],[.228,.21,.20]),EL([.24,1.20,.23],[.13,1.11,.06],.141,.139,.04),E([-.18,1.22,.24],[.20,.19,.18]),EL([-.18,1.22,.24],[-.37,1.12,.15],.13,.12,.04),EL([-.23,1.68,.25],[-.34,1.56,.02],.124,.123,.04),E([-.38,1.58,.03],[.125,.114,.12]),EL([.23,1.69,.24],[.05,1.60,.48],.125,.11,.04),E([-.07,1.58,.49],[.12,.11,.105])];
 function fur(x,y,z){let c=lerp(C(0x777c7c),C(0xa5a49a),.43+.06*grain(x,y,z));if(z>.20)c.lerp(C(0xd5cebc),(1-smooth(.14,.33,Math.abs(x)))*(1-smooth(1.65,1.82,y))*.55);if(y>2.00)c.lerp(C(0xd3d1c4),smooth(.22,.38,Math.abs(x))*.53);return c;}
 surface(root,'Koala embracing eucalyptus with continuous grey fur',S,{step:.027,blend:.065,fur:.0022,roughness:.94,bounds:[[-.61,.96,-.20],[.62,2.36,.66]]},fur);
 for(let s of [-1,1]){B.sph('inner',[s*.334,2.107,.286],[.103,.127,.031]);eye(B,[s*.164,1.951,.514],[s*.24,.01,1],.046,'iris','pupil','shine',[1,.86,.58]);}
 B.sph('nose',[.005,1.863,.629],[.098,.127,.056],[0,0,-.03]);B.tube('mouth',[[-.065,1.756,.581],[.01,1.74,.602],[.062,1.758,.578]],.008);
 for(let i=0;i<3;i++)B.sph('claw',[-.435+i*.052,1.55,.12],[.021,.038,.023],[.3,0,-.3]);for(let i=0;i<16;i++){let y=2.09+H(i,5)*.70,x=-.41+(H(i,7)-.5)*.22,z=-.13;let a=TAU*H(i,8),p=[x,y,z],e=[x+.23*Math.cos(a),y+.08,z+.23*Math.sin(a)];B.beam('twig',p,e,.013,.008,8);for(let k=1;k<=3;k++){let t=k/3,q=p.map((v,j)=>v+(e[j]-v)*t);B.leaf('leaf',q,[q[0]+.20*Math.cos(a+.85),q[1]-.09,q[2]+.20*Math.sin(a+.85)],.054,.022);}}
 B.finish();return root;
}
