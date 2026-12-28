import * as T from 'three';import {kit,terrain,loft,C,lerp,H,TAU,PI} from './sculpt.js';
export function createModel(){
 const root=new T.Group(),B=kit(root,{ring:[0xb990b0,.58],oral:[0xd5c2cd,.63],fine:[0xd8ccd4,.68],base:[0x4a7183,.7],stone:[0x8aa2aa,.5]});
 B.cyl('base',[0,.07,0],.79,.82,.14,[],64);B.cyl('stone',[0,.146,0],.74,.76,.017,[],64);
 // Two parametric layers of soft pearl jelly. Alpha is deliberately moderate for GLB portability.
 const p=[],idx=[],colors=[],N=96,R=37;
 function bell(radius,y0,amp,sgn,name,alpha){
  let P=[0,y0+amp,0],COL=[.81,.83,.89],I=[];
  for(let j=1;j<=R;j++)for(let i=0;i<N;i++){let a=TAU*i/N,t=j/R,r=radius*t*(1+.012*Math.sin(a*16)*t*t),x=r*Math.cos(a),z=r*Math.sin(a),y=y0+amp*Math.pow(1-t*t,.72)+.013*Math.cos(a*16)*t*t*t;P.push(x,y,z);let c=lerp(C(0xdbe1ea),C(0xa1a8c4),.3+.28*Math.sin(a*6)*t+.22*t);COL.push(c.r,c.g,c.b);}
  for(let i=0;i<N;i++)I.push(0,1+(i+1)%N,1+i);
  for(let j=1;j<R;j++)for(let i=0;i<N;i++){let a=1+(j-1)*N+i,b=1+(j-1)*N+(i+1)%N,c=1+j*N+(i+1)%N,d=1+j*N+i;I.push(a,b,c,a,c,d);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(COL,3));g.setIndex(I);g.computeVertexNormals();const m=new T.Mesh(g,new T.MeshStandardMaterial({name,vertexColors:true,transparent:true,opacity:alpha,depthWrite:false,side:T.DoubleSide,roughness:.48}));m.name=name;root.add(m);
 }
 bell(.86,1.67,.43,1,'Translucent moon jelly exumbrella',.61);bell(.82,1.66,.12,-1,'Inner soft translucent subumbrella',.43);
 for(let i=0;i<16;i++){let a=TAU*i/16;let pts=[];for(let j=0;j<=14;j++){let t=j/14,r=.78*t,aa=a+.08*Math.sin(t*5);pts.push([r*Math.cos(aa),1.68+.12*Math.sqrt(1-t*t),r*Math.sin(aa)]);}B.tube('fine',pts,.006,22);}
 for(let i=0;i<4;i++){let a=TAU*i/4;let pts=[];for(let j=0;j<=48;j++){let t=j/48,aa=(t*.83+.1)*TAU,x=.24+.135*Math.cos(aa),z=.115*Math.sin(aa);pts.push([x*Math.cos(a)-z*Math.sin(a),1.805,x*Math.sin(a)+z*Math.cos(a)]);}B.tube('ring',pts,.025,45);
 loft(root,'Ruffled translucent oral arm',[[.12*Math.cos(a),1.72,.12*Math.sin(a),.065,.069],[.17*Math.cos(a),1.45,.18*Math.sin(a),.070,.062],[.17*Math.cos(a+.4),1.16,.17*Math.sin(a+.4),.05,.055],[.18*Math.cos(a+.75),.98,.18*Math.sin(a+.75),.013,.012]],[1,0,0],()=>C(0xd1b1c6),{steps:43,sides:26,roughness:.66});}
 for(let i=0;i<96;i++){let a=TAU*i/96,len=.17+.19*H(i,8),pts=[];for(let j=0;j<=10;j++){let t=j/10,r=.84+.03*Math.sin(t*4+i)+.035*t;pts.push([r*Math.cos(a+.03*t),1.66-len*t,r*Math.sin(a+.03*t)]);}B.tube('fine',pts,.0038,12);}
 // Decorative clear support not disguised as biological anatomy.
 let post=new T.Mesh(new T.CylinderGeometry(.045,.066,.86,24),new T.MeshStandardMaterial({color:0x8cbdc6,transparent:true,opacity:.29,depthWrite:false,roughness:.36}));post.position.y=.59;post.name='Transparent display support';root.add(post);
 B.finish();return root;
}
