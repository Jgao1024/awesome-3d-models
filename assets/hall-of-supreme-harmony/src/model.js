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
   for(let j=1;j<steps;j+=3){const p=path[j],q=p.clone().lerp(path[j+1],.07);rail(b.tile,C(K.ochre,.93),p,q,ra[j]*1.09,5);}
  }
  const normal=side===0?Z:side===1?V(1,0,0):side===2?V(0,0,-1):V(-1,0,0);
  const edge=Array.from({length:n+1},(_,i)=>face(-1+2*i/n,0).add(V(0,-.052,0)));tube(b.tile,C(col,1.04),edge,.12,7);
  for(let i=0;i<n;i++){const u=-1+2*i/n,U=-1+2*(i+1)/n,a=face(u,0),q=face(U,0);b.wood.face(C(K.darkRed,.66),[a,q,q.clone().add(V(0,-.28,0)),a.clone().add(V(0,-.28,0))],normal);
   const p=face((u+U)/2,0).add(V(0,-.105,0)),Q=face((u+U)/2,.105).add(V(0,-.28,0));rail(b.wood,C(i%3===0?K.red:K.indigo,.78),p,Q,.074,4);}
  const path=Array.from({length:18},(_,i)=>face(1,i/17).add(V(0,.13,0)));tube(b.tile,C(o.tileBright||K.ochre,1.02),path,path.map((_,i)=>lerp(.235,.18,i/17)),9);
  tube(b.tile,C(K.gold,.92),path.map(v=>v.clone().add(V(0,.18,0))),.056,6);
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
function plaque(b,text,x,y,z,w,h){box(b.wood,C(K.darkRed,.95),x,y,z,w+.22,h+.22,.22);box(b.trim,C(K.gold,.98),x,y,z+.15,w+.08,h+.08,.10);box(b.trim,C(K.indigo),x,y,z+.222,w-.13,h-.13,.068);
 const glyph={太:[[.16,.69,.86,.69],[.52,.93,.48,.58,.18,.14],[.49,.56,.82,.12],[.48,.37,.60,.24]],和:[[.14,.79,.50,.93],[.10,.61,.55,.61],[.32,.88,.32,.12],[.31,.59,.10,.29],[.33,.56,.52,.33],[.62,.71,.92,.71,.92,.22,.62,.22,.62,.71]],殿:[[.10,.90,.56,.90,.56,.70,.16,.70,.16,.34,.06,.13],[.22,.60,.55,.60],[.24,.48,.56,.48],[.33,.66,.33,.33],[.46,.65,.46,.33],[.20,.32,.56,.32],[.27,.28,.15,.12],[.48,.28,.56,.14],[.65,.87,.85,.87,.85,.64,.95,.57],[.66,.48,.91,.48,.80,.27,.58,.14],[.66,.44,.79,.25,.96,.12]],黄:[[.12,.77,.88,.77],[.32,.95,.32,.64],[.68,.95,.68,.64],[.05,.61,.95,.61],[.23,.52,.78,.52,.78,.24,.23,.24,.23,.52],[.50,.57,.50,.22],[.27,.37,.74,.37],[.34,.19,.13,.06],[.66,.17,.87,.06]],鹤:[[.10,.84,.48,.84,.49,.52,.16,.52],[.26,.90,.26,.19],[.14,.40,.49,.40],[.10,.21,.48,.30],[.59,.82,.84,.84,.79,.92],[.57,.81,.58,.54,.88,.54,.88,.34,.57,.34],[.82,.53,.92,.22,.64,.16],[.56,.12,.96,.12]],楼:[[.11,.68,.42,.68],[.27,.93,.27,.11],[.24,.61,.10,.31],[.29,.62,.41,.40],[.68,.95,.68,.60],[.48,.80,.92,.80],[.53,.91,.82,.66],[.57,.65,.87,.90],[.50,.58,.92,.58],[.65,.57,.53,.27,.87,.16],[.49,.37,.90,.37],[.78,.35,.69,.18,.48,.08]],钟:[[.12,.89,.29,.66],[.09,.68,.45,.68],[.10,.51,.40,.51],[.25,.64,.25,.18,.43,.29],[.09,.38,.45,.38],[.51,.62,.9,.62,.9,.28,.51,.28,.51,.62],[.70,.94,.70,.13]],鼓:[[.10,.79,.48,.79],[.29,.95,.29,.58],[.12,.61,.46,.61,.46,.37,.12,.37,.12,.61],[.13,.22,.49,.25],[.22,.37,.35,.25],[.60,.89,.87,.89,.85,.65],[.56,.63,.93,.63],[.63,.58,.91,.58,.78,.25,.55,.13],[.64,.51,.75,.30,.92,.15]]};
 const len=text.length,s=Math.min(w*.62,h*.83/len);for(let i=0;i<len;i++){const k=glyph[text[i]]||[],cy=y+(len/2-i-.5)*s;for(const stroke of k){const ps=[];for(let j=0;j<stroke.length;j+=2)ps.push(V(x+(stroke[j]-.5)*s,cy+(stroke[j+1]-.5)*s,z+.273));tube(b.trim,C(K.gold,1.02),ps,s*.031,5);}}
}
function bronzeVessel(b,x,y,z,s=1){const q=[[.19,0],[.24,.10],[.27,.21],[.34,.44],[.43,.73],[.42,.97],[.31,1.02],[.47,1.09],[.46,1.18]];
 lathe(b.metal,C(K.bronze,.89),x,z,q.map(([r,y0])=>[r*s,y+y0*s]),18);
 for(let k=0;k<3;k++){const p=TAU*k/3;rail(b.metal,C(K.bronze,.88),V(x+.29*s*cos(p),y+.36*s,z+.29*s*sin(p)),V(x+.35*s*cos(p),y+.016,z+.35*s*sin(p)),.115*s,8);}
 for(const sg of [-1,1]){const pts=Array.from({length:13},(_,i)=>{const a=TAU*i/12;return V(x+sg*(.43+.19*cos(a))*s,y+s*(1.12+.28*sin(a)),z);});tube(b.metal,C(K.verd,.78),pts,.080*s,7);}
}


// Hall of Supreme Harmony / 太和殿. 11 x 5 column bays, 60.11 x 33.33 m
// main axes, triple Sumeru terraces and double-eaved five-ridge hipped roof.
// Palace Museum exterior observation; this is not a surveyed restoration.
function terraceHall(b){
 floorTile(b,101,80,-.03,4,2.5);
 const tiers=[{w:82.8,d:58.9,y:.04,h:2.50},{w:77.5,d:53.5,y:2.54,h:2.51},{w:70.5,d:47.0,y:5.05,h:3.08}];
 for(const [i,o] of tiers.entries()){profBlock(b,o.w,o.d,o.y,o.h);const y=o.y+o.h,w=o.w/2+.16,d=o.d/2+.16;
  const between=[[-w,-14],[-8,8],[14,w]];for(const s of [-1,1])for(const [L,R] of between){if(L===-8&&s===1)continue;railing(b,V(L,y,s*d),V(R,y,s*d),2.35,i===2?.77:.82);}
  for(const s of [-1,1]){railing(b,V(s*w,y,-d),V(s*w,y,-5.5),2.4,.79);railing(b,V(s*w,y,5.5),V(s*w,y,d),2.4,.79);}
  // Each terrace has stepped axial approach: embossed central imperial ramp
  // with two true staircases, plus separate flanking stair routes.
  const run=6.2-i*.43,z=d+.2;for(const s of [-1,1]){
   if(s===1){flight(b,0,z,o.y-.035,y,run,10.7,0,true,true);flight(b,-21.1,z,o.y-.035,y,run,6.85,0,false,true);flight(b,21.1,z,o.y-.035,y,run,6.85,0,false,true);}
   else{flight(b,0,z,o.y-.035,y,run*.73,9.9,PI,true,true);}
  }
  for(const a of [-PI/2,PI/2])flight(b,0,w+.1,o.y-.05,y,run*.72,7.0,a,false,true);
  // Drain-spouts under rail corners, a distinctive small detail of the terrace.
  for(const side of [-1,1])for(let j=0;j<16;j++){const x=lerp(-w+.9,w-.9,j/15);if(abs(x)<8.0||abs(abs(x)-21)<4.5)continue;
   const p=V(x,y-.68,side*d),q=V(x,y-.85,side*(d+.77));rail(b.stone,C(K.marble,.85),p,q,.19,6);lathe(b.stone,C(K.marble,.90),q.x,q.z,[[.17,q.y-.12],[.195,q.y],[.12,q.y+.12]],8);}
 }
 for(const s of [-1,1]){const z=23.35;for(const [i,x] of [9,13.5,19.5,25.8,31.5,34.0,36.9,39.1,41.0].entries()){
  if(abs(x)>34.5)continue;bronzeVessel(b,s*x,8.17,z-1.25,i===2?1.10:.91);}
  // Astronomical gnomon and grain measure are interpretive exterior shapes.
  const x=s*26.6,y=8.17;lathe(b.stone,C(K.marble,.96),x,16.5,[[.68,y],[.81,y+.12],[.47,y+.28],[.43,y+.74],[.58,y+.86]],16);
  if(s===1){lathe(b.metal,C(K.bronze,1.03),x,16.5,[[.49,y+.85],[.65,y+1.02],[.62,y+1.20],[.49,y+1.40]],20);}
  else {const z=16.5,a=V(x,y+1.1,z),n=V(0,.9,.4).normalize(),u=V(1,0,0),v=n.clone().cross(u);for(let i=0;i<32;i++){const t=TAU*i/32,T1=TAU*(i+1)/32;b.stone.face(C(K.marble,.91),[a,a.clone().addScaledVector(u,.74*cos(t)).addScaledVector(v,.74*sin(t)),a.clone().addScaledVector(u,.74*cos(T1)).addScaledVector(v,.74*sin(T1))],n);}
   rail(b.metal,C(K.bronze),a,a.clone().addScaledVector(n,.63),.042,6);}
 }
}
function hallTimber(b){
 const y=8.14,top=18.22;
 box(b.stone,C(K.marble,.98),0,y-.00,0,62.6,.17,36.3);
 box(b.dark,C(K.shadow,.72),0,(y+top)/2,0,54.75,top-y,27.5);
 for(const [A,w,z,n] of [[0,30.055,16.665,11],[PI,30.055,16.665,11],[PI/2,16.665,30.055,5],[-PI/2,16.665,30.055,5]]){
  const step=2*w/n;
  for(let i=0;i<=n;i++){if(abs(sin(A))>.5&&(i===0||i===n))continue;const p=yaw(-w+i*step,y,z,A);timberPost(b,p.x,p.z,y+.08,top,.46);}
  for(let i=0;i<n;i++){const x=-w+(i+.5)*step;const z0=z-2.20;
   if(abs(sin(A))>.5&&(i===0||i===n-1)){block(b.wood,C(K.red,.72),A,x,y+(top-y)*.49,z0,step-.07,top-y-.12,.38);}
   else latticeBay(b,A,x,z0,y+.18,top-.43,step-.27,i===Math.floor(n/2)&&A===0);}
  paintFrieze(b,A,w+.37,z+.10,top-.38,n,.96);
  paintFrieze(b,A,w+.45,z+.19,top+.63,n,.45);
  bracketRow(b,A,w+.55,z+.37,top+.68,n*3,.96);
 }
 box(b.wood,C(K.darkRed,.80),0,20.24,0,65.4,.23,37.2);
 // A recessed eave storey is not another copy of the main floor.
 const low=23.20,high=25.73;
 for(const [A,w,z,n] of [[0,26.7,12.6,11],[PI,26.7,12.6,11],[PI/2,12.6,26.7,5],[-PI/2,12.6,26.7,5]]){
  const step=2*w/n;block(b.dark,C(K.darkRed,.67),A,0,(low+high)/2,z-.15,2*w,high-low,.32);
  for(let i=0;i<=n;i++){const p=yaw(-w+i*step,low,z+.12,A);timberPost(b,p.x,p.z,low-.10,high,.27);}
  paintFrieze(b,A,w+.14,z,low+.41,n,.93);bracketRow(b,A,w+.34,z+.36,high-.31,n*3,.76);
 }
 box(b.wood,C(K.wood,.89),0,26.46,0,60.8,.27,31.2);
 box(b.wood,C(K.darkRed,.81),0,25.1,15.8,1.45,.37,4.29);
 plaque(b,'太和殿',0,24.93,17.88,1.65,2.70);
}
function ridgeDragon(b,x,y=34.54){
 const sg=Math.sign(x),z=0,cc=C(0xb17929,1.05),q=(u,Y,Z=0)=>V(x+sg*u,y+Y,Z);
 // Glazed ceramic curved trunk, folded dragon cheek, raised fin and crest;
 // sculptural impression from published external photographs, not a cast.
 const path=[[0,.11],[.40,.32],[.73,.66],[.83,1.11],[.70,1.62],[.39,2.10],[.02,2.39],[-.32,2.54],[-.54,2.36]].map(p=>q(...p));
 tube(b.tile,cc,path,[.39,.51,.55,.50,.43,.35,.24,.17,.095],14,Z);
 const jaw=[q(.06,.53,-.24),q(-.64,.72,-.26),q(-.76,1.06,-.25),q(-.43,1.28,-.25),q(.07,1.39,-.23)];
 tube(b.tile,C(0xa56722),jaw,[.20,.23,.22,.20,.18].map(k=>k),11);
 for(const z0 of [-1,1]){
  const z=z0*.31,a=q(-.29,1.22,z);lathe(b.tile,C(0xbe832c),a.x,a.z,[[.14,a.y-.07],[.18,a.y+.04],[.08,a.y+.20]],10);
  for(let i=0;i<5;i++){const t=i*.17,cent=q(.33+t*.43,.41+t*1.84,z0*(.37-.12*t));
   const ps=Array.from({length:9},(_,j)=>{const a=j*PI/8;return cent.clone().add(V(sg*(.17*sin(a)-.08),.15*cos(a),z0*.07*sin(a)));});tube(b.tile,C(0x9e6120,1.10),ps,.038,5);}
 }}
function hallRoof(b){tileRoof(b,{x:35.2,z:21.15,X:27.9,Z:13.4,y:20.10,h:3.10,lift:.70,spacing:.44,beasts:10,beastScale:.79,color:0x996321,tileBright:0xb87b23});
 tileRoof(b,{x:33.95,z:18.25,X:16.4,Z:0,y:26.54,h:7.84,lift:.97,spacing:.43,beasts:10,beastScale:.91,chiwen:.10,color:0xa06a21,tileBright:0xbc8128});ridgeDragon(b,-16.40);ridgeDragon(b,16.40);}
export function createModel(){const root=new T.Group();root.name='HallOfSupremeHarmony';const m=materialSet();regroup(root,m,'TripleMarbleTerrace',terraceHall);regroup(root,m,'ElevenBayTimberHallAndPolychrome',hallTimber);regroup(root,m,'DoubleEavedHippedYellowGlazedRoof',hallRoof);root.scale.setScalar(.035);return {root};}

