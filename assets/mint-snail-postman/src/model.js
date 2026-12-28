import * as T from 'three';import {surface,E,loft,kit,eye,C,lerp,smooth,PI,TAU} from './sculpt.js';
export function createModel(){
 const root=new T.Group(),B=kit(root,{iris:[0x719078,.24],pupil:[0x24322d,.17],shine:[0xeff2d9,.32],mouth:[0x709286,.71],shell:[0xd5ab79,.53],swirl:[0xae825c,.58],post:[0xc29a74,.65],paper:[0xf0e5cb,.79],stamp:[0xb96557,.65],cap:[0x729986,.62],base:[0xa4c1aa,.75],stone:[0xcbd7be,.78]});
 B.cyl('base',[0,.09,0],1.0,1.02,.18,[],64);B.cyl('stone',[0,.184,0],.98,.99,.024,[],64);
 surface(root,'Smooth mint body foot and neck',[E([-.15,.36,0],[.73,.19,.29]),E([.36,.50,.02],[.31,.29,.27]),E([.58,.76,.02],[.27,.27,.24]),E([-.61,.32,0],[.35,.118,.20])],{step:.026,blend:.072,roughness:.51,bounds:[[-.99,.17,-.34],[.92,1.09,.34]]},(x,y,z)=>lerp(C(0x90b8a4),C(0xc7dcbd),(1-smooth(.29,.48,y))*.42+smooth(.55,.86,x)*.13));
 B.sph('shell',[-.25,.87,0],[.55,.59,.414],[],44);
 // Raised spiral relief continuous on both sides of the shell, not a flat sticker.
 for(let s of [-1,1]){let pts=[];for(let i=0;i<=114;i++){let t=i/114,a=t*TAU*2.5,r=.53*t,x=-.25+r*Math.cos(a),y=.87+r*Math.sin(a),z=s*.415*Math.sqrt(Math.max(.02,1-((x+.25)/.56)**2-((y-.87)/.60)**2)) + s*.013;pts.push([x,y,z]);}B.tube('swirl',pts,.034,100,12);}
 for(let s of [-1,1]){
 loft(root,'Bendy snail eye stalk',[[.64,.87,s*.106,.055,.053],[.67,1.03,s*.17,.043,.045],[.72,1.24,s*.205,.039,.040],[.74,1.32,s*.21,.051,.051]],[1,0,0],()=>C(0x9ac0a9),{steps:30,sides:24,roughness:.55});B.sph('cap',[.74,1.34,s*.21],[.086,.086,.083],[],24);eye(B,[.795,1.35,s*.25],[.74,.10,s*.58],.058,'iris','pupil','shine',[1,1,.62]);}
 B.tube('mouth',[[.829,.69,-.073],[.86,.658,.003],[.833,.69,.073]],.010,24);
 B.sph('cap',[.61,1.024,.005],[.15,.066,.136],[],30);B.box('cap',[.70,1.007,.098],[.20,.032,.124],[0,0,-.13]);
 // Small postbag and a properly folded envelope carried on side.
 B.sph('post',[.10,.55,.32],[.188,.19,.093],[],30);B.box('paper',[.14,.59,.421],[.245,.16,.030],[0,0,-.16]);B.tube('post',[[.022,.64,.444],[.15,.555,.443],[.258,.65,.443]],.010,20);B.box('stamp',[.216,.632,.447],[.045,.036,.010],[0,0,-.16]);B.tube('post',[[-.05,.67,.29],[.14,.89,.24],[.30,.94,.12]],.025,35);
 B.finish();return root;
}
