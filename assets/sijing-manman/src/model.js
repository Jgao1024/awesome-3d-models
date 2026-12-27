import * as T from 'three';

// Independent 3D interpretation of the school-published 2018 front art.
// Thickness, rear and molded-vinyl surface are inferred, not official measurements.
const W=230,CX=332,G=702, M=(a,b,t)=>a+(b-a)*t;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const S=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const V=(x,y,z)=>new T.Vector3((x-CX)/W,(G-y)/W,z/W);
// Each loft section: y, x center, elliptical x radius, depth radius, z center.
const torso=[[100,331,0,1,0],[109,331,49,33,0],[128,333,96,65,0],[159,334,137,94,0],[199,334,162,120,0],[248,334,181,136,0],[287,334,186,140,0],[334,334,184,137,0],[385,333,171,122,0],[433,333,145,101,0],[475,334,117,83,0],[510,336,103,64,0],[535,336,92,45,0],[548,336,80,30,0],[577,336,0,1,0]];
const left=[[410,256,69,93,-1],[450,263,58,73,-1],[480,264,48,54,-2],[500,264,43,45,-2],[522,262,35,39,-3],[545,260,34,40,-4],[568,257,30,40,-4],[605,250,25,36,0],[635,237,28,37,10],[658,215,50,47,20],[674,218,66,52,24],[686,221,66,47,24],[697,237,43,30,20],[701,248,0,1,19]];
const right=[[410,413,69,93,-1],[450,407,58,73,-1],[480,405,48,54,-2],[500,405,43,45,-2],[522,408,37,39,-2],[545,409,36,40,-1],[570,410,31,40,-1],[603,415,28,37,1],[632,430,31,38,12],[657,450,55,49,23],[678,455,65,53,25],[690,450,65,44,24],[698,431,43,28,20],[702,412,0,1,19]];
const curl=[[0,373,0,1,-2],[3,369,23,20,-3],[14,364,39,28,-4],[31,360,48,33,-5],[50,349,49,32,-5],[65,332,46,27,-5],[76,311,32,21,-5],[87,293,14,16,-5],[101,290,13,14,-5],[113,292,15,16,-5],[129,307,24,17,-2],[138,313,0,1,0]];
function profile(rows,y){
 let n=rows.length-1,i=0;while(i<n-1&&y>rows[i+1][0])i++;
 const a=rows[i],b=rows[i+1],p=rows[Math.max(0,i-1)],q=rows[Math.min(n,i+2)],dt=b[0]-a[0],t=clamp((y-a[0])/dt,0,1),t2=t*t,t3=t2*t;
 const f=k=>(2*t3-3*t2+1)*a[k]+(t3-2*t2+t)*dt*(b[k]-p[k])/(b[0]-p[0]||dt)+(-2*t3+3*t2)*b[k]+(t3-t2)*dt*(q[k]-a[k])/(q[0]-a[0]||dt);
 return [f(1),Math.max(.25,f(2)),Math.max(.25,f(3)),f(4)];
}
function section(rows,y){
 const lo=rows[0][0],hi=rows.at(-1)[0];
 if(y<lo||y>hi){const p=y<lo?rows[0]:rows.at(-1);return [p[1],1,1,p[4],y-p[0]];}
 return [...profile(rows,y),0];
}
function loft(p,x,z){const [c,rx,rz,cz,cap]=p;return cap?Math.hypot(x-c,cap,z-cz):(Math.hypot((x-c)/rx,(z-cz)/rz)-1)*Math.min(rx,rz);}
const ell=(x,y,z,a,b,c,rx,ry,rz)=>(Math.hypot((x-a)/rx,(y-b)/ry,(z-c)/rz)-1)*Math.min(rx,ry,rz);
function stick(a,b,r1,r2){const [ax,ay,az]=a,[bx,by,bz]=b,dx=bx-ax,dy=by-ay,dz=bz-az,k=1/(dx*dx+dy*dy+dz*dz);
 return (x,y,z)=>{let t=clamp(((x-ax)*dx+(y-ay)*dy+(z-az)*dz)*k,0,1);return Math.hypot(x-ax-t*dx,y-ay-t*dy,z-az-t*dz)-M(r1,r2,t);};}
const limbs=[
stick([192,366,3],[113,366,4],27,20),stick([120,366,4],[82,352,15],20,20),
stick([53,332,18],[23,251,19],19,20),stick([23,251,19],[20,242,19],20,17),
stick([82,323,11],[106,229,13],18,18),stick([106,229,13],[108,219,13],18,15),
stick([42,345,28],[56,329,40],15,14),stick([63,344,33],[77,335,41],18,16),
stick([43,372,29],[57,364,42],14,14),stick([55,378,34],[74,365,46],14,15),
stick([49,350,41],[83,338,47],15,15),stick([83,338,47],[95,350,46],15,12),
stick([489,329,0],[539,340,6],24,19),stick([539,340,6],[570,332,15],18,20),
stick([551,326,21],[552,286,18],15,12),stick([552,286,18],[548,280,19],12,10),
stick([575,322,24],[615,308,20],15,12),stick([615,308,20],[622,309,18],12,9),
stick([578,334,25],[627,324,23],15,12),stick([578,346,25],[610,347,25],14,12),
stick([571,354,24],[592,354,25],14,13)];
const join=(a,b,s)=>{const h=Math.max(s-Math.abs(a-b),0)/s;return Math.min(a,b)-h*h*s*.25};
function prepare(y){return [section(torso,y),section(left,y),section(right,y),section(curl,y)]}
function field(x,y,z,P=prepare(y)){
 let d=loft(P[0],x,z);
 if(y>475){const lower=join(loft(P[1],x,z),loft(P[2],x,z),M(94,7,S((y-484)/69)));d=M(d,lower,S((y-477)/86));}
 if(y<163)d=join(d,loft(P[3],x,z),14);
 if(y>180&&y<420&&(x<205||x>480)){
  d=join(d,ell(x,y,z,77,354,17,45,45,28),13);
  d=join(d,ell(x,y,z,568,335,20,36,32,25),12);
  for(let i=0;i<limbs.length;i++)d=join(d,limbs[i](x,y,z),i<12?9:8);
 }
 return d;
}
const colors=[[0,0x70c9e1],[120,0x85d0e4],[270,0xa6dcec],[390,0x99d6e8],[505,0x7bcddf],[590,0x62c4da],[702,0x44b6d0]].map(([y,c])=>[y,new T.Color(c)]), shade=new T.Color(0x78cadb);
function color(x,y,z){let i=0;while(i<colors.length-2&&y>colors[i+1][0])i++;return colors[i][1].clone().lerp(colors[i+1][1],S((y-colors[i][0])/(colors[i+1][0]-colors[i][0]))).lerp(shade,.14*clamp(Math.abs(x-334)/210,0,1)+.10*clamp(-z/150,0,1));}
function sculpt(){
 const h=5.8,X=-25,Y=-15,Z=-162,nx=Math.ceil((660-X)/h)+1,ny=Math.ceil((717-Y)/h)+1,nz=Math.ceil((162-Z)/h)+1,xy=nx*ny,n=xy*nz;
 const f=new Float32Array(n),pr=Array.from({length:ny},(_,y)=>prepare(Y+y*h));
 for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)f[z*xy+y*nx+x]=field(X+x*h,Y+y*h,Z+z*h,pr[y]);
 const p=[],nn=[],cc=[],ii=[],cache=new Map(),of=[0,1,1+nx,nx,xy,xy+1,xy+1+nx,xy+nx],tet=[[0,5,1,6],[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6]];
 function xyz(i){const z=Math.floor(i/xy),j=i-z*xy,y=Math.floor(j/nx),x=j-y*nx;return [X+x*h,Y+y*h,Z+z*h]}
 function vert(a,b){const key=a<b?a*n+b:b*n+a;if(cache.has(key))return cache.get(key);const t=clamp(f[a]/(f[a]-f[b]),.004,.996),A=xyz(a),B=xyz(b),x=M(A[0],B[0],t),y=M(A[1],B[1],t),z=M(A[2],B[2],t),P=prepare(y);
  const no=new T.Vector3(field(x+1,y,z,P)-field(x-1,y,z,P),field(x,y-1,z)-field(x,y+1,z),field(x,y,z+1,P)-field(x,y,z-1,P)).normalize();
  const pt=V(x,y,z),c=color(x,y,z),i=p.length/3;p.push(...pt.toArray());nn.push(...no.toArray());cc.push(c.r,c.g,c.b);cache.set(key,i);return i;}
 function tri(a,b,c){const ux=p[3*b]-p[3*a],uy=p[3*b+1]-p[3*a+1],uz=p[3*b+2]-p[3*a+2],vx=p[3*c]-p[3*a],vy=p[3*c+1]-p[3*a+1],vz=p[3*c+2]-p[3*a+2],x=nn[3*a]+nn[3*b]+nn[3*c],y=nn[3*a+1]+nn[3*b+1]+nn[3*c+1],z=nn[3*a+2]+nn[3*b+2]+nn[3*c+2];if((uy*vz-uz*vy)*x+(uz*vx-ux*vz)*y+(ux*vy-uy*vx)*z>0)ii.push(a,b,c);else ii.push(a,c,b);}
 for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
  const id=z*xy+y*nx+x,q=of.map(o=>id+o);if(q.every(i=>f[i]>=0)||q.every(i=>f[i]<0))continue;
  for(const t of tet){const a=[],b=[];for(const i of t)(f[q[i]]<0?a:b).push(q[i]);
   if(a.length===1)tri(vert(a[0],b[0]),vert(a[0],b[1]),vert(a[0],b[2]));
   if(a.length===3)tri(vert(b[0],a[0]),vert(b[0],a[1]),vert(b[0],a[2]));
   if(a.length===2){const u=vert(a[0],b[0]),v=vert(a[0],b[1]),w=vert(a[1],b[0]),r=vert(a[1],b[1]);tri(u,v,w);tri(v,r,w);}
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(nn,3));g.setAttribute('color',new T.Float32BufferAttribute(cc,3));g.setIndex(ii);g.computeBoundingSphere();return g;
}
function faceZ(x,y){const [c,rx,rz,cz]=profile(torso,y);return cz+rz*Math.sqrt(Math.max(.04,1-((x-c)/rx)**2));}
const mat=(color,roughness,clearcoat=.08)=>new T.MeshPhysicalMaterial({color,roughness,metalness:0,clearcoat,clearcoatRoughness:.32});
function addPatch(root,name,p,ii,material){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));for(let j=0;j<ii.length;j+=3){const [a,b,c]=ii.slice(j,j+3),u=p[3*b]-p[3*a],v=p[3*b+1]-p[3*a+1],x=p[3*c]-p[3*a],y=p[3*c+1]-p[3*a+1];if(u*y-v*x<0)[ii[j+1],ii[j+2]]=[ii[j+2],ii[j+1]];}g.setIndex(ii);g.computeVertexNormals();const ob=new T.Mesh(g,material);ob.name=name;root.add(ob);}
function oval(root,name,x,y,rx,ry,a,d,rise,material){const N=64,R=8,p=[],ii=[],ang=a*Math.PI/180,co=Math.cos(ang),si=Math.sin(ang);const put=(i,j,r)=>p.push(...V(i,j,faceZ(i,j)+d+rise*(1-r*r)).toArray());put(x,y,0);
 for(let k=1;k<=R;k++)for(let j=0;j<N;j++){const t=2*Math.PI*j/N,r=k/R,u=r*rx*Math.cos(t),v=r*ry*Math.sin(t);put(x+co*u-si*v,y+si*u+co*v,r);}
 for(let j=0;j<N;j++)ii.push(0,1+j,1+(j+1)%N);
 for(let k=1;k<R;k++)for(let j=0;j<N;j++){const a=1+(k-1)*N+j,b=1+(k-1)*N+(j+1)%N,c=a+N,d=b+N;ii.push(a,b,c,b,d,c);}addPatch(root,name,p,ii,material);}
function bez(A,B,C,D,t){const u=1-t;return [u*u*u*A[0]+3*u*u*t*B[0]+3*u*t*t*C[0]+t*t*t*D[0],u*u*u*A[1]+3*u*u*t*B[1]+3*u*t*t*C[1]+t*t*t*D[1]];}
// Paired Bezier curves and shared corner vertices make the smile a contoured
// surface on the physical head. No fan-folds over the concave smile lip.
function smile(root,name,top,bot,depth,rise,material){
 const N=56,R=10,p=[],ii=[];function put(x,y,r,t){p.push(...V(x,y,faceZ(x,y)+depth+rise*Math.sin(Math.PI*t)*Math.sin(Math.PI*r)).toArray());}
 put(...top[0],0,0);for(let k=1;k<N;k++){const t=k/N,u=bez(...top,t),v=bez(...bot,t);for(let j=0;j<=R;j++){const r=j/R;put(M(u[0],v[0],r),M(u[1],v[1],r),r,t);}}
 const end=p.length/3;put(...top[3],0,1);
 for(let j=0;j<R;j++){ii.push(0,1+j,2+j);const a=1+(N-2)*(R+1)+j;ii.push(a,end,a+1);}
 for(let k=1;k<N-1;k++)for(let j=0;j<R;j++){const a=1+(k-1)*(R+1)+j,b=a+1,c=a+R+1,d=c+1;ii.push(a,b,c,b,d,c);}
 addPatch(root,name,p,ii,material);
}
function line(root,name,pts,r,material){const c=new T.CatmullRomCurve3(pts.map(([x,y])=>V(x,y,faceZ(x,y)+3.5))),g=new T.TubeGeometry(c,36,r/W,8,false);g.deleteAttribute('uv');const ob=new T.Mesh(g,material);ob.name=name;root.add(ob);}
export function createModel(){
 const root=new T.Group();root.name='Manman – sculpted mascot';const vinyl=mat(0xffffff,.46,.17);vinyl.vertexColors=true;const body=new T.Mesh(sculpt(),vinyl);body.name='Continuous pale cyan sculpted vinyl';root.add(body);
 const black=mat(0x131b20,.36,.12),white=mat(0xfbfdfb,.43,.13),pupil=mat(0x050c11,.25,.23),glint=mat(0xffffff,.35,.03),red=mat(0x96253c,.48),pink=mat(0xe49abb,.48);
 for(const [x,y,w,h,tilt,dx,dy] of [[247,250,49,57,24,14,7],[400,245,49,59,23,12,6]]){
  oval(root,'Eye dark rim',x,y,w,h,tilt,2,3,black);
  oval(root,'Sclera',x,y,w-3,h-3,tilt,4.5,8.5,white);
  oval(root,'Pupil',x+dx,y+dy,32,43,tilt,13.5,6,pupil);
  oval(root,'Main eye reflection',x+dx-12,y+dy-23,13.5,15,tilt,18.5,2.2,glint);
  oval(root,'Small eye reflection',x+dx+11,y+dy+28,4.8,5.3,-6,18.4,1.6,glint);
 }
 line(root,'Small arched nose',[[297,307],[302,297],[310,292],[318,295],[324,302]],2.6,black);
 smile(root,'Dark smile lip and cavity',[[240,350],[285,377],[370,369],[420,339]],[[240,350],[315,452],[341,471],[420,339]],2.4,4.5,black);
 smile(root,'Warm mouth interior',[[257,360],[294,380],[370,370],[405,351]],[[257,360],[316,444],[338,456],[405,351]],7.0,.8,red);
 smile(root,'Rounded pink tongue',[[301,399],[319,389],[341,384],[365,384]],[[301,399],[319,424],[333,437],[365,384]],8.1,2.0,pink);
 line(root,'Smile dimple left',[[228,350],[239,346],[243,337]],1.5,black);
 line(root,'Smile dimple right',[[419,350],[416,339],[427,332]],1.5,black);
 return {root,animations:[]};
}
