import * as T from 'three';
import {surface,E,L,loft,kit,terrain,eye,C,lerp,clamp,smooth,grain,voronoi,H,TAU,PI} from './sculpt.js';
export function createModel(){
 const root=new T.Group(),B=kit(root,{iris:[0x665544,.25],pupil:[0x151c18,.19],shine:[0xceded3,.28],mouth:[0x626049,.75],stone:[0x7b9288,.94],coral:[0xa77b5e,.88],grass:[0x466e4a,.98,0,true]});
 terrain(root,B,1.48,1.02,(x,z)=>lerp(C(0xb2b4a2),C(0x789a90),.22+.13*Math.sin(x*17+z*9)),{height:.14});
 // Sculpted neutral reef stone as a natural visual support.
 B.ball('stone',[-.21,.39,-.10],[.71,.29,.44],[.2,.4,.08],2); B.ball('stone',[.20,.28,.12],[.63,.18,.37],[.09,.4,.05],2);
 surface(root,'Pale plastron and lower body',[E([0,.79,0],[1.03,.218,.70])],{step:.034,blend:.07,bounds:[[-1.08,.54,-.75],[1.08,1.03,.75]],roughness:.74},(x,y,z)=>C(0xb5ae80).multiplyScalar(1+.07*grain(x,y,z)));
 // Five midline and four lateral scute seeds on each side, clear marginal band.
 const S=[];for(let x of [-.72,-.35,0,.35,.71])S.push([x,0]);for(let s of [-1,1])for(let x of [-.57,-.19,.20,.59])S.push([x,s*.43]);
 function scutes(x,z,r){
  let d1=100,d2=100,idx=0;for(let i=0;i<S.length;i++){let [a,b]=S[i],d=(x-a)**2+(z-b)**2;if(d<d1){d2=d1;d1=d;idx=i}else if(d<d2)d2=d;}
  let edge=Math.sqrt(d2)-Math.sqrt(d1),line=1-smooth(.014,.044,edge+.012*grain(x*2,r,z*2));if(r>.85)line=Math.max(line*(1-smooth(.88,.96,r)),1-smooth(.014,.041,Math.abs(Math.sin(Math.atan2(z,x)*16))*.13),1-smooth(.012,.04,Math.abs(r-.87)));return [line,idx,d1];
 }
 let P=[0,1.312,0],COL=[],IX=[],R=53,N=108;
 function shellCol(x,z,r){let [seam,idx,d]=scutes(x,z,r),tone=H(idx,18),c=lerp(C(0x3c4934),C(0x78653b),.39+tone*.35+.15*Math.cos(d*19));c.lerp(C(0x31372a),seam*.89);if(r>.88)c.lerp(C(0x79764c),.34*(1-seam));return c.multiplyScalar(1+.105*grain(x*2,.74,z*2));}
 let c0=shellCol(0,0,0);COL.push(c0.r,c0.g,c0.b);
 for(let j=1;j<=R;j++)for(let i=0;i<N;i++){
  let r=j/R,a=TAU*i/N,x=1.05*r*Math.cos(a),z=.70*r*Math.sin(a)*(1-.095*Math.max(-Math.cos(a),0)),[seam]=scutes(x/1.05,z/.70,r),y=.86+.45*Math.pow(Math.max(0,1-r*r),.68)-.017*seam;P.push(x,y,z);let c=shellCol(x/1.05,z/.70,r);COL.push(c.r,c.g,c.b);
 }
 for(let i=0;i<N;i++)IX.push(0,1+(i+1)%N,1+i);for(let j=1;j<R;j++)for(let i=0;i<N;i++){let a=1+(j-1)*N+i,b=1+(j-1)*N+(i+1)%N,c=1+j*N+(i+1)%N,d=1+j*N+i;IX.push(a,b,c,a,c,d);}
 const shell=new T.BufferGeometry();shell.setAttribute('position',new T.Float32BufferAttribute(P,3));shell.setAttribute('color',new T.Float32BufferAttribute(COL,3));shell.setIndex(IX);shell.computeVertexNormals();shell.computeBoundingSphere();root.add(new T.Mesh(shell,new T.MeshStandardMaterial({name:'Original brown olive shell scutes',vertexColors:true,roughness:.59})));
 function skin(x,y,z,t,a){const [d,v]=voronoi(x*2,y*2,z*2,8,9),edge=1-smooth(.034,.087,d),base=lerp(C(0x697e50),C(0x334f42),.48+v*.35);return base.lerp(C(0xa89e77),edge*.40).multiplyScalar(1+.055*grain(x,y,z));}
 surface(root,'Small rounded neck and beaked head',[E([.96,.84,0],[.31,.157,.18]),E([1.25,.88,0],[.23,.189,.183]),E([1.43,.854,0],[.125,.118,.126])],{step:.018,blend:.042,bounds:[[.59,.62,-.26],[1.59,1.10,.26]],roughness:.77},skin);
 for(let s of [-1,1]){
  loft(root,'Long front swimming flipper',[[.62,.81,s*.51,.208,.071],[.48,.76,s*.81,.235,.060],[.26,.69,s*1.09,.208,.043],[-.03,.64,s*1.30,.115,.026],[-.20,.67,s*1.39,.012,.009]],[1,0,0],skin,{steps:55,sides:35,roughness:.72});
  loft(root,'Short hind flipper',[[-.72,.79,s*.39,.159,.067],[-.93,.73,s*.60,.143,.045],[-1.08,.71,s*.78,.094,.035],[-1.19,.73,s*.85,.013,.008]],[1,0,0],skin,{steps:38,sides:28,roughness:.77});
  eye(B,[1.313,.946,s*.155],[.17,.07,s],.035,'iris','pupil','shine',[1,.76,.62]);B.tube('mouth',[[1.26,.831,s*.185],[1.40,.813,s*.133],[1.52,.826,s*.066]],.006,24);
 }
 loft(root,'Small tapering turtle tail',[[-.94,.76,0,.070,.075],[-1.14,.72,0,.049,.043],[-1.26,.72,0,.006,.007]],[0,1,0],skin,{steps:20,sides:18});
 for(let j=0;j<6;j++){let x=-1.16+j*.10,z=-.79+j*.04,p=[x,.16,z],q=[x-.05,.37+H(j,3)*.20,z+.04];B.leaf('grass',p,q,.036,.04);}
 for(let j=0;j<4;j++){let x=.88+j*.12,z=-.65,p=[x,.17,z],q=[x-.02,.39+H(j,5)*.15,z-.01];B.beam('coral',p,q,.028,.017,10);B.beam('coral',[x,.26,z],[x-.13,q[1]-.06,z+.09],.020,.012,9);}
 B.finish();return root;
}
