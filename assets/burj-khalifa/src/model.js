import * as T from 'three';
const PI=Math.PI,TAU=2*PI,clamp=x=>Math.min(1,Math.max(0,x)),mix=(a,b,t)=>a+(b-a)*t;
const hash=(x,y,z=0)=>{let n=Math.imul(x+17,0x45d9f3b)^Math.imul(y+27,0x119de1f3)^Math.imul(z+41,0x27d4eb2d);n=Math.imul(n^(n>>>16),0x45d9f3b);return((n^(n>>>16))>>>0)/4294967296;};
const col=x=>new T.Color(x);
function curtain(){
 const S=512,albedo=new Uint8Array(S*S*4),norm=new Uint8Array(albedo.length),mr=new Uint8Array(albedo.length),h=new Float32Array(S*S);
 function put(a,i,r,g,b){a[i]=Math.round(r);a[i+1]=Math.round(g);a[i+2]=Math.round(b);a[i+3]=255;}
 const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x);};
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){
  let U=x/S*12,V=y/S*20,i=Math.floor(U),j=Math.floor(V),u=U-i,v=V-j,du=Math.min(u,1-u),dv=Math.min(v,1-v);
  const vert=1-smooth(.045,.104,du),hor=1-smooth(.038,.079,dv),m=Math.max(vert,hor*.58),edge=1-smooth(.08,.2,du);
  const var1=hash(i,j,2),var2=hash(i,Math.floor(j/3),4),shine=(1-edge)*(.8+.2*Math.cos(PI*u)),blue=[68+13*var1+9*var2,92+15*var1+8*var2,119+15*var1+7*var2],silver=[192,203,213];
  const q=(y*S+x)*4,shade=.9+.1*shine;
  put(albedo,q,mix(blue[0]*shade,silver[0],m),mix(blue[1]*shade,silver[1],m),mix(blue[2]*shade,silver[2],m));h[y*S+x]=m*.6;
  put(mr,q,255,mix(.23,.35,m)*255,mix(.36,.74,m)*255);
 }
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){const h0=(a,b)=>h[((b+S)%S)*S+(a+S)%S],dx=(h0(x-1,y)-h0(x+1,y))*.9,dy=(h0(x,y-1)-h0(x,y+1))*.82,n=1/Math.hypot(dx,dy,1);put(norm,4*(y*S+x),(.5+.5*dx*n)*255,(.5+.5*dy*n)*255,(.5+.5*n)*255);}
 const tex=(data,name,cs)=>{const t=new T.DataTexture(data,S,S,T.RGBAFormat);t.name=name;t.colorSpace=cs;t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.flipY=false;t.needsUpdate=true;return t;};
 const material=new T.MeshStandardMaterial({name:'Original reflective cobalt-glass / aluminium mullions',map:tex(albedo,'Original reflective glazing pattern',T.SRGBColorSpace),normalMap:tex(norm,'Original recessed metal mullion relief',T.NoColorSpace),normalScale:new T.Vector2(.8,.8),roughness:1,metalness:1});
 material.roughnessMap=material.metalnessMap=tex(mr,'Original glazing metallic-roughness',T.NoColorSpace);
 return material;
}
function library(){
 const data={silver:[0xb7c3cb,.33,.67],steel:[0x9ba7b2,.35,.60],dark:[0x344854,.50,.50],band:[0x677883,.47,.50],roof:[0x8d9ba3,.66,.22],stone:[0xd0bfab,.89,0],light:[0xe2d8c5,.83,0],tarmac:[0x4d5357,.86,0],white:[0xe7e2dc,.68,0],water:[0x4a9cac,.25,.25],green:[0x5f794d,.91,0],palm:[0x466e48,.83,0],wood:[0x81674d,.87,0],trim:[0x989f9f,.5,.48],window:[0x30495d,.28,.45],amber:[0xa68d61,.35,.5]};
 return Object.fromEntries(Object.entries(data).map(([k,[color,roughness,metalness]])=>[k,new T.MeshStandardMaterial({name:k,color,roughness,metalness})]));
}
function makeBatch(root,M){
 const bins={};
 function add(g,k,p=[0,0,0],q=new T.Quaternion(),scale=[1,1,1]){
   let b=bins[k]??={p:[],n:[],i:[]},o=b.p.length/3,P=g.attributes.position,N=g.attributes.normal,mm=new T.Matrix4().compose(new T.Vector3(...p),q,new T.Vector3(...scale)),nm=new T.Matrix3().getNormalMatrix(mm),v=new T.Vector3();
   for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(mm);b.p.push(v.x,v.y,v.z);v.fromBufferAttribute(N,i).applyNormalMatrix(nm);b.n.push(v.x,v.y,v.z);}
   if(g.index)for(const i of g.index.array)b.i.push(o+i);else for(let i=0;i<P.count;i++)b.i.push(o+i);g.dispose();
 }
 const qY=a=>new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),a);
 const box=(k,x,y,z,w,h,d,a=0)=>add(new T.BoxGeometry(w,h,d),k,[x,y,z],qY(a));
 const cyl=(k,x,y,z,rt,rb,h,n=32)=>add(new T.CylinderGeometry(rt,rb,h,n),k,[x,y,z]);
 function beam(k,a,b,w,d=w){let p=new T.Vector3(...a),q=new T.Vector3(...b),v=q.clone().sub(p);add(new T.BoxGeometry(w,v.length(),d),k,p.addScaledVector(v,.5).toArray(),new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));}
 function cap(k,pts,y){
  let g=new T.BufferGeometry(),P=[],N=[],idx=[],shape=pts.map(p=>new T.Vector2(p[0],-p[1]));
  const tris=T.ShapeUtils.triangulateShape(shape,[]);for(const p of pts){P.push(p[0],y,p[1]);N.push(0,1,0);}
  for(const t of tris){let a=pts[t[0]],b=pts[t[1]],c=pts[t[2]],cross=(b[1]-a[1])*(c[0]-a[0])-(b[0]-a[0])*(c[1]-a[1]);if(cross<0)idx.push(t[0],t[2],t[1]);else idx.push(...t);}
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setIndex(idx);add(g,k);
 }
 function finish(){for(const [k,b] of Object.entries(bins)){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));g.setIndex(b.i);g.computeBoundingSphere();let m=new T.Mesh(g,M[k]);m.name='Architectural detail / '+k;root.add(m);}}
 return{add,box,cyl,beam,cap,finish};
}
const polygonArea=p=>p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-a[1]*b[0]},0);
function petal(core,L,width,rotation=0){
 const P=[];
 for(let j=0;j<3;j++){const a=rotation+j*TAU/3,rad=[Math.sin(a),Math.cos(a)],lat=[Math.cos(a),-Math.sin(a)],w=width*(1+.015*j),r0=core*.59,lo=Math.max(L[j]-w,r0+.1);
  const point=(x,r)=>[lat[0]*x+rad[0]*r,lat[1]*x+rad[1]*r];
  P.push([core*.91*Math.sin(a-PI/3),core*.91*Math.cos(a-PI/3)]);
  // Convex scallops along the three radial glass wings.
  const m=Math.max(4,Math.ceil((lo-r0)*4)),sc=Math.max(1,Math.round((lo-r0)/1.33));
  const wide=(t)=>w*(.90+.29*Math.sin(PI*t)*Math.pow(Math.sin(PI*t*sc),2)+.025*t);
  for(let i=0;i<m;i++){const t=i/m;P.push(point(-wide(t),mix(r0,lo,t)));}
  for(let i=0;i<=16;i++){let t=-PI/2+PI*i/16;P.push(point(w*.925*Math.sin(t),lo+w*.925*Math.cos(t)));}
  for(let i=m-1;i>=0;i--){const t=i/m;P.push(point(wide(t),mix(r0,lo,t)));}
 }
 if(polygonArea(P)>0)P.reverse();
 return P;
}
function circle(r,n=30,off=0){return Array.from({length:n},(_,i)=>[r*Math.sin(off+TAU*i/n),r*Math.cos(off+TAU*i/n)]);}
function facades(root,material){
 const P=[],N=[],UV=[],IX=[];
 function add(pts,y0,y1,texture=true,scale=1){
  const n=pts.length,edgeNormals=[],dist=[0];
  for(let i=0;i<n;i++){let a=pts[i],b=pts[(i+1)%n],dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz);edgeNormals.push([-dz/d,0,dx/d]);dist.push(dist[i]+d);}
  const sm=(i,side)=>{let n0=edgeNormals[(i+n-1)%n],n1=edgeNormals[i],dot=n0[0]*n1[0]+n0[2]*n1[2];if(dot<.63)return side?n1:n0;let x=n0[0]+n1[0],z=n0[2]+n1[2],l=Math.hypot(x,z);return[x/l,0,z/l];};
  for(let i=0;i<n;i++){let a=pts[i],b=pts[(i+1)%n],o=P.length/3;P.push(a[0]*scale,y0,a[1]*scale,b[0]*scale,y0,b[1]*scale,b[0]*scale,y1,b[1]*scale,a[0]*scale,y1,a[1]*scale);let n0=sm(i,1),n1=sm((i+1)%n,0);N.push(...n0,...n1,...n1,...n0);UV.push(dist[i]/3.35,y0/8,dist[i+1]/3.35,y0/8,dist[i+1]/3.35,y1/8,dist[i]/3.35,y1/8);IX.push(o,o+1,o+2,o,o+2,o+3);}
 }
 function finish(name){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));if(material.map)g.setAttribute('uv',new T.Float32BufferAttribute(UV,2));g.setIndex(IX);if(material.normalMap)g.computeTangents();g.computeBoundingSphere();let m=new T.Mesh(g,material);m.name=name;root.add(m);}
 return{add,finish};
}
function palm(B,x,z,seed){
 const h=.82+.29*hash(seed,2),r=.15+.04*hash(2,seed);B.cyl('wood',x,h/2+.33,z,.035,.055,h,9);
 for(let i=0;i<7;i++){let a=TAU*i/7+seed*.25;let p=[x,.33+h,z],q=[x+Math.cos(a)*r*2.7,.33+h+.08,z+Math.sin(a)*r*2.7];B.beam('palm',p,q,.045,.13);let t=[x+Math.cos(a)*r*3.8,.33+h-.13,z+Math.sin(a)*r*3.8];B.beam('palm',q,t,.029,.10);}
}
export async function createModel(){
 if(typeof document==='undefined'&&typeof process!=='undefined'&&process.versions?.node){const {installNodePixels}=await import('./node-pixels.js');installNodePixels();}
 const root=new T.Group();root.name='Burj Khalifa / sculpted exterior';const M=library(),B=makeBatch(root,M),skin=curtain(),gl=facades(root,skin),metal=facades(root,M.silver),bands=facades(root,M.band),dark=facades(root,M.dark);
 // The three rounded radial wings terminate sequentially as the iconic silhouette climbs.
 // Scene-unit dimensions and tiers are artistic exterior approximations.
 const levels=[
 [0.8,6.3,2.48,1.63,[7.22,7.0,7.15]],
 [6.3,10.9,2.48,1.60,[5.76,7.0,7.15]],
 [10.9,15.7,2.45,1.58,[5.76,5.59,7.15]],
 [15.7,20.3,2.42,1.57,[5.76,5.59,5.64]],
 [20.3,24.6,2.25,1.42,[4.68,5.59,5.64]],
 [24.6,29.1,2.20,1.39,[4.68,4.51,5.64]],
 [29.1,33.7,2.17,1.37,[4.68,4.51,4.54]],
 [33.7,38.1,1.94,1.20,[3.78,4.51,4.54]],
 [38.1,42.3,1.90,1.17,[3.78,3.54,4.54]],
 [42.3,46.0,1.84,1.12,[3.78,3.54,3.55]],
 [46.0,49.6,1.52,.92,[2.88,3.54,3.55]],
 [49.6,53.0,1.48,.84,[2.88,2.71,3.55]],
 [53.0,55.8,1.43,.79,[2.88,2.71,2.70]],
 [55.8,58.5,1.23,.67,[2.28,2.71,2.70]],
 [58.5,60.9,1.18,.63,[2.28,2.07,2.70]],
 [60.9,63.1,1.12,.57,[2.28,2.07,2.08]],
 [63.1,65.4,.91,.47,[1.66,2.07,2.08]],
 [65.4,67.4,.75,.39,[1.66,1.43,1.53]]
 ];
 for(let i=0;i<levels.length;i++){
   let [a,b,c,w,L]=levels[i],pts=petal(c,L,w,.10),rim=Math.min(.11,(b-a)*.09),stripe=Math.min(.27,(b-a)*.13);
   gl.add(pts,a+.015,b-stripe);
   bands.add(pts,b-stripe,b-rim*.55,false,1.008);
   // Multiple fine stainless ribs tracing each exposed setback.
   for(let j=0;j<3;j++){let u=b-stripe+(j+1)*(stripe-rim*.55)/4;metal.add(pts,u,u+.013,false,1.008);}
   metal.add(pts,b-rim*.55,b,false,1.009);
   B.cap('roof',pts.map(p=>p.map(x=>x*1.009)),b);
   // Bright vertical seam accents at the valleys; in art units only.
   for(let side=0;side<3;side++){
     const ang=.10+TAU*side/3-PI/3,x=c*.947*Math.sin(ang),z=c*.947*Math.cos(ang);
     B.beam('silver',[x,a+.04,z],[x,b-stripe,z],.047,.040);
     const wingA=.10+TAU*side/3, rr=Math.max(L[side]-w,c*.59+.1);
     for(const sign of [-1,1]){const xx=Math.sin(wingA)*rr+Math.cos(wingA)*sign*w*.96,zz=Math.cos(wingA)*rr-Math.sin(wingA)*sign*w*.96;B.beam('silver',[xx,a+.035,zz],[xx,b-stripe,zz],.041,.041);}
   }
 }
 // The upper form converges smoothly into a polished sculptural spire.
 for(let [y0,y1,r0,r1] of [[67.4,69.2,1.0,.86],[69.2,71.6,.86,.68],[71.6,73.8,.68,.43],[73.8,76.6,.43,.28],[76.6,80.0,.28,.12],[80,82.5,.12,.026]]){
  B.cyl('silver',0,(y0+y1)/2,0,r1,r0,y1-y0,24);
  B.cyl('steel',0,y0+.065,0,r0*1.025,r0*1.025,.115,24);
 }
 B.cyl('silver',0,82.52,0,.018,.026,.067,10);
 // A neutral circular display plaza with curved glazed entrances, reflected pool and landscaping.
 B.cyl('tarmac',0,.12,0,11.7,11.9,.24,100);B.cyl('stone',0,.30,0,11.58,11.58,.14,100);B.cyl('light',0,.395,0,10.95,10.95,.05,100);
 B.cyl('stone',0,.54,0,7.65,7.84,.29,96);
 let base=petal(2.50,[7.7,7.55,7.65],1.85,.10);gl.add(base,.68,2.42);metal.add(base,2.42,2.56,false,1.018);B.cap('roof',base,2.56);
 for(let j=0;j<3;j++){
  let a=.10+j*TAU/3,px=Math.sin(a)*7.2,pz=Math.cos(a)*7.2;
  B.box('window',px,1.23,pz,3.25,1.13,1.35,a);B.box('silver',px,1.84,pz,3.90,.14,1.75,a);
  for(const side of [-1,1]){const x=px+Math.cos(a)*side*1.51,z=pz-Math.sin(a)*side*1.51;B.cyl('steel',x,1.17,z,.068,.068,1.18,12);}
 }
 // Two ribbon ponds on the stylized surrounding plaza, not an exact site plan.
 for(let i=0;i<2;i++){let x=(i?1:-1)*6.9,z=5.8;B.box('stone',x,.442,z,3.10,.095,1.90,.15*(i?1:-1));B.box('water',x,.504,z,2.85,.05,1.65,.15*(i?1:-1));}
 for(let i=0;i<17;i++){
    let a=TAU*i/17+.25;if(i%5===0)continue;let x=9.7*Math.cos(a),z=9.7*Math.sin(a);B.cyl('green',x,.445,z,.51,.54,.075,24);palm(B,x,z,i+2);
 }
 // Subtle perimeter paving marks and lit-looking plaza bollards.
 for(let j=0;j<36;j++){let a=TAU*j/36;const x=10.8*Math.cos(a),z=10.8*Math.sin(a);B.box('trim',x,.43,z,.24,.045,.052,a-PI/2);if(j%3===0)B.cyl('white',x,.55,z,.031,.045,.24,8);}
 gl.finish('Curving reflective glass / continuous tiers');metal.finish('Stainless setback edges');bands.finish('Satin horizontal bands');B.finish();
 root.scale.setScalar(.075);return root;
}
