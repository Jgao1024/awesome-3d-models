import * as T from 'three';import {surface,E,loft,kit,terrain,eye,C,lerp,smooth,grain,H,TAU} from './sculpt.js';
export function createModel(){
 const root=new T.Group(),B=kit(root,{iris:[0x537c66,.28],pupil:[0x181d19,.17],shine:[0xeff1d2,.31],eyeRing:[0x719e82,.62],foot:[0x6a8e9e,.83],claw:[0x454c46,.81],wing:[0x293233,.88],tail:[0x252b2b,.87],wood:[0x7e6449,.94],leaf:[0x4f7950,.92,0,true],base:[0x938971,.95]});
 terrain(root,B,1.13,.73,(x,z)=>lerp(C(0x7b8b55),C(0xa08e70),.43+.14*Math.sin(x*13+z*9)),{height:.14});
 loft(root,'Textured rainforest branch',[[-.95,.15,-.06,.12,.13],[-.58,.39,.01,.12,.13],[-.04,.66,.06,.152,.12],[.55,.79,.06,.091,.085],[.91,.97,.01,.052,.05]],[0,0,1],(x,y,z,t,a)=>lerp(C(0x654e38),C(0x9b7d54),.35+.21*grain(x,y,z)+.19*Math.sin(a*8+x*6)),{steps:48,sides:30,roughness:.94});
 const S=[E([-.18,1.18,0],[.39,.47,.33],[0,0,-.25]),E([.05,1.55,0],[.29,.32,.25]),E([.24,1.73,0],[.29,.28,.23])];
 function plumage(x,y,z){let c=lerp(C(0x191e20),C(0x333c3b),.28+.14*grain(x,y,z));c.lerp(C(0xe4c343),smooth(.04,.22,x)*(1-smooth(1.74,1.86,y))*smooth(1.15,1.42,y));c.lerp(C(0xb83f31),(1-smooth(1.03,1.16,y))*(1-smooth(-.12,-.33,x))*.69);return c;}
 surface(root,'Compact toucan body black plumage and yellow throat',S,{step:.026,blend:.06,fur:.002,roughness:.89,bounds:[[-.65,.68,-.39],[.59,2.04,.39]]},plumage);
 // Giant keel-shaped bill: broad base and tapered blunt curved tip, species coloring.
 loft(root,'Original rainbow keel bill',[[.43,1.75,0,.21,.135],[.69,1.73,0,.244,.143],[.99,1.64,0,.208,.126],[1.25,1.52,0,.144,.103],[1.43,1.43,0,.069,.062],[1.48,1.42,0,.012,.018]],[0,1,0],(x,y,z,t,a)=>{let c=lerp(C(0x8bb95d),C(0xbac855),smooth(.0,.56,t));c.lerp(C(0xf3a23e),smooth(.16,.34,t)*(1-smooth(.65,.81,t))*(1-smooth(.06,.12,Math.abs(y-1.69))));c.lerp(C(0x5ca3a0),(1-smooth(1.55,1.68,y))*(1-smooth(.54,.87,t))*.82);c.lerp(C(0xb84838),smooth(.65,.86,t));return c;},{steps:76,sides:42,roughness:.59});
 for(let s of [-1,1]){B.sph('eyeRing',[.335,1.803,s*.191],[.080,.075,.024]);eye(B,[.345,1.806,s*.215],[.12,.05,s],.046,'iris','pupil','shine',[1,.95,.56]);B.sph('wing',[-.19,1.24,s*.241],[.28,.36,.077],[0,0,-.38]);for(let i=0;i<5;i++)B.sph('wing',[-.29-.055*i,1.18-.045*i,s*.27],[.20,.065,.028],[0,0,.57]);B.beam('foot',[-.09,.91,s*.12],[-.07,.78,s*.13],.042,.034,14);for(let i=-1;i<=1;i++)B.tube('foot',[[-.07,.78,s*.13+i*.032],[.06,.785,s*.13+i*.03],[.11,.737,s*.13+i*.033]],.018,20);}
 for(let i=0;i<5;i++)B.sph('tail',[-.50,.89,(i-2)*.052],[.34,.066,.053],[0,0,.55]);
 for(let i=0;i<14;i++){let a=TAU*H(i,4),x=-.92+.14*H(i,6),y=.31+H(i,2)*.42,z=.04;B.leaf('leaf',[x,y,z],[x+.31*Math.cos(a),y+.19,z+.26*Math.sin(a)],.071,.05);}B.finish();return root;
}
