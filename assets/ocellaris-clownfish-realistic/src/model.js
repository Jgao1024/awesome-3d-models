import * as T from 'three';import {loft,kit,terrain,eye,C,lerp,smooth,grain,H,TAU} from './sculpt.js';
export function createModel(){
 const root=new T.Group(),B=kit(root,{iris:[0xaa6a2e,.25],pupil:[0x171d1e,.16],shine:[0xe3e8d9,.32],mouth:[0x864621,.7],finray:[0xb75a27,.75],rock:[0x7d8f82,.94],anemone:[0xb3917e,.80],tip:[0xdab49c,.73]});
 terrain(root,B,1.38,.88,(x,z)=>lerp(C(0x94a49d),C(0x6f8c82),.36+.16*Math.sin(x*15+z*13)),{height:.13});B.ball('rock',[0,.33,0],[.42,.22,.34],[.2,.4,0],2);
 function skin(x,y,z){let v=x+.10*Math.cos((y-1.06)*7)+.04*Math.sin(z*8),dist=Math.min(Math.abs(v+.69)/.115,Math.abs(v-.06+.10*Math.cos((y-1.03)*10))/.171,Math.abs(v-.61)/.146),black=1-smooth(.94,1.35,dist),white=1-smooth(.60,.88,dist);let c=lerp(C(0xd5742b),C(0xeb8e32),.43+.10*grain(x,y,z));c.lerp(C(0x262c2b),black);c.lerp(C(0xf5efdf),white);return c;}
 loft(root,'Compressed clown anemonefish body with three bands',[[-.96,1.06,0,.06,.055],[-.72,1.06,0,.155,.11],[-.39,1.07,0,.37,.22],[.02,1.07,0,.44,.245],[.45,1.06,0,.36,.211],[.78,1.02,0,.19,.144],[.91,1.01,0,.047,.063]],[0,1,0],skin,{steps:145,sides:64,roughness:.65});
 function fin(x,y,z,t){return lerp(C(0xd87930),C(0x292a29),smooth(.79,.98,t));}
 loft(root,'Rounded caudal fin',[[-.89,1.06,0,.086,.05],[-1.08,1.07,0,.185,.038],[-1.30,1.08,0,.278,.025],[-1.39,1.08,0,.21,.014],[-1.42,1.08,0,.116,.010],[-1.43,1.08,0,.018,.004]],[0,1,0],fin,{steps:60,sides:44,roughness:.66});
 loft(root,'Two-lobed dorsal fin',[[.42,1.37,0,.20,.061],[.14,1.63,0,.25,.037],[-.17,1.57,0,.195,.027],[-.43,1.48,0,.135,.025],[-.59,1.37,0,.015,.008]],[1,0,0],fin,{steps:40,sides:30,roughness:.66});
 loft(root,'Anal fin',[[-.13,.72,0,.18,.045],[-.34,.61,0,.15,.025],[-.59,.72,0,.011,.007]],[1,0,0],fin,{steps:30,sides:24});
 for(let s of [-1,1]){loft(root,'Pectoral fin',[[.27,.97,s*.195,.115,.054],[.08,.88,s*.36,.18,.041],[-.17,.85,s*.42,.08,.02],[-.24,.87,s*.40,.006,.006]],[0,1,0],fin,{steps:35,sides:27});eye(B,[.656,1.107,s*.161],[.24,.08,s],.049,'iris','pupil','shine',[1,1,.58]);B.tube('mouth',[[.77,.983,s*.128],[.86,.967,s*.087],[.92,.997,s*.043]],.006,18);}
 for(let i=0;i<24;i++){let a=TAU*H(i,3),r=.24+.32*H(i,9),x=r*Math.cos(a),z=r*Math.sin(a),h=.2+.25*H(i,1);B.beam('anemone',[x,.17,z],[x+.09*Math.cos(a),.17+h,z+.08*Math.sin(a)],.028,.019,9);B.sph('tip',[x+.09*Math.cos(a),.17+h,z+.08*Math.sin(a)],[.029,.047,.030],[],16);}B.finish();return root;
}
