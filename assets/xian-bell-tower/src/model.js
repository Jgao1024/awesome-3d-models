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


// Xi'an Bell Tower. Square 35.5 m brick platform, four six-metre vault mouths,
// two timber floors with three green drip eaves and a gilded finial.
function bellFoundation(b){
 floorTile(b,49,49,-.03,0,2.3);const W=17.75,H=8.6,base=0.02,rad=3.01,spring=2.98;
 const brick=0x8a918b,shade=0x50564f,arcColor=0xacaea1;
 const X=y=>y<=spring?rad:y>=spring+rad?0:sqrt(Math.max(0,rad*rad-(y-spring)**2));
 // Battered platform uses true cut-outs for the four arch entrances.
 for(const A of [0,PI/2,PI,-PI/2]){const normal=yaw(0,0,1,A),z=y=>W-(y/H)*.32,face=(x,y,pad=0)=>yaw(x,y,z(y)+pad,A);
 const rows=Math.ceil(H/.22);
 for(let j=0;j<rows;j++){const lo=H*j/rows,hi=H*(j+1)/rows,a=X(lo),B=X(hi);
  for(const s of [-1,1]){
   const left=s===1?a:-W+.32*lo/H,right=s===1?W-.32*lo/H:-a,L=s===1?B:-W+.32*hi/H,R=s===1?W-.32*hi/H:-B,n=64;
   for(let i=0;i<n;i++){const start=-W-.6+(i+(j%2)*.5)*.59,end=start+.59;
    const x=Math.max(left,start+.01),xx=Math.min(right,end-.01),X1=Math.max(L,start+.01),X2=Math.min(R,end-.01);
    if(xx<=x||X2<=X1)continue;const col=C(brick,.82+.23*hash(i+31*s,j+Math.floor(A*10))+.06*sin(j*.51+i*.22));
    b.pave.face(col,[face(x,lo+.009,.025),face(xx,lo+.009,.025),face(X2,hi-.009,.025),face(X1,hi-.009,.025)],normal);
   }
   b.pave.face(C(shade,.89),[face(left,lo),face(right,lo),face(R,hi),face(L,hi)],normal);
  }
 }
 // voussoir arch ring in the facade and stone jamb jambs.
 for(let j=0;j<29;j++){const a=PI*j/29+.009,t=PI*(j+1)/29-.009,point=(r,q)=>face(r*cos(q),spring+r*sin(q),.081),pts=[point(rad,a),point(rad+.44,a),point(rad+.44,t),point(rad,t)];
 b.stone.face(C(arcColor,.88+.15*hash(j,17)),pts,normal);}
 for(const s of [-1,1])for(let j=0;j<14;j++){const y=lerp(0,spring,j/14),Y=lerp(0,spring,(j+1)/14);b.stone.face(C(arcColor,.90+.12*hash(j,3)),[face(s*(rad+.44),y,.08),face(s*rad,y,.08),face(s*rad,Y-.01,.08),face(s*(rad+.44),Y-.01,.08)],normal);}
 // Interior barrel vault; four barrels meet at a central intersection.
 for(let j=0;j<36;j++){const a=PI*j/36,t=PI*(j+1)/36;const p=(q,Z0)=>yaw(rad*cos(q),spring+rad*sin(q),Z0,A);
 for(let k=0;k<20;k++){const z0=lerp(3.10,17.72,k/20),z1=lerp(3.10,17.72,(k+1)/20);
 b.pave.face(C(shade,.89+.18*hash(j,k)),[p(a,z0),p(t,z0),p(t,z1),p(a,z1)],yaw(-cos((a+t)/2),-sin((a+t)/2),0,A));}}
 for(const s of [-1,1]){const p=(z,y)=>yaw(s*rad,y,z,A);for(let j=0;j<18;j++)for(let k=0;k<11;k++){const l=lerp(3.10,17.73,j/18),R=lerp(3.10,17.73,(j+1)/18),y=spring*k/11,Y=spring*(k+1)/11;
 b.pave.face(C(shade,.88+.14*hash(j,k)),[p(l,y),p(R,y),p(R,Y),p(l,Y)],yaw(-s,0,0,A));}}
 }
 // Four solid masonry corners and vault meeting roof. No black cutout decals.
 for(const x of [-1,1])for(const z of [-1,1]){
  box(b.pave,C(shade,.81),x*10.30,3.15,z*10.30,14.2,6.3,14.2);}
 box(b.pave,C(shade,.89),0,7.34,0,34.68,2.5,34.68);box(b.pave,C(brick,.87),0,6.12,0,6.1,.26,6.1);
 for(const [y,h,add] of [[8.12,.25,.20],[8.39,.24,.46],[8.60,.20,.56]])box(b.stone,C(0xb6b9ad,.96),0,y,0,35.0+add,h,35.0+add);
 for(let i=0;i<64;i++){const x=lerp(-17.24,17.24,i/63);for(const s of [-1,1])for(const A of [0,PI/2])block(b.stone,C(brick,.75),A,x,8.01,s*17.54,.32,.17,.23);}
 for(const side of [-1,1]){railing(b,V(-17.6,8.70,side*17.6),V(17.6,8.70,side*17.6),1.75,.65);railing(b,V(side*17.6,8.7,-17.6),V(side*17.6,8.7,17.6),1.75,.65);}
 // Attached paired staircases on north display side (+Z); stay outside arch.
 for(const s of [-1,1]){const xTop=s*5.5, xBot=s*20.0,z0=17.62,z1=21.02,n=59;
  const stairY=8.70,run=abs(xBot-xTop);
  for(let j=0;j<n;j++){const t=j/n,T1=(j+1)/n,x=lerp(xBot,xTop,(t+T1)/2),yy=stairY*(j+1)/n;
   box(b.pave,C(brick,.84+.14*hash(j,s)),x,yy/2,(z0+z1)*.5,run/n+.010,yy,z1-z0);}
  // Real continuous masonry flanks follow the run, with horizontally laid brick courses.
  for(const z of [z0-.020,z1+.020])for(let j=0;j<Math.ceil(stairY/.22);j++){
    const y=.22*j,Y=Math.min(stairY,y+.22),xEnd=lerp(xBot,xTop,Y/stairY),lo=Math.min(xTop,xEnd),hi=Math.max(xTop,xEnd),n=Math.max(1,Math.ceil((hi-lo)/.56));
    for(let i=0;i<n;i++){const a=lerp(lo,hi,i/n)+.012,A=lerp(lo,hi,(i+1)/n)-.012;if(A<=a)continue;b.pave.face(C(brick,.84+.14*hash(i,j+s*19)),[V(a,y+.008,z),V(A,y+.008,z),V(A,Y-.012,z),V(a,Y-.012,z)],V(0,0,z===z1+.020?1:-1));}}
  railing(b,V(xBot,0,z1),V(xTop,stairY,z1),1.9,.70,true);railing(b,V(xBot,0,z0),V(xTop,stairY,z0),1.9,.70,true);
 }
 // Crop of circular plaza and planted islands; excludes urban roads.
 for(const x of [-21.2,21.2])for(const z of [-20.5,20.5]){box(b.stone,C(0x9c9e92),x,.21,z,3.8,.42,3.8);box(b.green,C(0x62794b),x,.43,z,3.46,.12,3.46);for(let j=0;j<4;j++)lathe(b.green,C(0x5b733e,.82+.12*hash(j,x)),x+.75*cos(TAU*j/4),z+.75*sin(TAU*j/4),[[.38,.45],[.62,.76],[.61,1.00],[.11,1.38]],9);}
}
function bellTimber(b){const y0=8.73;
 for(const [y,Y,w,core,n,orn] of [[y0,15.15,10.695,8.285,5,0],[19.2,23.28,9.80,7.65,5,1]]){
 box(b.dark,C(K.darkRed,.81),0,(y+Y)/2,0,core*2-.05,Y-y,core*2-.05);box(b.stone,C(K.marble,.88),0,y-.05,0,w*2+.22,.13,w*2+.22);
 for(const A of [0,PI/2,PI,-PI/2]){const z=w,step=w*2/n;for(let i=0;i<=n;i++){if(abs(sin(A))>.5&&(i===0||i===n))continue;const p=yaw(-w+i*step,y,z,A);timberPost(b,p.x,p.z,y+.04,Y,.36);}
  const bay=core*2/3;
  for(let i=0;i<3;i++){const x=-core+(i+.5)*bay;if(orn===0&&i!==1)block(b.stone,C(0xd5d1be,.94),A,x,(y+Y)/2,core,Math.abs(bay)-.15,Y-y-.12,.22);else latticeBay(b,A,x,core,y+.07,Y-.27,bay-.18);}
  paintFrieze(b,A,w+.14,z+.035,Y-.59,n,.73);bracketRow(b,A,w+.23,z+.28,Y+.09,n*3,.79);
  if(orn){for(let i=0;i<n;i++){const c=-w+(i+.5)*step;block(b.trim,C(K.teal,.74),A,c,y+.52,z+.03,step-.19,.89,.18);for(let k=0;k<10;k++)block(b.trim,C(K.indigo,.80),A,c+(k-4.5)*step/10,y+.52,z+.145,.071,.77,.045);for(const t of [.14,.91])block(b.trim,C(K.gold,.70),A,c,y+t,z+.17,step-.18,.052,.048);}}
 }
 }
 // Between eaves: solid upper wood frieze with dark muted gold bracket field.
 for(const A of [0,PI/2,PI,-PI/2]){block(b.wood,C(K.wood,.78),A,0,24.80,8.48,16.80,2.34,.52);paintFrieze(b,A,8.6,8.60,24.15,5,1.05);bracketRow(b,A,8.75,8.70,25.30,15,.76);}
 plaque(b,'楼钟',0,25.02,9.97,3.35,1.21,true);
 // Bronze bell under a freestanding red timber frame, on upper base promenade.
 const x=-13.6,z=12.62,y=8.70;for(const s of [-1,1]){timberPost(b,x+s*.78,z,y,y+2.78,.18);box(b.wood,C(K.darkRed),x+s*.78,y+1.42,z,.16,2.7,.36);}
 box(b.wood,C(K.red,.91),x,y+2.82,z,2.0,.29,.44);lathe(b.metal,C(0x6d6e50,.94),x,z,[[.69,y+.40],[.65,y+.52],[.46,y+1.15],[.36,y+1.86],[.24,y+2.18]],26);
 rail(b.metal,C(K.bronze),V(x,y+2.12,z),V(x,y+2.70,z),.095,9);
}
function bellRoofs(b){
 const color=0x244c37,bright=0x416749;
 for(const o of [{x:13.45,z:13.45,X:10.25,Z:10.25,y:15.94,h:3.25,lift:.79,spacing:.325,beasts:6},{x:12.04,z:12.04,X:9.00,Z:9.00,y:24.08,h:1.96,lift:.64,spacing:.32,beasts:6},{x:11.58,z:11.58,X:0.18,Z:0,y:26.04,h:6.70,lift:.83,spacing:.31,beasts:6,chiwen:.045}])tileRoof(b,{...o,color,tileBright:bright,beastScale:.62,joint:0x294732,ridge:0x3f6346});
 const y=32.70;lathe(b.tile,C(color),0,0,[[.94,y-.2],[1.02,y+.04],[.91,y+.22],[.63,y+.48],[.60,y+.75]],28);
 lathe(b.metal,C(0xc7a34f,1.02),0,0,[[.60,y+.67],[.73,y+.84],[.77,y+1.22],[.65,y+1.91],[.55,y+2.38],[.57,y+2.76],[.43,y+3.14],[.13,36.08]],32);
 for(let k=0;k<12;k++){const p=TAU*k/12;rail(b.metal,C(0xd2b35c),V(.62*cos(p),y+.93,.62*sin(p)),V(.41*cos(p),y+2.9,.41*sin(p)),.032,6);}
}
export function createModel(){Object.assign(K,{red:0x8e322a,darkRed:0x60352b,wood:0x554438});const root=new T.Group();root.name='XianBellTower';const m=materialSet();regroup(root,m,'MasonryCrossVaultAndStaircases',bellFoundation);regroup(root,m,'TimberGalleries',bellTimber);regroup(root,m,'GreenGlazedTripleEavesAndFinial',bellRoofs);root.scale.setScalar(.07);return{root};}

