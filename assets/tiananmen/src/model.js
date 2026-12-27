import * as T from 'three';

// Original exterior interpretation of Tiananmen (southern elevation +Z).
// Public architectural sources:
// https://www.beijing.gov.cn/renwen/zt/pwzz/
// https://wwj.beijing.gov.cn/bjww/resource/cms/article/bjww_362762/10861804/2020090816551232929.pdf
// https://constanta.china-consulate.gov.cn/ljzg/201205/t20120515_2826502.htm
// Five arched entrances, nine-bay hall, five-bay depth, double-eaved hip-and-gable;
// published overall height 34.7 m. Other dimensions, relief, decorative painting
// and the portrait are original visual approximations, not a measured survey.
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
const H=13.45, xwall=y=>33.6-1.60*y/H, zwall=y=>16.0-1.25*y/H;
const mouths=[[-19.7,2.14,3.35],[-9.85,2.27,3.65],[0,2.75,4.10],[9.85,2.27,3.65],[19.7,2.14,3.35]];
const arch=(cx,r,s,a,pad=0)=>[cx+(r+pad)*cos(a),s+(r+pad)*sin(a)];
function facade(b,side){
  const norm=V(0,0,side), v=(x,y,pad=0)=>V(x,y,side*(zwall(y)+pad));
  let left=-xwall(0);
  for(let m=0;m<mouths.length;m++){
    const [cx,r,s]=mouths[m], A=cx-r,B=cx+r;
    b.wall.face(C(P.plaster,.96+hash(m,side)*.065),[v(left,0),v(A,0),v(A,H),v(m===0?-xwall(H):left,H)],norm);
    const n=32;
    for(let i=0;i<n;i++){
      const a=PI-i*PI/n,d=PI-(i+1)*PI/n,[x,y]=arch(cx,r,s,a),[X,Y]=arch(cx,r,s,d);
      b.wall.face(C(P.plaster,.99+hash(i,m)*.022),[v(x,y),v(X,Y),v(X,H),v(x,H)],norm);
      const [U,W]=arch(cx,r,s,a,.34),[Q,R]=arch(cx,r,s,d,.34);
      b.stone.face(C(P.marbleDark,.88+hash(i,m)*.19),[v(x,y,.025),v(X,Y,.025),v(Q,R,.025),v(U,W,.025)],norm);
      const deep=(q,h)=>V(q,h,side*(zwall(h)-2.6));
      b.inner.face(C(P.shadow,.78+hash(i,m)*.1),[v(x,y),deep(x,y),deep(X,Y),v(X,Y)],V(cx-(x+X)/2,s-(y+Y)/2,0));
    }
    for(const j of [-1,1]){
      const x=cx+j*r;
      b.stone.face(C(P.marbleDark,.90),[v(x,.25,.026),v(x+j*.34,.25,.026),v(x+j*.34,s,.026),v(x,s,.026)],norm);
      b.inner.face(C(P.darkRed,.44),[v(x,0),V(x,0,side*(zwall(0)-2.6)),V(x,s,side*(zwall(s)-2.6)),v(x,s)],V(-j,0,0));
    }
    // Simplified visual recess rather than a surveyed passage layout.
    const z=side*(zwall(s)-2.64), back=[V(A,0,z),V(B,0,z)];
    for(let i=0;i<=n;i++){const [x,y]=arch(cx,r,s,i*PI/n);back.push(V(x,y,z));}
    polygon(b.inner,C(P.shadow,.44),back,norm);
    left=B;
  }
  b.wall.face(C(P.plaster,.99),[v(left,0),v(xwall(0),0),v(xwall(H),H),v(left,H)],norm);
  // Stone footing stops at the actual arches rather than blocking their mouths.
  const segments=[[-xwall(0),mouths[0][0]-mouths[0][1]],...mouths.slice(0,-1).map(([x,r],i)=>[x+r,mouths[i+1][0]-mouths[i+1][1]]),[mouths.at(-1)[0]+mouths.at(-1)[1],xwall(0)]];
  for(const [a,d] of segments)for(let j=0;j<3;j++){const y=.13+j*.23;b.stone.face(C(P.marbleDark,.81+j*.06),[v(a,y-.114,.045),v(d,y-.114,.045),v(d,y+.108,.045),v(a,y+.108,.045)],norm);}
}
function terrace(b){
  for(const side of [-1,1])facade(b,side);
  for(const side of [-1,1]){
    const f=(z,y)=>V(side*xwall(y),y,z);
    b.wall.face(C(P.plaster,.91),[f(-zwall(0),0),f(zwall(0),0),f(zwall(H),H),f(-zwall(H),H)],V(side,0,0));
    box(b.stone,C(P.marbleDark,.83),side*(xwall(.38)+.018),.37,0,.12,.69,2*zwall(.38));
  }
  box(b.stone,C(P.marbleDark),0,H-.10,0,64.25,.20,29.8);
  box(b.stone,C(P.marble),0,H+.19,0,64.75,.42,30.25);
  box(b.stone,C(P.granite,.93),0,H+.42,0,61.3,.20,26.4);
  // White marble open balustrades along all four faces.
  for(const [a,half,z,N] of [[0,32,14.6,37],[PI,32,14.6,37],[PI/2,14.6,32,17],[-PI/2,14.6,32,17]]){
    const w=half*2/N,lay=H+.40;
    for(let i=0;i<=N;i++){
      const x=-half+w*i;
      if(abs(a)===PI/2&&(i===0||i===N))continue;
      block(b.stone,C(P.marble,.94+hash(i)*.06),a,x,lay+.57,z,.27,1.14,.32);
      block(b.stone,C(P.marble),a,x,lay+1.16,z,.35,.17,.39);
      const pp=yaw(x,0,z,a);lathe(b.stone,C(P.marble),pp.x,pp.z,[[.14,lay+1.17],[.20,lay+1.25],[.12,lay+1.38],[.045,lay+1.43]],8);
      if(i===N)continue;
      const u=x+w/2;
      block(b.stone,C(P.marble,.94),a,u,lay+.14,z,w-.15,.22,.24);
      block(b.stone,C(P.marble,.98),a,u,lay+.91,z,w-.10,.20,.24);
      // Recessed panels with a shallow carved lozenge.
      block(b.stone,C(P.marble,.89),a,u,lay+.48,z,w-.29,.36,.12);
      for(const k of [-1,1]){
        const p=(x,y)=>yaw(x,y,z+k*.068,a),r=.036;
        const mid=lay+.48;
        for(const [i,j] of [[[-.34,0],[0,.13]],[[0,.13],[.34,0]],[[.34,0],[0,-.13]],[[0,-.13],[-.34,0]]])
          rail(b.stone,C(P.marbleDark,.95),p(u+i[0],mid+i[1]),p(u+j[0],mid+j[1]),r,4);
      }
    }
  }
}
function plaza(b){
  box(b.stone,C(P.pavement,.80),0,.17,0,76.0,.34,40.6);
  box(b.stone,C(P.pavement),0,.37,0,75.4,.12,40.0);
  for(let i=-18;i<=18;i++)for(const side of [-1,1])box(b.joints,C(P.pavement,.77),i*2,.434,side*18.0,.030,.008,3.95);
  for(let i=0;i<3;i++)for(const side of [-1,1])box(b.joints,C(P.pavement,.76),0,.435,side*(16.8+i*1.43),75.0,.008,.035);
  for(const side of [-1,1])for(let k=-8;k<=8;k++)box(b.joints,C(P.pavement,.77),side*35.3,.433,k*2,4.25,.008,.028);
}
const hallY=13.98, panelX=26.0, panelZ=11.0;
function column(b,x,z,lo,hi,r){
  lathe(b.stone,C(P.marble,.84),x,z,[[r*1.30,lo],[r*1.40,lo+.12],[r*1.32,lo+.27],[r*1.11,lo+.38]],12);
  lathe(b.wood,C(P.red),x,z,[[r,lo+.38],[r*.91,hi-.11],[r,hi]],14);
  lathe(b.wood,C(P.darkRed),x,z,[[r*1.06,hi-.10],[r*1.06,hi+.09]],14);
}
function doors(b,a,x,z,lo,hi,w){
  const H=hi-lo;
  block(b.wood,C(P.darkRed,.94),a,x,(hi+lo)/2,z,w,H,.30);
  block(b.trim,C(P.indigo),a,x,lo+H*.67,z+.165,w-.36,H*.56,.05);
  for(let j=0;j<4;j++){
    const xx=x+(j-1.5)*(w-.42)/4;
    block(b.wood,C(P.red,.88+hash(j)*.13),a,xx,lo+H*.18,z+.21,(w-.48)/4-.09,H*.29,.10);
    block(b.wood,C(P.red,.83),a,xx,lo+H*.67,z+.22,(w-.39)/4-.045,H*.55,.055);
    for(let k=0;k<4;k++)for(let m=0;m<6;m++){
      const x=xx+(k-1.5)*(w-.55)/16,y=lo+H*.431+m*H*.083,hw=((w-.75)/16-.02)/2,hh=H*.0335;
      const p=(u,v)=>yaw(u,v,z+.268,a);
      b.trim.face(C(P.glass,.78+hash(k,m)*.24),[p(x-hw,y-hh),p(x+hw,y-hh),p(x+hw,y+hh),p(x-hw,y+hh)],yaw(0,0,1,a));
    }
  }
  for(let j=0;j<5;j++)block(b.wood,C(P.red),a,x+(j-2)*(w-.26)/4,lo+H*.5,z+.29,.11,H-.12,.1);
  for(const t of [.015,.33,.39,.91,.985])block(b.wood,C(P.darkRed,.97),a,x,lo+t*H,z+.28,w,.12,.16);
}
function frieze(b,a,half,z,lo,n){
  const width=2*half/n;
  block(b.trim,C(P.indigo),a,0,lo+.38,z,half*2,.77,.64);
  block(b.trim,C(P.teal),a,0,lo+.86,z,half*2,.20,.66);
  for(let i=0;i<n;i++){
    const x=-half+width*(i+.5);
    block(b.trim,C(P.blue),a,x,lo+.38,z+.36,width-.08,.59,.035);
    block(b.trim,C(P.gold,.95),a,x,lo+.39,z+.39,width-.23,.046,.032);
    for(const k of [-1,1]){
      block(b.trim,C(P.teal),a,x+k*width*.38,lo+.39,z+.40,width*.15,.28,.035);
      const p=(u,v)=>yaw(x+u,lo+.38+v,z+.43,a);
      rail(b.trim,C(P.gold,.88),p(k*width*.27,-.17),p(k*width*.13,.14),.026,4);
      rail(b.trim,C(P.gold,.94),p(k*width*.13,.14),p(0,0),.026,4);
    }
  }
}
function brackets(b,a,half,z,hi,n,unit){
  for(let i=0;i<=n;i++){
    const x=-half+half*2*i/n;
    for(const [u,w,h,colr] of [[0,.54,.26,P.blue],[.26,1.00,.19,P.teal],[.49,1.37,.20,P.blue],[.72,1.64,.16,P.teal]]){
      block(b.trim,C(colr),a,x,hi+unit*u,z+unit*.34*u,w*unit,h*unit,.83*unit);
      block(b.trim,C(P.gold,.87),a,x,hi+unit*(u+.07),z+.47*unit+.34*u*unit,w*unit*.94,.055*unit,.06*unit);
    }
    block(b.wood,C(P.darkRed),a,x,hi+.86*unit,z,1.78*unit,.15*unit,1.20*unit);
  }
}
function timber(b){
  for(const [lo,hi,half,halfz,nx,nz,rad] of [[hallY,20.0,26,11,9,5,.43],[24.05,26.40,23.1,7.2,9,5,.29]]){
    for(const [a,w,z,n] of [[0,half,halfz,nx],[PI,half,halfz,nx],[PI/2,halfz,half,nz],[-PI/2,halfz,half,nz]]){
      const step=2*w/n;
      for(let k=0;k<=n;k++){
        if(abs(a)===PI/2&&(k===0||k===n))continue;
        const x=-w+k*step,p=yaw(x,0,z,a);column(b,p.x,p.z,lo,hi,rad);
      }
      for(let k=0;k<n;k++)doors(b,a,-w+(k+.5)*step,z-(lo===hallY?2.05:.85),lo+.05,hi-.10,step-.12);
      frieze(b,a,w+.31,z,hi-.07,n);
      brackets(b,a,w+.31,z+.35,hi+.86,n*3,lo===hallY?1.1:.88);
    }
  }
  // Main-floor verandah ceiling and top of the lower roofs.
  box(b.wood,C(P.darkRed),0,21.04,0,55,.40,23.6);
  box(b.wood,C(P.wood,.90),0,27.43,0,48.5,.34,16.2);
  // Eight red silk lanterns across the front elevation.
  for(let i=0;i<8;i++){
    const x=(i-3.5)*6.2,z=11.9;const y=18.2;
    lathe(b.trim,C(P.gold,.86),x,z,[[.21,y-1.03],[.27,y-.93],[.24,y-.82]],12);
    lathe(b.lamp,C(P.lamp),x,z,[[.27,y-.83],[.53,y-.62],[.69,y-.22],[.70,y+.17],[.57,y+.55],[.27,y+.80]],18);
    lathe(b.trim,C(P.gold),x,z,[[.29,y+.80],[.30,y+.91],[.20,y+.98]],12);
    for(let k=0;k<12;k++){const a=TAU*k/12;const path=[[.29,-.81],[.55,-.62],[.705,-.22],[.715,.17],[.58,.55],[.29,.80]].map(([r,h])=>V(x+r*cos(a),y+h,z+r*sin(a)));tube(b.lamp,C(P.lampDark,.85),path,.023,4);}
    for(let k=0;k<7;k++){const a=TAU*k/7;rail(b.trim,C(P.gold),V(x+.13*cos(a),y-.95,z+.13*sin(a)),V(x+.13*cos(a),y-1.30,z+.13*sin(a)),.018,4);}
    rail(b.wood,C(P.wood),V(x,y+.94,z),V(x,20.04,z),.045,6);
  }
}
// Concave roof surface from eave to inner purlin line. At the ends the
// adjacent rectangular faces meet exactly, creating four raised hips.
const roofFace=(d,side,u,t)=>{
  const x=lerp(d.x0,d.x1,t),z=lerp(d.z0,d.z1,t);
  const h=d.y0+d.rise*(.19*t+.81*t*t)+d.lift*Math.pow(abs(u),9)*(1-t)*(1-t);
  if(side===0)return V(u*x,h,z);
  if(side===1)return V(x,h,-u*z);
  if(side===2)return V(-u*x,h,-z);
  return V(-x,h,u*z);
};
function roofBand(b,d,side){
  const face=(u,t)=>roofFace(d,side,u,t);
  const width=2*(side%2?d.z0:d.x0);
  const count=Math.round(width/.72), steps=d.rise>4?8:6;
  b.tile.surface(count,steps,(u,t)=>face(u*2-1,t),(i,j)=>C(P.glaze,.87+hash(i,j)*.20),Y);
  // Separate convex cover tiles from the broad tile pans. Each longitudinal
  // rib follows the curved roof and narrows toward the ridge.
  for(let i=0;i<=count;i++){
    const u=-1+2*i/count;
    const pts=[];
    for(let j=0;j<=steps;j++)pts.push(face(u,j/steps).add(V(0,.055,0)));
    const rad=pts.map((_,j)=>.122*lerp(1,(side%2?d.z1/d.z0:d.x1/d.x0),j/steps));
    tube(b.tile,C(P.gold,.83+hash(i,side)*.23),pts,rad,5);
    for(let j=2;j<steps;j+=3){
      const p=face(u,j/steps).add(V(0,.065,0)),q=face(u,j/steps+.014).add(V(0,.065,0));
      rail(b.tile,C(P.ochre,1.10),p,q,rad[j]*1.07,6);
    }
  }
  // Eave face, gold edge, alternating decorative rafters.
  b.wood.surface(count,1,(u,t)=>face(u*2-1,0).add(V(0,-t*.34-.04,0)),C(P.darkRed,.72),side===0?Z:side===1?V(1,0,0):side===2?V(0,0,-1):V(-1,0,0));
  const edge=Array.from({length:count+1},(_,i)=>face(-1+2*i/count,0).add(V(0,-.045,0)));
  tube(b.tile,C(P.glaze,.87),edge,.145,7);
  for(let i=0;i<count;i++){
    const x=face(-1+2*(i+.5)/count,0),p=face(-1+2*(i+.5)/count,.095);
    rail(b.wood,C(i%2?P.darkRed:P.blue),x.clone().add(V(0,-.23,0)),p.clone().add(V(0,-.45,0)),.079,4);
  }
}
function ridgeLine(b,d,side){
  const p=Array.from({length:13},(_,i)=>roofFace(d,side,1,i/12).add(V(0,.15,0)));
  tube(b.tile,C(P.ochre,1.21),p,p.map((_,i)=>.27- .055*i/12),9);
  tube(b.trim,C(P.gold,.97),p.map(v=>v.clone().add(V(0,.20,0))),.091,6);
  // Small ridge animal silhouettes; decorative, not casts of the originals.
  const p0=p[1],p1=p[3],dir=p1.clone().sub(p0).normalize();
  for(let i=0;i<5;i++){
    const k=p0.clone().addScaledVector(dir,i*.52);
    const size=.32-.025*i;
    lathe(b.tile,C(P.glaze,1.03),k.x,k.z,[[size*.53,k.y+.06],[size*.63,k.y+.18],[size*.46,k.y+.31],[size*.32,k.y+.53]],7);
    rail(b.tile,C(P.glaze,1.10),k.clone().add(V(0,.37,0)),k.clone().addScaledVector(dir,-.18).add(V(0,.61,0)),.10,6);
  }
}
function roofs(b){
  const lower={x0:30.65,x1:24.55,z0:13.65,z1:8.0,y0:21.35,rise:2.70,lift:.80};
  const upper={x0:29.05,x1:23.95,z0:10.45,z1:5.35,y0:27.55,rise:3.46,lift:.72};
  for(const d of [lower,upper]){
    for(let s=0;s<4;s++){roofBand(b,d,s);ridgeLine(b,d,s);}
    const y=d.y0+d.rise;
    box(b.tile,C(P.ochre,.99),0,y-.09,0,2*d.x1,.22,2*d.z1);
  }
  // Upper mountain slopes rise to a straight ridge. The end gables are
  // decorative triangular boards above the hip, as in a xieshan roof.
  const y0=upper.y0+upper.rise, top=34.18, x=upper.x1;
  for(const side of [-1,1]){
    const f=(u,t)=>V(x*u,y0+(top-y0)*(.27*t+.73*t*t),side*upper.z1*(1-t));
    const N=69,steps=6;
    b.tile.surface(N,steps,(u,t)=>f(2*u-1,t),(i,j)=>C(P.glaze,.88+.20*hash(i+22,j)),Y);
    for(let i=0;i<=N;i++){
      const u=-1+2*i/N;
      const pts=Array.from({length:steps+1},(_,j)=>f(u,j/steps).add(V(0,.065,0)));
      tube(b.tile,C(P.gold,.83+.20*hash(i,side)),pts,.136,5);
      for(let j=2;j<steps;j+=3)rail(b.tile,C(P.ochre,1.08),pts[j],pts[j].clone().lerp(pts[j+1],.10),.127,6);
    }
    for(const end of [-1,1]){
      const pts=Array.from({length:9},(_,j)=>f(end,j/8).add(V(0,.13,0)));
      tube(b.tile,C(P.ochre,1.18),pts,.235,7);
      // Fill the sloped gable polygon with dark blue paint and gold framing.
      const sideN=V(end,0,0);
      for(let j=0;j<8;j++){
        const p0=f(end,j/8),p1=f(end,(j+1)/8);
        const points=[p0,p1,V(end*x,y0,p1.z)];
        if(j>0)points.unshift(V(end*x,y0,p0.z));
        b.trim.face(C(P.blue,.9+hash(j)*.1),points,sideN);
      }
    }
  }
  box(b.tile,C(P.ochre,1.13),0,top+.05,0,2*x,.38,.49);
  rail(b.trim,C(P.gold),V(-x,top+.28,0),V(x,top+.28,0),.10,8);
  // Chiwen ridge end ornaments: stylised glazed scroll silhouettes.
  for(const s of [-1,1]){
    const pts=[[0,0],[.36,.10],[.54,.21],[.52,.33],[.24,.40],[.11,.27]].map(([u,y])=>V(s*(x-.2+u),top+y+.02,0));
    tube(b.tile,C(P.ochre,1.12),pts,[.18,.12,.088,.07,.065,.045],9,Z);
  }
}
// Custom, self-contained stroke lettering. No external font, canvas, image
// texture, network asset or copyrighted picture is needed to recreate GLB.
const glyph={
'中':[[.14,.70,.86,.70,.86,.31,.14,.31,.14,.70],[.50,.96,.50,.04]],
'华':[[.26,.94,.08,.69],[.20,.81,.20,.43],[.49,.94,.49,.54,.61,.46,.86,.46,.94,.57],[.83,.83,.52,.64],[.10,.35,.91,.35],[.50,.42,.50,.06]],
'人':[[.51,.89,.45,.52,.16,.13],[.49,.65,.63,.38,.88,.11]],
'民':[[.16,.85,.84,.85,.84,.61,.16,.61,.16,.13,.42,.25],[.15,.44,.88,.44],[.58,.62,.62,.35,.73,.18,.88,.10,.94,.23]],
'共':[[.10,.73,.90,.73],[.34,.92,.34,.42],[.66,.92,.66,.42],[.06,.42,.94,.42],[.34,.31,.16,.12],[.64,.31,.86,.12]],
'和':[[.12,.82,.53,.92],[.08,.66,.56,.66],[.34,.89,.34,.05],[.34,.61,.10,.26],[.34,.57,.53,.40],[.62,.79,.91,.79,.91,.25,.62,.25,.62,.79]],
'国':[[.08,.91,.92,.91,.92,.09,.08,.09,.08,.91],[.25,.72,.75,.72],[.30,.51,.70,.51],[.50,.72,.50,.29],[.23,.28,.77,.28],[.59,.46,.69,.36]],
'万':[[.08,.88,.92,.88],[.45,.87,.41,.53,.27,.25,.09,.10],[.42,.62,.82,.62,.76,.23,.68,.13,.48,.17]],
'岁':[[.17,.9,.17,.67,.86,.67,.86,.89],[.52,.98,.52,.67],[.43,.61,.28,.4,.12,.29],[.37,.51,.83,.51,.65,.29,.42,.13,.15,.06],[.35,.37,.54,.26]],
'世':[[.06,.68,.94,.68],[.24,.91,.24,.12,.92,.12],[.48,.93,.48,.42,.75,.42,.75,.93]],
'界':[[.20,.91,.80,.91,.80,.54,.20,.54,.20,.91],[.50,.90,.50,.54],[.20,.72,.80,.72],[.44,.53,.09,.31],[.56,.53,.92,.31],[.35,.37,.32,.20,.16,.06],[.65,.37,.65,.05]],
'大':[[.08,.63,.92,.63],[.51,.90,.49,.55,.33,.27,.08,.09],[.51,.53,.64,.30,.92,.09]],
'团':[[.08,.92,.92,.92,.92,.08,.08,.08,.08,.92],[.22,.67,.80,.67],[.61,.78,.61,.26,.48,.23],[.60,.65,.45,.45,.25,.31]],
'结':[[.30,.94,.10,.59,.35,.63],[.40,.80,.13,.34,.43,.43],[.07,.14,.43,.27],[.51,.75,.95,.75],[.73,.94,.73,.54],[.53,.55,.94,.55],[.54,.42,.92,.42,.92,.09,.54,.09,.54,.42]]
};
function lettering(b,str,x,y,z,h,space){
  const w=h*.82,total=(str.length-1)*space+w;
  for(let i=0;i<str.length;i++)for(const seg of glyph[str[i]]||[]){
    const pts=[];
    for(let j=0;j<seg.length;j+=2)pts.push(V(x-total/2+space*i+w*seg[j],y+h*(seg[j+1]-.5),z));
    for(let j=0;j<pts.length-1;j++)rail(b,C(P.ivory),pts[j],pts[j+1],h*.029,5);
  }
}
function picture(b){
  const z=zwall(10.1)+.13, y=10.1,w=4.72,h=5.48;
  // Portrait panel is intentionally an original, low-detail graphic rather
  // than a photographic replica of the painting displayed on the monument.
  box(b.trim,C(P.ochre),0,y,z,w+.30,h+.27,.18);
  box(b.paint,C(0x9ca9ad),0,y,z+.105,w,h,.08);
  const a=z+.16, point=(x,v,d)=>V(x*w/2,y+(v-.5)*h,a+d*.005);
  const draw=(c,ps,d=0)=>polygon(b.paint,C(c),ps.map(([x,y])=>point(x,y,d)),Z);
  draw(0x71828d,[[-.99,.04],[.99,.04],[.99,.96],[-.99,.96]],0);
  draw(0x939fa3,[[-.99,.42],[.05,.95],[.99,.95],[.99,.42]],1);
  draw(0x404d54,[[-.96,.015],[-.93,.21],[-.68,.32],[-.32,.41],[.31,.41],[.67,.32],[.96,.21],[.98,.015]],2);
  draw(0x53616a,[[-.81,.03],[-.73,.23],[-.36,.38],[-.20,.28],[.0,.18],[.20,.28],[.36,.38],[.73,.23],[.81,.03]],3);
  draw(0xc69a7c,[[-.19,.30],[-.24,.49],[.24,.49],[.19,.30],[0,.25]],4);
  draw(0x2e3b42,[[-.51,.60],[-.53,.78],[-.43,.87],[-.25,.93],[.02,.94],[.26,.91],[.43,.85],[.51,.72],[.46,.58],[.29,.56],[-.31,.56]],5);
  draw(0xd7b095,[[-.42,.75],[-.33,.83],[-.09,.87],[.18,.85],[.37,.80],[.44,.66],[.39,.52],[.25,.42],[.04,.37],[-.20,.40],[-.38,.51],[-.46,.63]],6);
  draw(0xe2bca0,[[-.19,.81],[.11,.82],[.30,.75],[.30,.57],[.17,.46],[-.10,.46],[-.24,.55],[-.29,.70]],7);
  draw(0xc69a7f,[[-.35,.76],[-.31,.54],[-.15,.43],[.04,.40],[-.10,.40],[-.37,.51],[-.43,.64]],8);
  draw(0x303a40,[[-.43,.75],[-.43,.86],[-.21,.92],[.07,.92],[.28,.88],[.33,.82],[.10,.86],[-.13,.87],[-.29,.82]],9);
  for(const side of [-1,1]){
    const x=side*.165;
    draw(0x755c52,[[x-.105,.691],[x+.085,.704],[x+.116,.679],[x-.083,.672]],10);
    draw(0xa37865,[[x-.09,.650],[x+.105,.657],[x+.08,.637],[x-.076,.634]],11);
    const p=point(x,.647,12);ellipseFace(b.paint,C(0x3b3835),p.x,p.y,.055,.025,p.z,12);
  }
  draw(0xc49378,[[.00,.68],[-.071,.556],[.069,.553],[.107,.572],[.048,.583]],10);
  draw(0x986c5c,[[-.105,.50],[.024,.515],[.113,.50],[.02,.485],[-.100,.487]],11);
  draw(0xb38873,[[-.12,.46],[.13,.46],[.05,.43],[-.08,.438]],10);
  draw(0x303c46,[[-.28,.35],[-.04,.25],[-.10,.066],[-.31,.21]],10);
  draw(0x303c46,[[.28,.35],[.04,.25],[.10,.066],[.31,.21]],10);
  rail(b.paint,C(0x7d8b8c),point(0,.24,13),point(0,.02,13),.025,5);
  // Parallel white inscriptions, separately rendered as raised lettering.
  for(const [cx,s] of [[-16.25,'中华人民共和国万岁'],[16.25,'世界人民大团结万岁']]){
    box(b.trim,C(P.ochre,.75),cx,9.55,zwall(9.55)+.11,18.1,2.26,.15);
    box(b.paint,C(P.sign),cx,9.55,zwall(9.55)+.22,17.88,2.08,.11);
    lettering(b.paint,s,cx,9.55,zwall(9.55)+.31,1.25,1.81);
  }
  // Small architectural enamel emblem above the main hall: schematic
  // golden stars, gate silhouette and wreath relief, not an imported image.
  const ey=26.38,ez=7.96;
  ellipseFace(b.trim,C(P.gold,.88),0,ey,1.16,1.16,ez,40);
  ellipseFace(b.paint,C(P.sign),0,ey,1.04,1.04,ez+.026,40);
  const star=(x,y,r,rot=PI/2)=>{
    const pts=Array.from({length:10},(_,i)=>{const a=rot+i*PI/5,q=i%2?r*.40:r;return V(x+q*cos(a),y+q*sin(a),ez+.06);});
    polygon(b.trim,C(P.gold),pts,Z);
  };
  star(0,ey+.56,.205);
  for(const [x,y] of [[-.43,.34],[-.22,.19],[.22,.19],[.43,.34]])star(x,ey+y,.101);
  for(const [yy,ww,hh] of [[-.54,.92,.16],[-.35,.74,.15],[-.17,.90,.08],[-.08,.56,.13]])box(b.trim,C(P.gold),0,ey+yy,ez+.06,ww,hh,.03);
  for(const side of [-1,1])for(let i=0;i<13;i++){
    const q=-1.1+2.2*i/12,x=side*.90*cos(q*.80),y=ey+.83*sin(q);
    rail(b.trim,C(P.gold),V(x,y,ez+.058),V(x-side*.12,y+.10,ez+.058),.044,5);
  }
}
function material(name,roughness,metalness=0){
  const m=new T.MeshStandardMaterial({name,vertexColors:true,roughness,metalness});
  return m;
}
export function createModel(){
  const root=new T.Group();root.name='TiananmenGate';
  const mats={
    wall:material('Cinnabar plaster',.94),
    inner:material('Recessed gate masonry',.85),
    stone:material('Carved white marble and grey stone',.79),
    joints:material('Paving joints',.94),
    wood:material('Vermilion lacquered timber',.57,.03),
    trim:material('Blue-green polychrome and gilt details',.48,.15),
    tile:material('Golden glazed ceramic tiles',.40,.10),
    lamp:material('Red silk lanterns',.67),
    paint:material('Original illustrative facade panels',.85),
  };
  for(const [name,draw] of [['ForecourtPlinth',plaza],['FiveArchTerraceAndMarbleBalustrades',terrace],['NineBayTimberHall',timber],['DoubleEavedGlazedHipAndGableRoof',roofs],['FacadePortraitInscriptionAndEmblem',picture]]){
    const group=new T.Group();group.name=name;const b=Object.fromEntries(Object.keys(mats).map(k=>[k,new Batch()]));draw(b);
    for(const [k,m] of Object.entries(b))if(m.idx.length)group.add(m.mesh(name+'_'+k,mats[k]));root.add(group);
  }
  root.scale.setScalar(.04);return {root};
}
