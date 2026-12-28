import * as T from 'three';import {surface,E,loft,kit,eye,C,lerp,smooth,TAU,PI} from './sculpt.js';
export function createModel(){
 const root=new T.Group(),B=kit(root,{iris:[0x927153,.20],pupil:[0x252525,.15],shine:[0xf4e7d0,.3],beak:[0xd19752,.59],spectacle:[0x96703d,.4,.58],cape:[0x4c6777,.72],trim:[0xc5a66b,.6],paper:[0xe5d6ac,.84],book:[0x865f58,.66],wood:[0x7f654c,.78],foot:[0xc39862,.64]});
 B.cyl('wood',[0,.09,0],.85,.88,.18,[],64);B.cyl('paper',[0,.184,0],.83,.85,.024,[],64);
 let S=[E([0,.78,0],[.43,.52,.35]),E([0,1.37,.035],[.52,.43,.41]),E([-.40,1.02,.01],[.20,.282,.18],[0,0,-.35]),E([.40,1.02,.02],[.20,.282,.18],[0,0,.35]),E([-.34,1.66,-.012],[.142,.151,.10]),E([.34,1.66,-.012],[.142,.151,.10]),E([-.20,.38,.13],[.115,.17,.12]),E([.20,.38,.13],[.115,.17,.12])];
 surface(root,'Moon owl round continuous sculpt',S,{step:.027,blend:.08,roughness:.52,bounds:[[-.63,.22,-.45],[.63,1.85,.47]]},(x,y,z)=>{let c=C(0x8a92a1),m=(1-smooth(.7,1.05,Math.hypot((Math.abs(x)-.195)/.251,(y-1.40)/.26)))*smooth(.14,.32,z);return c.lerp(C(0xe0d1b6),m*.96).lerp(C(0xcfc8b5),(1-smooth(.23,.39,Math.abs(x)))*smooth(.15,.32,z)*(1-smooth(1.03,1.18,y))*.72);});
 for(let s of [-1,1]){eye(B,[s*.212,1.424,.364],[s*.11,.05,1],.095,'iris','pupil','shine',[1,1,.63]);B.tor('spectacle',[s*.214,1.418,.44],.139,.014,[0,0,s*.03],38);for(let i=-1;i<=1;i++)B.sph('foot',[s*.20+i*.066,.243,.25],[.055,.066,.12],[],20);}
 B.tube('spectacle',[[-.083,1.42,.448],[0,1.452,.454],[.083,1.42,.448]],.014);loft(root,'Small hooked owl beak',[[0,1.29,.42,.061,.059],[0,1.24,.495,.056,.054],[0,1.19,.51,.006,.009]],[1,0,0],()=>C(0xcf954f),{steps:24,sides:22});
 B.sph('cape',[0,.84,-.28],[.395,.45,.12],[],34);B.tor('trim',[0,1.10,.012],.265,.032,[PI/2,0,0],40);B.sph('trim',[.20,1.035,.31],[.054,.056,.027]);
 // Open two covers with page blocks tilted toward the reader.
 for(let s of [-1,1]){B.box('book',[s*.16,.86,.382],[.31,.304,.055],[0,s*.23,s*.13]);B.box('paper',[s*.154,.873,.416],[.267,.256,.030],[0,s*.23,s*.13]);for(let i=0;i<4;i++)B.box('trim',[s*.15,.94-i*.039,.439],[.15-i*.012,.009,.006],[0,s*.23,s*.13]);}
 B.finish();return root;
}
