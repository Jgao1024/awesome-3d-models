import * as T from 'three';import {surface,E,L,EL,loft,kit,terrain,eye,C,lerp,smooth,grain,voronoi,H,TAU} from './sculpt.js';
export function createModel(){
 const root=new T.Group(),B=kit(root,{iris:[0x5c4935,.24],pupil:[0x201b17,.18],shine:[0xf3e4c9,.3],hoof:[0x473e32,.8],nose:[0x39312b,.45],mouth:[0x5d4938,.78],ear:[0xb49a85,.85],antler:[0x87744f,.8],leaf:[0x567a4d,.94,0,true],twig:[0x755841,.93]});
 terrain(root,B,1.45,.83,(x,z)=>lerp(C(0x6e8050),C(0x9a8c63),.38+.15*Math.sin(x*16+z*9)),{height:.14});
 const S=[E([-.20,1.10,0],[.65,.34,.27]),E([.41,1.13,0],[.33,.34,.29]),E([-.67,1.06,0],[.29,.29,.26]),EL([.41,1.16,0],[.73,1.67,0],.19,.18,.10),E([.80,1.78,0],[.217,.22,.177]),E([.98,1.70,0],[.216,.126,.123]),E([1.12,1.68,0],[.116,.088,.086])];
 for(let s of [-1,1]){let z=s*.19,dx=s*.135;S.push(EL([.39,1.06,z],[.43,.65,z],.115,.11,.08),L([.43,.68,z],[.41+dx,.26,z],.060,.040),EL([-.68,1.03,z],[-.63,.66,z],.15,.121,.07),L([-.63,.67,z],[-.82+dx,.45,z],.084,.044),L([-.82+dx,.45,z],[-.69+dx,.25,z],.047,.039));}
 function skin(x,y,z){let u=x*8.2+(Math.floor(y*8)*.43),v=y*8.0,j=Math.round(u),k=Math.round(v),d=Math.hypot(u-j-.18*(H(j,k)-.5),v-k-.19*(H(k,j)-.5));let spot=(1-smooth(.16,.30,d))*smooth(.97,1.15,y)*(1-smooth(.38,.48,x))*smooth(.12,.19,Math.abs(z));let c=lerp(C(0x8d5230),C(0xc5945c),.36+.16*grain(x,y,z));c.lerp(C(0xe8dbc1),spot);c.lerp(C(0x795331),smooth(1.26,1.46,y)*(1-smooth(.1,.22,Math.abs(z)))*.55);c.lerp(C(0xe8d9bd),smooth(.75,.98,-x)*(1-smooth(.12,.22,Math.abs(z)))*smooth(.96,1.1,y)*.60);return c;}
 surface(root,'Slender spotted sika deer',S,{step:.027,blend:.05,fur:.0012,roughness:.89,bounds:[[-1.02,.21,-.36],[1.27,2.03,.36]]},skin);
 for(let s of [-1,1]){let z=s*.19,dx=s*.135;for(let x of [.41+dx,-.69+dx])for(let j of [-1,1])B.sph('hoof',[x+.022,.216,z+j*.031],[.069,.066,.033]);
 loft(root,'Large lateral deer ear',[[.73,1.91,s*.09,.067,.053],[.64,1.99,s*.23,.082,.047],[.59,2.08,s*.32,.04,.026],[.57,2.10,s*.37,.005,.005]],[1,0,0],skin,{steps:26,sides:25,roughness:.9});B.sph('ear',[.66,2.001,s*.25],[.040,.051,.079],[0,0,.22]);eye(B,[.886,1.816,s*.146],[.18,.06,s],.046,'iris','pupil','shine',[1,.84,.55]);
 const a=[[.78,1.98,s*.115,.048,.045],[.73,2.19,s*.13,.040,.038],[.68,2.40,s*.19,.031,.030],[.61,2.62,s*.25,.020,.021],[.64,2.80,s*.28,.005,.006]];
 loft(root,'Curved branched antler main beam',a,[0,0,1],()=>C(0x8e7a56),{steps:42,sides:22,roughness:.82});for(let i=1;i<=3;i++){let [x,y,z,r]=a[i],b=[[x,y,z,r*.75,r*.71],[x+.13,y+.095,z+s*.025,r*.52,r*.50],[x+.25-i*.025,y+.23,z+s*.055,.006,.006]];loft(root,'Antler tine',b,[0,0,1],()=>C(0x93805d),{steps:24,sides:17,roughness:.82});}
 B.tube('mouth',[[1.02,1.64,s*.11],[1.13,1.625,s*.068],[1.22,1.65,s*.053]],.005,16);}
 B.sph('nose',[1.213,1.706,0],[.055,.040,.063]);loft(root,'Short sika tail',[[-.89,1.16,0,.066,.065],[-1.04,1.20,0,.07,.058],[-1.14,1.16,0,.009,.009]],[0,1,0],(x,y,z,t)=>lerp(C(0xa9703e),C(0xf0e1c5),smooth(.4,.8,t)),{steps:22,sides:24});
 for(let i=0;i<15;i++){let x=(H(i,4)-.5)*2.6,z=(H(i,8)-.5)*1.4;if(Math.abs(z)<.38)continue;B.leaf('leaf',[x,.15,z],[x+.1,.29+H(i,7)*.1,z+.03],.030,.02);}B.finish();return root;
}
