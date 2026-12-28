import * as T from 'three';import {surface,E,loft,kit,eye,C,lerp,smooth,H,TAU} from './sculpt.js';
export function createModel(){
 const root=new T.Group(),B=kit(root,{iris:[0x577d9a,.22],pupil:[0x263f55,.16],shine:[0xf4f3dd,.3],cheek:[0xe9bac0,.64],mouth:[0x668fac,.63],cloud:[0xe5eced,.63],base:[0x8baecd,.60],gold:[0xd8b76c,.44,.45],drop:[0xa3c5dc,.47]});
 B.cyl('base',[0,.09,0],1.09,1.12,.18,[],64);B.cyl('cloud',[0,.184,0],1.06,1.08,.024,[],64);
 surface(root,'Soft cloud whale sculpt',[E([.18,.93,0],[.69,.44,.43]),E([.64,.95,0],[.39,.34,.35]),E([-.41,.88,0],[.37,.26,.27]),E([-.68,1.0,0],[.25,.19,.18])],{step:.025,blend:.085,roughness:.47,bounds:[[-.99,.45,-.50],[1.07,1.45,.50]]},(x,y,z)=>lerp(C(0x89b4d8),C(0xe2eaf1),1-smooth(.75,1.24,y)));
 for(let s of [-1,1]){loft(root,'Curved cloud whale fluke',[[-.72,1.00,0,.135,.088],[-.83,1.08,s*.25,.18,.078],[-.97,1.25,s*.42,.13,.06],[-1.09,1.36,s*.47,.009,.01]],[1,0,0],()=>C(0x9dc9e1),{steps:37,sides:30,roughness:.47});loft(root,'Soft little whale flipper',[[.09,.77,s*.34,.153,.078],[-.03,.65,s*.49,.142,.058],[-.26,.68,s*.60,.013,.012]],[1,0,0],()=>C(0xa4c6e0),{steps:31,sides:28,roughness:.49});eye(B,[.695,1.08,s*.320],[.35,.07,s],.077,'iris','pupil','shine',[1,1,.62]);B.sph('cheek',[.82,.96,s*.277],[.076,.036,.023]);B.tube('mouth',[[.79,.905,s*.28],[.916,.895,s*.20],[.99,.926,s*.094]],.009,22);}
 // Sculpted little cloud pedestals with different lobe heights, separate star charms.
 surface(root,'Floating cloud base lobes',[E([-.46,.38,.02],[.35,.23,.31]),E([-.10,.39,.02],[.39,.26,.35]),E([.31,.34,.04],[.41,.19,.34]),E([.69,.28,.11],[.22,.13,.22])],{step:.03,blend:.066,roughness:.60,bounds:[[-.88,.17,-.35],[.95,.68,.42]]},()=>C(0xe5edf0));
 B.sph('drop',[.28,1.56,0],[.075,.107,.075],[],28);B.sph('drop',[.12,1.69,-.08],[.052,.088,.055],[],23);B.sph('drop',[.43,1.67,.085],[.047,.075,.049],[],23);
 for(let i=0;i<5;i++){let a=TAU*i/5,x=.10+.14*Math.cos(a),y=1.42+.12*Math.sin(a);B.sph('gold',[x,y,.04],[.025,.032,.022],[],16);}
 B.finish();return root;
}
