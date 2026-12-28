import * as T from 'three';import {kit,terrain,C,lerp,grain,H,TAU,PI} from './sculpt.js';
export function createModel(){
 const root=new T.Group(),B=kit(root,{walnut:[0x886a4e,.74],wood2:[0x70533e,.80],ceramic:[0x92b2a9,.36],rib:[0x759b91,.45],paper:[0xcdb58c,.83],kettle:[0x5b666a,.29,.78],handle:[0x3a3a37,.65],steel:[0xc3c9c8,.23,.82],coffee:[0x573525,.38],bean:[0x704833,.76],scale:[0x474e4c,.53],display:[0xb8c8b5,.56],cup:[0xe3d7bd,.35]});
 B.box('walnut',[0,.09,0],[3.06,.17,2.04]);B.box('wood2',[0,.185,0],[2.96,.035,1.94]);for(let i=0;i<11;i++)B.tube('walnut',[[ -1.42,.206,-.87+i*.172],[-.65,.207,-.87+i*.172+.01*Math.sin(i)],[.51,.206,-.87+i*.172],[1.42,.206,-.87+i*.172]],.006,32);
 const lathe=(mat,points,pos,n=64)=>B.add(new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),n),mat,pos);
 // Digital scale and ceramic cup.
 B.box('scale',[.66,.252,.32],[1.01,.09,.85]);B.box('display',[.66,.302,.57],[.32,.012,.16]);for(let i=0;i<4;i++)B.box('scale',[.56+i*.059,.312,.57],[.036,.004,.055]);
 lathe('cup',[[.09,0],[.22,.02],[.27,.11],[.284,.36],[.268,.40],[.247,.396],[.244,.08],[.17,.048],[.018,.048]],[-.74,.21,.58]);B.tor('cup',[-.46,.438,.58],.119,.038,[0,0,0],38);B.cyl('coffee',[-.74,.51,.58],.243,.243,.012,[],48);
 // Original translucent serve carafe with glass wall, flat bottom and rounded shoulder. Alpha GLB fallback.
 const glass=new T.MeshStandardMaterial({name:'Slightly tinted transparent borosilicate',color:0xb6d8d2,transparent:true,opacity:.34,roughness:.18,metalness:.05,depthWrite:false,side:T.DoubleSide});
 const cg=new T.LatheGeometry([[.16,0],[.255,.015],[.30,.122],[.31,.35],[.27,.52],[.19,.67],[.19,.76],[.205,.80],[.183,.80],[.169,.73],[.168,.67],[.246,.515],[.29,.345],[.28,.13],[.235,.048],[.015,.041]].map(p=>new T.Vector2(...p)),72);let carafe=new T.Mesh(cg,glass);carafe.position.set(.66,.307,.08);carafe.name='Original glass coffee server';root.add(carafe);
 lathe('coffee',[[.015,0],[.235,.01],[.278,.11],[.282,.245],[.015,.245]],[.66,.35,.08],64);B.tor('handle',[.99,.775,.08],.185,.041,[0,0,.2],40);
 // Cone dripper: actual open ceramic profile, radial ribs, visible paper filter and coffee bed.
 lathe('ceramic',[[.16,0],[.18,.027],[.34,.38],[.37,.43],[.352,.46],[.322,.46],[.16,.045],[.11,.026]],[.66,1.115,.08],72);
 B.cyl('ceramic',[.66,1.131,.08],.28,.29,.028,[],64);for(let i=0;i<26;i++){let a=TAU*i/26;B.beam('rib',[.66+.183*Math.cos(a),1.16,.08+.183*Math.sin(a)],[.66+.34*Math.cos(a),1.515,.08+.326*Math.sin(a)],.008,.011,10);}lathe('paper',[[.125,.0],[.317,.414],[.325,.426],[.307,.422],[.112,.013]],[.66,1.155,.08],72);B.cyl('coffee',[.66,1.405,.08],.238,.224,.022,[],56);B.tor('ceramic',[1.0,1.36,.08],.13,.035,[],38);
 // Contemporary gooseneck kettle body, tapered spout and curved handle.
 lathe('kettle',[[.015,0],[.31,.005],[.388,.055],[.426,.21],[.43,.45],[.37,.67],[.23,.79],[.19,.83],[.18,.85],[.015,.85]],[-.76,.21,-.39],72);B.cyl('steel',[-.76,1.075,-.39],.253,.245,.043,[],64);B.sph('handle',[-.76,1.145,-.39],[.09,.065,.087],[],27);
 B.tube('handle',[[-1.07,.92,-.42],[-1.30,1.09,-.42],[-1.465,.86,-.42],[-1.43,.56,-.42],[-1.14,.47,-.42]],.049,44);
 B.tube('kettle',[[-.36,.48,-.39],[-.18,.44,-.39],[.01,.56,-.39],[.09,.85,-.39],[.24,1.03,-.39]],.067,51,18);B.tor('steel',[.24,1.03,-.39],.056,.009,[0,PI/2,-.45],32);
 for(let i=0;i<25;i++){let x=.03+(H(i,6)-.5)*.47,z=.65+H(i,7)*.24;B.sph('bean',[x,.239,z],[.045,.025,.030],[0,H(i,8)*TAU,.18],18);}
 B.finish();return root;
}
