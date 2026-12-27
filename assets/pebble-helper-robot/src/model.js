import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const PI=Math.PI,TAU=2*PI;
function palette(){
 const p={porcelain:[0xece5d6,.36,.03],mint:[0x8ac8b6,.32,.12],teal:[0x276677,.29,.37],dark:[0x25383b,.43,.15],rubber:[0x4a5554,.85,.0],glass:[0x142a32,.13,.46],bronze:[0xd48a4d,.38,.28],ink:[0x345d62,.56,.04],silver:[0xaebfc1,.28,.60],plinth:[0xc7d7cb,.63,.04],white:[0xfffaf0,.38,.02]};
 let M=Object.fromEntries(Object.entries(p).map(([k,[color,roughness,metalness]])=>[k,new T.MeshStandardMaterial({name:k,color,roughness,metalness})]));
 M.eye=new T.MeshStandardMaterial({name:'Sea-glass luminous display',color:0x82f4d8,emissive:0x47d7bb,emissiveIntensity:.75,metalness:.02,roughness:.26});
 M.orange=new T.MeshStandardMaterial({name:'Amber status accent',color:0xf1a461,emissive:0x8c3a11,emissiveIntensity:.20,metalness:.22,roughness:.32});
 return M;
}
function build(root,M){
 const bins={};
 function add(g,k,pos=[0,0,0],q=new T.Quaternion(),scale=[1,1,1]){
  let b=bins[k]??={p:[],n:[],i:[]},o=b.p.length/3,P=g.attributes.position,N=g.attributes.normal,mm=new T.Matrix4().compose(new T.Vector3(...pos),q,new T.Vector3(...scale)),nm=new T.Matrix3().getNormalMatrix(mm),v=new T.Vector3();
  for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(mm);b.p.push(v.x,v.y,v.z);v.fromBufferAttribute(N,i).applyNormalMatrix(nm);b.n.push(v.x,v.y,v.z);}
  if(g.index)for(let i of g.index.array)b.i.push(o+i);else for(let i=0;i<P.count;i++)b.i.push(o+i);g.dispose();
 }
 const E=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z));
 const sphere=(k,x,y,z,rx,ry,rz,seg=32,rot=E())=>add(new T.SphereGeometry(1,seg,Math.ceil(seg*.60)),k,[x,y,z],rot,[rx,ry,rz]);
 const box=(k,x,y,z,w,h,d,r=.08,rot=E(),seg=4)=>add(new RoundedBoxGeometry(w,h,d,seg,Math.min(r,Math.min(w,h,d)*.46)),k,[x,y,z],rot);
 const cylinder=(k,x,y,z,rt,rb,h,rot=E(),seg=36)=>add(new T.CylinderGeometry(rt,rb,h,seg),k,[x,y,z],rot);
 const torus=(k,x,y,z,r,t,rot=E(),seg=48)=>add(new T.TorusGeometry(r,t,10,seg),k,[x,y,z],rot);
 function limb(k,A,B,rx,rz=rx,fat=0){const p=new T.Vector3(...A),q=new T.Vector3(...B),v=q.clone().sub(p),l=v.length();sphere(k,...p.addScaledVector(v,.5).toArray(),rx,l*.5+fat,rz,28,new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));}
 function tube(k,pts,r,seg=24){const c=new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v)));add(new T.TubeGeometry(c,seg,r,8,false),k);}
 function finish(){for(const[k,b]of Object.entries(bins)){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));g.setIndex(b.i);g.computeBoundingSphere();let m=new T.Mesh(g,M[k]);m.name='Momo pebble / '+k;root.add(m);}}
 return{add,E,sphere,box,cylinder,torus,limb,tube,finish};
}
export function createModel(){
 const root=new T.Group();root.name='Momo — original sea-glass companion robot';const M=palette(),B=build(root,M),E=B.E;
 // Small sandblasted display plinth, with a mint enamel edge.
 B.cylinder('plinth',0,.065,0,.91,.94,.13,E(),64);B.cylinder('teal',0,.022,0,.94,.945,.042,E(),64);B.cylinder('porcelain',0,.139,0,.875,.90,.035,E(),64);
 // Soft pear-shaped shell, darker articulated neck and layered chest enamel.
 // Continuous single ellipsoid shell partitioned by material at matching rings; no intersecting waist surfaces.
 for(const [material,t0,t1] of [['porcelain',0,1.92],['mint',1.92,2.36],['porcelain',2.36,PI]]){B.add(new T.SphereGeometry(1,48,Math.max(12,Math.ceil((t1-t0)*18)),0,TAU,t0,t1-t0),material,[0,.94,-.012],E(),[.50,.57,.374]);}
 // Offset front chest pod and circular amber indicator.
 B.sphere('teal',0,.99,.313,.286,.292,.079,36);
 B.sphere('mint',0,.995,.364,.246,.253,.049,36);
 B.torus('bronze',0,1.02,.411,.092,.014);
 B.sphere('dark',0,1.02,.413,.078,.078,.023,30);B.sphere('orange',0,1.02,.437,.043,.043,.011,24);
 for(let i=0;i<3;i++)B.box('teal',(i-1)*.073,.855,.398,.054,.018,.022,.008);
 B.cylinder('dark',0,1.45,0,.19,.23,.13,E(),32);B.torus('silver',0,1.495,0,.17,.022,E(PI/2,0,0));
 // Large smooth rounded head with a bespoke softly square display and porcelain face frame.
 // Smooth continuous helmet with a porcelain front zone and mint back zone.
 for(const [mat,t0,t1] of [['porcelain',0,1.26],['mint',1.26,PI]])B.add(new T.SphereGeometry(1,54,Math.ceil((t1-t0)*18),0,TAU,t0,t1-t0),mat,[0,1.93,-.012],E(PI/2,0,0),[.672,.545,.546]);
 // Thickly rounded side profile compressed in depth, a softened pill-like silhouette instead of a TV slab.
 B.add(new RoundedBoxGeometry(1.10,.686,.44,5,.212),'teal',[0,1.965,.437],E(),[1,1,.57]);
 B.add(new RoundedBoxGeometry(1.025,.610,.42,5,.198),'dark',[0,1.965,.488],E(),[1,1,.44]);
 B.add(new RoundedBoxGeometry(.95,.542,.405,5,.192),'glass',[0,1.965,.531],E(),[1,1,.365]);
 // Soft lively eyes, small smile, and twin blush/status pips.
 B.sphere('eye',-.215,2.030,.616,.086,.118,.024,32);
 B.sphere('eye',.215,2.030,.616,.086,.105,.024,32);
 B.sphere('white',-.241,2.075,.637,.019,.024,.009,20);
 B.sphere('white',.190,2.072,.636,.019,.022,.009,20);
 B.tube('eye',[[-.078,1.906,.613],[-.045,1.879,.619],[0,1.869,.622],[.045,1.879,.619],[.078,1.906,.613]],.012,20);
 B.sphere('orange',-.343,1.911,.604,.036,.018,.012,20);B.sphere('orange',.343,1.911,.604,.036,.018,.012,20);
 // Side ear covers, satin metal fasteners, and unique asymmetric orange antenna.
 for(const s of [-1,1]){
  B.cylinder('teal',s*.598,1.965,-.006,.184,.194,.090,E(0,0,PI/2),36);
  B.cylinder('mint',s*.658,1.965,-.006,.150,.155,.052,E(0,0,PI/2),34);
  B.cylinder('bronze',s*.690,1.965,-.006,.058,.061,.017,E(0,0,PI/2),28);
  B.torus('silver',s*.689,1.965,-.006,.107,.012,E(0,PI/2,0));
  for(let j=0;j<2;j++){const y=1.965+(j?-.114:.114);B.sphere('ink',s*.691,y,-.006,.014,.014,.014,12);}
 }
 B.sphere('teal',.27,2.385,-.04,.106,.062,.09,26);
 B.limb('silver',[.28,2.404,-.04],[.345,2.55,-.055],.026,.026,.012);
 B.sphere('orange',.353,2.561,-.056,.067,.066,.067,28);
 // Rounded shoulder/arm assemblies, friendly raised left mitten and a relaxed right hand.
 B.sphere('dark',-.437,1.218,0,.16,.16,.16,26);B.sphere('dark',.437,1.218,0,.16,.16,.16,26);
 B.limb('porcelain',[-.49,1.22,.00],[-.684,1.12,.06],.135,.131,.078);
 B.sphere('teal',-.706,1.12,.06,.109,.109,.104,26);
 B.limb('mint',[-.706,1.12,.06],[-.826,1.43,.12],.126,.120,.061);
 B.sphere('dark',-.844,1.46,.12,.085,.084,.085,24);
 B.box('porcelain',-.853,1.60,.12,.241,.260,.170,.078,E(0,0,-.04),5);
 for(let j=0;j<3;j++){let x=-.927+j*.073,h=[.140,.171,.132][j];B.sphere('porcelain',x,1.735+h*.22,.12,.048,h*.53,.071,24);}
 B.limb('porcelain',[-.76,1.55,.12],[-.713,1.655,.142],.054,.062,.03);
 B.sphere('mint',-.852,1.60,.208,.087,.094,.023,22);
 B.limb('porcelain',[.49,1.22,.00],[.64,.99,.07],.135,.139,.067);
 B.sphere('teal',.665,.95,.074,.108,.105,.11,26);
 B.limb('mint',[.665,.95,.074],[.648,.77,.16],.122,.119,.057);
 B.box('porcelain',.647,.715,.17,.224,.23,.176,.073,E(0,.10,-.08),5);
 B.limb('porcelain',[.563,.70,.19],[.525,.80,.21],.048,.055,.035);
 // Short chunky lower limbs and sneaker-like pads.
 for(const s of [-1,1]){
   B.sphere('dark',s*.232,.55,.012,.145,.134,.148,28);
   B.limb('porcelain',[s*.238,.535,0],[s*.260,.36,.034],.151,.145,.077);
   B.box('rubber',s*.260,.215,.115,.414,.156,.47,.060,E(0,s*.09,0),5);
   B.box('mint',s*.260,.296,.115,.421,.205,.494,.09,E(0,s*.09,0),5);
   B.box('porcelain',s*.260,.353,.146,.377,.166,.412,.070,E(0,s*.09,0),5);
   B.box('teal',s*.260,.278,.341,.31,.055,.050,.020,E(0,s*.09,0),4);
 }
 // A tiny backpack with softly rounded battery cover and vents, distinct rear detail.
 B.box('teal',0,1.023,-.314,.54,.61,.280,.105,E(),5);
 B.box('mint',0,1.035,-.428,.467,.53,.153,.068,E(),5);
 B.box('silver',0,1.047,-.511,.324,.300,.035,.015,E(),4);
 for(let j=0;j<4;j++)B.box('ink',0,.969+j*.054,-.531,.207,.018,.016,.007,E(),3);
 B.box('orange',0,.825,-.522,.124,.046,.023,.009,E(),3);
 for(const s of [-1,1])B.sphere('porcelain',s*.214,1.141,-.498,.025,.025,.018,14);
 // Head's lower rear seam and two subtle ceramic accent insets.
 B.sphere('teal',0,1.935,-.535,.279,.224,.045,32);
 B.sphere('mint',0,1.935,-.572,.241,.181,.025,30);
 for(let j=0;j<3;j++)B.box('ink',(j-1)*.065,1.920,-.600,.044,.019,.012,.005,E(),3);
 B.sphere('bronze',0,2.045,-.591,.032,.015,.010,16);
 B.finish();return root;
}
