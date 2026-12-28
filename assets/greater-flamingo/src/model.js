import * as T from 'three';import {surface,E,loft,kit,terrain,eye,C,lerp,smooth,grain,H,TAU} from './sculpt.js';
export function createModel(){
 const root=new T.Group(),B=kit(root,{iris:[0xd0a06b,.25],pupil:[0x26221f,.18],shine:[0xf4e4ca,.29],leg:[0xc98284,.8],joint:[0xb86673,.77],dark:[0x382f32,.82],wing:[0xe6a6a1,.85],plume:[0xe8bdb3,.88],foam:[0xbfd4d1,.65],grass:[0x6c8461,.93,0,true]});
 terrain(root,B,1.30,.87,(x,z)=>lerp(C(0x96b4b4),C(0xb7c2b2),.35+.12*Math.sin(x*13+z*9)),{height:.12});
 const S=[E([-.16,1.58,0],[.57,.33,.29],[0,0,-.08]),E([-.48,1.56,0],[.38,.25,.24],[0,0,-.20]),E([.24,1.59,0],[.31,.30,.24])];
 function skin(x,y,z,t,a){return lerp(C(0xd18088),C(0xeab9b0),.56+.055*grain(x,y,z));}
 surface(root,'Rounded bird body with gentle feather silhouette',S,{step:.025,blend:.052,fur:.0011,roughness:.88,bounds:[[-.92,1.18,-.38],[.64,1.96,.38]]},skin);
 // Long S-shaped neck, anatomically continuous head, characteristic downward-kinked bill.
 loft(root,'Slender S curved neck',[[.24,1.71,0,.129,.127],[.54,1.88,0,.115,.106],[.70,2.12,0,.081,.079],[.63,2.39,0,.070,.069],[.36,2.61,0,.067,.065],[.38,2.83,0,.081,.078],[.57,2.98,0,.097,.088]],[0,0,1],skin,{steps:90,sides:34,roughness:.84});
 B.sph('plume',[.65,2.98,0],[.154,.109,.093],[],34);
 loft(root,'Bent flamingo bill',[[.73,2.97,0,.087,.071],[.84,2.913,0,.079,.059],[.91,2.823,0,.059,.047],[.90,2.718,0,.009,.013]],[0,0,1],(x,y,z,t)=>lerp(C(0xd9a7a0),C(0x322a2c),smooth(.48,.71,t)),{steps:41,sides:28,roughness:.62});
 for(let s of [-1,1]){eye(B,[.675,3.008,s*.08],[.14,.03,s],.027,'iris','pupil','shine',[1,1,.56]);for(let i=0;i<10;i++){let t=i/9;B.sph(i<2?'dark':'wing',[-.52+.49*t,1.57+.10*Math.sin(t*Math.PI),s*(.215+.025*Math.sin(t*Math.PI))],[.28,.071,.035],[0,0,.10+t*.25],24);}}
 function leg(a,b,r){B.beam('leg',a,b,r,r*.82,15);B.sph('joint',b,[r,r,r],[],17);}
 leg([.03,1.50,.12],[-.06,.83,.13],.039);leg([-.06,.83,.13],[.03,.17,.13],.030);B.sph('leg',[.10,.16,.13],[.118,.023,.060]);for(let i=-1;i<=1;i++)B.beam('leg',[.09,.164,.13],[.22,.154,.13+i*.065],.020,.011,12);
 leg([-.09,1.51,-.12],[-.32,.90,-.14],.035);leg([-.32,.90,-.14],[.17,1.06,-.18],.029);B.sph('leg',[.20,1.065,-.18],[.115,.036,.055],[0,0,.10]);
 for(let i=0;i<15;i++){let x=(H(i,5)-.5)*2.3,z=(H(i,6)-.5)*1.43;B.tube('foam',[[x,.122,z],[x+.08,.128,z+.025],[x+.16,.12,z]],.006,15);}B.finish();return root;
}
