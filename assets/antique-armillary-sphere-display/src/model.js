import * as T from 'three';import {kit,C,lerp,H,TAU,PI} from './sculpt.js';
export function createModel(){
 const root=new T.Group(),B=kit(root,{wood:[0x5b432f,.61],brass:[0xb59255,.31,.78],aged:[0x8b754c,.44,.72],edge:[0xd7b879,.32,.78],dark:[0x665d42,.45,.74],ocean:[0x526c72,.56],land:[0xb8a983,.70],ivory:[0xcac1a8,.65],ink:[0x776b51,.83]});
 const lathe=(k,p,pos)=>B.add(new T.LatheGeometry(p.map(x=>new T.Vector2(...x)),64),k,pos);
 lathe('wood',[[.015,0],[.70,0],[.75,.08],[.74,.17],[.65,.25],[.45,.26],[.015,.26]],[0,0,0]);B.tor('brass',[0,.235,0],.58,.031,[PI/2,0,0],56);lathe('aged',[[.015,0],[.27,0],[.33,.08],[.25,.16],[.17,.21],[.13,.49],[.24,.56],[.25,.62],[.015,.62]],[0,.25,0]);B.tor('edge',[0,.39,0],.26,.022,[PI/2,0,0],44);
 const c=new T.Vector3(0,1.80,0),rad=1.05;
 // Thick circular band profiles with crisp raised brass edges and etched divisions.
 function band(radius,width,thick,rot,k,steps=100,seg=72,ticks=false){
  let q=new T.Quaternion().setFromEuler(new T.Euler(...rot));
  const P=[],I=[];const r0=radius-thick/2,r1=radius+thick/2;
  for(let i=0;i<seg;i++){let a=TAU*i/seg;for(let [r,z] of [[r0,-width/2],[r1,-width/2],[r1,width/2],[r0,width/2]])P.push(r*Math.cos(a),r*Math.sin(a),z);}
  for(let i=0;i<seg;i++)for(let j=0;j<4;j++){let a=i*4+j,b=i*4+(j+1)%4,d=((i+1)%seg)*4+j,e=((i+1)%seg)*4+(j+1)%4;I.push(a,b,e,a,e,d);}
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();B.add(g,k,c.toArray(),q);for(let s of [-1,1]){let p=new T.Vector3(0,0,s*width/2).applyQuaternion(q).add(c);B.tor('edge',p.toArray(),radius,.0065,rot,seg);}
  if(ticks)for(let i=0;i<steps;i++){let a=TAU*i/steps,r=r1+.004,p=new T.Vector3(r*Math.cos(a),r*Math.sin(a),0).applyQuaternion(q).add(c),local=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),a).premultiply(q);B.add(new T.BoxGeometry(.010,i%5===0?.036:.022,width*.57),'dark',p.toArray(),local);}
 }
 band(1.05,.104,.035,[0,0,0],'brass',120,112,true);
 band(.965,.085,.025,[PI/2,0,0],'aged',120,100,true);
 band(.88,.081,.026,[PI/2,.40,.37],'brass',96,100,true);
 band(.80,.064,.021,[.10,.90,0],'brass',72,96,false);
 band(.73,.055,.020,[.65,-.40,.3],'aged',60,96,false);
 // Globe-like sphere with longitude/latitude markings. Abstract continents, not calibrated maps.
 B.sph('ocean',c.toArray(),[.39,.39,.39],[],44);
 for(let lat of [-60,-30,0,30,60]){let a=lat*PI/180;B.tor('edge',[0,c.y+.391*Math.sin(a),0],.391*Math.cos(a),.0038,[PI/2,0,0],64);}
 for(let i=0;i<8;i++)B.tor('aged',c.toArray(),.392,.004,[0,i*PI/8,0],72);
 for(let i=0;i<13;i++){let a=TAU*H(i,4),b=(H(i,7)-.5)*1.7,r=.399;let p=[r*Math.cos(b)*Math.cos(a),c.y+r*Math.sin(b),r*Math.cos(b)*Math.sin(a)];B.sph('land',p,[.042,.027,.033],[0,a,b],17);}
 B.beam('dark',[0,.87,0],[0,2.87,0],.023,.023,20);B.sph('edge',[0,2.87,0],[.064,.064,.064],[],28);B.sph('edge',[0,.87,0],[.058,.058,.058],[],28);
 // Inclined yoke attaches outer ring to turned pedestal.
 for(let s of [-1,1]){B.tube('aged',[[0,.80,0],[s*.25,.85,0],[s*.47,1.01,0],[s*.58,1.20,0]],.031,36);B.sph('brass',[s*.57,1.2,0],[.047,.047,.046],[],23);}
 B.finish();return root;
}
