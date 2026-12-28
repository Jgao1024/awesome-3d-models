import * as T from 'three';import {kit,terrain,C,lerp,grain,H,TAU,PI} from './sculpt.js';
export function createModel(){
const root=new T.Group(),B=kit(root,{snow:[0xe3e9e9,.89],ice:[0xc4d5da,.62],wood:[0x8d5e40,.86],wood2:[0x744933,.85],cut:[0xb28259,.87],trim:[0x4b4239,.78],roof:[0x424f50,.87],window:[0xf4c779,.58],stone:[0x7f7e77,.90],mortar:[0xaca69a,.93],pine:[0x3a6256,.91],pine2:[0x537763,.90],steps:[0xb48a65,.84]});
 terrain(root,B,2.05,1.72,(x,z)=>lerp(C(0xd8e4e6),C(0xacc5cb),.15+.10*grain(x,ySafe(z),z)),{height:.18});
 function ySafe(z){return Math.sin(z*2)}
 // Round timber courses and exposed ends, front entrance opening and symmetrical side windows.
 const X=1.05,Z=.75,Y=.17,dy=.115,n=15;
 for(let j=0;j<n;j++){let y=Y+.055+j*dy,k=j%2?'wood':'wood2';
  B.beam(k,[-X-.09,y,-Z],[X+.09,y,-Z],.063,.063,16);
  if(j<2||j>10)B.beam(k,[-X-.09,y,Z],[X+.09,y,Z],.063,.063,16);
  else {B.beam(k,[-X-.09,y,Z],[-.22,y,Z],.063,.063,16);B.beam(k,[.25,y,Z],[X+.09,y,Z],.063,.063,16);}
  for(let s of [-1,1]){if(j>=5&&j<=9){B.beam(k,[s*X,y,-Z-.08],[s*X,y,-.28],.063,.063,16);B.beam(k,[s*X,y,.28],[s*X,y,Z+.08],.063,.063,16);}else B.beam(k,[s*X,y,-Z-.09],[s*X,y,Z+.09],.063,.063,16);}
  for(let s of [-1,1])for(let z of [-Z,Z])B.cyl('cut',[s*(X+.095),y,z],.060,.060,.016,[0,0,PI/2],18);
 }
 // Gables are horizontal tapering courses along face. Roof is two wood planes with thick snow covering.
 for(let i=0;i<7;i++){let y=1.86+.095*i,w=1.06*(1-(i+.5)/7);for(let z of [-Z,Z])B.beam(i%2?'wood':'wood2',[-w,y,z],[w,y,z],.054,.054,16);}
 let roofY=1.91,peak=2.56,half=1.25,ra=Math.atan2(peak-roofY,half),len=Math.hypot(half,peak-roofY);
 for(let s of [-1,1]){
  B.box('roof',[s*half/2,(peak+roofY)/2,0],[len,.075,1.90],[0,0,-s*ra]);B.box('snow',[s*half/2,(peak+roofY)/2+.062,0],[len+.07,.084,1.96],[0,0,-s*ra]);
  for(let i=0;i<14;i++){let x=s*(i+.5)/14*half,y=peak-(peak-roofY)*Math.abs(x)/half+.036;B.beam('ice',[x,y,-.955],[x,y,.955],.011,.011,10);}
  B.beam('trim',[0,peak,-.98],[s*half,roofY,-.98],.042,.042,12);B.beam('trim',[0,peak,.98],[s*half,roofY,.98],.042,.042,12);
  for(let i=0;i<8;i++){let z=-.88+i*.25;B.sph('snow',[s*(half+.017),roofY+.04,z],[.081,.057,.14],[0,0,-s*ra],17);}
 }
 B.beam('snow',[0,peak+.072,-1.0],[0,peak+.072,1.0],.065,.065,16);
 // Door with real exposed planks, small framed glazing, copper-colored handle.
 B.box('wood2',[.014,.77,.764],[.447,1.105,.078]);for(let i=0;i<5;i++)B.box('wood',[ -.16+i*.082,.77,.814],[.075,1.0,.027]);B.box('trim',[.014,.77,.842],[.45,.072,.03]);B.sph('cut',[.162,.79,.866],[.035,.039,.028]);
 for(let s of [-1,1]){B.box('trim',[s*.238,.77,.826],[.055,1.13,.053]);B.box('trim',[0,1.335,.826],[.53,.065,.058]);B.box('window',[s*1.058,1.00,0],[.035,.58,.57]);B.box('trim',[s*1.084,1.00,0],[.038,.64,.052]);for(let z of [-.286,.286])B.box('trim',[s*1.084,1,z],[.038,.64,.058]);for(let y of [.70,1.30,1.00])B.box('trim',[s*1.084,y,0],[.038,.058,.62]);}
 for(let x of [-.66,.66]){B.box('trim',[x,1.18,.82],[.44,.59,.077]);B.box('window',[x,1.18,.865],[.35,.50,.023]);B.box('trim',[x,1.18,.887],[.034,.53,.025]);B.box('trim',[x,1.18,.887],[.36,.033,.025]);}
 // Small chimney with staggered stone courses and snowy metal cap.
 for(let j=0;j<9;j++){let y=2.13+j*.088;B.box('mortar',[.69,y,-.34],[.31,.085,.30]);for(let i=0;i<3;i++){let x=.56+i*.094+(j%2*.012);B.box('stone',[x,y,-.183],[.087,.074,.023]);B.box('stone',[.854,y,-.46+i*.091],[.023,.074,.084]);}}
 B.box('trim',[.69,2.95,-.34],[.38,.07,.37]);B.box('snow',[.69,3.0,-.34],[.40,.05,.39]);for(let j=0;j<3;j++)B.box('steps',[0,.18+.045*j,1.20-.11*j],[.72,.09+.04*j,.25]);
 // Evergreen trees with overlapping, branch-shaped skirts and irregular snow patches.
 for(let [x,z,h] of [[-1.62,-.88,1.83],[1.57,-.91,1.65],[-1.57,.52,1.36],[1.58,.68,1.18]]){B.beam('wood2',[x,.15,z],[x,h+.12,z],.047,.026,10);for(let j=0;j<6;j++){let y=.38+j*h*.125,r=.42*(1-j*.115)*h/1.8;B.cyl(j%2?'pine':'pine2',[x,y+.12,z],.012,r,.40+(5-j)*.012,[],18);B.cyl('snow',[x,y+.205,z],.011,r*.81,.31,[],18);}}
 for(let i=0;i<23;i++){let x=(H(i,9)-.5)*3.85,z=.95+H(i,8)*.55;if(Math.abs(x)<.43)continue;B.ball('snow',[x,.19,z],[.11+.08*H(i,4),.045,.12],[],1);}
 B.finish();let emissive=root.children.find(m=>m.material?.name==='window');if(emissive){emissive.material.emissive=new T.Color(0xc88b37);emissive.material.emissiveIntensity=.50;}return root;
}
