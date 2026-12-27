import * as T from 'three';
import {loft,kit,terrain,eye,C,lerp,smooth,grain,TAU,H} from './sculpt.js';
export function createModel(){
 const root=new T.Group(),B=kit(root,{iris:[0x655342,.26],pupil:[0x101c23,.18],shine:[0xd1e7e9,.23],mouth:[0x394b55,.60],blow:[0x4c5d65,.58],foam:[0xb8d9da,.5],water:[0x478e9e,.24,.16]});
 const body=(x,y,z,t,a)=>lerp(C(0xbacbcb),C(0x607a88),smooth(-.76,.60,Math.cos(a))).multiplyScalar(1+.035*grain(x,y,z));
 const fin=(x,y,z,t,a)=>lerp(C(0x637f8a),C(0x8fa5ab),.2+.38*Math.cos(a));
 loft(root,'Curved streamlined body and rounded bottlenose',[
 [-1.62,.40,0,.075,.070],[-1.36,.67,0,.124,.118],[-1.00,1.03,0,.212,.202],[-.50,1.40,0,.325,.294],[.02,1.60,0,.360,.324],[.55,1.72,0,.33,.287],[.86,1.73,0,.275,.233],[1.09,1.65,0,.167,.188],[1.25,1.605,0,.103,.142],[1.48,1.64,0,.083,.107],[1.62,1.67,0,.053,.074],[1.67,1.67,0,.018,.026]
 ],[0,1,0],body,{steps:94,sides:54,roughness:.33});
 loft(root,'Falcate dorsal fin',[[.06,1.88,0,.30,.095],[-.015,2.07,0,.245,.072],[-.105,2.30,0,.154,.047],[-.27,2.48,0,.080,.020],[-.36,2.50,0,.008,.005]],[1,0,0],fin,{steps:35,sides:28,roughness:.40});
 for(let s of [-1,1]){
  loft(root,'Back-swept pectoral flipper',[[.55,1.48,s*.22,.225,.072],[.34,1.36,s*.43,.198,.064],[.08,1.18,s*.66,.148,.040],[-.20,1.05,s*.80,.065,.023],[-.30,1.09,s*.82,.008,.005]],[1,0,0],fin,{steps:45,sides:26,roughness:.39});
  loft(root,'Horizontal tail fluke',[[ -1.55,.45,0,.155,.054],[-1.66,.43,s*.20,.162,.047],[-1.72,.43,s*.42,.135,.036],[-1.87,.47,s*.59,.079,.024],[-1.94,.51,s*.66,.007,.005]],[1,0,0],fin,{steps:38,sides:26,roughness:.40});
  eye(B,[.970,1.715,s*.205],[.24,.03,s],.036,'iris','pupil','shine',[.95,.83,.58]);
  B.tube('mouth',[[1.02,1.60,s*.192],[1.19,1.568,s*.148],[1.33,1.585,s*.130],[1.57,1.629,s*.073],[1.652,1.648,s*.032]],.0065,32);
 }
 B.sph('blow',[.655,2.004,0],[.054,.010,.038],[0,0,.12],22);
 // Calm sculpted ocean diorama, curved crests support the leaping tail.
 terrain(root,B,1.46,.86,(x,z,t)=>lerp(C(0x245c77),C(0x79b1bf),.36+.2*Math.sin(x*8+z*13)),{height:.12,roughness:.30,metalness:.13});
 loft(root,'Stylized ocean crest',[[ -1.12,.16,-.35,.19,.12],[-1.26,.24,-.17,.21,.12],[-1.44,.40,.01,.18,.11],[-1.52,.31,.28,.13,.07],[-1.40,.17,.49,.035,.032]],[1,0,0],(x,y,z,t,a)=>lerp(C(0x448b9d),C(0xc8e5e1),smooth(.3,.5,y)),{steps:44,sides:25,roughness:.31,metalness:.1});
 for(let i=0;i<7;i++){let a=i*TAU/7,x=.82*Math.cos(a),z=.54*Math.sin(a);B.tube('foam',[[x-.13,.17,z],[x,.182,z+.014],[x+.12,.16,z+.03]],.009,12);}B.finish();return root;
}
