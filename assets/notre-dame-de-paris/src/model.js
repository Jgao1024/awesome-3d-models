import * as T from 'three';
// All local dimensions in metres before display scaling.
const {sin,cos,PI,abs,sqrt}=Math, TAU=PI*2, V=(x,y,z)=>new T.Vector3(x,y,z);
const lerp=(a,b,t)=>a+(b-a)*t, C=(hex,k=1)=>new T.Color(hex).multiplyScalar(k);
const Y=V(0,1,0), Z=V(0,0,1);
const yaw=(x,y,z,a)=>V(x*cos(a)+z*sin(a),y,z*cos(a)-x*sin(a));
const mix=(a,b,t)=>a.clone().lerp(b,t);
const hash=(i,j=0)=>{const v=sin(i*127.1+j*311.7)*43758.5453;return v-Math.floor(v)};
const P={
  plaster:0x8c2a22, red:0xa4261c, darkRed:0x6f201e, wood:0x4e2421, shadow:0x32251f,
  marble:0xdfd8c6, marbleDark:0xa59b8c, granite:0x9b9990, pavement:0xb4afa2,
  glaze:0xc08319, ochre:0x9c5b10, gold:0xdca126, orange:0xce8330,
  blue:0x264e6b, teal:0x3c7768, leaf:0x80a271, indigo:0x263c53, glass:0x303f37,
  lamp:0xc73527, lampDark:0x8d231c, sign:0xb42823, ivory:0xf2e7cf,
};
class Batch{
  p=[]; c=[]; idx=[];
  v(p,color){const i=this.p.length/3;this.p.push(p.x,p.y,p.z);this.c.push(color.r,color.g,color.b);return i;}
  face(color,points,normal){
    const n=points[1].clone().sub(points[0]).cross(points[2].clone().sub(points[0]));
    if(n.lengthSq()<1e-14)throw Error('degenerate polygon');
    if(normal && n.dot(normal)<0)points=[...points].reverse();
    const ids=points.map(p=>this.v(p,color));
    if(ids.length===3)this.idx.push(...ids);
    else if(ids.length===4)this.idx.push(ids[0],ids[1],ids[2],ids[0],ids[2],ids[3]);
    else throw Error('face needs 3 or 4 points');
  }
  surface(cols,rows,point,colour,normal){
    const base=this.p.length/3;
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++)this.v(point(i/cols,j/rows),typeof colour==='function'?colour(i,j):colour);
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const a=base+j*(cols+1)+i,b=a+1,c=b+cols+1,d=c-1;
      this.idx.push(a,b,c,a,c,d);
    }
    if(normal) {
      const i0=this.idx.length-rows*cols*6;const vec=i=>V(...this.p.slice(i*3,i*3+3));
      const a=vec(this.idx[i0]),b=vec(this.idx[i0+1]),c=vec(this.idx[i0+2]);
      if(b.sub(a).cross(c.sub(a)).dot(normal)<0)for(let i=i0;i<this.idx.length;i+=3)[this.idx[i+1],this.idx[i+2]]=[this.idx[i+2],this.idx[i+1]];
    }
  }
  mesh(name,m){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('color',new T.Uint8BufferAttribute(this.c.map(v=>Math.round(255*Math.min(1,Math.max(0,v)))),3,true));g.setIndex(this.idx);g.computeVertexNormals();
    const mesh=new T.Mesh(g,m);mesh.name=name;mesh.castShadow=true;return mesh;
  }
}
function box(b,c,x,y,z,w,h,d,a=0){
  const pp=[];
  for(const k of [-.5,.5])for(const j of [-.5,.5])for(const i of [-.5,.5]){
    const p=yaw(i*w,j*h,k*d,a);p.add(V(x,y,z));pp.push(p);
  }
  for(const ids of [[4,5,7,6],[1,0,2,3],[0,4,6,2],[5,1,3,7],[6,7,3,2],[0,1,5,4]])b.face(c,ids.map(i=>pp[i]));
}
const block=(b,c,a,x,y,z,w,h,d)=>{const p=yaw(x,y,z,a);box(b,c,p.x,p.y,p.z,w,h,d,a)};
function lathe(b,c,x,z,profile,n=16,cap=true){
  for(let j=0;j<profile.length-1;j++){
    const [r,y]=profile[j],[R,Y]=profile[j+1];
    const point=(u,t)=>V(x+lerp(r,R,t)*cos(u*TAU),lerp(y,Y,t),z+lerp(r,R,t)*sin(u*TAU));
    b.surface(n,1,(u,t)=>point(1-u,t),c);
  }
  if(cap)for(const j of [0,profile.length-1]){
    const [r,y]=profile[j],p=V(x,y,z);
    for(let i=0;i<n;i++){const a=TAU*i/n,d=TAU*(i+1)/n;b.face(c,[p,V(x+r*cos(a),y,z+r*sin(a)),V(x+r*cos(d),y,z+r*sin(d))],j===0?V(0,-1,0):Y);}
  }
}
function tube(b,c,pts,r,n=6,frameRef=null){
  const L=pts.length, base=b.p.length/3;
  for(let j=0;j<L;j++){
    const dir=pts[Math.min(L-1,j+1)].clone().sub(pts[Math.max(0,j-1)]).normalize();
    const ref=frameRef ? frameRef.clone() : abs(dir.y)<.9?Y.clone():Z.clone(),u=ref.cross(dir).normalize(),v=dir.clone().cross(u);
    const rad=Array.isArray(r)?r[j]:r;
    for(let i=0;i<n;i++){const a=TAU*i/n;b.v(pts[j].clone().addScaledVector(u,rad*cos(a)).addScaledVector(v,rad*sin(a)),c);}
  }
  for(let j=0;j<L-1;j++)for(let i=0;i<n;i++){
    const a=base+j*n+i,b0=base+j*n+(i+1)%n,c0=b0+n,d=a+n;
    b.idx.push(a,b0,c0,a,c0,d);
  }
}
const rail=(b,c,p,q,r=.08,n=6)=>tube(b,c,[p,q],r,n);
function polygon(b,c,pts,normal=Z){
  const v2=pts.map(p=>new T.Vector2(p.x,p.y)),tris=T.ShapeUtils.triangulateShape(v2,[]);
  for(const f of tris)b.face(c,f.map(i=>pts[i]),normal);
}
function ellipseFace(b,c,x,y,rx,ry,z,n=32){
  for(let i=0;i<n;i++){const a=TAU*i/n,k=TAU*(i+1)/n;b.face(c,[V(x,y,z),V(x+rx*cos(a),y+ry*sin(a),z),V(x+rx*cos(k),y+ry*sin(k),z)],Z);}
}

// Shared original architectural primitives: independently parameterized roofs,
// carved railings, posts and timber. Dimensions use metres before gallery scaling.
const K={...P,stone:0xc8c0ab,stain:0x77766e,brass:0xb88a39,bronze:0x514d3a,verd:0x426157,sky:0x244669,cyan:0x326c75};
const matDef={stone:['Hand weathered pale limestone and marble',.86,0],pave:['Stone paving and aged masonry',.96,0],wood:['Vermilion painted timber',.61,.02],trim:['Blue-green painted brackets and gilding',.51,.10],tile:['Ochre-yellow glazed ceramic',.43,.12],dark:['Recessed wood and opaque screens',.82,0],metal:['Aged bronze fittings',.54,.67],green:['Ground and foliage',.87,0]};
const materialSet=()=>Object.fromEntries(Object.entries(matDef).map(([k,[name,roughness,metalness]])=>[k,new T.MeshStandardMaterial({name,roughness,metalness,vertexColors:true})]));
function regroup(root,m,name,fn){const b=Object.fromEntries(Object.keys(m).map(k=>[k,new Batch()]));fn(b);const g=new T.Group();g.name=name;for(const k in b)if(b[k].idx.length)g.add(b[k].mesh(name+'_'+k,m[k]));root.add(g);}
function floorTile(b,W,D,Y,z=0,step=2.8){box(b.pave,C(K.pavement,.91),0,Y-.19,z,W,.38,D);
 const n=Math.ceil(W/step),m=Math.ceil(D/step);for(let i=0;i<n;i++)for(let j=0;j<m;j++){const w=W/n,d=D/m,x=-W/2+(i+.5)*w,Z=z-D/2+(j+.5)*d;
 box(b.pave,C(K.pavement,.85+.19*hash(i,j)),x,Y+.014,Z,w-.032,.028,d-.032);}}
function stonePost(b,p,y,scale=1){const{x,z}=p;
 box(b.stone,C(K.stone,.94),x,y+.105*scale,z,.56*scale,.21*scale,.53*scale);
 box(b.stone,C(K.marble,.95),x,y+.66*scale,z,.35*scale,1.11*scale,.34*scale);
 box(b.stone,C(K.marbleDark,.95),x,y+1.22*scale,z,.45*scale,.13*scale,.45*scale);
 lathe(b.stone,C(K.marble,1.02),x,z,[[.20*scale,y+1.24*scale],[.25*scale,y+1.34*scale],[.216*scale,y+1.43*scale],[.15*scale,y+1.58*scale],[.06*scale,y+1.64*scale]],10);
 for(let j=0;j<3;j++){const yy=y+(1.25+j*.085)*scale;lathe(b.stone,C(K.marble,.86+j*.035),x,z,[[.214*scale,yy],[.216*scale,yy+.026*scale]],10,false);}
}
function railing(b,A,B,step=2.28,scale=1,open=false){const n=Math.max(1,Math.round(A.distanceTo(B)/step)),d=B.clone().sub(A),dm=V(d.x,0,d.z),angle=Math.atan2(-dm.z,dm.x),Ni=dm.length()/n,rot=V(cos(angle),0,-sin(angle)),normal=V(sin(angle),0,cos(angle));
 for(let i=0;i<=n;i++){const p=A.clone().lerp(B,i/n);stonePost(b,p,p.y,scale);}
 if(Math.abs(d.y)>.15){const a=A.clone().add(V(0,.29*scale,0)),q=B.clone().add(V(0,.29*scale,0)),u=A.clone().add(V(0,1.12*scale,0)),v=B.clone().add(V(0,1.12*scale,0));rail(b.stone,C(K.marble,.93),a,q,.12*scale,5);rail(b.stone,C(K.marble,.97),u,v,.12*scale,7);return;}
 for(let i=0;i<n;i++){const p=A.clone().lerp(B,(i+.5)/n),w=Ni-.35*scale;box(b.stone,C(K.marble,.95),p.x,p.y+.24*scale,p.z,w,.19*scale,.24*scale,angle);
 box(b.stone,C(K.marble,.99),p.x,p.y+1.10*scale,p.z,w,.145*scale,.28*scale,angle);
 if(!open){box(b.stone,C(K.marble,.90),p.x,p.y+.61*scale,p.z,w,.50*scale,.16*scale,angle);
  for(const side of [-1,1]){const q=p.clone().addScaledVector(normal,.107*side);const ps=[q.clone().addScaledVector(rot,-w*.36).add(V(0,.43*scale,0)),q.clone().addScaledVector(rot,w*.36).add(V(0,.43*scale,0)),q.clone().addScaledVector(rot,w*.26).add(V(0,.78*scale,0)),q.clone().addScaledVector(rot,-w*.26).add(V(0,.78*scale,0))];
   for(let k=0;k<4;k++)rail(b.stone,C(K.marbleDark,.99),ps[k],ps[(k+1)%4],.024*scale,4);
   for(let k=0;k<4;k++){const Q=q.clone().addScaledVector(rot,w*(k/4-.36)).add(V(0,.6*scale,0));const end=Q.clone().addScaledVector(rot,w*.14).add(V(0,.06*scale,0));rail(b.stone,C(K.marble,.82),Q,end,.035*scale,4);}
 }}}
}
function profBlock(b,w,d,Y,H){
 const levels=[[0,.35],[.09,.44],[.19,.25],[.23,.03],[.63,.02],[.75,.24],[.84,.42],[.92,.35],[1,.48]];
 for(let i=0;i<levels.length-1;i++){const [t,k]=levels[i],[T,l]=levels[i+1],y=Y+H*t,Y2=Y+H*T,W=w/2+k,D=d/2+k,WW=w/2+l,DD=d/2+l;
  for(const a of[0,PI/2,PI,PI*1.5]){const f=(u,Y,x,z)=>yaw(u*x,Y,z,a),x=abs(cos(a))>.5?W:D,z=abs(cos(a))>.5?D:W,X=abs(cos(a))>.5?WW:DD,Z2=abs(cos(a))>.5?DD:WW;
  const n=Math.max(1,Math.round(x*2/2.6));for(let j=0;j<n;j++){const l=-1+2*j/n,r=-1+2*(j+1)/n;const A=f(l,y,x,z),B=f(r,y,x,z),D1=f(l,Y2,X,Z2),E=f(r,Y2,X,Z2);b.stone.face(C(K.stone,(i===3?.88:1.0)*(.87+.17*hash(j,i+Math.floor(Y)))),[A,B,E,D1],yaw(0,0,1,a));}
 }}
 box(b.stone,C(K.marble,.94),0,Y+H-.009,0,w+.85,.04,d+.85);}
function flight(b,x,z,y,Y,run,w,angle=0,central=false,rails=true){
 const n=Math.max(3,Math.round((Y-y)/.19)),d=run/n,h=(Y-y)/n;const pt=(u,v,k)=>yaw(x+u,v,z+k,angle);
 for(let j=0;j<n;j++){const u=j/n,lo=y+(j+.05)*h,hi=y+(j+1)*h,Z0=run-j*d,Z1=Z0-d;
  if(central){
   for(const side of [-1,1]){const p=pt(side*w*.35,lo-.1,(Z0+Z1)/2);box(b.stone,C(K.stone,.83+.15*hash(j,side)),p.x,p.y,p.z,w*.28,.21,d+.018,angle);}
  }else{const p=pt(0,lo-.10,(Z0+Z1)/2);box(b.stone,C(K.stone,.79+.18*hash(j)),p.x,p.y,p.z,w,.21,d+.018,angle);}
  const sideN=yaw(0,0,1,angle);const a=pt(-w/2,lo,Z1),c=pt(w/2,lo,Z1),E=pt(w/2,hi,Z1),D=pt(-w/2,hi,Z1);b.stone.face(C(K.marbleDark,.81+.13*hash(j,3)),[a,c,E,D],sideN);
 }
 if(central){const a=pt(-w*.18,y+.055,run),c=pt(w*.18,y+.055,run),d=pt(w*.18,Y+.04,0),e=pt(-w*.18,Y+.04,0);b.stone.face(C(K.marble,.94),[a,c,d,e],Y?V(0,1,0):V(0,1,0));for(let i=0;i<9;i++){const z0=run*(i+.5)/9,yy=lerp(Y,y,z0/run)+.113;const p=pt(0,yy,z0);const q=Array.from({length:13},(_,k)=>{const t=k*TAU/12;return pt(.37*w*.4*cos(t),yy-.40*sin(t)*(Y-y)/run,z0+.40*sin(t));});
 tube(b.stone,C(K.marbleDark,.95),q,.032,5);}}
 if(rails){const f=(s)=>railing(b,pt(s*w*.515,y,run),pt(s*w*.515,Y,0),2.35,0.79,true);f(-1);f(1);}
}
function paintFrieze(b,A,half,z,lo,n,h=.88){
 const bay=half*2/n;block(b.trim,C(K.indigo,.78),A,0,lo+h*.5,z,half*2,h,.63);
 for(const t of [.06,.94])block(b.trim,C(K.gold,.80),A,0,lo+h*t,z+.345,half*2,.036,.035);
 for(let i=0;i<n;i++){const x=-half+bay*(i+.5);block(b.trim,C(i%2?K.teal:K.blue,.88),A,x,lo+h*.5,z+.34,bay-.065,h*.80,.05);
  const pts=Array.from({length:17},(_,j)=>{const a=TAU*j/16;return yaw(x+bay*.31*cos(a),lo+h*(.50+.26*sin(a)),z+.381,A);});tube(b.trim,C(K.gold,.88),pts,.024,4);
  const c=yaw(x,lo+h*.52,z+.402,A);for(let j=0;j<5;j++){const a=TAU*j/5,p=c.clone().add(yaw(bay*.11*cos(a),h*.15*sin(a),0,A));rail(b.trim,C(K.gold,1.02),c,p,.036,5);}
  for(const s of [-1,1]){const x0=x+s*bay*.36;block(b.trim,C(K.teal),A,x0,lo+h*.49,z+.365,bay*.12,h*.61,.07);const p=yaw(x0,lo+h*.5,z+.409,A);const pts=Array.from({length:9},(_,k)=>{const a=k*TAU/8;return p.clone().add(yaw(bay*.039*cos(a),h*.15*sin(a),0,A));});tube(b.trim,C(K.gold,.88),pts,.024,4);}
 }
}
function bracketRow(b,A,w,z,y,n,s=1){for(let k=0;k<=n;k++){const x=lerp(-w,w,k/n);for(const [dx,dy,W,H,clr] of [[0,.02,.56,.40,K.blue],[.12,.32,1.02,.20,K.teal],[.28,.57,1.43,.20,K.blue],[.47,.84,1.75,.18,K.teal],[.65,1.07,2.10,.16,K.indigo]]){
 block(b.trim,C(clr,.78+.08*hash(k,dy*20)),A,x,y+dy*s,z+dx*s,W*s,H*s,.85*s);
 block(b.trim,C(K.gold,.91),A,x,y+(dy+.08)*s,z+(dx+.447)*s,W*s*.82,.048*s,.045*s);
 }block(b.wood,C(K.darkRed,.82),A,x,y+1.25*s,z+.6*s,2.03*s,.16*s,1.48*s);}}
function timberPost(b,x,z,y,Y,r){lathe(b.stone,C(K.stone,.99),x,z,[[r*1.23,y],[r*1.40,y+.115],[r*1.24,y+.25],[r*1.06,y+.31]],16);
 lathe(b.wood,C(K.red,.90+.07*hash(x,z)),x,z,[[r,y+.31],[r*.99,y+(Y-y)*.25],[r*.945,y+(Y-y)*.73],[r*.94,Y]],20);
 lathe(b.wood,C(K.darkRed,.95),x,z,[[r*.99,Y-.14],[r*1.06,Y-.065],[r*1.07,Y+.025]],16);}
function latticeBay(b,A,x,z,y,Y,w,dark=false){
 const h=Y-y,cz=z,cf=dark?K.shadow:K.darkRed;
 block(b.wood,C(cf,.91),A,x,y+h*.50,cz,w,h,.23);
 const n=4;for(let i=0;i<n;i++){
 const W=(w-.24)/n,xx=x+(i-1.5)*W;
 block(b.wood,C(K.red,.79+.13*hash(i,x)),A,xx,y+h*.19,cz+.15,W-.08,h*.33,.11);
 block(b.dark,C(K.shadow,.71),A,xx,y+h*.67,cz+.143,W-.10,h*.565,.055);
 const rows=7,cols=3;
 for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){
 const X=xx+(k-1)*(W-.13)/cols,m=y+h*(.405+(j+.5)*.545/rows),ww=(W-.13)/cols*.48,hh=h*.545/rows*.47;
 const pts=[yaw(X-ww,m,cz+.198,A),yaw(X,m-hh,cz+.20,A),yaw(X+ww,m,cz+.198,A),yaw(X,m+hh,cz+.198,A)];
 for(let i=0;i<4;i++)rail(b.wood,C(K.darkRed,.95),pts[i],pts[(i+1)%4],Math.min(.035,w*.012),4);}
 for(const s of [-1,1]){
 const x1=xx+s*(W/2-.042);block(b.wood,C(K.red,.88),A,x1,y+h*.5,cz+.20,.083,h,.15);
 }for(const t of [.055,.32,.365,.955])block(b.wood,C(K.darkRed),A,xx,y+h*t,cz+.224,W-.06,.069,.11);
 // Simplified raised central medallion in lower gilded wood panel.
 const p=Array.from({length:15},(_,i)=>{const a=TAU*i/14;return yaw(xx+(W-.10)*.30*cos(a),y+h*(.19+.105*sin(a)),cz+.223,A);});
 tube(b.trim,C(K.ochre,.89),p,.023,4);
 }
}
function roofPoint(o,s,u,t){const xx=lerp(o.x,o.X,t),zz=lerp(o.z,o.Z,t),h=o.y+o.h*(.16*t+.84*t*t)+o.lift*Math.pow(abs(u),11)*Math.pow(1-t,2);return s===0?V(u*xx,h,zz):s===1?V(xx,h,-u*zz):s===2?V(-u*xx,h,-zz):V(-xx,h,u*zz);}
function tileRoof(b,o){
 const col=o.color||K.glaze;
 for(let side=0;side<4;side++){const n=Math.round(2*(side%2===0?o.x:o.z)/(o.spacing||.50)),m=o.h>6?11:7,face=(u,t)=>roofPoint(o,side,u,t);
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){const u=-1+2*i/n,U=-1+2*(i+1)/n,t=j/m,T1=(j+1)/m;const a=face(u,t),q=face(U,t),r=face(U,T1),s=face(u,T1);const cc=C(col,.85+.26*hash(i*3+side,j*2));
   if(s.distanceTo(r)<.0001)b.tile.face(cc,[a,q,r],Y);
   else b.tile.face(cc,[a,q,r,s],Y);}
  for(let i=0;i<=n;i++){const u=-1+2*i/n,steps=m,path=Array.from({length:steps+1},(_,k)=>face(u,k/steps).add(V(0,.045,0)));const ratio=side%2===0?o.X/o.x:o.Z/o.z,r0=(o.spacing||.50)*.215,ra=path.map((p,j)=>r0*lerp(1,Math.max(.032,ratio),j/steps));
   tube(b.tile,C(o.tileBright||K.gold,.85+.19*hash(i,side+20)),path,ra,5);
   for(let j=1;j<steps;j+=3){const p=path[j],q=p.clone().lerp(path[j+1],.07);rail(b.tile,C(o.joint||K.ochre,.93),p,q,ra[j]*1.09,5);}
  }
  const normal=side===0?Z:side===1?V(1,0,0):side===2?V(0,0,-1):V(-1,0,0);
  const edge=Array.from({length:n+1},(_,i)=>face(-1+2*i/n,0).add(V(0,-.052,0)));tube(b.tile,C(col,1.04),edge,.12,7);
  for(let i=0;i<n;i++){const u=-1+2*i/n,U=-1+2*(i+1)/n,a=face(u,0),q=face(U,0);b.wood.face(C(K.darkRed,.66),[a,q,q.clone().add(V(0,-.28,0)),a.clone().add(V(0,-.28,0))],normal);
   const p=face((u+U)/2,0).add(V(0,-.105,0)),Q=face((u+U)/2,.105).add(V(0,-.28,0));rail(b.wood,C(o.joint|| (i%3===0?K.red:K.indigo),.78),p,Q,.074,4);}
  const path=Array.from({length:18},(_,i)=>face(1,i/17).add(V(0,.13,0)));tube(b.tile,C(o.tileBright||K.ochre,1.02),path,path.map((_,i)=>lerp(.235,.18,i/17)),9);
  tube(b.tile,C(o.ridge||K.gold,.92),path.map(v=>v.clone().add(V(0,.18,0))),.056,6);
  const beasts=o.beasts??6;
  for(let j=0;j<beasts;j++){const u=.028+j*.024,p=face(1,u).add(V(0,.14,0)),q=face(1,u+.015),v=q.sub(p).normalize();const s=(1-j*.034)*(o.beastScale||1);
   const base=V(p.x,p.y,p.z);lathe(b.tile,C(col,1.11),p.x,p.z,[[.13*s,p.y],[.18*s,p.y+.14*s],[.14*s,p.y+.38*s],[.09*s,p.y+.53*s]],9);
   rail(b.tile,C(K.gold,1.03),p.clone().add(V(0,.40*s,0)),p.clone().addScaledVector(v,-.18*s).add(V(0,.55*s,0)),.092*s,6);}
 }
 const yy=o.y+o.h;
 if(o.Z>.025)box(b.dark,C(K.darkRed,.6),0,yy-.055,0,o.X*2,.14,o.Z*2);
 else{
 box(b.tile,C(o.color||K.ochre,1.13),0,yy+.085,0,o.X*2,.39,.56);rail(b.tile,C(K.gold,1.12),V(-o.X,yy+.35,0),V(o.X,yy+.35,0),.10,8);
 for(const s of [-1,1]){const sz=o.chiwen||1.0,a=V(s*o.X,yy+.05,0),p=[[0,0],[.12,.34],[.38,.58],[.31,.83],[.06,1.05],[-.17,.84],[-.13,.64],[.07,.65]].map(([U,Y])=>V(s*(o.X+U*sz),yy+Y*sz,0));tube(b.tile,C(col,1.06),p,p.map((_,i)=>sz*(.155-.007*i)),10,Z);
  for(const sign of [-1,1]){const a=V(s*(o.X+.20*sz),yy+.70*sz,sign*.10*sz);rail(b.tile,C(K.gold,1.02),a,a.clone().add(V(-s*.28*sz,.19*sz,sign*.12*sz)),.065*sz,6);}
 }}
}
function plaque(b,text,x,y,z,w,h,horizontal=false){box(b.wood,C(K.darkRed,.95),x,y,z,w+.22,h+.22,.22);box(b.trim,C(K.gold,.98),x,y,z+.15,w+.08,h+.08,.10);box(b.trim,C(K.indigo),x,y,z+.222,w-.13,h-.13,.068);
 const glyph={太:[[.16,.69,.86,.69],[.52,.93,.48,.58,.18,.14],[.49,.56,.82,.12],[.48,.37,.60,.24]],和:[[.14,.79,.50,.93],[.10,.61,.55,.61],[.32,.88,.32,.12],[.31,.59,.10,.29],[.33,.56,.52,.33],[.62,.71,.92,.71,.92,.22,.62,.22,.62,.71]],殿:[[.10,.90,.56,.90,.56,.70,.16,.70,.16,.34,.06,.13],[.22,.60,.55,.60],[.24,.48,.56,.48],[.33,.66,.33,.33],[.46,.65,.46,.33],[.20,.32,.56,.32],[.27,.28,.15,.12],[.48,.28,.56,.14],[.65,.87,.85,.87,.85,.64,.95,.57],[.66,.48,.91,.48,.80,.27,.58,.14],[.66,.44,.79,.25,.96,.12]],黄:[[.12,.77,.88,.77],[.32,.95,.32,.64],[.68,.95,.68,.64],[.05,.61,.95,.61],[.23,.52,.78,.52,.78,.24,.23,.24,.23,.52],[.50,.57,.50,.22],[.27,.37,.74,.37],[.34,.19,.13,.06],[.66,.17,.87,.06]],鹤:[[.10,.84,.48,.84,.49,.52,.16,.52],[.26,.90,.26,.19],[.14,.40,.49,.40],[.10,.21,.48,.30],[.59,.82,.84,.84,.79,.92],[.57,.81,.58,.54,.88,.54,.88,.34,.57,.34],[.82,.53,.92,.22,.64,.16],[.56,.12,.96,.12]],楼:[[.11,.68,.42,.68],[.27,.93,.27,.11],[.24,.61,.10,.31],[.29,.62,.41,.40],[.68,.95,.68,.60],[.48,.80,.92,.80],[.53,.91,.82,.66],[.57,.65,.87,.90],[.50,.58,.92,.58],[.65,.57,.53,.27,.87,.16],[.49,.37,.90,.37],[.78,.35,.69,.18,.48,.08]],钟:[[.12,.89,.29,.66],[.09,.68,.45,.68],[.10,.51,.40,.51],[.25,.64,.25,.18,.43,.29],[.09,.38,.45,.38],[.51,.62,.9,.62,.9,.28,.51,.28,.51,.62],[.70,.94,.70,.13]],鼓:[[.10,.79,.48,.79],[.29,.95,.29,.58],[.12,.61,.46,.61,.46,.37,.12,.37,.12,.61],[.13,.22,.49,.25],[.22,.37,.35,.25],[.60,.89,.87,.89,.85,.65],[.56,.63,.93,.63],[.63,.58,.91,.58,.78,.25,.55,.13],[.64,.51,.75,.30,.92,.15]]};
 const len=text.length,s=horizontal?Math.min(h*.72,w*.84/len):Math.min(w*.62,h*.83/len);for(let i=0;i<len;i++){const k=glyph[text[i]]||[],cy=horizontal?y:y+(len/2-i-.5)*s,cx=horizontal?x+(i-len/2+.5)*s:x;for(const stroke of k){const ps=[];for(let j=0;j<stroke.length;j+=2)ps.push(V(cx+(stroke[j]-.5)*s,cy+(stroke[j+1]-.5)*s,z+.273));tube(b.trim,C(K.gold,1.02),ps,s*.031,5);}}
}
function bronzeVessel(b,x,y,z,s=1){const q=[[.19,0],[.24,.10],[.27,.21],[.34,.44],[.43,.73],[.42,.97],[.31,1.02],[.47,1.09],[.46,1.18]];
 lathe(b.metal,C(K.bronze,.89),x,z,q.map(([r,y0])=>[r*s,y+y0*s]),18);
 for(let k=0;k<3;k++){const p=TAU*k/3;rail(b.metal,C(K.bronze,.88),V(x+.29*s*cos(p),y+.36*s,z+.29*s*sin(p)),V(x+.35*s*cos(p),y+.016,z+.35*s*sin(p)),.115*s,8);}
 for(const sg of [-1,1]){const pts=Array.from({length:13},(_,i)=>{const a=TAU*i/12;return V(x+sg*(.43+.19*cos(a))*s,y+s*(1.12+.28*sin(a)),z);});tube(b.metal,C(K.verd,.78),pts,.080*s,7);}
}


// Notre-Dame de Paris: complete roof and 19th-century spire silhouette.
// Historical exterior interpretation (not a dated post-restoration survey).
// West facade 41 m x 69 m; 127 m length, nave 33 m, spire 96 m.
// +Z west / main portals; rear apse points toward -Z.
const N={cream:0xc4b89f,stone:0xc1b59a,light:0xd3c5aa,shade:0x767061,grout:0x948b77,tan:0xb4a991,weather:0x9c927e,roof:0x7f8785,lead:0x9da29d,glass:0x283b4a,purple:0x3e3854,blue:0x253c58,amber:0x826749,dark:0x211f22,bronze:0x49645c};
const M2={stone:['Weathered Lutetian limestone',.92,0],pave:['Paving and limestone courses',.93,0],wood:['Dark brown carved doors',.78,.01],trim:['Cut limestone tracery and sculpture',.84,0],tile:['Standing-seam aged lead roofs',.64,.35],dark:['Deep recessed glazing and apertures',.43,.09],metal:['Patinated copper ornament and leadwork',.49,.48],green:['Plaza',.93,0]};
const mat2=()=>Object.fromEntries(Object.entries(M2).map(([k,[name,roughness,metalness]])=>[k,new T.MeshStandardMaterial({name,roughness,metalness,vertexColors:true})]));
function stoneColor(i,j,k=1){return C(N.stone,.77+.22*hash(i,j*7+k));}
function blockStone(b,x,y,z,w,h,d,a=0){box(b.stone,C(N.stone,.97),x,y,z,w,h,d,a);
 for(const A of [0,PI/2,PI,-PI/2]){const X=abs(cos(A))>.5?w:d,Z0=abs(cos(A))>.5?d:w,origin=V(x,y,z),p=(u,v,pad)=>yaw(u,v,Z0*.5+pad,A).add(origin),rows=Math.ceil(h/.84),cols=Math.ceil(X/1.46),normal=yaw(0,0,1,A);
 for(let j=0;j<rows;j++){const lo=-h/2+h*j/rows+.010,hi=-h/2+h*(j+1)/rows-.010;for(let i=0;i<cols;i++){const a=-X/2+X*i/cols+.012,B=-X/2+X*(i+1)/cols-.012;if(B<=a||hi<=lo)continue;b.stone.face(stoneColor(i,j,Math.floor(x+z)),[p(a,lo,.016),p(B,lo,.016),p(B,hi,.016),p(a,hi,.016)],normal);}}
 }}
function arco(r,h,x){const c=(h*h-r*r)/(2*r);return sqrt(Math.max(0,(r+c)**2-(abs(x)+c)**2));}
function arcWidth(r,h,u){const c=(h*h-r*r)/(2*r);return Math.max(0,sqrt(Math.max(0,(r+c)**2-u*u))-c);}
function archPath(x,y,z,r,ys,h,A=0,n=24){const p=(u,Y)=>yaw(x+u,y+Y,z,A),pts=[p(-r,0),p(-r,ys)];for(let j=1;j<=n;j++){const u=lerp(-r,r,j/n);pts.push(p(u,ys+arco(r,h,u)));}pts.push(p(r,0));return pts;}
function pointed(b,A,x,z,base,w,spring,h,opt={}){
 const r=w/2,front=z,back=z-(opt.depth||.18),normal=yaw(0,0,1,A),p=(u,Y,d=0)=>yaw(x+u,base+Y,front+d,A),nr=opt.n||18,depth=opt.depth||.18;
 // Opaque stained glass or entry door is deliberately recessed. The opening
 // is separately bordered with layered limestone moulding, not a black decal.
 const fill=opt.door?0x4c4438:opt.open?N.dark:N.glass,cc=C(fill,.88);
 if(!opt.open||opt.open){
  b.dark.face(cc,[p(-r,0,-depth),p(r,0,-depth),p(r,spring,-depth),p(-r,spring,-depth)],normal);
  for(let i=0;i<nr;i++){const u=lerp(-r,r,i/nr),U=lerp(-r,r,(i+1)/nr),a=arco(r,h,u),q=arco(r,h,U);b.dark.face(C(fill,.83+.19*hash(i,13)),[p(u,spring,-depth),p(U,spring,-depth),p(U,spring+q,-depth),p(u,spring+a,-depth)].filter((v,j,ar)=>!(j===3&&v.distanceTo(ar[0])<1e-5)).filter((v,j,ar)=>!(j===2&&v.distanceTo(ar[1])<1e-5)),normal);}
 }
 for(let i=0;i<=nr;i++){const u=lerp(-r,r,i/nr),q=arco(r,h,u);if(i===nr)break;const U=lerp(-r,r,(i+1)/nr),Q=arco(r,h,U);
 const P0=p(u,spring+q),P1=p(U,spring+Q),L=p(u,spring+q,-depth),R=p(U,spring+Q,-depth);b.trim.face(C(N.shade,.99),[P0,P1,R,L],normal);}
 for(const s of [-1,1])b.trim.face(C(N.shade,.95),[p(s*r,0),p(s*r,spring),p(s*r,spring,-depth),p(s*r,0,-depth)],yaw(-s,0,0,A));
 const rings=opt.rings||2,frame=opt.frame||.16;
 for(let j=0;j<rings;j++){const d=j*frame*.77,rr=r+d,hh=h+d*.80,path=archPath(x,base-.015,z+.028+d*.18,rr,spring+d*.14,hh,A,nr*2);
 tube(b.trim,C(j%2?N.light:N.stone,.91+j*.035),path,frame*.58,6);}
 if(opt.door){for(let j=0;j<2;j++){const u=(j-.5)*w*.79;block(b.wood,C(0x604b39,.95),A,x+u,base+spring*.37,z-.115,w*.38,spring*.74,.12);
  for(let k=0;k<7;k++){block(b.dark,C(0x3f3329),A,x+u+(k-3)*w*.047,base+spring*.37,z-.033,.026,spring*.70,.05);}
  for(const y0 of [base+spring*.18,base+spring*.64])block(b.metal,C(0x60513d,.84),A,x+u,y0,z-.005,w*.37,.062,.05);}
 // Sculpted pale tympanum above the double doors, multiple narrative registers.
 const Y0=spring*.71;for(let i=0;i<nr;i++){const u=lerp(-r*.98,r*.98,i/nr),U=lerp(-r*.98,r*.98,(i+1)/nr);
 const A=arco(r,h,u),B=arco(r,h,U);b.trim.face(C(N.tan,.92+.09*hash(i,7)),[p(u,Y0,-depth+.045),p(U,Y0,-depth+.045),p(U,spring+B,-depth+.045),p(u,spring+A,-depth+.045)],normal);}
 for(const yy of [Y0,spring*.95,spring+h*.25,spring+h*.53]){const ww=yy<spring?w*.92:arcWidth(r,h,yy-spring)*2*.92;if(ww>.45)block(b.trim,C(N.light,.97),A,x,base+yy,z-depth+.13,ww,.12,.16);}
 const tym=archPath(x,base+spring*.75,z-.09,r*.78,.75,h*.42,A,24);tube(b.trim,C(N.light,.86),tym,.06,5);
 for(const sg of [-1,1])for(let j=0;j<4;j++){const x0=x+sg*(r+.10+j*.24),pos=yaw(x0,base,z+.05,A);
  lathe(b.trim,C(N.light,.95),pos.x,pos.z,[[.13,base],[.16,base+.21],[.13,base+.34],[.088,base+spring*.88],[.14,base+spring*.91]],9);}
 // Tiny individual bosses along archivolt curve signal carving at close range.
 for(let j=1;j<33;j++){const u=lerp(-r,r,j/33),yy=spring+arco(r,h,u),q=p(u,yy,.115);lathe(b.trim,C(N.light,.93),q.x,q.z,[[.11,q.y-.09],[.15,q.y+.03],[.09,q.y+.20]],8);}

  for(let j=0;j<3;j++){const yy=base+spring*.79+j*h*.16,m=Math.max(2,8-2*j);for(let i=0;i<m;i++){const xx=x+(i-(m-1)/2)*w*.63/m;statueAt(b,A,xx,z+.03,yy,h*.16,.07);}}
 }else if(opt.open){for(let j=0;j<23;j++){const y0=base+.18+j*(spring+h*.80)/23,ww=y0<base+spring?w-.10:arcWidth(r,h,y0-base-spring)*2-.10;if(ww>.2){block(b.wood,C(0x514f47,.86+.11*hash(j,9)),A,x,y0,z-.13,ww,.16,.22);}}
  for(const sg of [-1,1])block(b.trim,C(N.weather,.83),A,x+sg*(r-.055),base+spring*.48,z+.03,.13,spring*.95,.17);}

 else if(opt.tracery!==false){
  const num=opt.lights||2;
  for(let k=1;k<num;k++){const u=lerp(-r,r,k/num);rail(b.trim,C(N.stone,.95),p(u,0,-depth+.07),p(u,spring+.23*h,-depth+.07),.075,5);}
  for(let i=0;i<num;i++){const c=lerp(-r,r,(i+.5)/num),rr=r/num*.86,hs=spring*.70;const path=archPath(x+c,base+.13,z-depth+.10,rr,hs,h*.40,A,14);tube(b.trim,C(N.light,.95),path,.064,5);}
  const cy=base+spring+h*.42,r0=Math.min(r*.29,h*.27);rose(b,A,x,cy,z-depth+.11,r0,6,false);
 }
}
function wallBay(b,A,x,z,lo,hi,W,r,spring,h,opt={}){
 const n=35,normal=yaw(0,0,1,A),p=(u,Y,pad=0)=>yaw(x+u,Y,z+pad,A);
 const base=opt.base??lo,top=base+spring+h;
 for(let j=0;j<n;j++){const y=lerp(lo,hi,j/n),Y=lerp(lo,hi,(j+1)/n),ww=Y1=>Y1<base||Y1>=top?0:Y1<=base+spring?r:arcWidth(r,h,Y1-base-spring);
 const a=ww(y),B=ww(Y);
 for(const s of [-1,1]){const u=s===1?a:-W/2,v=s===1?W/2:-a,U=s===1?B:-W/2,V=s===1?W/2:-B,count=Math.max(1,Math.ceil(abs(v-u)/1.18));
 for(let k=0;k<count;k++){const t=k/count,T1=(k+1)/count,bx=lerp(u,v,t),xx=lerp(u,v,T1),Q=lerp(U,V,T1),X=lerp(U,V,t);
 if(abs(xx-bx)<1e-5||abs(Q-X)<1e-5)continue;b.stone.face(stoneColor(k,j,Math.floor(x*3)),[p(bx,y,.011),p(xx,y,.011),p(Q,Y-.012,.011),p(X,Y-.012,.011)],normal);}
 }}
 pointed(b,A,x,z+.04,base,r*2,spring,h,opt);
}
function rose(b,A,x,y,z,r,petals=12,ornate=true){
 if(r<.035)return;const p=(u,v,d=0)=>yaw(x+u,y+v,z+d,A),normal=yaw(0,0,1,A),n=48;
 for(let j=0;j<n;j++){const a=TAU*j/n,t=TAU*(j+1)/n;for(let k=0;k<3;k++){const r1=r*k/3,r2=r*(k+1)/3,c=C([N.glass,N.purple,N.blue,N.amber][Math.floor(hash(j,k)*4)],.72+.21*hash(j,7*k));
 if(k===0)b.dark.face(c,[p(0,0,-.03),p(r2*cos(a),r2*sin(a),-.03),p(r2*cos(t),r2*sin(t),-.03)],normal);
 else b.dark.face(c,[p(r1*cos(a),r1*sin(a),-.03),p(r2*cos(a),r2*sin(a),-.03),p(r2*cos(t),r2*sin(t),-.03),p(r1*cos(t),r1*sin(t),-.03)],normal);}}
 for(const rr of [r,r*.92,r*.70,r*.28]){const pts=Array.from({length:n+1},(_,i)=>p(rr*cos(i*TAU/n),rr*sin(i*TAU/n),.05));tube(b.trim,C(N.light,.94),pts,Math.min(.14,r*.027),6,normal);}
 for(let i=0;i<petals;i++){const a=TAU*i/petals;
  rail(b.trim,C(N.light,.90),p(r*.27*cos(a),r*.27*sin(a),.058),p(r*.91*cos(a),r*.91*sin(a),.058),Math.min(.10,r*.021),5);
  const c=V(r*.81*cos(a),r*.81*sin(a),0),rp=r*.102,pts=Array.from({length:15},(_,j)=>{const t=TAU*j/14;return p(c.x+rp*cos(t),c.y+rp*sin(t),.067);});tube(b.trim,C(N.light),pts,Math.min(.081,r*.018),5);
  if(ornate){const b0=a+TAU/(2*petals),c=V(r*.48*cos(b0),r*.48*sin(b0),0),rr=r*.14;const pts=Array.from({length:17},(_,j)=>{const t=TAU*j/16,R=rr*(.80+.20*cos(t*4));return p(c.x+R*cos(t),c.y+R*sin(t),.067);});tube(b.trim,C(N.light,.93),pts,Math.min(.077,r*.015),5);}
 }
}
function statueAt(b,A,x,z,y,H,r=.18){const q=yaw(x,0,z,A);
 const t=H;lathe(b.trim,C(N.light,.87+.12*hash(x,y)),q.x,q.z,[[r*.9,y],[r*1.1,y+.08*t],[r*.88,y+.17*t],[r*.72,y+.44*t],[r,y+.69*t],[r*.60,y+.78*t],[r*.36,y+.82*t]],10);
 lathe(b.trim,C(N.light,.98),q.x,q.z,[[r*.28,y+.81*t],[r*.48,y+.86*t],[r*.49,y+.93*t],[r*.22,y+.99*t]],10);
 for(const s of [-1,1]){const v=yaw(x+s*r*.4,y+t*.70,z+.045,A),p=yaw(x+s*r*.44,y+t*.37,z+.12,A);rail(b.trim,C(N.stone,.92),v,p,r*.25,6);}
}
function ashlarPanel(b,A,x,z,y0,y1,W,voids=[]){
 const rows=Math.ceil((y1-y0)/.64),dx=1.15,normal=yaw(0,0,1,A),p=(u,y,d=0)=>yaw(x+u,y,z+d,A);
 for(let j=0;j<rows;j++){const lo=lerp(y0,y1,j/rows)+.014,hi=lerp(y0,y1,(j+1)/rows)-.011,cy=(lo+hi)/2;
  const left=-W/2,cols=Math.ceil(W/dx)+1;
  for(let i=0;i<cols;i++){const a=Math.max(left,left+(i-(j%2)*.5)*dx),B=Math.min(W/2,left+(i+1-(j%2)*.5)*dx),cx=(a+B)/2;
   if(B-a<.025||voids.some(q=>cx>q[0]-.6&&cx<q[1]+.6&&cy>q[2]-.3&&cy<q[3]+.3))continue;
   const k=.86+.15*hash(i,j),tone=C(N.stone,k);b.stone.face(tone,[p(a+.012,lo,.015),p(B-.012,lo,.015),p(B-.012,hi,.015),p(a+.012,hi,.015)],normal);
  }
 }
}
function gothicCornice(b,x,y,z,w,d,h=.55){box(b.stone,C(N.light,.90),x,y,z,w,h,d);box(b.trim,C(N.weather,.95),x,y-h*.36,z,w+.18,h*.20,d+.18);box(b.trim,C(N.light,.92),x,y+h*.38,z,w+.28,h*.20,d+.28);}
function pinnacle(b,x,z,y,H,r=.35){lathe(b.trim,C(N.light,.93),x,z,[[r*1.32,y],[r*1.25,y+H*.12],[r*.82,y+H*.18],[r*.76,y+H*.38],[r*.98,y+H*.45],[r*.68,y+H*.53],[r*.52,y+H*.68],[r*.24,y+H*.84],[.045,y+H]],8);
 for(let k=0;k<4;k++){const a=TAU*k/4;for(let j=0;j<4;j++){const yy=y+H*(.51+j*.105);const m=r*(.65-j*.10);rail(b.trim,C(N.light,.94),V(x+m*cos(a),yy,z+m*sin(a)),V(x+(m+.12*r)*cos(a),yy+.08*H,z+(m+.12*r)*sin(a)),.08*r,5);}}
}
function churchSide(b,side,z0,z1,high,innerX,aisleX){
 const A=side>0?PI/2:-PI/2,span=z1-z0,bays=Math.round(span/6.85),len=span/bays;
 for(let i=0;i<bays;i++){const z=z0+(i+.5)*len,u=-side*z;
  wallBay(b,A,u,innerX,21.1,high,len-.06,1.43,6.86,2.45,{base:23.35,frame:.13,lights:2,depth:.28});
  wallBay(b,A,u,aisleX,1.0,14.76,len-.07,1.85,5.85,2.45,{base:3.8,frame:.15,lights:3,depth:.26});
  const at=z0+i*len;box(b.stone,C(N.stone,.89),side*(aisleX+.16),7.6,at,.84,15.0,.88);
  box(b.stone,C(N.stone,.90),side*(innerX+.11),26.8,at,.56,10.75,.63);
  gothicCornice(b,side*(aisleX+.03),14.90,z,.70,len,.50); // corrected below with aligned dims
  box(b.trim,C(N.light,.93),side*innerX,high-.27,z,.39,.42,len);
 }
}
function fly(b,x,z,az,inner,outer,y0,Y,H=0){
 // Rib bridges a clear gap from tall nave wall to outside masonry pier.
 const at=(r,y,off=0)=>V(x+r*cos(az)-off*sin(az),y,z+r*sin(az)+off*cos(az));
 const P=(t,yadd=0,w=0)=>at(lerp(inner,outer,t),lerp(Y,y0,t)-2.18+1.40*sin(PI*t)+yadd*(2.51-1.40*sin(PI*t)),w);
 const n=18,th=1,width=1.05;
 for(let i=0;i<n;i++){const a=i/n,T1=(i+1)/n;
  for(const s of [-1,1])b.stone.face(C(N.stone,.86+.11*hash(i,Math.floor(z))),[P(a,0,s*width/2),P(T1,0,s*width/2),P(T1,th,s*width/2),P(a,th,s*width/2)],V(-sin(az)*s,0,cos(az)*s));
  b.trim.face(C(N.light,.88),[P(a,th,-width/2),P(T1,th,-width/2),P(T1,th,width/2),P(a,th,width/2)],Y);
  b.stone.face(C(N.shade,.88),[P(a,0,-width/2),P(T1,0,-width/2),P(T1,0,width/2),P(a,0,width/2)],V(0,-1,0));
 }
 const q=at(outer,y0,0);box(b.stone,C(N.stone,.94),q.x,y0*.50,q.z,1.74,y0,1.75,az);box(b.stone,C(N.stone,.87),q.x,y0*.47,q.z,2.35,y0*.91,2.04,az);
 gothicCornice(b,q.x,y0-.70,q.z,2.55,2.22,.64);
 for(const y of [1.2,y0*.46,y0*.72])gothicCornice(b,q.x,y,q.z,2.14,1.99,.30);
 const xx=q.x+cos(az)*.80,zz=q.z+sin(az)*.80;box(b.trim,C(N.light,.87),xx,y0*.48,zz,.42,y0*.85,.44,az);
 pinnacle(b,q.x,q.z,y0,3.10,.61);
}
function gabledRoof(b,x,z,len,w,eave,ridge,A=0){const p=(u,y,v)=>yaw(u,y,v,A).add(V(x,0,z)),n=Math.ceil(len/.82);
 for(const sg of [-1,1])for(let j=0;j<n;j++){const a=lerp(-len/2,len/2,j/n),q=lerp(-len/2,len/2,(j+1)/n),c=C(N.lead,.87+.16*hash(j,sg));
 b.tile.face(c,[p(sg*w,eave,a),p(sg*w,eave,q),p(0,ridge,q),p(0,ridge,a)],Y);rail(b.tile,C(N.roof,.96),p(sg*w,eave,a).add(V(0,.06,0)),p(0,ridge,a).add(V(0,.06,0)),.045,4);}
 for(const s of [-1,1]){const z0=s*len/2;b.stone.face(C(N.stone,.94),[p(-w,eave,z0),p(w,eave,z0),p(0,ridge,z0)],yaw(0,0,s,A));}
 rail(b.tile,C(N.roof,.82),p(0,ridge+.09,-len/2),p(0,ridge+.09,len/2),.10,7);
 for(let i=0;i<Math.ceil(len/1.45);i++){const zz=lerp(-len/2,len/2,i/Math.ceil(len/1.45));pinnacle(b,p(0,0,zz).x,p(0,0,zz).z,ridge+.11,.41,.08);}
}
function naveAndTransept(b){
 // Lower chapels, aisle walls and clearstorey are separate.
 box(b.stone,C(N.stone,.94),0,10.0,15.5,17.4,20,63.5);
 box(b.stone,C(N.shade,.93),0,16.0,14.6,16.8,31.7,70.0);
 box(b.stone,C(N.stone,.92),0,10.5,-28,16.8,20.8,30.5);
 for(const side of [-1,1]){
 churchSide(b,side,10.00,47.5,33.3,9.65,17.1);churchSide(b,side,-47.5,-10.0,33.3,9.65,17.1);
 for(const z0 of [11.4,18.7,26.0,33.3,40.6,47.1,-10.9,-18.3,-25.8,-33.3,-40.7,-47.2])fly(b,0,z0,side===1?0:PI,10.1,19.25,19.9,30.9);
 // Lower side aisles and chapel roofs, visible in sections between buttresses.
 for(const [z,len] of [[28.7,39],[-28.7,39]]){box(b.stone,C(N.stone,.94),side*13.12,7.65,z,7.30,15.2,len);
 const a=z-len/2,B=z+len/2;for(let k=0;k<Math.ceil(len/1.1);k++){const t=k/Math.ceil(len/1.1),T1=(k+1)/Math.ceil(len/1.1),lo=lerp(a,B,t),hi=lerp(a,B,T1);
 b.tile.face(C(N.lead,.87+.09*hash(k,side)),[V(side*9.7,20.5,lo),V(side*9.7,20.5,hi),V(side*17.20,15.0,hi),V(side*17.20,15.0,lo)],Y);}
 }
 }
 gabledRoof(b,0,28.15,40.8,10.05,33.2,44.75);gabledRoof(b,0,-28.6,40.8,10.05,33.2,44.75);
 // North and south transept facades with grand roses and triangular gable.
 for(const side of [-1,1]){const A=side>0?PI/2:-PI/2;
  block(b.stone,C(N.stone,.93),A,0,17.8,18.15,19.5,35.6,9.70);
  for(const x of [-8.95,8.95]){block(b.stone,C(N.stone,.95),A,x,19.0,24.04,1.45,37.8,1.46);
    const q=yaw(x,0,24.45,A);pinnacle(b,q.x,q.z,37.75,6.5,.45);}
  const z=24.09,normal=yaw(0,0,1,A),p=(x,y,pad=0)=>yaw(x,y,z+pad,A);
  wallBay(b,A,0,z,0,16.7,18.0,4.15,6.5,4.3,{base:1.0,door:true,depth:.42,rings:4,frame:.21});
  block(b.stone,C(N.tan,.95),A,0,19.5,z-.05,17.0,5.0,.35);
  for(let i=0;i<12;i++){const x=(i-5.5)*1.32;pointed(b,A,x,z+.16,17.6,1.05,2.25,.88,{depth:.10,frame:.105,lights:1,tracery:false});}
  block(b.stone,C(N.stone,.96),A,0,29.6,z-.08,17.30,15.1,.38);
  ashlarPanel(b,A,0,z+.13,22.15,37,17.2,[[-6.74,6.74,23.05,36.55]]);
  rose(b,A,0,29.8,z+.25,6.55,18,true);
  for(const R of [6.78,7.1]){const pp=Array.from({length:65},(_,k)=>yaw(R*cos(TAU*k/64),29.8+R*sin(TAU*k/64),z+.23,A));tube(b.trim,C(N.light,.91),pp,.12,7);}
  b.stone.face(C(N.light,.94),[p(-9.0,37.0),p(9.0,37.0),p(0,46.20)],normal);
  rose(b,A,0,40.05,z+.24,2.37,10,true);rail(b.trim,C(N.light,.97),p(-9.3,37.1,.25),p(0,46.5,.25),.20,7);rail(b.trim,C(N.light,.97),p(0,46.5,.25),p(9.3,37.1,.25),.20,7);
  for(const x of [-8.8,-7.2,7.2,8.8]){const q=yaw(x,0,z+.41,A);pinnacle(b,q.x,q.z,x===-8.8||x===8.8?36.4:37.3,4.0,.34);}
 }
 gabledRoof(b,0,0,48.7,10.4,33.2,44.78,PI/2);
}
// Polygonal east apse, lower radial chapels and actual open-air buttress arcs.
function apse(b){const z=-47.0,arc=(r,u,y)=>V(r*cos(u),y,z-r*sin(u)),n=7;
 for(let i=0;i<n;i++){const a=PI*i/n,t=PI*(i+1)/n,m=(a+t)/2,r=9.8,O=17.0;const A=arc(r,a,0),B=arc(r,t,0),q=arc(O,a,0),Q=arc(O,t,0),norm=V(cos(m),0,-sin(m)),angle=Math.atan2(norm.x,norm.z),p=A.clone().lerp(B,.5).applyAxisAngle(Y,-angle),p2=q.clone().lerp(Q,.5).applyAxisAngle(Y,-angle);
 wallBay(b,angle,p.x,p.z,20.4,33.0,A.distanceTo(B)-.04,1.25,6.4,2.8,{base:22.65,depth:.25,frame:.14,lights:2});
 wallBay(b,angle,p2.x,p2.z,.15,14.9,q.distanceTo(Q)-.06,1.50,6.2,3.0,{base:3.0,depth:.32,frame:.13,lights:2});
 b.tile.face(C(N.lead,.92+.12*hash(i)),[arc(r,a,20.6),arc(r,t,20.6),arc(O,t,14.9),arc(O,a,14.9)],Y);
 b.tile.face(C(N.lead,.95+.09*hash(i)),[arc(r,a,33.1),arc(r,t,33.1),V(0,44.75,z)],Y);
 for(let j=0;j<5;j++){const theta=lerp(a,t,j/5);rail(b.tile,C(N.roof),arc(r,theta,33.15),V(0,44.78,z),.05,4);}
 fly(b,0,z,-m,10.1,20.0,18.6,31.1);
 // Outer radiating chapel buttress and narrow gray hipped cover.
 const c=arc(19.0,m,0);box(b.stone,C(N.stone,.94),c.x,5.6,c.z,3.6,11.2,3.5,angle);
 pointed(b,angle,p2.x,p2.z+.93,2.7,2.4,5.4,1.7,{frame:.13,lights:2,depth:.18});
 const a0=arc(20.8,a,11.4),B0=arc(20.8,t,11.4),R=arc(18.0,m,15.6);b.tile.face(C(N.roof,.94),[a0,B0,R],Y);
 b.stone.face(C(N.stone,.94),[a0.clone().setY(0),B0.clone().setY(0),B0,a0],norm);
 b.stone.face(C(N.stone,.92),[a0,B0,R],norm);
 const pc=a0.clone().lerp(B0,.5).applyAxisAngle(Y,-angle);
 pointed(b,angle,pc.x,pc.z+.07,2.1,2.9,5.15,2.25,{frame:.15,lights:3,depth:.12});
 }
}
function west(b){
 const z=63.1,A=0,front=20.5,portalLo=0.45;
 // Low facade split into central Last Judgment and lateral portals.
 for(const [x,W,r,spring,h] of [[-13.5,13.6,3.72,8.1,5.35],[0,13.45,4.66,8.40,6.40],[13.5,13.6,3.72,8.1,5.35]]){
 wallBay(b,0,x,z,.18,19.4,W-.12,r,spring,h,{base:portalLo,door:true,frame:.26,rings:7,depth:.80});
 for(const sg of [-1,1]){for(let j=0;j<3;j++){statueAt(b,0,x+sg*(r+.48+j*.74),z+.08,1.2,3.78,.24);}
 for(let j=0;j<4;j++){const u=x+sg*(r+.38+j*.53);box(b.trim,C(N.weather,.83),u,1.08,z+.34,.53,.37,.81);box(b.trim,C(N.light,.87),u,.78,z+.36,.59,.26,.89);}
 const x1=x+sg*(W/2-.42);box(b.trim,C(N.stone,.96),x1,10.0,z+.30,.69,20.0,.84);}
 }
 // Gallery of Kings. Twenty-eight individually sculpted standing silhouettes
 // below a continuous ornamental ledge, not a flat strip of painted rectangles.
 gothicCornice(b,0,19.83,z-.22,41.25,1.7,.65);box(b.stone,C(N.shade,.69),0,22.74,z-.29,40.62,4.55,.48);
 const step=40.35/28;
 for(let i=0;i<28;i++){const x=-20.175+(i+.5)*step;
  pointed(b,0,x,z+.28,20.34,step*.85,2.94,.72,{frame:.069,rings:1,depth:.18,tracery:false});
  statueAt(b,0,x,z+.46,20.66,3.32,.29); block(b.trim,C(N.tan,.89),0,x,20.56,z+.39,step*.86,.18,.55);}
 gothicCornice(b,0,25.18,z-.11,41.2,1.78,.65);
 // Rose tier and flanking double bays.
 box(b.stone,C(N.grout,.90),0,33.16,z-.33,40.9,15.21,.54);
 ashlarPanel(b,0,0,z-.055,25.6,40.7,40.7,[[-6.12,6.12,26.6,39.72],[-17.05,-14.35,26.75,39.25],[-12.0,-9.30,26.75,39.25],[9.30,12.0,26.75,39.25],[14.35,17.05,26.75,39.25]]);
 for(const xx of [-17.8,-13.25,-8.35,8.35,13.25,17.8]){
  const q=V(xx,0,z+.30);lathe(b.trim,C(N.weather,.78),q.x,q.z,[[.20,25.55],[.27,25.73],[.20,26.0],[.146,39.36],[.24,39.62],[.22,39.88]],10);
 }
 for(const xx of [-13.2,13.2]){const pts=archPath(xx,26.41,z+.28,3.73,10.5,3.1,0,34);tube(b.trim,C(N.light,.87),pts,.12,8);box(b.trim,C(N.weather,.85),xx,26.43,z+.31,7.65,.19,.35);}

 rose(b,0,0,33.14,z+.19,4.85,16,true);
 for(const radius of [5.17,5.58,5.92]){const pts=Array.from({length:65},(_,i)=>V(radius*cos(TAU*i/64),33.14+radius*sin(TAU*i/64),z+.18));tube(b.trim,C(N.light,.96),pts,.16,7);}
 for(const x of [-6.0,6.0]){for(let k=0;k<3;k++)rail(b.trim,C(N.light,.95),V(x+.11*k,25.45,z+.64),V(x+.11*k,39.72,z+.64),.072,5);}
 for(const sg of [-1,1])for(const x0 of [10.65,15.70]){const x=x0*sg;pointed(b,0,x,z+.28,27.10,2.6,7.55,1.65,{frame:.13,lights:1,depth:.22});
  rose(b,0,x,38.25,z+.26,.72,8,false);}
 gothicCornice(b,0,40.85,z-.12,41.3,1.88,.70);
 for(let i=0;i<24;i++){const x=-19.7+(i+.5)*39.4/24;pointed(b,0,x,z+.24,41.05,1.34,3.65,1.08,{frame:.078,depth:.16,lights:1,tracery:false});}
 gothicCornice(b,0,46.18,z-.12,41.3,1.90,.76);
 // Projecting buttress piers define the façade's two towers and center bay.
 for(const x of [-20.13,-6.75,6.75,20.13]){box(b.stone,C(N.stone,.93),x,23.1,z+.21,1.2,46.2,1.73);
 for(const y of [5.2,12.7,19.45,25.25,40.9,45.9])box(b.trim,C(N.weather,.84),x,y,z+.47,1.37,.28,1.83);}
 // Bell towers have real tall voids: corners, four pierced surfaces, stone
 // bands and hollow top terrace. Front and east façades are not mirrored decals.
 for(const s of [-1,1]){const x=s*13.47,zC=54.55,bw=13.60,bd=16.18,base=46.55,top=68.5;
  for(const k of [-1,1])for(const n of [-1,1]){const xx=x+k*5.91,zz=zC+n*7.10;blockStone(b,xx,(base+top)/2,zz,1.60,top-base,1.62);pinnacle(b,xx,zz,top-.62,1.05,.28);}
  for(const a of [0,PI,PI/2,-PI/2]){const localCenter=V(x,0,zC).applyAxisAngle(Y,-a),Z=localCenter.z+(abs(cos(a))>.8?bd:bw)/2,W=(abs(cos(a))>.8?bw:bd);
   for(const direction of [-1,1]){const xx=localCenter.x+direction*W*.245;
    wallBay(b,a,xx,Z,base,top,W*.485,1.78,12.45,4.15,{base:48.5,open:true,rings:3,frame:.19,depth:.35});}
  }
  gothicCornice(b,x,47.02,zC,bw+.72,bd+.72,.78);gothicCornice(b,x,67.18,zC,bw+.72,bd+.75,1.04);
  for(const a of [0,PI/2,PI,-PI/2]){const local=V(x,0,zC).applyAxisAngle(Y,-a),span=abs(cos(a))>.8?bw:bd,Z=local.z+(abs(cos(a))>.8?bd:bw)/2;
   for(let j=0;j<Math.ceil(span);j++){const u=local.x-span/2+(j+.5)*span/Math.ceil(span);pointed(b,a,u,Z+.13,65.4,.58,.77,.44,{frame:.055,depth:.07,tracery:false,rings:1});}
   for(const x0 of [-span*.45,-span*.25,0,span*.25,span*.45]){const p=yaw(local.x+x0,0,Z+.17,a);lathe(b.trim,C(N.light,.94),p.x,p.z,[[.16,48.22],[.20,48.43],[.12,48.65],[.115,63.84],[.20,64.02],[.15,64.18]],10);}
  }
  box(b.tile,C(N.roof,.83),x,68.43,zC,bw-.3,.38,bd-.3);
  for(const a of [0,PI/2,PI,-PI/2]){const local=V(x,0,zC).applyAxisAngle(Y,-a),span=abs(cos(a))>.8?bw:bd,Z=local.z+(abs(cos(a))>.8?bd:bw)/2;
   for(let j=0;j<Math.ceil(span/.57);j++){const u=local.x-span/2+(j+.5)*.56;block(b.trim,C(N.light,.95),a,u,68.75,Z,.22,.82,.27);if(j%3===0){const p=yaw(u,69.0,Z,a);pinnacle(b,p.x,p.z,68.87,.38,.11);}}
   block(b.trim,C(N.stone,.95),a,local.x,69.0,Z,span,.16,.28);
  }
 }
 // Lower body linking the facade to the nave and tower backs.
 box(b.stone,C(N.stone,.95),0,23.2,54.32,40.1,46.1,15.20);
 for(const A of [PI/2,-PI/2,PI]){const cc=V(0,0,54.3).applyAxisAngle(Y,-A),span=A===PI?39.8:15.00,z0=cc.z+(A===PI?7.67:20.12);
 for(const yy of [12.35,25.0,40.35,45.9])block(b.trim,C(N.tan,.88),A,cc.x,yy,z0+.034,span,.27,.37);
 const n=A===PI?7:3;for(let k=0;k<n;k++){const u=cc.x-span/2+(k+.5)*span/n;
 for(const y0 of [15.0,29.4])pointed(b,A,u,z0+.11,y0,Math.min(1.85,span/n*.58),6.65,1.53,{frame:.12,depth:.10,lights:1,tracery:false});}}

 // West mass must not occlude portals or pierced upper towers.
}
function spire(b){
 const y0=43.7,center=V(0,0,0),r=2.65;
 for(let i=0;i<8;i++){const a=TAU*i/8,t=TAU*(i+1)/8,p=(r,Y,th)=>V(r*cos(th),Y,r*sin(th));const cc=C(N.roof,.87+.12*hash(i));
 b.tile.face(cc,[p(r,y0,a),p(r,y0,t),p(1.80,59.3,t),p(1.80,59.3,a)],V(cos((a+t)/2),0,sin((a+t)/2)));
 // Open tracery crown, decorative copper fleche shafts and tapering octagonal neck.
 for(let k=0;k<2;k++){const base=y0+3.4+k*7.1,H=5.7,A=a+TAU/16;
  const x=1.96*cos(A),z=1.96*sin(A);rail(b.metal,C(N.bronze,.87),V(r*cos(a),base,z),V(1.65*cos(a),base+H,1.65*sin(a)),.105,6);rail(b.metal,C(N.bronze),V(r*cos(t),base, r*sin(t)),V(1.65*cos(t),base+H,1.65*sin(t)),.105,6);pinnacle(b,x,z,base+H,2.4,.20);}
 const n=13;for(let j=0;j<n;j++){const y=lerp(59.3,94.10,j/n),Y1=lerp(59.3,94.1,(j+1)/n),r0=lerp(1.83,.051,j/n),r1=lerp(1.83,.051,(j+1)/n);
 b.tile.face(C(N.roof,.77+.13*hash(i,j)),[p(r0,y,a),p(r0,y,t),p(r1,Y1,t),p(r1,Y1,a)],V(cos((a+t)/2),0,sin((a+t)/2)));
  rail(b.metal,C(N.lead,.79),p(r0,y,a),p(r1,Y1,a),Math.max(.025,.067*(1-j/n)),5);
  if(j%2===0)for(const ph of [a,t])pinnacle(b,(r0+.18)*cos(ph),(r0+.18)*sin(ph),y-.11,.52,.072);
 }
 for(let j=0;j<2;j++){const A=a+TAU*.0625,p=V(2.55*cos(A),y0+1.45,2.55*sin(A));
  const q=V((2.9+j*1.12)*cos(A),y0-1.9-j*1.4,(2.9+j*1.12)*sin(A));lathe(b.metal,C(N.bronze,.96),q.x,q.z,[[.34,q.y],[.52,q.y+.15],[.41,q.y+1.1],[.23,q.y+1.45],[.18,q.y+1.67],[.10,q.y+1.94]],12);}
 }
 for(let k=0;k<8;k++){const a=k*TAU/8,base=V(3.05*cos(a),45.9,3.05*sin(a)),t=V(1.57*cos(a),62.9,1.57*sin(a));
 const cp=V(2.48*cos(a),54.1,2.48*sin(a));rail(b.metal,C(N.bronze,.95),base,cp,.16,7);rail(b.metal,C(N.lead,.84),cp,t,.105,6);
 pinnacle(b,base.x,base.z,45.6,8.3,.37);pinnacle(b,cp.x,cp.z,53.2,5.1,.25);
 for(let j=0;j<4;j++){const y=48.1+j*3.5,r=lerp(2.9,1.8,j/3);const b0=a+.26;rail(b.metal,C(N.bronze),V(r*cos(a),y,r*sin(a)),V(r*cos(b0),y+1.7,r*sin(b0)),.066,5);}
 }
 for(const y of [49.25,56.15,59.35,63.35,70.5,78.9,86.1]){const r=y<59?lerp(2.75,1.85,(y-43.7)/15.6):lerp(1.83,.06,(y-59.3)/34.8);const pts=Array.from({length:9},(_,j)=>V(r*cos(TAU*j/8),y,r*sin(TAU*j/8)));tube(b.metal,C(N.lead,.82),pts,.072,6);}
 rail(b.metal,C(0x9a8461),V(0,94.0,0),V(0,96,0),.055,7);rail(b.metal,C(0x9a8461),V(-.47,95.05,0),V(.47,95.05,0),.038,6);
}
function groundNotre(b){box(b.pave,C(N.tan,.93),0,-.28,1.0,58,.54,143);for(let i=0;i<22;i++)for(let j=0;j<53;j++)box(b.pave,C(N.tan,.85+.15*hash(i,j)),lerp(-28,28,(i+.5)/22),.008,lerp(-68,70,(j+.5)/53),55.8/22-.025,.016,137.7/53-.03);}
export function createModel(){const root=new T.Group();root.name='NotreDameDeParis_CompleteHistoricalExterior';const m=mat2();regroup(root,m,'Parvis',groundNotre);regroup(root,m,'WesternFacadeAndTwinTowers',west);regroup(root,m,'NaveTranseptAndFlyingButtresses',naveAndTransept);regroup(root,m,'ChevetAndRadialChapels',apse);regroup(root,m,'ViolletLeDucSpire',spire);root.scale.setScalar(.026);return {root};}

