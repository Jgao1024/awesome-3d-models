import * as T from 'three';

// Independent rounded sculpture based on the verified 2018 front illustration.
// The actual mascot's physical thickness, back and finish have not been documented.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a+(b-a)*t;
const S=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const sq=x=>x*x;
const blend=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
function ellipsoid(x,y,z,cx,cy,cz,rx,ry,rz){
 return (Math.sqrt(sq((x-cx)/rx)+sq((y-cy)/ry)+sq((z-cz)/rz))-1)*Math.min(rx,ry,rz);
}
function capsule(a,b,ra,rb){
 const [x,y,z]=a,[X,Y,Z]=b,dx=X-x,dy=Y-y,dz=Z-z,d2=dx*dx+dy*dy+dz*dz;
 return (px,py,pz)=>{const qx=px-x,qy=py-y,qz=pz-z,t=clamp((qx*dx+qy*dy+qz*dz)/d2,0,1);return Math.sqrt(sq(qx-dx*t)+sq(qy-dy*t)+sq(qz-dz*t))-mix(ra,rb,t);};
}
function sweep(points,radii){
 const sections=[];for(let i=0;i<points.length-1;i++)sections.push(capsule(points[i],points[i+1],radii[i],radii[i+1]));
 return (x,y,z)=>{let d=sections[0](x,y,z);for(let i=1;i<sections.length;i++)d=blend(d,sections[i](x,y,z),.065);return d};
}
function orientedEllipsoid(x,y,z,cx,cy,cz,rx,ry,rz,tilt){
 let co=Math.cos(tilt),si=Math.sin(tilt),u=x-cx,v=y-cy;
 return ellipsoid(co*u+si*v,-si*u+co*v,z-cz,0,0,0,rx,ry,rz);
}
const studies={
 "drop":{cy:1.72,h:1.045,rx:.863,rz:.858,k:.35,kz:.29,face:.0},
 "bubble":{cy:1.70,h:1.005,rx:.89,rz:.91,k:.19,kz:.17,face:.0}
};
const mouth={w:.367,y:1.61};
function mouthEdges(x,w=mouth.w){const u=clamp(x/w,-1,1);return [mouth.y+.118*u*u+.02*u,mouth.y-.285+.403*u*u+.02*u];}
function mouthIndent(x,y){
 if(Math.abs(x)>=mouth.w||y<1.30||y>1.79)return 0;
 const [top,bot]=mouthEdges(x);
 if(y>top||y<bot)return 0;
 const inside=Math.min(y-bot,top-y,(mouth.w-Math.abs(x))*.60);
 return .092*S(inside/.085);
}
function bodySigned(p,x,y,z){
 const u=(y-p.cy)/p.h,fx=1+p.k*clamp(u,-1.3,1.3),fz=1+p.kz*clamp(u,-1.3,1.3);
 const dent=z>0?mouthIndent(x,y)*S((z-.3)/.27):0;
 return (Math.sqrt(sq(x/(p.rx*fx))+u*u+sq((z+dent)/(p.rz*fz)))-1)*Math.min(p.rx,p.rz,p.h);
}
function bodyFront(p,x,y){
 const u=(y-p.cy)/p.h,fx=1+p.k*u,fz=1+p.kz*u;
 return p.rz*fz*Math.sqrt(Math.max(.0001,1-u*u-sq(x/(p.rx*fx))));
}
// V3: the fingers are exact constant-radius capsules: cylindrical shaft + two
// hemispherical caps. No chain of overlapping little balls, no variable-width
// mud-like finger shafts. The palm/root alone gets a small blending fillet.
const armL=sweep([[-.62,1.55,.015],[-.93,1.49,.045],[-1.12,1.52,.125]],[.152,.105,.107]);
const armR=sweep([[.62,1.55,.015],[.94,1.53,.045],[1.11,1.59,.125]],[.152,.105,.107]);
const roundCapsule=(a,b,r)=>capsule(a,b,r,r);
const raisedL=[
 roundCapsule([-1.33,1.716,.158],[-1.53,2.065,.183],.096),
 roundCapsule([-1.175,1.720,.161],[-1.115,2.207,.185],.098)
];
// Two clearly defined curled digits (pinky and ring) under the thumb.
const curledL=[
 roundCapsule([-1.445,1.565,.196],[-1.335,1.596,.239],.082),
 roundCapsule([-1.396,1.420,.175],[-1.273,1.444,.225],.078)
];
const thumbL=roundCapsule([-1.102,1.601,.235],[-1.332,1.662,.289],.093);
function handL(x,y,z){
 let d=orientedEllipsoid(x,y,z,-1.245,1.536,.165,.205,.212,.156,-.20);
 for(const f of raisedL)d=blend(d,f(x,y,z),.032);
 for(const f of curledL)d=blend(d,f(x,y,z),.025);
 return blend(d,thumbL(x,y,z),.026);
}
// Palm open to the right in the reference. Thumb points upward, fingers fan
// out in four regular rounded pads with distinct seams between their tips.
const thumbR=roundCapsule([1.105,1.690,.170],[1.075,1.914,.213],.073);
const fingersR=[
 roundCapsule([1.245,1.743,.166],[1.450,1.762,.193],.062),
 roundCapsule([1.279,1.644,.175],[1.530,1.637,.227],.063),
 roundCapsule([1.256,1.533,.172],[1.461,1.516,.224],.060),
 roundCapsule([1.192,1.432,.170],[1.348,1.426,.214],.058)
];
function handR(x,y,z){
 let d=orientedEllipsoid(x,y,z,1.195,1.570,.165,.204,.216,.151,.18);
 d=blend(d,thumbR(x,y,z),.032);
 for(const f of fingersR)d=blend(d,f(x,y,z),.025);
 return d;
}
// Preserve V2 upper leg/body shape. Rework only the lower footprint into
// outward-facing, lower-profile oval feet with rounded toe and heel.
const legL=sweep([[-.28,.94,.035],[-.32,.63,.015],[-.39,.275,.07]], [.23,.197,.169]);
const legR=sweep([[.28,.94,.035],[.32,.63,.015],[.39,.275,.07]], [.23,.197,.169]);
function footOval(x,y,z,sign){
 const cx=sign*.480,cy=.122,cz=.105,angle=sign*.35,co=Math.cos(angle),si=Math.sin(angle);
 const dx=x-cx,dz=z-cz;
 return ellipsoid(co*dx+si*dz,y-cy,-si*dx+co*dz,0,0,0,.344,.136,.263);
}
function feet(x,y,z){
 let a=blend(legL(x,y,z),footOval(x,y,z,-1),.152),
     b=blend(legR(x,y,z),footOval(x,y,z,1),.152);
 // Softened sole plane (smooth maximum) prevents the previous bulbous shoe.
 return -blend(-Math.min(a,b),y+.004,.018);
}
// Reference head crest is a second small water drop, NOT a thick extension
// of the large head. Reference front measurements: bulb at rows 20–70 has
// x width ~100–115 px; neck at rows 85–105 has x width only 17–29 px.
// Fit a smooth asymmetric drop rather than directly lofting raster rows: the
// latter creates a visible shading ridge where the nearly horizontal bottom
// of the small bulb narrows rapidly into its neck.
const stemCurves=[];
{
 const A=[-.229,2.652,0],B=[-.278,2.86,0],C=[-.137,2.982,.005];
 function station(t){const u=1-t;return A.map((a,i)=>u*u*a+2*u*t*B[i]+t*t*C[i])}
 function radius(t){return .041+.008*t+.020*t*t-.010*Math.sin(Math.PI*t)}
 for(let i=0;i<10;i++)stemCurves.push(capsule(station(i/10),station((i+1)/10),radius(i/10),radius((i+1)/10)));
}
function stem(x,y,z){let d=stemCurves[0](x,y,z);for(let i=1;i<stemCurves.length;i++)d=blend(d,stemCurves[i](x,y,z),.010);return d}
function crest(x,y,z){
 // A true rounded ellipsoidal water drop: narrow, curved tip pointing down-left
 // towards its stalk; full bulb rises upward and right from the tip.
 const angle=.48,co=Math.cos(angle),si=Math.sin(angle),dx=x-.057,dy=y-3.052,
 u=(co*dx+si*dy)/.306,v=-si*dx+co*dy,f=1+.28*clamp(u,-1.2,1.2);
 const bulb=(Math.sqrt(u*u+sq(v/(.176*f))+sq((z-.004)/(.191*f)))-1)*.176;
 return blend(bulb,stem(x,y,z),.069);
}
function skinField(p,x,y,z){
 // The accepted V2 bodySigned() / body profile / face remain unchanged.
 let d=bodySigned(p,x,y,z);
 if(y<1.49)d=blend(d,feet(x,y,z),.245);
 if(y>2.56)d=blend(d,crest(x,y,z),.042);
 if(y>1.10&&y<2.39){
  if(x<-.40)d=blend(d,blend(armL(x,y,z),handL(x,y,z),.052),.126);
  if(x>.40)d=blend(d,blend(armR(x,y,z),handR(x,y,z),.052),.126);
 }
 return d;
}
const palette=[[0,0x5cc6d3],[.55,0x72cdda],[1.15,0x91d7e0],[1.85,0xb2e3eb],[2.4,0xa1dce5],[3.16,0x76cfdf]].map(([y,c])=>[y,new T.Color(c)]);
const cold=new T.Color(0x97d5e0);
function skinColor(x,y,z){
 let i=0;while(i<palette.length-2&&y>palette[i+1][0])i++;
 let c=palette[i][1].clone().lerp(palette[i+1][1],S((y-palette[i][0])/(palette[i+1][0]-palette[i][0])));
 return c.lerp(cold,.08*clamp(Math.abs(x)/1.5,0,1));
}
function sculpt(p,step){
 const X=-1.89,Y=-.115,Z=-1.1,nx=Math.ceil(3.78/step)+1,ny=Math.ceil(3.45/step)+1,nz=Math.ceil(2.23/step)+1,xy=nx*ny,n=xy*nz;
 const f=new Float32Array(n);
 for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)f[z*xy+y*nx+x]=skinField(p,X+x*step,Y+y*step,Z+z*step);
 const a=[],nn=[],cc=[],ii=[],cache=new Map(),of=[0,1,1+nx,nx,xy,xy+1,xy+1+nx,xy+nx],
 tet=[[0,5,1,6],[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6]];
 function xyz(i){const z=Math.floor(i/xy),j=i-z*xy,y=Math.floor(j/nx),x=j-y*nx;return [X+x*step,Y+y*step,Z+z*step]}
 function vert(A,B){const key=A<B?A*n+B:B*n+A;if(cache.has(key))return cache.get(key);
  const t=clamp(f[A]/(f[A]-f[B]),.004,.996),u=xyz(A),v=xyz(B),x=mix(u[0],v[0],t),y=mix(u[1],v[1],t),z=mix(u[2],v[2],t),e=.0025;
  const no=new T.Vector3(skinField(p,x+e,y,z)-skinField(p,x-e,y,z),skinField(p,x,y+e,z)-skinField(p,x,y-e,z),skinField(p,x,y,z+e)-skinField(p,x,y,z-e)).normalize();
  const c=skinColor(x,y,z),i=a.length/3;a.push(x,y,z);nn.push(...no.toArray());cc.push(c.r,c.g,c.b);cache.set(key,i);return i;
 }
 function tri(A,B,C){const ux=a[3*B]-a[3*A],uy=a[3*B+1]-a[3*A+1],uz=a[3*B+2]-a[3*A+2],vx=a[3*C]-a[3*A],vy=a[3*C+1]-a[3*A+1],vz=a[3*C+2]-a[3*A+2],x=nn[3*A]+nn[3*B]+nn[3*C],y=nn[3*A+1]+nn[3*B+1]+nn[3*C+1],z=nn[3*A+2]+nn[3*B+2]+nn[3*C+2];if((uy*vz-uz*vy)*x+(uz*vx-ux*vz)*y+(ux*vy-uy*vx)*z>0)ii.push(A,B,C);else ii.push(A,C,B)}
 for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
   const id=z*xy+y*nx+x,q=of.map(o=>id+o);if(q.every(i=>f[i]>=0)||q.every(i=>f[i]<0))continue;
   for(const t of tet){const A=[],B=[];for(const i of t)(f[q[i]]<0?A:B).push(q[i]);
    if(A.length===1)tri(vert(A[0],B[0]),vert(A[0],B[1]),vert(A[0],B[2]));
    else if(A.length===3)tri(vert(B[0],A[0]),vert(B[0],A[1]),vert(B[0],A[2]));
    else if(A.length===2){const u=vert(A[0],B[0]),v=vert(A[0],B[1]),w=vert(A[1],B[0]),r=vert(A[1],B[1]);tri(u,v,w);tri(v,r,w);}
   }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setAttribute('normal',new T.Float32BufferAttribute(nn,3));g.setAttribute('color',new T.Float32BufferAttribute(cc,3));g.setIndex(ii);g.computeBoundingSphere();return g;
}
const material=(color,roughness,coat=.10)=>new T.MeshPhysicalMaterial({color,roughness,metalness:0,clearcoat:coat,clearcoatRoughness:.28});
function mesh(root,name,a,ii,mat){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));
 for(let j=0;j<ii.length;j+=3){const A=ii[j],B=ii[j+1],C=ii[j+2],ux=a[3*B]-a[3*A],uy=a[3*B+1]-a[3*A+1],vx=a[3*C]-a[3*A],vy=a[3*C+1]-a[3*A+1];if(ux*vy-uy*vx<0)[ii[j+1],ii[j+2]]=[ii[j+2],ii[j+1]];}
 g.setIndex(ii);g.computeVertexNormals();const ob=new T.Mesh(g,mat);ob.name=name;root.add(ob);
}
// Curved inserted ocular lens: each eye is seated into its spherical head,
// its white surface and little pupil are volumes with soft convex highlights.
function oval(root,name,cx,cy,rx,ry,tilt,zfun,mat){
 const R=13,N=80,a=[],ii=[],co=Math.cos(tilt),si=Math.sin(tilt);
 function put(x,y,r){a.push(x,y,zfun(x,y,r))}
 put(cx,cy,0);
 for(let k=1;k<=R;k++)for(let i=0;i<N;i++){const t=i/N*2*Math.PI,r=k/R,u=rx*r*Math.cos(t),v=ry*r*Math.sin(t);put(cx+co*u-si*v,cy+si*u+co*v,r)}
 for(let i=0;i<N;i++)ii.push(0,1+i,1+(i+1)%N);
 for(let k=1;k<R;k++)for(let i=0;i<N;i++){const A=1+(k-1)*N+i,B=1+(k-1)*N+(i+1)%N,C=A+N,D=B+N;ii.push(A,B,C,B,D,C)}
 mesh(root,name,a,ii,mat);
}
function eyes(root,p){
 const ink=material(0x10181b,.34,.11),white=material(0xfffefa,.29,.2),pupil=material(0x070d11,.22,.26),glint=material(0xffffff,.29,.05);
 for(const [x,y,tilt] of [[-.335,2.074,.21],[.325,2.074,.21]]){
  const rx=.234,ry=.259,co=Math.cos(tilt),si=Math.sin(tilt);
  function radius2(u,v){const dx=u-x,dy=v-y;return sq((co*dx+si*dy)/rx)+sq((-si*dx+co*dy)/ry)}
  function lens(u,v){let r2=radius2(u,v);return bodyFront(p,u,v)+.006+.062*Math.pow(Math.max(0,1-r2),.63)}
  oval(root,'Soft dark ocular seam',x,y,rx,ry,tilt,(u,v,r)=>lens(u,v),ink);
  oval(root,'Convex white eye insert',x,y,rx-.012,ry-.012,tilt,(u,v)=>lens(u,v)+.005,white);
  const px=x+.048,py=y-.015,prx=.156,pry=.196;
  function pupilZ(u,v){const dx=u-px,dy=v-py,r2=sq((co*dx+si*dy)/prx)+sq((-si*dx+co*dy)/pry);return lens(u,v)+.009+.017*Math.pow(Math.max(0,1-r2),.65);}
  oval(root,'Convex dark pupil',px,py,prx,pry,tilt,(u,v)=>pupilZ(u,v),pupil);
  oval(root,'Soft large eye catchlight',px-.046,py+.075,.047,.052,-.25,(u,v,r)=>pupilZ(u,v)+.001+.004*(1-r*r),glint);
  oval(root,'Tiny lower eye catchlight',px+.047,py-.10,.018,.019,.22,(u,v,r)=>pupilZ(u,v)+.001+.004*(1-r*r),glint);
 }
}
function mouthMesh(root,p,name,w,topFn,botFn,lift,bulge,mat){
 const N=80,R=12,a=[],ii=[];
 const put=(x,y,t,r)=>{a.push(x,y,bodyFront(p,x,y)-mouthIndent(x,y)+lift+bulge*Math.sin(Math.PI*t)*Math.sin(Math.PI*r))};
 put(-w,topFn(-w),0,0);
 for(let i=1;i<N;i++){const t=i/N,x=mix(-w,w,t),top=topFn(x),bot=botFn(x);for(let j=0;j<=R;j++){const r=j/R;put(x,mix(top,bot,r),t,r)}}
 const end=a.length/3;put(w,topFn(w),1,0);
 for(let j=0;j<R;j++){ii.push(0,1+j,2+j);const A=1+(N-2)*(R+1)+j;ii.push(A,end,A+1)}
 for(let i=1;i<N-1;i++)for(let j=0;j<R;j++){const A=1+(i-1)*(R+1)+j,B=A+1,C=A+R+1,D=C+1;ii.push(A,B,C,B,D,C)}
 mesh(root,name,a,ii,mat);
}
function line(root,p,name,xy,r,mat){
 const pts=xy.map(([x,y])=>new T.Vector3(x,y,bodyFront(p,x,y)+.009));
 const curve=new T.CatmullRomCurve3(pts),g=new T.TubeGeometry(curve,48,r,12,false);g.deleteAttribute('uv');const ob=new T.Mesh(g,mat);ob.name=name;root.add(ob);
}
function face(root,p){
 eyes(root,p);
 const ink=material(0x17252b,.49,.04),mouthDark=material(0x251b23,.53,.04),red=material(0x96364c,.53,.06),pink=material(0xe9a9c5,.50,.06);
 line(root,p,'Small arched nose',[[ -.052,1.827],[-.036,1.864],[0,1.881],[.034,1.866],[.057,1.842]],.012,ink);
 mouthMesh(root,p,'Recessed smile lining',mouth.w,x=>mouthEdges(x)[0],x=>mouthEdges(x)[1],.026,0,mouthDark);
 const w=mouth.w-.027;
 // Narrow lining follows the recessed mouth, leaving the deep border visible.
 const inside=(x,sgn)=>{const [t,b]=mouthEdges(x),mid=(t+b)*.5,half=(t-b)*.43*(1-Math.pow(Math.abs(x/w),14));return mid+sgn*half;};
 mouthMesh(root,p,'Warm curved mouth interior',w,x=>inside(x,1),x=>inside(x,-1),.033,0,red);
 const tw=.165;
 mouthMesh(root,p,'Soft raised tongue',tw,x=>{const u=x/tw;return 1.435-.030*u*u+.015*u},x=>{const u=x/tw;return 1.347+.058*u*u+.015*u},.040,.023,pink);
 line(root,p,'Left smile dimple',[[-.379,1.716],[-.364,1.738],[-.357,1.761]],.008,ink);
 line(root,p,'Right smile dimple',[[.365,1.746],[.371,1.768],[.39,1.775]],.008,ink);
}
export function createStudy(which='drop',step=.0225){
 const p=studies[which],root=new T.Group();root.name='Màn Màn — 2026 V3 reference-proportioned sculpture';
 const vinyl=material(0xffffff,.43,.15);vinyl.vertexColors=true;
 const body=new T.Mesh(sculpt(p,step),vinyl);body.name='Continuous inflated aqua sculpture';root.add(body);
 face(root,p);
 return {root,animations:[]};
}
export function createModel(){return createStudy('drop',.0215)}
