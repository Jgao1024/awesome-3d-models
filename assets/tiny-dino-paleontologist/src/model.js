import * as T from 'three';import {surface,E,EL,loft,kit,eye,C,lerp,smooth,PI,TAU} from './sculpt.js';
export function createModel(){
 const root=new T.Group(),B=kit(root,{iris:[0x745d43,.24],pupil:[0x263628,.16],shine:[0xebe9ca,.3],nose:[0x66876b,.57],mouth:[0x658064,.73],spike:[0xc2a76d,.58],hat:[0xc4a978,.65],ribbon:[0x897455,.68],strap:[0x866a49,.71],rim:[0x9c825d,.38,.48],glass:[0xb8d7ca,.34,.05],rock:[0x9f957c,.86],fossil:[0xe3d5b8,.73],base:[0xa4b08e,.79]});
 B.cyl('base',[0,.09,0],.91,.94,.18,[],64);B.cyl('hat',[0,.184,0],.887,.90,.024,[],64);
 const S=[E([0,.77,0],[.39,.49,.34]),E([0,1.37,.045],[.46,.41,.37]),E([0,1.22,.33],[.266,.173,.19]),E([-.22,.42,.11],[.19,.25,.21]),E([.22,.42,.11],[.19,.25,.21]),E([-.22,.253,.20],[.181,.106,.22]),E([.22,.253,.20],[.181,.106,.22]),EL([-.32,1.04,.07],[-.41,.85,.25],.12,.10,.055),EL([.32,1.04,.07],[.45,1.02,.27],.12,.11,.05)];
 surface(root,'Original paleontology dinosaur character',S,{step:.027,blend:.079,roughness:.52,bounds:[[-.58,.14,-.37],[.60,1.82,.54]]},(x,y,z)=>lerp(C(0x86ad80),C(0xe2d5a0),(1-smooth(.14,.29,Math.abs(x)))*smooth(.12,.29,z)*(1-smooth(1.42,1.70,y))));
 for(let s of [-1,1]){eye(B,[s*.189,1.403,.352],[s*.15,.03,1],.075,'iris','pupil','shine',[1,1,.62]);B.sph('nose',[s*.082,1.26,.50],[.021,.014,.012]);}
 B.tube('mouth',[[-.102,1.199,.473],[0,1.178,.499],[.102,1.199,.473]],.009,24);
 loft(root,'Thick tapered dino tail',[[0,.54,-.25,.153,.14],[.25,.41,-.44,.166,.149],[.52,.35,-.43,.112,.106],[.74,.42,-.27,.058,.056],[.83,.49,-.20,.012,.012]],[0,1,0],()=>C(0x81a779),{steps:58,sides:33,roughness:.53});
 for(let i=0;i<6;i++){let t=i/5;B.sph('spike',[.10+.61*t,.63-.08*t,-.35-.06*Math.sin(t*PI)],[.071,.091-.042*t,.049],[0,0,.12],22);}
 B.cyl('hat',[0,1.65,.015],.34,.35,.041,[],64);B.sph('hat',[0,1.728,.012],[.231,.139,.214],[],30);B.tor('ribbon',[0,1.697,.01],.213,.026,[PI/2,0,0],40);
 B.beam('rim',[.43,.99,.28],[.54,1.21,.32],.027,.023,12);B.tor('rim',[.59,1.29,.33],.128,.022,[0,.14,-.13],40);let lens=new T.Mesh(new T.CylinderGeometry(.107,.107,.019,36),new T.MeshStandardMaterial({color:0xb9dad2,transparent:true,opacity:.38,depthWrite:false,roughness:.21,metalness:.05}));lens.rotation.x=PI/2;lens.position.set(.59,1.29,.33);root.add(lens);
 B.ball('rock',[-.56,.293,.09],[.25,.165,.25],[0,.2,.08],2);
 let pts=[];for(let i=0;i<=80;i++){let t=i/80,a=t*TAU*2.37,r=.12*t;pts.push([-.57+r*Math.cos(a),.407+r*Math.sin(a),.286]);}B.tube('fossil',pts,.019,76);B.finish();return root;
}
