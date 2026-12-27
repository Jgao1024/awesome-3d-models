import * as T from 'three';
const PI=Math.PI,TAU=2*PI,clamp=x=>Math.min(1,Math.max(0,x)),lerp=(a,b,t)=>a+(b-a)*t;
const hash=(x,y,z=0)=>{let n=Math.imul(x+17,0x45d9f3b)^Math.imul(y+27,0x119de1f3)^Math.imul(z+41,0x27d4eb2d);n=Math.imul(n^(n>>>16),0x45d9f3b);return((n^(n>>>16))>>>0)/4294967296;};
function materials(){
 const lib={marble:[0xf2eadc,.65,0],ivory:[0xfff6e8,.59,.03],shade:[0xbdae9c,.84,0],inner:[0x958c80,.85,0],recess:[0x9e9183,.84,0],dark:[0x514c46,.87,0],inlay:[0x736857,.64,.12],floral:[0x75554b,.64,.09],leaf:[0x596951,.72,.0],gold:[0x9b773d,.44,.66],red:[0x975e49,.92,0],redDark:[0x794832,.92,0],pave:[0xb9957c,.92,0],lawn:[0x708a52,.97,0],hedge:[0x43653f,.97,0],cypress:[0x37553a,.96,0],wood:[0x755b47,.90,0],water:[0x6da9ad,.21,.21],waterEdge:[0xb9c0b3,.82,.03],white:[0xf4eee0,.62,.0]};
 return Object.fromEntries(Object.entries(lib).map(([k,[color,roughness,metalness]])=>[k,new T.MeshStandardMaterial({name:k,color,roughness,metalness,side:k==='recess'?T.DoubleSide:T.FrontSide})]));
}
function marbleSurface(){
 const S=512,data=new Uint8Array(S*S*4);
 const noise=(x,y,seed)=>{let i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);return lerp(lerp(hash(i,j,seed),hash(i+1,j,seed),u),lerp(hash(i,j+1,seed),hash(i+1,j+1,seed),u),v);};
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){
  const u=x/S,v=y/S,n=noise(u*6,v*7,2),grain=noise(u*66,v*64,7),vein=Math.abs(Math.sin(TAU*(u*3.1+v*5.3+noise(u*10,v*12,11)*.48))),stain=1-clamp(vein*10.3),yy=v*15,yyf=yy-Math.floor(yy),xx=u*19+Math.floor(yy)*.47,xxf=xx-Math.floor(xx),joint=1-clamp(Math.min(yyf,1-yyf,xxf,1-xxf)*31),base=214+12*n+3*grain-10.0*stain-8*joint,i=(y*S+x)*4;
  data[i]=base+4;data[i+1]=base+1;data[i+2]=base-6;data[i+3]=255;
 }
 const tex=new T.DataTexture(data,S,S,T.RGBAFormat);tex.name='Original ivory marble micrograin';tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.generateMipmaps=true;tex.anisotropy=5;tex.flipY=false;tex.needsUpdate=true;
 return new T.MeshStandardMaterial({name:'Original carved ivory marble surface',map:tex,color:0xffffff,roughness:.57,metalness:.035});
}
function batch(root,M){
 let bins={};
 function add(g,k,p=[0,0,0],q=new T.Quaternion(),s=[1,1,1]){
  let B=bins[k]??={p:[],n:[],i:[],uv:[]},o=B.p.length/3,A=g.attributes.position,N=g.attributes.normal,m=new T.Matrix4().compose(new T.Vector3(...p),q,new T.Vector3(...s)),n=new T.Matrix3().getNormalMatrix(m),v=new T.Vector3();
  for(let i=0;i<A.count;i++){v.fromBufferAttribute(A,i).applyMatrix4(m);const px=v.x,py=v.y,pz=v.z;B.p.push(px,py,pz);v.fromBufferAttribute(N,i).applyNormalMatrix(n);B.n.push(v.x,v.y,v.z);if(M[k].map){const ax=Math.abs(v.x),ay=Math.abs(v.y),az=Math.abs(v.z);B.uv.push((ax>az?pz:px)/4,((ay>ax&&ay>az)?pz:py)/4);}}
  if(g.index)for(let j of g.index.array)B.i.push(o+j);else for(let i=0;i<A.count;i++)B.i.push(o+i);g.dispose();
 }
 const rot=a=>new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),a);
 const box=(k,x,y,z,w,h,d,a=0)=>add(new T.BoxGeometry(w,h,d),k,[x,y,z],rot(a));
 const cyl=(k,x,y,z,rt,rb,h,n=36)=>add(new T.CylinderGeometry(rt,rb,h,n),k,[x,y,z]);
 const globe=(k,x,y,z,rx,ry,rz,seg=16)=>add(new T.SphereGeometry(1,seg,10),k,[x,y,z],new T.Quaternion(),[rx,ry,rz]);
 function beam(k,A,B,w,d=w){let p=new T.Vector3(...A),q=new T.Vector3(...B),v=q.clone().sub(p);if(v.length()<1e-7)return;add(new T.BoxGeometry(w,v.length(),d),k,p.addScaledVector(v,.5).toArray(),new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));}
 function face(k,P){let b=bins[k]??={p:[],n:[],i:[],uv:[]},o=b.p.length/3,n=new T.Vector3(...P[1]).sub(new T.Vector3(...P[0])).cross(new T.Vector3(...P[2]).sub(new T.Vector3(...P[0]))).normalize();for(let p of P){b.p.push(...p);b.n.push(...n.toArray());if(M[k].map){let ax=Math.abs(n.x),ay=Math.abs(n.y),az=Math.abs(n.z);b.uv.push((ax>az?p[2]:p[0])/4,((ay>ax&&ay>az)?p[2]:p[1])/4);}}for(let i=1;i<P.length-1;i++)b.i.push(o,o+i,o+i+1);}
 function slab(k,pts,y,h){
  const sh=new T.Shape();pts.forEach(([x,z],i)=>i?sh.lineTo(x,-z):sh.moveTo(x,-z));sh.closePath();add(new T.ExtrudeGeometry(sh,{depth:h,bevelEnabled:false}),k,[0,y,0],new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-PI/2));
 }
 function finish(){for(const [k,b] of Object.entries(bins)){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));if(b.uv.length)g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));g.setIndex(b.i);g.computeBoundingSphere();const m=new T.Mesh(g,M[k]);m.name='Marble details / '+k;root.add(m);}}
 return {add,box,cyl,globe,beam,face,slab,finish,rot};
}
const oct=(r,cut,x=0,z=0)=>[[-r+cut,-r],[r-cut,-r],[r,-r+cut],[r,r-cut],[r-cut,r],[-r+cut,r],[-r,r-cut],[-r,-r+cut]].map(p=>[p[0]+x,p[1]+z]);
function archPts(w,h,base=0,spring=.50){
 const x=w/2,sy=base+h*spring,top=base+h,pts=[[-x,base],[x,base],[x,sy]];
 for(let i=1;i<=15;i++){let t=i/15,u=1-t;pts.push([u*u*x+2*u*t*x*.86,u*u*sy+2*u*t*(sy+(top-sy)*.61)+t*t*top]);}
 for(let i=1;i<=15;i++){let t=i/15,u=1-t;pts.push([-(t*t*x+2*u*t*x*.86),u*u*top+2*u*t*(sy+(top-sy)*.61)+t*t*sy]);}
 return pts;
}
function shapeFrom(points){const s=new T.Shape();points.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();return s;}
function frame(B,centerX,centerZ,a){
 const c=Math.cos(a),s=Math.sin(a);
 return (x,y,z)=>[centerX+x*c+z*s,y,centerZ-x*s+z*c];
}
function ornament(B,F,x,y,z,s,kind='floral'){
 const A=F(x-s*.20,y,z),Q=F(x,y+s*.42,z),C=F(x+s*.20,y,z),D=F(x,y-s*.42,z);B.face(kind,[A,D,C,Q]);
 B.face('leaf',[F(x-s*.55,y-.05*s,z),F(x-s*.10,y+s*.10,z),F(x-s*.02,y+s*.40,z)]);
 B.face('leaf',[F(x+s*.02,y+s*.40,z),F(x+s*.10,y+s*.10,z),F(x+s*.55,y-.05*s,z)]);
}
// Actual recessed architectural arch, with an outer planar panel, opening wall, and separate recessed face.
function archPanel(B,F,a,cx,y0,z,w,h,aw,ah,dep=.37,main='marble',orn=true){
 const outer=[[-w/2,0],[w/2,0],[w/2,h],[-w/2,h]],op=archPts(aw,ah,.17,.51),S=shapeFrom(outer);
 const hole=new T.Path();[...op].reverse().forEach(([x,y],i)=>i?hole.lineTo(x,y):hole.moveTo(x,y));hole.closePath();S.holes.push(hole);
 let p=F(cx,y0,z);B.add(new T.ShapeGeometry(S,24),main,p,B.rot(a));
 const back=shapeFrom(op);B.add(new T.ShapeGeometry(back,24),'recess',F(cx,y0,z-dep),B.rot(a));
 for(let i=0;i<op.length;i++){
  let j=(i+1)%op.length,A=op[i],C=op[j];
  const P=[F(cx+A[0],y0+A[1],z),F(cx+C[0],y0+C[1],z),F(cx+C[0]*.98,y0+C[1],z-dep),F(cx+A[0]*.98,y0+A[1],z-dep)];
  B.face('recess',P);
  B.beam('ivory',F(cx+A[0],y0+A[1],z+.016),F(cx+C[0],y0+C[1],z+.016),.043,.046);
  if(orn){B.beam('inlay',F(cx+A[0]*1.075,y0+A[1]*1.022+.025,z+.022),F(cx+C[0]*1.075,y0+C[1]*1.022+.025,z+.022),.018,.015);}
 }
 if(orn){
  const dx=w*.455,yy=y0+.06,zz=z+.024;
  for(let side of [-1,1]){
    B.beam('shade',F(cx+side*dx,yy,zz),F(cx+side*dx,y0+h-.085,zz),.045,.043);
    B.beam('inlay',F(cx+side*(dx-.052),yy,zz+.007),F(cx+side*(dx-.052),y0+h-.085,zz+.007),.014,.016);
  }
  B.beam('shade',F(cx-dx,y0+h-.09,zz),F(cx+dx,y0+h-.09,zz),.06,.044);
  B.beam('inlay',F(cx-dx,y0+h-.15,zz+.008),F(cx+dx,y0+h-.15,zz+.008),.016,.015);
  // Stylized floral/diamond inlay motifs, no copied sacred inscriptions.
  for(let i=0;i<Math.ceil(h/.52);i++)for(let side of [-1,1])ornament(B,F,cx+side*(dx-.13),y0+.30+i*.46,zz+.016,Math.min(.17,w*.06));
  for(let i=0;i<Math.floor(w/.32);i++)ornament(B,F,cx-w*.39+i*(w*.78/(Math.max(1,Math.floor(w/.32)-1))),y0+h-.29,zz+.014,Math.min(.16,h*.05));
 }
 return {F,a,cx,y0,z,aw,ah,dep};
}
function recessedWindow(B,F,a,cx,y0,z,w,h,lattice=true){
 const sh=shapeFrom(archPts(w,h,0,.48));B.add(new T.ShapeGeometry(sh,18),'dark',F(cx,y0,z),B.rot(a));
 const P=archPts(w,h,0,.48);for(let i=0;i<P.length;i++){let j=(i+1)%P.length;B.beam('ivory',F(cx+P[i][0],y0+P[i][1],z+.014),F(cx+P[j][0],y0+P[j][1],z+.014),.028,.023);}
 if(lattice){for(let k=-3;k<=3;k++){const xx=cx+w*k/8;B.beam('shade',F(xx,y0+.025,z+.025),F(xx,y0+h*.70,z+.025),.023,.021);}for(let j=1;j<=5;j++){const y=y0+h*.69*j/5;B.beam('shade',F(cx-w*.455,y,z+.025),F(cx+w*.455,y,z+.025),.023,.021);}}
}
function finial(B,x,y,z,r,h){
 B.cyl('gold',x,y+h*.12,z,r*.68,r,h*.24,18);
 B.globe('gold',x,y+h*.36,z,r*.69,h*.14,r*.69,14);
 B.cyl('gold',x,y+h*.61,z,r*.25,r*.38,h*.28,14);
 B.globe('gold',x,y+h*.78,z,r*.36,h*.095,r*.36,12);
 B.cyl('gold',x,y+h*.94,z,r*.028,r*.12,h*.19,10);
}
function dome(root,B,skin,x,y,z,r,h,profile='onion'){
 let seq=profile==='small'?[[.81,0],[1,.21],[.91,.50],[.58,.78],[.19,.94],[.025,1]]:[[.79,0],[.94,.13],[1,.32],[.95,.50],[.74,.69],[.38,.86],[.12,.96],[.023,1]];
 const spline=new T.SplineCurve(seq.map(([a,b])=>new T.Vector2(a*r,b*h))),points=spline.getPoints(r>2?42:(r>1?28:17)).map(p=>new T.Vector2(Math.max(.012,p.x),Math.max(0,p.y)));
 let g=new T.LatheGeometry(points,r>2?64:(r>1?40:24)),m=new T.Mesh(g,skin);m.position.set(x,y,z);m.name='Ivory onion dome';root.add(m);
 B.cyl('ivory',x,y+.045,z,r*.80,r*.82,.09,r>2?64:28);
 B.cyl('ivory',x,y+h*.91,z,r*.17,r*.22,.06,r>2?32:20);
 if(r>2){const top=points.filter(p=>p.y>h*.78);for(let j=0;j<20;j++){let a=TAU*j/20;for(let k=0;k<top.length-1;k++){let p=top[k],q=top[k+1];B.beam('ivory',[x+(p.x+.012)*Math.cos(a),y+p.y+.012,z+(p.x+.012)*Math.sin(a)],[x+(q.x+.012)*Math.cos(a),y+q.y+.012,z+(q.x+.012)*Math.sin(a)],.024,.025);}}}
 finial(B,x,y+h-.005,z,r*.076,h*.25);
}
function chattri(root,B,skin,x,y,z,r,h){
 B.cyl('ivory',x,y+.06,z,r*1.12,r*1.16,.12,12);B.cyl('marble',x,y+.16,z,r,r,.09,12);
 for(let i=0;i<8;i++){const a=TAU*i/8,p=[x+Math.cos(a)*r*.68,y+.21,z+Math.sin(a)*r*.68];
  B.cyl('ivory',p[0],y+.21+h*.30,p[2],r*.081,r*.095,h*.60,10);B.cyl('ivory',p[0],y+.21+h*.59,p[2],r*.13,r*.09,.07,12);B.cyl('shade',p[0],y+.22,p[2],r*.12,r*.13,.07,12);
  const aa=TAU*(i+.5)/8,cc=[x+Math.cos(aa)*r*.68,y+.21+h*.83,z+Math.sin(aa)*r*.68];
  B.beam('ivory',[p[0],y+.21+h*.60,p[2]],cc,.062,.075);
 }
 B.cyl('ivory',x,y+.23+h*.65,z,r*1.02,r*1.03,.16,32);B.cyl('shade',x,y+.23+h*.71,z,r*.94,r*1.05,.06,32);
 dome(root,B,skin,x,y+.28+h*.72,z,r*.86,h*.56,'small');
}
function minaret(root,B,skin,x,z,y=1.10){
 B.cyl('ivory',x,y+.09,z,.77,.82,.18,12);B.cyl('marble',x,y+.35,z,.64,.71,.40,24);
 const lo=y+.55,hi=y+7.72;
 B.cyl('marble',x,(lo+hi)/2,z,.43,.64,hi-lo,48);
 for(let [at,r] of [[2.75,.60],[5.13,.54],[7.35,.48]]){
  const H=y+at;B.cyl('shade',x,H-.12,z,r*1.02,r*.94,.22,36);B.cyl('ivory',x,H+.03,z,r*1.34,r*1.10,.10,40);
  B.cyl('ivory',x,H+.16,z,r*1.31,r*1.31,.077,40);
  for(let k=0;k<24;k++){const a=k*TAU/24;B.cyl('shade',x+Math.cos(a)*r*1.17,H+.102,z+Math.sin(a)*r*1.17,.02,.024,.11,6);}
 }
 for(let at of [1.13,3.05,5.44,7.58])B.cyl('shade',x,y+at,z,.64-.026*at,.64-.026*at,.043,40);
 chattri(root,B,skin,x,y+7.77,z,.57,.66);
}
function sideBuilding(root,B,skin,x,z){
 const w=8.4,d=4.3,y=.43;B.box('redDark',x,y+.11,z,w+.55,.23,d+.54);B.box('red',x,y+1.53,z,w-.07,2.88,d-.78);
 const F=frame(B,x,z,0);
 for(let i=-1;i<=1;i++){const cx=i*2.67,w0=2.63,hh=i===0?3.08:2.52;archPanel(B,F,0,cx,y+.25,d/2+.075,w0,hh,w0*.68,hh*.79,.24,'red',true);
  recessedWindow(B,F,0,cx,y+.42,d/2-.145,w0*.34,hh*.45,true);}
 B.box('ivory',x,y+3.28,z,w+.15,.11,d+.16);B.box('redDark',x,y+3.20,z,w+.05,.12,d+.09);
 B.cyl('red',x,y+3.54,z,1.24,1.31,.39,40);dome(root,B,skin,x,y+3.74,z,1.35,1.48,'small');
 for(let side of [-1,1]){B.cyl('red',x+side*2.66,y+3.43,z,.84,.88,.25,32);dome(root,B,skin,x+side*2.66,y+3.57,z,.94,.99,'small');
  for(let zz of [-1.91,1.91]){const xx=x+side*4.03;B.cyl('red',xx,y+2.11,z+zz,.13,.16,3.98,16);B.cyl('ivory',xx,y+4.10,z+zz,.22,.17,.15,16);finial(B,xx,y+4.19,z+zz,.063,.33);}
 }
}
export async function createModel(){
 if(typeof document==='undefined'&&typeof process!=='undefined'&&process.versions?.node){const {installNodePixels}=await import('./node-pixels.js');installNodePixels();}
 const root=new T.Group();root.name='Taj Mahal / Mughal marble exterior';const M=materials(),skin=marbleSurface();M.marble.map=skin.map;M.ivory.map=skin.map;const B=batch(root,M),z=-5.6;
 // Terraced garden diorama: shortened formal garden and twin red-sandstone companions.
 B.box('redDark',0,.07,-.20,39.0,.14,32.0);B.box('pave',0,.22,-.20,38.7,.16,31.73);
 B.box('red',0,.38,z,37.1,.24,17.5);B.box('marble',0,.72,z,21.45,.48,17.15);B.box('ivory',0,1.00,z,21.60,.12,17.30);
 B.box('shade',0,.47,z,21.63,.10,17.37);
 // White plinth's rhythm of little recessed arch ornaments.
 for(let side of [0,1,2,3]){
  let a=side*PI/2,F=frame(B,0,z,a),ww=side%2?17.05:21.36,zz=side%2?10.81:8.64,n=Math.round(ww/.83);
  for(let i=0;i<n;i++){let x=-ww/2+(i+.5)*ww/n,pts=archPts(.58,.40,.0,.53);
    B.add(new T.ShapeGeometry(shapeFrom(pts),12),'shade',F(x,.53,zz+.009),B.rot(a));for(let j=1;j<pts.length;j++)B.beam('ivory',F(x+pts[j-1][0],.53+pts[j-1][1],zz+.022),F(x+pts[j][0],.53+pts[j][1],zz+.022),.022,.023);
  }
 }
 for(let j=0;j<7;j++)B.box('marble',0,.33+j*.099,z+9.12-j*.12,4.40,.14+j*.112,.145);
 const by=1.09,r=5.60,cut=1.25,ht=7.55,core=oct(4.90,1.20,0,z);B.slab('shade',core,by,ht);
 B.slab('ivory',oct(5.65,1.25,0,z),by,.14);B.slab('marble',oct(5.63,1.25,0,z),by+.14,.17);B.slab('ivory',oct(5.70,1.25,0,z),by+ht-.10,.18);
 for(let s=0;s<4;s++){
  const a=s*PI/2,F=frame(B,0,z,a),Z=r+.012;
  archPanel(B,F,a,0,by+.19,Z+.175,4.75,ht-.06,3.37,6.07,.75,'marble',true);
  recessedWindow(B,F,a,0,by+.45,Z-.535,1.36,2.47,true);
  recessedWindow(B,F,a,0,by+4.26,Z-.535,.89,1.23,true);
  // Delicate ornament clusters in the main arch spandrels.
  for(const side of [-1,1]){for(let i=0;i<5;i++)ornament(B,F,side*(1.47+.14*i),by+6.37+.14*(i%2),Z+.214,.23-.015*i);
    for(let j=0;j<2;j++){const y=by+.21+j*3.68,h=3.59;archPanel(B,F,a,side*3.34,y,Z,1.93,h,1.36,2.82,.42,'marble',true);recessedWindow(B,F,a,side*3.34,y+.28,Z-.385,.62,.98,true);}
    B.beam('ivory',F(side*4.33,by+.14,Z+.04),F(side*4.33,by+ht,Z+.04),.11,.11);
  }
  B.beam('inlay',F(-4.33,by+ht+.025,Z+.09),F(4.33,by+ht+.025,Z+.09),.035,.035);
 }
 // Four corner chamfers with independent double arches; axial corner finials.
 for(let j=0;j<4;j++){const a=PI/4+j*PI/2,F=frame(B,0,z,a),Z=(2*r-cut)/Math.sqrt(2),w=cut*Math.sqrt(2);
  for(let i=0;i<2;i++)archPanel(B,F,a,0,by+.22+i*3.67,Z+.01,w,3.58,w*.69,2.78,.34,'marble',true);
 }
 for(let s of [-1,1])for(let t of [-1,1]){
  // Corner ornamental vertical pillars above the parapet and small domed chattris.
  B.cyl('ivory',s*4.48,by+ht/2,z+t*4.48,.085,.11,ht,20);
  B.cyl('ivory',s*4.48,by+ht+.38,z+t*4.48,.15,.13,.76,16);finial(B,s*4.48,by+ht+.77,z+t*4.48,.063,.32);
  chattri(root,B,skin,s*3.53,by+ht+.03,z+t*3.53,.83,1.05);
 }
 // The large double-curved dome: cylindrical marble drum, ornate original lotus-like band, and metal finial.
 B.cyl('marble',0,by+ht+.74,z,2.79,2.91,1.46,72);B.cyl('ivory',0,by+ht+.12,z,2.99,3.02,.19,72);
 B.cyl('shade',0,by+ht+1.23,z,2.85,2.87,.08,72);
 B.cyl('ivory',0,by+ht+1.37,z,2.91,2.89,.09,72);
 for(let i=0;i<54;i++){const a=TAU*i/54,xx=2.855*Math.sin(a),zz=z+2.855*Math.cos(a);B.beam('inlay',[xx,by+ht+1.08,zz],[2.90*Math.sin(a+.024),by+ht+1.23,z+2.90*Math.cos(a+.024)],.026,.026);}
 dome(root,B,skin,0,by+ht+1.48,z,3.40,5.12,'onion');
 // Four separate, lightly tapered minarets with real balconies and open crown kiosks.
 for(let sx of [-1,1])for(let sz of [-1,1])minaret(root,B,skin,sx*9.64,z+sz*7.40,1.07);
 sideBuilding(root,B,skin,-14.85,z);sideBuilding(root,B,skin,14.85,z);
 // Axial garden: geometrically arranged grass quadrants and reflecting channel, modeled exterior only.
 for(let side of [-1,1]){
  B.box('lawn',side*5.82,.36,8.53,9.3,.12,10.5);B.box('lawn',side*15.40,.36,8.53,7.78,.12,10.5);
  B.box('pave',side*11.25,.43,8.53,1.10,.055,10.70);
  B.box('pave',side*10.1,.45,7.45,19.1,.055,.70);
  for(let j=0;j<10;j++){const zz=3.58+j*1.03,xx=side*1.68;B.cyl('wood',xx,.66,zz,.025,.039,.30,10);B.globe('cypress',xx,1.09,zz,.19,.64,.19,12);B.globe('hedge',side*2.35,.57,zz,.29,.14,.29,12);}
 }
 B.box('pave',0,.46,8.34,2.97,.055,11.4);
 B.box('waterEdge',0,.505,8.35,1.66,.09,11.0);B.box('water',0,.558,8.35,1.45,.015,10.73);
 B.box('waterEdge',0,.50,13.77,2.74,.11,1.95);B.box('water',0,.563,13.77,2.50,.014,1.73);
 for(let j=0;j<16;j++){const zz=3.28+j*.64;B.cyl('white',0,.575,zz,.024,.025,.02,8);}
 // Simple distant perimeter edge and paths, without reconstructing gates or exact site plan.
 B.box('red',-19.08,.45,8.7,.33,.29,13.1);B.box('red',19.08,.45,8.7,.33,.29,13.1);
 B.finish();root.scale.setScalar(.13);return root;
}
