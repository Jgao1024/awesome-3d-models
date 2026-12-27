import * as T from 'three';
import {surface,E,L,EL,loft,kit,terrain,eye,C,lerp,grain,H,smooth,voronoi,TAU} from './sculpt.js';
export function createModel(){
 const root=new T.Group(),B=kit(root,{iris:[0x513e2c,.26],pupil:[0x1b1b1a,.17],shine:[0xd0d6cc,.30],hoof:[0x403a33,.80],nose:[0x63564b,.62],mouth:[0x61493b,.77],ear:[0x987455,.77],mane:[0x67452b,.90],leaf:[0x8f9362,.91,0,true],stone:[0x9b866c,.94]});
 terrain(root,B,1.54,.81,(x,z)=>lerp(C(0xb5a17d),C(0xa4a166),.43+.23*Math.sin(x*11+z*17)),{height:.14});
 const S=[E([-.30,1.83,0],[.84,.45,.40],[0,0,.10]),E([.46,2.03,0],[.50,.49,.43]),E([-.80,1.78,0],[.42,.38,.35]),EL([.48,1.92,0],[.74,2.59,0],.31,.28,.15),EL([.74,2.47,0],[.95,3.18,0],.211,.197,.13),EL([.94,3.07,0],[1.12,3.67,0],.153,.159,.09),E([1.21,3.76,0],[.265,.228,.205]),E([1.43,3.73,0],[.262,.155,.157]),E([1.57,3.70,0],[.162,.119,.132])];
 for(let s of [-1,1]){
  const dz=s*.275,fx=s<0?-.19:.10,hx=s<0?.14:-.11;
  S.push(EL([.45,1.96,dz],[.50+fx*.55,1.37,dz],.159,.122,.15),L([.50+fx*.55,1.43,dz],[.53+fx,.87,dz],.098,.063),L([.53+fx,.87,dz],[.48+fx,.33,dz+.025*s],.051,.058),E([.49+fx,.31,dz+.025*s],[.079,.123,.075]),E([.52+fx,.90,dz],[.081,.118,.076]),
  EL([-.78,1.83,dz],[ -.69,1.35,dz],.20,.16,.12),L([-.69,1.45,dz],[-.93+hx,.93,dz],.116,.077),L([-.92+hx,.95,dz],[-.78+hx,.33,dz],.067,.056),E([-.78+hx,.30,dz],[.088,.114,.074]),E([-.92+hx,.95,dz],[.082,.121,.073]));
 }
 function coat(x,y,z){
  const [d,c]=voronoi(x*.95,y*.95,z*1.18,3.4,17),edge=smooth(.055,.163,d+.021*grain(x,y,z)),patch=smooth(.53,.80,y)*(1-smooth(1.38,1.55,x)*smooth(3.50,3.76,y));
  let base=lerp(C(0xdcc192),C(0x80502b),edge*patch).multiplyScalar(.89+.23*c+.045*grain(x,y,z));
  if(y>3.62&&x>1.4)base.lerp(C(0xbca17b),smooth(1.36,1.62,x)*.76);
  if(y<.45)base.lerp(C(0xb09a76),.48);return base;
 }
 surface(root,'Giraffe – long neck and detailed articulated silhouette',S,{step:.041,blend:.07,fur:.003,roughness:.88,bounds:[[-1.34,.14,-.53],[1.79,4.04,.53]]},coat);
 for(let s of [-1,1]){
  let z=s*.275;
  for(let x of [.49+(s<0?-.19:.10),-.78+(s<0?.14:-.11)]){
   B.sph('hoof',[x+.035,.257,z-.035],[.103,.088,.051]);B.sph('hoof',[x+.035,.257,z+.041],[.103,.088,.051]);
  }
  // Large eyes laterally, skin-clad ossicones and leaf-shaped ears.
  eye(B,[1.30,3.807,s*.185],[.03,.10,s],.045,'iris','pupil','shine',[.94,1.08,.58]);
  B.sph('nose',[1.673,3.715,s*.069],[.028,.017,.021],[0,.2*s,0]);
  B.tube('mouth',[[1.42,3.665,s*.131],[1.58,3.652,s*.108],[1.692,3.666,s*.059]],.006,16);
  loft(root,'Skin-covered ossicone',[[1.12,3.907,s*.095,.065,.06],[1.09,4.03,s*.099,.046,.048],[1.06,4.13,s*.113,.038,.041],[1.055,4.18,s*.11,.028,.03]],[0,0,1],(x,y,z,t)=>lerp(C(0xb89560),C(0x76583c),smooth(.6,1,t)),{steps:24,sides:20});
  B.sph('mane',[1.056,4.171,s*.111],[.044,.036,.038]);
  loft(root,'Giraffe ear',[[1.05,3.871,s*.14,.077,.047],[.99,3.91,s*.256,.081,.043],[.93,3.93,s*.372,.055,.026],[.91,3.925,s*.405,.006,.006]],[1,0,0],(x,y,z,t,a)=>lerp(C(0xc5a179),C(0xa07d55),.25+.3*Math.cos(a)),{steps:24,sides:20});
 }
 // Short dark mane follows the back of the neck, and a thin tail ends in the characteristic tuft.
 for(let i=0;i<13;i++){let t=i/12,Bx=.54+.40*t,y=2.42+1.20*t;B.sph('mane',[Bx,y,0],[.055,.095,.057],[0,0,-.20],16);}
 loft(root,'Slender giraffe tail',[[ -.99,1.9,0,.044,.043],[-1.11,1.50,.025,.028,.028],[-1.12,1.08,.12,.024,.025],[-1.09,.82,.17,.020,.021]],[0,0,1],(x,y,z,t)=>C(0xa67a4d),{steps:38,sides:20});
 B.sph('mane',[-1.09,.77,.17],[.055,.137,.051],[0,0,.10],22);
 for(let i=0;i<22;i++){let x=(H(i,2)-.5)*2.7,z=(H(i,4)-.5)*1.30;if(Math.abs(x)<1.1&&Math.abs(z)<.42)continue;for(let k=0;k<3;k++){let a=H(i,k)*TAU,p=[x,.17,z],q=[x+.07*Math.cos(a),.26+H(i,k,5)*.12,z+.08*Math.sin(a)];B.leaf('leaf',p,q,.012,.014);}}
 B.finish();return root;
}
