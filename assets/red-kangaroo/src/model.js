import * as T from 'three';import {surface,E,L,EL,loft,kit,terrain,eye,C,lerp,smooth,grain,H,TAU} from './sculpt.js';
export function createModel(){
 const root=new T.Group(),B=kit(root,{iris:[0x705039,.25],pupil:[0x251c16,.19],shine:[0xf1dcc4,.28],nose:[0x43372f,.47],mouth:[0x72513c,.8],ear:[0xb59480,.88],claw:[0x6c5b4a,.80],grass:[0x919154,.94,0,true],stone:[0x957656,.94]});
 terrain(root,B,1.47,.91,(x,z)=>lerp(C(0xad8b62),C(0x8e8b57),.24+.18*Math.sin(x*12+z*17)),{height:.15});
 const S=[E([-.25,1.18,0],[.42,.60,.32],[0,0,-.24]),E([.06,1.60,0],[.31,.47,.26],[0,0,-.24]),EL([.17,1.68,0],[.43,2.09,0],.20,.17,.10),E([.55,2.18,0],[.231,.248,.187]),EL([.64,2.12,0],[.88,1.99,0],.134,.132,.07),E([.92,1.99,0],[.126,.09,.105])];
 for(let s of [-1,1]){let z=s*.23,dx=s*.07;S.push(E([-.27,.98,z],[.34,.49,.26],[0,0,-.12]),EL([-.21,.86,z],[.05,.60,z],.22,.18,.10),L([.04,.61,z],[-.20,.31,z],.11,.064),E([.03+dx,.237,z],[.27,.091,.095]),EL([.14,1.64,z],[.31,1.39,z],.108,.093,.08),L([.31,1.41,z],[.52,1.33,z],.073,.052),E([.55,1.29,z],[.091,.065,.061]));}
 function fur(x,y,z){let c=lerp(C(0x9d623d),C(0xbd8b5a),.43+.055*grain(x,y,z));return c.lerp(C(0xd6c4aa),smooth(.02,.35,x)*(1-smooth(.15,.30,Math.abs(z)))*(1-smooth(1.8,2.08,y))*.62);}
 surface(root,'Muscular red kangaroo poised on broad hind feet',S,{step:.031,blend:.062,fur:.0014,roughness:.90,bounds:[[-.7,.14,-.55],[1.07,2.48,.55]]},fur);
 loft(root,'Heavy tapering counterbalance tail',[[-.43,1.01,0,.218,.22],[-.73,.74,.03,.188,.17],[-1.00,.46,.04,.132,.13],[-1.32,.27,.05,.077,.075],[-1.61,.23,.04,.031,.03],[-1.75,.24,.02,.007,.008]],[0,1,0],fur,{steps:67,sides:36,roughness:.90});
 for(let s of [-1,1]){loft(root,'Long upright kangaroo ear',[[.45,2.34,s*.118,.083,.063],[.41,2.51,s*.15,.091,.065],[.35,2.72,s*.19,.051,.041],[.34,2.80,s*.20,.007,.008]],[1,0,0],fur,{steps:34,sides:25,roughness:.91});B.sph('ear',[.416,2.60,s*.183],[.039,.129,.047],[0,0,.19]);eye(B,[.661,2.24,s*.15],[.17,.05,s],.041,'iris','pupil','shine',[1,.84,.56]);B.tube('mouth',[[.80,1.956,s*.11],[.92,1.947,s*.081],[1.008,1.961,s*.047]],.006,20);
 for(let i=-1;i<=1;i++)B.sph('claw',[.27+s*.07,.224,s*.23+i*.052],[.049,.024,.020]);}
 B.sph('nose',[1.023,2.017,0],[.056,.038,.063]);for(let i=0;i<18;i++){let x=(H(i,6)-.5)*2.8,z=(H(i,3)-.5)*1.5;if(Math.abs(z)<.43)continue;for(let k=0;k<3;k++)B.leaf('grass',[x,.15,z],[x+.075*Math.cos(k*2),.25+.14*H(i,k),z+.075*Math.sin(k*2)],.012,.02);}B.finish();return root;
}
