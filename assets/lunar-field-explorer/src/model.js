import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const PI=Math.PI,TAU=2*PI;
function materials(){
 const p={cream:[0xf0dfc2,.48,.055],sand:[0xd5ba91,.55,.05],indigo:[0x344962,.49,.08],navy:[0x23364e,.50,.13],sage:[0x789b91,.50,.10],rubber:[0x36444d,.81,.0],copper:[0xb47a49,.30,.58],metal:[0xb6bdbe,.33,.64],gold:[0xd9ad65,.22,.78],skin:[0xe9b28d,.64,.0],blush:[0xce8b79,.72,.0],hair:[0x49382f,.65,.0],eyes:[0x272d36,.19,.1],white:[0xfef5e6,.40,.0],smile:[0x825042,.73,0],soil:[0x8c91a7,.95,.0],stone:[0x656d85,.94,.0],moon:[0xb2afbe,.95,.0],tealGlass:[0x518f97,.18,.27],seam:[0xa99575,.63,.0]};
 const M=Object.fromEntries(Object.entries(p).map(([k,[color,roughness,metalness]])=>[k,new T.MeshStandardMaterial({name:k,color,roughness,metalness})]));
 M.sample=new T.MeshStandardMaterial({name:'Original turquoise mineral specimen',color:0x83d2cb,emissive:0x1e746b,emissiveIntensity:.26,roughness:.20,metalness:.10});return M;
}
function build(root,M){
 const bins={};
 function add(g,k,pos=[0,0,0],rot=new T.Quaternion(),scale=[1,1,1]){
  let b=bins[k]??={p:[],n:[],i:[]},o=b.p.length/3,P=g.attributes.position,N=g.attributes.normal,m=new T.Matrix4().compose(new T.Vector3(...pos),rot,new T.Vector3(...scale)),nm=new T.Matrix3().getNormalMatrix(m),v=new T.Vector3();
  for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(m);b.p.push(v.x,v.y,v.z);v.fromBufferAttribute(N,i).applyNormalMatrix(nm);b.n.push(v.x,v.y,v.z);}
  if(g.index)for(let i of g.index.array)b.i.push(o+i);else for(let i=0;i<P.count;i++)b.i.push(o+i);g.dispose();
 }
 const E=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z));
 const sphere=(k,x,y,z,rx,ry,rz,seg=30,rot=E())=>add(new T.SphereGeometry(1,seg,Math.ceil(seg*.65)),k,[x,y,z],rot,[rx,ry,rz]);
 const box=(k,x,y,z,w,h,d,r=.075,rot=E(),seg=4)=>add(new RoundedBoxGeometry(w,h,d,seg,Math.min(r,Math.min(w,h,d)*.46)),k,[x,y,z],rot);
 const cyl=(k,x,y,z,rt,rb,h,rot=E(),seg=32)=>add(new T.CylinderGeometry(rt,rb,h,seg),k,[x,y,z],rot);
 const torus=(k,x,y,z,r,t,rot=E(),seg=44)=>add(new T.TorusGeometry(r,t,10,seg),k,[x,y,z],rot);
 function limb(k,A,B,r,rz=r,fat=.025){const p=new T.Vector3(...A),q=new T.Vector3(...B),v=q.clone().sub(p),l=v.length();sphere(k,...p.addScaledVector(v,.5).toArray(),r,l*.5+fat,rz,28,new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));}
 function tube(k,pts,r=.018,seg=24){add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),seg,r,8,false),k);}
 function mesh(k,g,x,y,z,rx,ry,rz,rot=E()){add(g,k,[x,y,z],rot,[rx,ry,rz]);}
 function finish(){for(const[k,b]of Object.entries(bins)){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));g.setIndex(b.i);g.computeBoundingSphere();const m=new T.Mesh(g,M[k]);m.name='Aster lunar field explorer / '+k;root.add(m);}}
 return{add,E,sphere,box,cyl,torus,limb,tube,mesh,finish};
}
export function createModel(){
 const root=new T.Group();root.name='Aster — original chibi lunar field explorer';const M=materials(),B=build(root,M),E=B.E;
 // A lunar landscape micro-diorama, not a real mission site.
 B.cyl('navy',0,.039,0,1.00,1.025,.078,E(),72);B.cyl('soil',0,.111,0,.986,1.0,.119,E(),72);B.cyl('moon',0,.173,0,.957,.967,.038,E(),72);
 const rocks=[[-.76,-.35,.12],[.69,.30,.12],[-.52,.62,.082],[.52,-.52,.108],[.81,-.10,.08],[-.78,.23,.07]];
 for(let i=0;i<rocks.length;i++){let [x,z,r]=rocks[i];B.mesh(i%2?'stone':'soil',new T.IcosahedronGeometry(1,1),x,.193+r*.25,z,r,r*.53,r*.77,E(i*.17,i*.72,.23));}
 // Sculpted raised crater ring and a shaded shallow basin on the display plinth.
 B.torus('soil',.67,.195,-.32,.153,.032,E(PI/2,0,0),32);B.cyl('stone',.67,.192,-.32,.117,.117,.010,E(),30);
 // Chibi silhouette: compact wide-soled boots, subtly staggered stance.
 for(const s of [-1,1]){
  const x=s*.242,z=s>0?.14:.02;
  B.box('rubber',x,.249,z,.446,.146,.55,.058,E(0,s*.10,0),5);
  B.box('navy',x,.339,z,.452,.240,.519,.11,E(0,s*.10,0),5);
  B.box('cream',x,.370,z+.14,.376,.180,.326,.078,E(0,s*.10,0),5);
  B.box('sage',x,.418,z-.05,.392,.116,.39,.048,E(0,s*.10,0));
  B.box('copper',x,.343,z+.309,.29,.055,.028,.012,E(0,s*.10,0),3);
  for(let j=-1;j<=1;j++)B.box('rubber',x+j*.085,.235,z+.272,.041,.032,.025,.010,E(),3);
  B.limb('indigo',[s*.22,.62,z-.02],[x,.43,z],.192,.167,.07);
  B.sphere('sand',x,.565,z+.147,.127,.125,.052,28);
  B.box('sage',x,.566,z+.179,.172,.149,.041,.018,E(),4);
 }
 // The expedition suit is deep indigo with vanilla armor and weathered copper accents.
 B.sphere('indigo',0,.957,-.014,.442,.507,.345,42);
 B.sphere('cream',0,1.095,.025,.397,.355,.332,38);
 B.box('navy',0,.965,.297,.515,.514,.180,.15,E(),5);
 B.box('sage',0,.965,.378,.442,.443,.055,.025,E(),5);
 B.box('copper',0,1.064,.411,.333,.124,.021,.009,E(),4);
 // Original geometric field badge: small ring, dot and sky-blue readout; no agency or franchise marks.
 B.torus('metal',-.110,1.066,.429,.033,.007);
 B.sphere('sample',-.110,1.066,.436,.014,.015,.008,16);
 for(let i=0;i<3;i++)B.box('navy',.014+i*.062,1.066,.435,.041,.029,.009,.003,E(),3);
 for(let j=0;j<3;j++)B.box('navy',0,.884+j*.045,.413,(j===1?.225:.165),.017,.016,.006,E(),3);
 B.box('sand',0,.736,.207,.492,.079,.171,.032,E(),5);
 B.box('copper',0,.745,.303,.137,.083,.031,.013,E(),4);
 B.cyl('navy',0,1.414,0,.235,.279,.131,E(),48);B.torus('copper',0,1.475,0,.216,.018,E(PI/2,0,0));B.torus('cream',0,1.44,0,.24,.018,E(PI/2,0,0));
 // Helmet: an actual open-front spherical ceramic shell, raised gold sun visor.
 const cy=1.966,cz=-.025,r=.675,theta=.83,faceZ=cz+r*Math.cos(theta),ring=r*Math.sin(theta);
 B.add(new T.SphereGeometry(r,52,36,0,TAU,theta,PI-theta),'cream',[0,cy,cz],E(PI/2,0,0));
 B.add(new T.SphereGeometry(r+.012,48,28,0,TAU,theta+.78,.267),'navy',[0,cy,cz],E(PI/2,0,0));
 B.torus('navy',0,cy,faceZ-.005,ring,.064,E(),64);B.torus('copper',0,cy,faceZ+.025,ring-.012,.030,E(),64);
 B.torus('cream',0,cy,faceZ+.041,ring-.058,.016,E(),60);
 B.torus('navy',0,cy,faceZ-.058,ring-.073,.041,E(),60);
 // Raised bronze visor is a spherical cap tilted above the face, distinct from opaque full-face visors.
 const hingeTilt=.54,capR=.695,capTheta=.67;
 B.add(new T.SphereGeometry(capR,44,28,0,TAU,0,capTheta),'gold',[0,cy,cz],E(hingeTilt,0,0));
 const capCenter=[0,cy+capR*Math.cos(capTheta)*Math.cos(hingeTilt),cz+capR*Math.cos(capTheta)*Math.sin(hingeTilt)];
 B.torus('copper',...capCenter,capR*Math.sin(capTheta),.026,E(hingeTilt+PI/2,0,0),54);
 // Rounded original face, two luminous friendly eye highlights and sculpted little features.
 B.sphere('skin',0,cy-.015,.315,.385,.405,.345,52);
 // Stylized chestnut hair under the open helmet, tiny curved forelock.
 B.add(new T.SphereGeometry(.371,38,17,0,TAU,0,PI*.30),'hair',[0,cy+.065,.304],E(),[1.03,.91,.87]);
 B.sphere('hair',-.078,cy+.274,.577,.155,.083,.047,28,E(0,0,-.32));
 B.sphere('hair',.062,cy+.274,.592,.112,.067,.040,25,E(0,0,.30));
 for(const s of [-1,1]){
  B.sphere('eyes',s*.137,cy+.021,.647,.058,.076,.031,30);
  B.sphere('white',s*.137-.016,cy+.052,.674,.020,.023,.010,20);
  B.sphere('white',s*.137+.015,cy+.004,.677,.008,.009,.004,16);
  B.tube('hair',[[s*.196,cy+.148,.604],[s*.144,cy+.163,.625],[s*.100,cy+.150,.635]],.010,14);
  B.sphere('blush',s*.210,cy-.083,.620,.055,.026,.023,24,E(0,s*.26,0));
  // Sculptural helmet hinge / side plate.
  B.cyl('navy',s*.620,cy-.014,cz,.181,.191,.123,E(0,0,PI/2),36);
  B.cyl('cream',s*.687,cy-.014,cz,.154,.160,.043,E(0,0,PI/2),34);
  B.torus('copper',s*.711,cy-.014,cz,.103,.019,E(0,PI/2,0),40);
  B.cyl('sage',s*.713,cy-.014,cz,.069,.069,.015,E(0,0,PI/2),28);
 }
 B.sphere('skin',0,cy-.054,.659,.052,.050,.032,28);
 B.tube('smile',[[-.073,cy-.145,.644],[-.039,cy-.176,.644],[0,cy-.186,.645],[.039,cy-.176,.644],[.073,cy-.145,.644]],.014,23);
 // Carry pose: left arm offers a benign mineral-sample pod, right mitten rests by the hip.
 B.sphere('navy',-.378,1.207,.015,.159,.164,.151,30);
 B.limb('cream',[-.397,1.227,.03],[-.590,1.057,.115],.142,.139,.081);
 B.sphere('copper',-.609,1.04,.132,.103,.103,.104,24);
 B.limb('sage',[-.608,1.04,.132],[-.568,1.07,.347],.128,.125,.076);
 B.box('cream',-.551,1.072,.423,.236,.176,.212,.079,E(.08,.04,-.12),5);
 B.limb('cream',[-.460,1.066,.425],[-.420,1.144,.448],.048,.054,.02);
 // Capsule is a compact round collection specimen with translucent-looking mineral and satiny metal frame.
 B.cyl('metal',-.574,1.176,.435,.111,.115,.049,E(),32);
 B.sphere('tealGlass',-.574,1.281,.435,.117,.120,.117,36);
 B.torus('copper',-.574,1.282,.435,.106,.013,E(PI/2,0,0),36);
 B.mesh('sample',new T.IcosahedronGeometry(1,1),-.574,1.286,.502,.068,.083,.051,E(.3,.4,.2));
 B.cyl('cream',-.574,1.395,.435,.063,.088,.032,E(),30);
 B.sphere('navy',.383,1.208,.011,.166,.164,.153,30);
 B.limb('cream',[.401,1.222,.022],[.571,1.037,.041],.139,.133,.077);
 B.sphere('sand',.590,1.015,.050,.107,.106,.102,24);
 B.limb('sage',[.587,1.013,.070],[.552,.854,.184],.126,.119,.07);
 B.box('cream',.536,.793,.204,.224,.217,.192,.079,E(.12,-.09,.13),5);
 B.limb('cream',[.451,.779,.220],[.421,.853,.242],.051,.052,.023);
 // Back instrument pack, open molded vents and twin round sample canisters.
 B.box('navy',0,1.068,-.343,.578,.682,.300,.110,E(),6);
 B.box('cream',0,1.073,-.472,.507,.607,.186,.084,E(),5);
 B.box('indigo',0,1.118,-.575,.356,.337,.044,.018,E(),4);
 for(let i=0;i<5;i++)B.box('sand',0,1.005+i*.053,-.599,.271,.019,.013,.004,E(),3);
 B.box('copper',0,.817,-.574,.224,.084,.043,.016,E(),4);
 for(const s of [-1,1]){
  B.cyl('sage',s*.300,1.067,-.426,.075,.078,.422,E(),28);
  B.sphere('cream',s*.300,1.286,-.426,.077,.068,.077,24);
  B.sphere('navy',s*.300,.851,-.426,.077,.049,.077,24);
  B.torus('copper',s*.300,1.192,-.426,.072,.012,E(PI/2,0,0),28);
 }
 B.tube('rubber',[[.276,1.185,-.478],[.396,1.151,-.250],[.426,1.013,.027],[.354,.971,.284]],.032,30);
 B.finish();return root;
}
