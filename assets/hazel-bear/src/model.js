import * as T from 'three';
// Original collectible character: Hazel, a rounded little bear with jade-green
// bandana and an acorn pin. Sculptural body is an implicit smooth-union field.
const {min,max,sqrt,abs,hypot,cos,sin,PI,round}=Math,TAU=PI*2;
const clamp=(x,l=0,h=1)=>max(l,min(h,x)),mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,k)=>{const h=clamp(.5+.5*(b-a)/k);return mix(b,a,h)-k*h*(1-h);};
const C=x=>new T.Color(x);
function ell(x,y,z,c,r,angle=0){x-=c[0];y-=c[1];z-=c[2];if(angle){const t=x*cos(angle)+y*sin(angle);y=-x*sin(angle)+y*cos(angle);x=t;}
 const a=x/r[0],b=y/r[1],d=z/r[2],k0=hypot(a,b,d),k1=hypot(a/r[0],b/r[1],d/r[2]);return k1<1e-7?-min(...r):k0*(k0-1)/k1;}
function develop(shapes){return (x,y,z)=>{let v=10;for(const q of shapes){const d=ell(x,y,z,q.c,q.r,q.a||0);v=smooth(v,d,q.k||.08);}return v;};}
const parts=[
 {c:[0,.79,-.015],r:[.52,.68,.44],k:.15},
 {c:[0,1.54,.045],r:[.662,.581,.554],k:.17},
 {c:[-.46,1.995,.045],r:[.245,.257,.196],k:.09},
 {c:[.46,1.995,.045],r:[.245,.257,.196],k:.09},
 {c:[-.46,.82,.09],r:[.248,.383,.252],a:-.39,k:.10},
 {c:[-.57,.61,.212],r:[.211,.245,.231],a:-.18,k:.105},
 {c:[.49,.94,.09],r:[.250,.376,.242],a:.68,k:.13},
 {c:[.694,1.21,.195],r:[.203,.250,.208],a:-.14,k:.105},
 // Three subtle rounded knuckles on the waving paw; no cube fingers.
 {c:[.655,1.38,.177],r:[.087,.114,.131],k:.053},
 {c:[.751,1.365,.190],r:[.082,.108,.126],k:.052},
 {c:[.818,1.306,.195],r:[.078,.097,.112],k:.052},
 {c:[.585,1.21,.22],r:[.089,.129,.126],k:.06},
 {c:[-.326,.315,.16],r:[.282,.315,.374],a:-.07,k:.13},
 {c:[.326,.315,.16],r:[.282,.315,.374],a:.07,k:.13},
 {c:[-.326,.23,.35],r:[.255,.214,.304],k:.10},
 {c:[.326,.23,.35],r:[.255,.214,.304],k:.10},
 {c:[0,.43,-.40],r:[.21,.21,.188],k:.075}
];
function sdfBody(x,y,z){let v=develop(parts)(x,y,z); // slightly flattened plush sole rather than a point contact
 return max(v,.075-y);
}
function fieldMesh(name,field,limits,resolution,mat,colour){
 const [[x0,y0,z0],[x1,y1,z1]]=limits,step=resolution,nx=Math.ceil((x1-x0)/step),ny=Math.ceil((y1-y0)/step),nz=Math.ceil((z1-z0)/step),dx=(x1-x0)/nx,dy=(y1-y0)/ny,dz=(z1-z0)/nz;
 const sx=nx+1,sy=ny+1,id=(x,y,z)=>(z*sy+y)*sx+x,N=sx*sy*(nz+1),dist=new Float32Array(N);
 const pos=i=>{const x=i%sx,a=(i-x)/sx,y=a%sy,z=(a-y)/sy;return [x0+dx*x,y0+dy*y,z0+dz*z];};
 for(let k=0;k<=nz;k++)for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)dist[id(i,j,k)]=field(x0+i*dx,y0+j*dy,z0+k*dz);
 const p=[],norm=[],colors=[],idx=[],cache=new Map(),EPS=.0016;
 const vertex=(a,b)=>{if(a>b)[a,b]=[b,a];const key=a*N+b,old=cache.get(key);if(old!==undefined)return old;const A=pos(a),B=pos(b),t=clamp(dist[a]/(dist[a]-dist[b]),.000001,.999999),v=A.map((x,i)=>mix(x,B[i],t));
 const[x,y,z]=v,n=[field(x+EPS,y,z)-field(x-EPS,y,z),field(x,y+EPS,z)-field(x,y-EPS,z),field(x,y,z+EPS)-field(x,y,z-EPS)],L=hypot(...n)||1,c=colour?colour(x,y,z):[1,1,1];const k=p.length/3;cache.set(key,k);p.push(...v);norm.push(...(L<1e-8?[0,1,0]:n.map(v=>v/L)));colors.push(...c);return k;};
 const tri=(a,b,c)=>{if(a===b||b===c||a===c)return;const A=p.slice(a*3,a*3+3),B=p.slice(b*3,b*3+3),C=p.slice(c*3,c*3+3),u=B.map((v,i)=>v-A[i]),v=C.map((v,i)=>v-A[i]),cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],avg=[0,1,2].map(i=>norm[a*3+i]+norm[b*3+i]+norm[c*3+i]);if(cross.reduce((s,v,i)=>s+v*avg[i],0)<0)idx.push(a,c,b);else idx.push(a,b,c);};
 const tets=[[0,5,1,6],[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6]];
 for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const c=[id(i,j,k),id(i+1,j,k),id(i+1,j+1,k),id(i,j+1,k),id(i,j,k+1),id(i+1,j,k+1),id(i+1,j+1,k+1),id(i,j+1,k+1)];let f=0;for(const q of c)if(dist[q]<0)f++;if(f===0||f===8)continue;
 for(const t of tets){let inn=[],out=[];for(const a of t)(dist[c[a]]<0?inn:out).push(c[a]);if(inn.length===1){tri(...out.map(a=>vertex(a,inn[0])));}else if(inn.length===3){tri(...inn.map(a=>vertex(a,out[0])));}else if(inn.length===2){const a=vertex(inn[0],out[0]),b=vertex(inn[0],out[1]),c0=vertex(inn[1],out[1]),d=vertex(inn[1],out[0]);tri(a,b,c0);tri(a,c0,d);}}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(idx);g.computeBoundingSphere();const m=new T.Mesh(g,mat);m.name=name;return m;
}
function makeMat(name,color,rough=.45,metal=0,vertex=false){return new T.MeshStandardMaterial({name,color,roughness:rough,metalness:metal,vertexColors:vertex});}
function sphere(root,name,mat,p,r,rot=0){const mesh=new T.Mesh(new T.SphereGeometry(1,36,24),mat);mesh.name=name;mesh.position.set(...p);mesh.scale.set(...r);mesh.rotation.z=rot;root.add(mesh);return mesh;}
function curve(root,name,mat,points,r=.016){const p=points.map(x=>new T.Vector3(...x)),path=new T.CatmullRomCurve3(p),m=new T.Mesh(new T.TubeGeometry(path,Math.max(14,points.length*6),r,8,false),mat);m.name=name;root.add(m);return m;}
function ring(root,name,mat,center,R,r,scale=[1,1,1]){const mesh=new T.Mesh(new T.TorusGeometry(R,r,16,96),mat);mesh.name=name;mesh.rotation.x=PI/2;mesh.scale.set(...scale);mesh.position.set(...center);root.add(mesh);return mesh;}
function bandana(root,m){const ringG=new T.TorusGeometry(.424,.063,24,128);const a=ringG.attributes.position,neck=develop(parts.slice(0,2));
 for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i),theta=Math.atan2(y,x),wrinkle=1+.018*sin(theta*8)+.010*cos(theta*13);
  let lo=.08,hi=.82;for(let j=0;j<16;j++){const k=(hi+lo)/2;if(neck(k*cos(theta),1.178, k*sin(theta)+.055)<0)lo=k;else hi=k;}
  const dr=hypot(x,y)-.424,r=(hi+.036+dr)*wrinkle;
  a.setXYZ(i,r*cos(theta),r*sin(theta),z+.013*sin(theta*4));}ringG.computeVertexNormals();const band=new T.Mesh(ringG,m.scarf);band.name='FoldedBandanaCollar';band.rotation.x=PI/2;band.position.set(0,1.178,.055);root.add(band);
 // Bandana is a slightly convex sculpted double-thickness triangular cloth.
 const s=[[-.29,1.179,.400],[.29,1.179,.400],[.192,.979,.497],[.04,.805,.489],[-.192,.974,.497]],g=new T.BufferGeometry(),p=[],ii=[];
 const back=s.map(([x,y,z])=>[x,y,z-.036]),center=[.012,1.012,.516],backC=[.012,1.012,.480];p.push(...center,...backC,...s.flat(),...back.flat());
 for(let k=0;k<s.length;k++){const j=(k+1)%s.length;ii.push(0,j+2,k+2,1,k+2+s.length,j+2+s.length,k+2,j+2+s.length,k+2+s.length,k+2,j+2,j+2+s.length);}
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ii);g.computeVertexNormals();const mesh=new T.Mesh(g,m.scarf);mesh.name='TriangularBandana';root.add(mesh);
 curve(root,'RolledBandanaHem',m.hem,[...s,s[0]].map(([x,y,z])=>[x,y,z+.009]),.013);
 for(let i=0;i<5;i++){const t=i/5;curve(root,'Stitch',m.stitch,[[mix(-.164,.02,t),mix(.994,.831,t),.503],[mix(-.164,.02,t+.10),mix(.994,.831,t+.10),.505]],.0038);}
 // Tiny sculpted acorn badge, a personal motif rather than a branded character.
 sphere(root,'AcornBadgeBody',m.nut,[.03,1.020,.546],[.082,.098,.031]);sphere(root,'AcornBadgeCap',m.nutCap,[.03,1.070,.556],[.083,.044,.034]);curve(root,'AcornBadgeStem',m.nutCap,[[.036,1.099,.558],[.048,1.122,.560],[.070,1.128,.559]],.009);
}
export function createModel(){
 const root=new T.Group();root.name='HazelBear_OriginalCollectible';
 const m={fur:makeMat('Warm caramel sculptural vinyl',0xffffff,.53,0,true),cream:makeMat('Ivory muzzle and pads',0xe7ceaa,.56),ear:makeMat('Soft sage-brown inner ear',0xd9ab83,.55),nose:makeMat('Satin dark cocoa nose',0x51392f,.35),eye:makeMat('Polished black-brown glass inset',0x1b1518,.13,.03),glint:makeMat('Gentle bright eye glint',0xf9f5e5,.27),smile:makeMat('Cocoa mouth sculpting',0x67483b,.53),scarf:makeMat('Sage-green sculpted bandana',0x548d82,.57),hem:makeMat('Lighter stitched hem',0x78a596,.58),stitch:makeMat('Cream stitching',0xc1d3b6,.64),nut:makeMat('Honey-gold acorn badge',0xd5a45f,.37,.07),nutCap:makeMat('Toasted bronze acorn top',0x876043,.54),base:makeMat('Warm matte display base',0xe3d7c4,.79),border:makeMat('Warm brass base trim',0xbca17b,.48,.40)};
 const raw=develop(parts),f=(x,y,z)=>max(raw(x,y,z),.070-y);
 const surfaceZ=(x,y)=>{let lo=-.55,hi=.90;for(let z=hi;z>lo;z-=.018){if(f(x,y,z)<0){lo=z;hi=z+.018;break;}}for(let k=0;k<18;k++){const m=(hi+lo)/2;if(f(x,y,m)<0)lo=m;else hi=m;}return (lo+hi)/2;};
 const pad=(name,mat,x,y,r,rot=0)=>sphere(root,name,mat,[x,y,surfaceZ(x,y)-r[2]*.25],r,rot);
 const furColor=(x,y,z)=>{const base=C(0xbb8355),cheek=0.19*Math.exp(-(((abs(x)-.36)/.115)**2+((y-1.47)/.085)**2+((z-.43)/.17)**2));base.lerp(C(0xd89074),cheek);base.multiplyScalar(.96+.06*Math.sin(y*2.7)+.012*cos(x*9.5)*cos(z*7));return base.toArray();};
 root.add(fieldMesh('WatertightSeamlessBodyAndPaws',f,[[-.99,.05,-.68],[1.02,2.32,.87]],.026,m.fur,furColor));
 for(const s of [-1,1]){
  const e=sphere(root,'InnerEarCup',m.ear,[s*.476,2.012,.181],[.147,.169,.045],s*.16);
  pad('SoftFootPad',m.cream,s*.326,.222,[.172,.132,.033],s*.07);
  for(let j=0;j<3;j++)pad('RoundedToePad',m.ear,s*.326+(j-1)*.095,.365-(j===1?0:.020),[.039,.039,.025]);
 }
 sphere(root,'IvoryBellyInset',m.cream,[0,.68,.358],[.350,.390,.098]);
 const muzzle=develop([{c:[-.10,1.42,.497],r:[.222,.170,.180],k:.07},{c:[.10,1.42,.497],r:[.222,.170,.180],k:.08},{c:[0,1.36,.50],r:[.19,.135,.132],k:.065}]);
 root.add(fieldMesh('SculptedDoubleMuzzle',muzzle,[[-.40,1.18,.35],[.40,1.70,.75]],.019,m.cream));
 for(const s of [-1,1]){
  const eye=sphere(root,'InsetOvalEye',m.eye,[s*.241,1.635,.503],[.077,.10,.049],s*.08);
  sphere(root,'TinyEyeCatchlight',m.glint,[s*.241-.020,1.667,.545],[.018,.022,.007]);
 }
 const nf=develop([{c:[-.035,1.520,.669],r:[.087,.046,.047],k:.038},{c:[.035,1.520,.669],r:[.087,.046,.047],k:.038},{c:[0,1.481,.674],r:[.067,.055,.045],k:.036}]);
 root.add(fieldMesh('LittleHeartLikeNose',nf,[[-.17,1.40,.60],[.17,1.60,.77]],.013,m.nose));
 curve(root,'ShortPhiltrum',m.smile,[[0,1.459,.698],[0,1.431,.694],[0,1.407,.673]],.012);
 for(const s of [-1,1])curve(root,'GentleSmileCorner',m.smile,[[0,1.408,.673],[s*.047,1.382,.664],[s*.106,1.388,.657],[s*.145,1.414,.646]],.012);
 // Warm lighter appliqué on the waving palm, and restrained finger pads.
 pad('WavingPalmPad',m.cream,.700,1.199,[.107,.092,.024],-.14);for(let j=0;j<3;j++)pad('WavingFingerPad',m.ear,.650+j*.069,1.370-j*.027,[.029,.033,.022],-.1);
 bandana(root,m);
 const rearZ=(x,y)=>{let lo=-.9,hi=.1;for(let k=0;k<18;k++){const a=(hi+lo)/2;if(f(x,y,a)<0)hi=a;else lo=a;}return (hi+lo)/2;};
 for(const [name,x,y,r,a] of [['BandanaKnot',.037,1.171,[.091,.069,.064],.16],['BandanaKnotLeftFold',-.077,1.115,[.125,.056,.043],.45],['BandanaKnotRightFold',.155,1.114,[.139,.056,.044],-.45]])sphere(root,name,m.scarf,[x,y,rearZ(x,y)-.022],r,a);
 // Tiny round collector base, chamfered rim and satin brass inlay.
 const profile=[[0,-.055],[.76,-.055],[.87,-.041],[.91,-.012],[.915,.030],[.88,.069],[.845,.075],[0,.075]].map(a=>new T.Vector2(...a));
 const stand=new T.Mesh(new T.LatheGeometry(profile,96),m.base);stand.name='ChamferedCollectorBase';root.add(stand);ring(root,'FineBrassInlay',m.border,[0,.006,0],.906,.013);
 root.scale.setScalar(1.15);return {root};
}

