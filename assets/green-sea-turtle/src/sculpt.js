import * as T from 'three';
export const PI=Math.PI,TAU=2*PI,clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t)},C=x=>new T.Color(x),lerp=(a,b,t)=>a.clone().lerp(b,t);
export const H=(a,b,c=0)=>{let n=(Math.imul(a|0,374761393)^Math.imul(b|0,668265263)^Math.imul(c|0,1446648777));n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296;};
export const grain=(x,y,z)=>Math.sin(x*35.2+y*14.1+z*21.7)*Math.sin(y*29.3-z*18.7+x*3.9)*.5+.25*Math.sin(x*73.7-z*57.1)+.25*Math.sin(y*64.1+z*24.2);
const V=p=>new T.Vector3(...p),Q=(a=0,b=0,c=0)=>new T.Quaternion().setFromEuler(new T.Euler(a,b,c));
export function E(c,r,angles=[0,0,0]){let q=Q(...angles).invert(),m=new T.Matrix4().makeRotationFromQuaternion(q).elements;return {kind:0,c,r,inv:r.map(v=>1/v),m:[m[0],m[4],m[8],m[1],m[5],m[9],m[2],m[6],m[10]],limit:Math.max(...r),min:Math.min(...r)};}
export function L(a,b,r0,r1=r0){let d=b.map((v,i)=>v-a[i]),len2=d.reduce((s,v)=>s+v*v,0);return{kind:1,a,b,d,len2,r0,r1,c:a.map((v,i)=>(v+b[i])*.5),limit:Math.sqrt(len2)*.5+Math.max(r0,r1)};}
export function EL(a,b,rw,rd,extra=0){let A=V(a),B=V(b),v=B.clone().sub(A),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(1,0,0),v.clone().normalize()).invert(),m=new T.Matrix4().makeRotationFromQuaternion(q).elements,r=[v.length()/2+extra,rw,rd];return {kind:0,c:A.add(B).multiplyScalar(.5).toArray(),r,inv:r.map(v=>1/v),m:[m[0],m[4],m[8],m[1],m[5],m[9],m[2],m[6],m[10]],limit:Math.max(...r),min:Math.min(...r)};}
function dshape(s,x,y,z){
 if(s.kind===1){const vx=x-s.a[0],vy=y-s.a[1],vz=z-s.a[2],d=s.d,t=clamp((vx*d[0]+vy*d[1]+vz*d[2])/s.len2);return Math.sqrt((vx-d[0]*t)**2+(vy-d[1]*t)**2+(vz-d[2]*t)**2)-mix(s.r0,s.r1,t);}
 let a=x-s.c[0],b=y-s.c[1],c=z-s.c[2],m=s.m,R=s.inv,ux=(m[0]*a+m[1]*b+m[2]*c)*R[0],uy=(m[3]*a+m[4]*b+m[5]*c)*R[1],uz=(m[6]*a+m[7]*b+m[8]*c)*R[2],k=Math.hypot(ux,uy,uz),k2=Math.hypot(ux*R[0],uy*R[1],uz*R[2]);return k2>1e-9?k*(k-1)/k2:-s.min;
}
export function surface(root,name,shapes,opts,color){
 const step=opts.step??.048,K=opts.blend??.10,fur=opts.fur??0,sub=opts.subtract??[];
 function f(x,y,z){
  let d=1e6;for(const s of shapes){let dx=x-s.c[0],dy=y-s.c[1],dz=z-s.c[2];if(d>0||d>-K){let lower=Math.sqrt(dx*dx+dy*dy+dz*dz)-s.limit;if(lower>d+K)continue;}let v=dshape(s,x,y,z),h=Math.max(K-Math.abs(v-d),0)/K;d=Math.min(d,v)-h*h*K*.25;}
  for(const s of sub){let v=-dshape(s,x,y,z);d=Math.max(d,v);}
  if(fur&&Math.abs(d)<step*3)d+=fur*grain(x,y,z);
  return Math.abs(d)<1e-10?1e-10:d;
 }
 let lo=opts.bounds?.[0]??shapes.reduce((m,s)=>m.map((v,i)=>Math.min(v,s.c[i]-s.limit-step*2)),[Infinity,Infinity,Infinity]);
 let hi=opts.bounds?.[1]??shapes.reduce((m,s)=>m.map((v,i)=>Math.max(v,s.c[i]+s.limit+step*2)),[-Infinity,-Infinity,-Infinity]);
 const n=hi.map((v,i)=>Math.ceil((v-lo[i])/step)+1),sx=n[0],sy=n[1],sz=n[2],xy=sx*sy,total=xy*sz;
 if(total>2200000)throw Error('Sculpture grid exceeds local quality budget '+total);
 const val=new Float32Array(total);for(let z=0;z<sz;z++)for(let y=0;y<sy;y++)for(let x=0;x<sx;x++)val[x+y*sx+z*xy]=f(lo[0]+step*x,lo[1]+step*y,lo[2]+step*z);
 const P=[],N=[],COL=[],I=[],cache=new Map(),epsilon=step*.34;
 function xyz(ix){const z=Math.floor(ix/xy),j=ix-z*xy,y=Math.floor(j/sx),x=j-y*sx;return [lo[0]+x*step,lo[1]+y*step,lo[2]+z*step];}
 function crossVertex(a,b){
  const low=Math.min(a,b),high=Math.max(a,b),key=low*total+high;if(cache.has(key))return cache.get(key);
  let u=xyz(a),v=xyz(b),t=clamp(val[a]/(val[a]-val[b])),x=mix(u[0],v[0],t),y=mix(u[1],v[1],t),z=mix(u[2],v[2],t);
  let nx=f(x+epsilon,y,z)-f(x-epsilon,y,z),ny=f(x,y+epsilon,z)-f(x,y-epsilon,z),nz=f(x,y,z+epsilon)-f(x,y,z-epsilon),l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
  let c=color(x,y,z,nx,ny,nz);if(typeof c==='number')c=C(c);else if(Array.isArray(c))c=new T.Color(...c);
  const ix=P.length/3;P.push(x,y,z);N.push(nx,ny,nz);COL.push(clamp(c.r),clamp(c.g),clamp(c.b));cache.set(key,ix);return ix;
 }
 const tets=[[0,1,3,7],[0,3,2,7],[0,2,6,7],[0,6,4,7],[0,4,5,7],[0,5,1,7]],edges=[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]];
 function tri(a,b,c){
  if(a===b||b===c||c===a)return;let A=a*3,B=b*3,C=c*3,dx=P[B]-P[A],dy=P[B+1]-P[A+1],dz=P[B+2]-P[A+2],ex=P[C]-P[A],ey=P[C+1]-P[A+1],ez=P[C+2]-P[A+2],nx=dy*ez-dz*ey,ny=dz*ex-dx*ez,nz=dx*ey-dy*ex;if(Math.hypot(nx,ny,nz)<1e-10)return;let dot=nx*(N[A]+N[B]+N[C])+ny*(N[A+1]+N[B+1]+N[C+1])+nz*(N[A+2]+N[B+2]+N[C+2]);if(dot<0)I.push(a,c,b);else I.push(a,b,c);
 }
 for(let z=0;z<sz-1;z++)for(let y=0;y<sy-1;y++)for(let x=0;x<sx-1;x++){
  let a=x+y*sx+z*xy,ids=[a,a+1,a+sx,a+sx+1,a+xy,a+xy+1,a+xy+sx,a+xy+sx+1],mask=0;
  for(let k=0;k<8;k++)if(val[ids[k]]<0)mask|=1<<k;if(mask===0||mask===255)continue;
  for(let tet of tets){let as=tet.map(i=>ids[i]),v=[];for(let [i,j] of edges)if((val[as[i]]<0)!==(val[as[j]]<0))v.push(crossVertex(as[i],as[j]));if(v.length===3)tri(...v);else if(v.length===4){
   let cx=0,cy=0,cz=0,nx=0,ny=0,nz=0;for(let k of v){let a=k*3;cx+=P[a]*.25;cy+=P[a+1]*.25;cz+=P[a+2]*.25;nx+=N[a];ny+=N[a+1];nz+=N[a+2];}
   let l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
   let u=new T.Vector3(P[v[0]*3]-cx,P[v[0]*3+1]-cy,P[v[0]*3+2]-cz).normalize(),w=new T.Vector3(nx,ny,nz).cross(u).normalize();
   v.sort((i,j)=>{let d=(k)=>{let a=k*3,xx=P[a]-cx,yy=P[a+1]-cy,zz=P[a+2]-cz;return Math.atan2(xx*w.x+yy*w.y+zz*w.z,xx*u.x+yy*u.y+zz*u.z)};return d(i)-d(j)});tri(v[0],v[1],v[2]);tri(v[0],v[2],v[3]);
  }}
 }
 // Remove vertices that occur only in a rejected degenerate triangle, not surface geometry.
 let used=new Int32Array(P.length/3);used.fill(-1);let pp=[],nn=[],cc=[],ii=[];for(let i of I){if(used[i]<0){used[i]=pp.length/3;pp.push(...P.slice(i*3,i*3+3));nn.push(...N.slice(i*3,i*3+3));cc.push(...COL.slice(i*3,i*3+3));}ii.push(used[i]);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pp,3));g.setAttribute('normal',new T.Float32BufferAttribute(nn,3));g.setAttribute('color',new T.Float32BufferAttribute(cc,3));g.setIndex(ii);g.computeBoundingSphere();
 const m=new T.Mesh(g,new T.MeshStandardMaterial({name:name+' / original spatial pigments',vertexColors:true,color:0xffffff,roughness:opts.roughness??.82,metalness:opts.metalness??0}));m.name=name;root.add(m);return m;
}
export function loft(root,name,controls,guide,color,opts={}){
 // continuous cross-section sweep, matched elliptical rings and closure caps
 const curve=new T.CatmullRomCurve3(controls.map(p=>new T.Vector3(p[0],p[1],p[2])),false,'centripetal'),Nu=opts.steps??70,Nv=opts.sides??42,P=[],N=[],I=[],COL=[],centers=[];
 const G=V(guide);
 for(let i=0;i<=Nu;i++){
  let t=i/Nu,u=t*(controls.length-1),k=Math.min(controls.length-2,Math.floor(u)),a=u-k,center=curve.getPoint(t),dir=curve.getTangent(t).normalize(),U=G.clone().addScaledVector(dir,-G.dot(dir));if(U.lengthSq()<1e-7)U=new T.Vector3(0,0,1).addScaledVector(dir,-dir.z);U.normalize();const Vv=dir.clone().cross(U).normalize();
  let r0=Math.max(.002,mix(controls[k][3],controls[k+1][3],a)),r1=Math.max(.002,mix(controls[k][4],controls[k+1][4],a));
  centers.push(center.toArray());
  for(let j=0;j<Nv;j++){let ang=TAU*j/Nv,p=center.clone().addScaledVector(U,Math.cos(ang)*r0).addScaledVector(Vv,Math.sin(ang)*r1);P.push(p.x,p.y,p.z);const c0=color(p.x,p.y,p.z,t,ang),c=typeof c0==='number'?C(c0):c0;COL.push(c.r,c.g,c.b);}
 }
 for(let i=0;i<Nu;i++)for(let j=0;j<Nv;j++){let a=i*Nv+j,b=i*Nv+(j+1)%Nv,c=(i+1)*Nv+(j+1)%Nv,d=(i+1)*Nv+j;I.push(a,b,c,a,c,d);}
 for(let i of [0,Nu]){const a=P.length/3,p=centers[i],c=color(...p,i/Nu,0),cc=typeof c==='number'?C(c):c;P.push(...p);COL.push(cc.r,cc.g,cc.b);for(let j=0;j<Nv;j++){let k=i*Nv+j,l=i*Nv+(j+1)%Nv;if(i===0)I.push(a,l,k);else I.push(a,k,l);}}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(COL,3));g.setIndex(I);g.computeVertexNormals();g.computeBoundingSphere();
 const m=new T.Mesh(g,new T.MeshStandardMaterial({name:name,vertexColors:true,roughness:opts.roughness??.58,metalness:opts.metalness??0}));m.name=name;root.add(m);return m;
}
export function kit(root,defs={}){
 const mats={};
 for(const[k,a] of Object.entries(defs)){mats[k]=new T.MeshStandardMaterial({name:k,color:a[0],roughness:a[1]??.65,metalness:a[2]??0,side:a[3]?T.DoubleSide:T.FrontSide});}
 const bins={};
 function add(g,k,pos=[0,0,0],q=Q(),scale=[1,1,1]){
  let b=bins[k]??={p:[],n:[],i:[]},o=b.p.length/3,P=g.attributes.position,N=g.attributes.normal,m=new T.Matrix4().compose(V(pos),q,V(scale)),nm=new T.Matrix3().getNormalMatrix(m),v=new T.Vector3();
  for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(m);b.p.push(v.x,v.y,v.z);v.fromBufferAttribute(N,i).applyNormalMatrix(nm);b.n.push(v.x,v.y,v.z);}
  if(g.index)for(let i of g.index.array)b.i.push(o+i);else for(let i=0;i<P.count;i++)b.i.push(o+i);g.dispose();
 }
 const sph=(k,pos,r,ang=[0,0,0],seg=24)=>add(new T.SphereGeometry(1,seg,Math.max(10,Math.floor(seg*.7))),k,pos,Q(...ang),r);
 const box=(k,pos,size,ang=[0,0,0])=>add(new T.BoxGeometry(...size),k,pos,Q(...ang));
 const cyl=(k,pos,r0,r1,height,ang=[0,0,0],seg=24)=>add(new T.CylinderGeometry(r0,r1,height,seg),k,pos,Q(...ang));
 const tor=(k,pos,r,t,ang=[0,0,0],seg=32)=>add(new T.TorusGeometry(r,t,8,seg),k,pos,Q(...ang));
 const ball=(k,pos,r,ang=[0,0,0],detail=1)=>add(new T.IcosahedronGeometry(1,detail),k,pos,Q(...ang),r);
 function beam(k,p1,p2,r0,r1=r0,seg=12){
  const a=V(p1),b=V(p2),v=b.clone().sub(a),l=v.length();if(l<1e-7)return;
  const axis=v.clone().multiplyScalar(1/l),mid=a.clone().add(b).multiplyScalar(.5);
  const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis);
  const g=new T.CylinderGeometry(r1,r0,l,seg);
  // Opt-in test audit observes the same geometry and transform used by the final batched mesh.
  const audit=globalThis[Symbol.for('original-sculpt.beam-audit')];
  if(typeof audit==='function')audit({key:k,p1:[...p1],p2:[...p2],length:l,mid:mid.clone(),axis:axis.clone(),rotation:q.clone(),geometry:g});
  add(g,k,mid.toArray(),q);
 }
 function tube(k,points,r,seg=22){let c=new T.CatmullRomCurve3(points.map(V));add(new T.TubeGeometry(c,seg,r,7,false),k);}
 function leaf(k,a,b,w,bend=.06){let A=V(a),B=V(b),dir=B.clone().sub(A),v=new T.Vector3(0,1,0).cross(dir);if(v.lengthSq()<1e-7)v=new T.Vector3(1,0,0);v.normalize();let p=A.clone().lerp(B,.48).addScaledVector(v,w),q=A.clone().lerp(B,.48).addScaledVector(v,-w),m=A.clone().lerp(B,.5).add(new T.Vector3(0,bend,0)),P=[...A.toArray(),...p.toArray(),...B.toArray(),...q.toArray(),...m.toArray()];let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex([0,1,4,1,2,4,2,3,4,3,0,4]);g.computeVertexNormals();add(g,k);}
 function finish(){for(const[k,b]of Object.entries(bins)){if(!mats[k])throw Error('missing material '+k);let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));g.setIndex(b.i);g.computeBoundingSphere();let m=new T.Mesh(g,mats[k]);m.name='Details / '+k;root.add(m);}}
 return{mats,add,sph,box,cyl,tor,ball,beam,tube,leaf,finish,Q};
}
export function eye(B,p,n,size,iris='iris',pupil='pupil',white='shine',shape=[1,1,.72]){
 const N=V(n).normalize(),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),N);
 B.add(new T.SphereGeometry(1,28,18),iris,p,q,[size*shape[0],size*shape[1],size*shape[2]]);
 B.add(new T.SphereGeometry(1,26,16),pupil,V(p).addScaledVector(N,size*.52).toArray(),q,[size*.61*shape[0],size*.69*shape[1],size*.24]);
 if(white)B.add(new T.SphereGeometry(1,16,10),white,V(p).addScaledVector(N,size*.77).add(new T.Vector3(0,size*.22,.0)).toArray(),q,[size*.16,size*.17,size*.08]);
}
export function terrain(root,B,rx,rz,color,opts={}){
 let S=opts.segments??72,R=opts.rings??12,base=opts.base??.04,h=opts.height??.14, P=[0,base+h,0],COL=[],I=[];
 function cc(x,z,t){return typeof color==='function'?color(x,z,t):C(color);}
 let c0=cc(0,0,0);COL.push(c0.r,c0.g,c0.b);
 for(let j=1;j<=R;j++)for(let i=0;i<S;i++){let t=j/R,a=TAU*i/S,b=1+(.018*Math.sin(a*5+.4)+.022*Math.sin(a*9)),x=rx*Math.cos(a)*t*b,z=rz*Math.sin(a)*t*b,y=base+h*(1-.21*t*t)+.019*(Math.sin(x*8)+Math.cos(z*10))*(1-t);P.push(x,y,z);let c=cc(x,z,t);COL.push(c.r,c.g,c.b);}
 for(let i=0;i<S;i++)I.push(0,1+(i+1)%S,1+i);
 for(let j=1;j<R;j++)for(let i=0;i<S;i++){let a=1+(j-1)*S+i,b=1+(j-1)*S+(i+1)%S,c=1+j*S+(i+1)%S,d=1+j*S+i;I.push(a,b,c,a,c,d);}
 let off=P.length/3;for(let i=0;i<S;i++){let j=(R-1)*S+1+i;P.push(P[j*3],base-.04,P[j*3+2]);let c=cc(P[j*3],P[j*3+2],1).clone().multiplyScalar(.72);COL.push(c.r,c.g,c.b);}
 for(let i=0;i<S;i++){let a=1+(R-1)*S+i,b=1+(R-1)*S+(i+1)%S;I.push(a,off+i,off+(i+1)%S,a,off+(i+1)%S,b);}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(COL,3));g.setIndex(I);g.computeVertexNormals();g.computeBoundingSphere();let m=new T.Mesh(g,new T.MeshStandardMaterial({name:'Original natural display ground',vertexColors:true,roughness:opts.roughness??.94,metalness:opts.metalness??0}));m.name='Naturalistic display base';root.add(m);return m;
}
export function voronoi(x,y,z,scale=1,seed=0){x*=scale;y*=scale;z*=scale;let ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z),d1=1e9,d2=1e9,variant=.5;
 for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++){let i=ix+a,j=iy+b,k=iz+c,dx=i+.15+.7*H(i,j,k+seed)-x,dy=j+.15+.7*H(j,k,i+seed+19)-y,dz=k+.15+.7*H(k,i,j+seed+31)-z,d=dx*dx+dy*dy+dz*dz;if(d<d1){d2=d1;d1=d;variant=H(i,j,k+seed+65);}else if(d<d2)d2=d;}
 return [Math.sqrt(d2)-Math.sqrt(d1),variant];
}
