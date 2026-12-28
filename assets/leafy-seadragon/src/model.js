import * as T from 'three';import {loft,kit,terrain,eye,C,lerp,smooth,grain,H,TAU} from './sculpt.js';
export function createModel(){
 const root=new T.Group(),B=kit(root,{iris:[0x9f7b3e,.27],pupil:[0x201b14,.2],shine:[0xf0e7c9,.32],leaf:[0x988743,.87,0,true],rib:[0xae965a,.83],green:[0x607d45,.92,0,true],stone:[0x928c6c,.94]});
 terrain(root,B,1.2,.88,(x,z)=>lerp(C(0x849969),C(0xb4a78b),.36+.12*Math.sin(x*17+z*13)),{height:.14});B.ball('stone',[-.18,.40,0],[.39,.26,.33],[],2);
 const rows=[[-1.16,.58,0,.010,.012],[-1.02,.66,0,.026,.025],[-.83,.80,0,.045,.035],[-.63,1.03,.02,.074,.061],[-.35,1.27,.03,.119,.085],[-.08,1.46,.02,.153,.104],[.16,1.61,0,.151,.112],[.32,1.76,0,.10,.076],[.34,1.99,0,.063,.061],[.51,2.11,0,.104,.081],[.65,2.08,0,.079,.062],[.90,2.04,0,.035,.034],[1.08,2.01,0,.027,.028]];
 function skin(x,y,z,t,a){const rib=.5+.5*Math.sin(t*TAU*24+.35*Math.cos(a));return lerp(C(0x8f7140),C(0xc2a55c),.36+.18*grain(x,y,z)+.24*rib);}
 loft(root,'Long segmented pipefish silhouette and narrow tubular snout',rows,[0,1,0],skin,{steps:126,sides:40,roughness:.82});
 for(let s of [-1,1]){
 eye(B,[.57,2.14,s*.066],[.12,.05,s],.026,'iris','pupil','shine',[1,1,.56]);
 // Each leaf begins INSIDE the main fish sweep and continues as a single closed organic surface.
 for(let j=2;j<=9;j++){
  const [x,y,z,ru,rv]=rows[j],p=[x,y,z],e=[x-.075-.045*(j%2),y+.075+.055*H(j,s),z+s*(.12+.055*H(j,s,4))];
  for(let k=0;k<2;k++){
   const q=[e[0]-.14-.12*H(j,k),e[1]+.12+.10*H(j,k,5),e[2]+s*(.07+k*.06)],mid=p.map((v,i)=>v+(e[i]-v)*.46),mid2=e.map((v,i)=>v+(q[i]-v)*.55);
   loft(root,'Continuous rooted leafy camouflage',[[...p,.042,.034],[...mid,.038,.034],[...e,.067,.030],[...mid2,.070,.026],[...q,.0035,.0035]],[0,0,1],(x,y,z,t)=>lerp(C(0x937443),C(0xc4b571),smooth(.02,.87,t)),{steps:36,sides:24,roughness:.87});
  }
 }
}
 for(let i=0;i<15;i++){let x=(H(i,5)-.5)*2.1,z=(H(i,6)-.5)*1.3;if(Math.abs(x)<.38&&Math.abs(z)<.25)continue;let p=[x,.14,z];for(let j=0;j<4;j++)B.leaf('green',p,[x+.15*Math.cos(j*2),.45+H(i,j)*.29,z+.13*Math.sin(j*2)],.043,.04);}
 B.finish();return root;
}
