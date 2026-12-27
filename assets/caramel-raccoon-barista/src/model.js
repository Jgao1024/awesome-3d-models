import * as T from 'three';
import {surface,E,L,EL,loft,kit,terrain,eye,C,lerp,grain,smooth,H,clamp,TAU,PI} from './sculpt.js';
export function createModel(){
 const root=new T.Group(),B=kit(root,{iris:[0x544338,.25],pupil:[0x252222,.15],shine:[0xfff4e3,.3],nose:[0x3d3029,.32],mouth:[0x604034,.65],cheek:[0xd6a58d,.68],ear:[0xc4a288,.73],apron:[0xc38459,.58],trim:[0xf0dfb8,.60],cocoa:[0x5c3726,.46],cup:[0x4d8780,.35],foam:[0xf1d6a7,.58],wood:[0xa67544,.70],cream:[0xe5d9b6,.65]});
 B.cyl('wood',[0,.09,0],.89,.92,.18,[0,0,0],64);B.cyl('trim',[0,.183,0],.865,.88,.027,[0,0,0],64);
 const S=[E([0,.83,0],[.425,.49,.328]),E([0,1.365,.025],[.505,.422,.422]),E([0,1.235,.29],[.275,.175,.21]),E([-.27,.46,.08],[.18,.22,.21]),E([.27,.46,.08],[.18,.22,.21]),E([-.30,.27,.20],[.195,.12,.25]),E([.30,.27,.20],[.195,.12,.25])];
 for(let s of [-1,1]){
  S.push(E([s*.38,1.07,.02],[.129,.22,.13],[0,0,s*.25]),EL([s*.40,1.04,.03],[s*.46,.83,.25],.112,.11,.05),E([s*.46,.82,.27],[.121,.128,.113]),E([s*.38,1.665,-.015],[.153,.175,.112],[0,0,-s*.30]));
 }
 const body=(x,y,z)=>{let a=Math.abs(x),c=C(0xb39881),m=0;const dx=a-.194,dy=y-1.36,u=dx*.95+dy*.28,v=-dx*.28+dy*.95;m=(1-smooth(.85,1.17,Math.hypot(u/.252,v/.166)))*smooth(.17,.30,z);let light=(1-smooth(.75,1.05,Math.hypot(x/.30,(y-1.21)/.17)))*smooth(.24,.41,z),brow=(1-smooth(1.0,1.45,Math.hypot(x/.145,(y-1.54)/.22)))*smooth(.27,.41,z);
 c.lerp(C(0x4c3a32),Math.max(m,.72*(1-smooth(.13,.19,a))*(1-smooth(.045,.100,Math.abs(y-1.38)))*smooth(.24,.34,z)));c.lerp(C(0xe4d3ba),Math.max(light,brow)*.94);if(y<.42)c.lerp(C(0x6d574a),.42);return c.multiplyScalar(1+.025*grain(x,y,z));};
 surface(root,'Original rounded raccoon character',S,{step:.025,blend:.09,roughness:.52,bounds:[[-.69,.17,-.48],[.69,1.90,.65]]},body);
 for(let s of [-1,1]){eye(B,[s*.213,1.394,.382],[s*.30,.06,1],.084,'iris','pupil','shine',[.94,1.05,.64]);B.sph('ear',[s*.381,1.676,.079],[.097,.099,.033],[0,0,-s*.25],22);B.sph('cheek',[s*.314,1.25,.383],[.050,.023,.024],[0,s*.30,0],20);}
 B.sph('nose',[0,1.269,.493],[.064,.047,.045]);B.tube('mouth',[[0,1.228,.493],[-.032,1.199,.487],[-.071,1.214,.470]],.009);B.tube('mouth',[[0,1.228,.493],[.032,1.199,.487],[.071,1.214,.470]],.009);
 loft(root,'Rounded ringed raccoon tail',[[0,.55,-.27,.16,.15],[.26,.43,-.46,.191,.19],[.54,.40,-.43,.185,.19],[.74,.48,-.30,.154,.14],[.85,.60,-.10,.100,.11],[.86,.65,.03,.023,.025]],[0,1,0],(x,y,z,t)=>lerp(C(0xb7a187),C(0x5b453b),smooth(.05,.29,Math.sin(t*TAU*4.2))),{steps:57,sides:34,roughness:.56});
 // Apron wraps the torso, with cloth straps and ceramic espresso cup in one paw.
 B.sph('apron',[0,.77,.283],[.32,.39,.056],[0,0,0],32);B.sph('trim',[0,.82,.336],[.235,.104,.026],[],28);
 B.tube('trim',[[-.23,1.16,.18],[-.20,1.01,.286],[-.18,.85,.33]],.017);B.tube('trim',[[.23,1.16,.18],[.20,1.01,.286],[.18,.85,.33]],.017);
 B.tube('trim',[[-.31,.64,.19],[-.225,.61,.325],[0,.605,.343],[.225,.61,.325],[.31,.64,.19]],.015);
 // Cup: opaque hand-painted ceramic lathed with a true interior profile.
 const cup=new T.LatheGeometry([[.079,0],[.115,.015],[.138,.18],[.13,.20],[.108,.20],[.106,.04],[.05,.025],[.01,.025]].map(p=>new T.Vector2(...p)),40);
 B.add(cup,'cup',[.469,.80,.378]);B.cyl('cocoa',[.469,.971,.378],.105,.105,.012,[0,0,0],40);B.tor('foam',[.469,.977,.378],.058,.009,[PI/2,0,0],30);B.tor('cup',[.593,.905,.38],.060,.019,[0,0,0],30);
 B.sph('cream',[.372,.845,.441],[.105,.082,.071],[0,0,-.2],22);
 for(let i=0;i<6;i++){let a=.8+i*.78;B.sph('cocoa',[.73*Math.cos(a),.204,.65*Math.sin(a)],[.033,.016,.059],[0,a,.10],20);}
 B.finish();return root;
}
