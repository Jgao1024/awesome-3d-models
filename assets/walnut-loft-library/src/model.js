import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Measurements in metres before the gallery scale. The two open sides are
// +Z and +X. All room lighting accents are encoded in vertex colours, so
// importing the GLB requires neither lights in the asset nor texture files.
const V = (x,y,z) => new T.Vector3(x,y,z);
const PI = Math.PI, TAU = PI*2;
const walnut=0x633723, heart=0x48251c, edge=0x8b5535, dark=0x271916;
const brass=0xbb8846, gold=0xe7b862, iron=0x26302c, enamel=0x163e3b;
const stone=0xcdbba0, linen=0xe5d3b6, sage=0x63766a, black=0x1b1512;
const C = (c,k=1) => new T.Color(c).multiplyScalar(k);
const {cos,sin,exp,abs,atan2,hypot} = Math;

class Batch {
  constructor(name,roughness,metalness=0,emissive=0) {
    this.mat = new T.MeshStandardMaterial({name,roughness,metalness,emissive,vertexColors:true});
    this.p=[]; this.n=[]; this.c=[]; this.i=[];
  }
  finish() {
    const g=new T.BufferGeometry();
    for (const [key,value] of Object.entries({position:this.p,normal:this.n,color:this.c}))
      g.setAttribute(key,new T.Float32BufferAttribute(value,3));
    g.setIndex(this.i);
    const mesh=new T.Mesh(g,this.mat);
    mesh.name=this.mat.name;
    mesh.castShadow=true;
    return mesh;
  }
}

// Ground occlusion and light cast by the tall panes, hearth and lamp.
function floorLight(c,x,z) {
  const falloff=(u,v,w,d)=>exp(-((x-u)**2/(w*w)+(z-v)**2/(d*d)));
  const shade = .44*falloff(.06,1.18,.7,.62)+.52*falloff(1.12,.67,.66,.56)
    +.46*falloff(1.27,1.74,.44,.47)+.43*falloff(2.49,-1.27,.54,.58)
    +.57*falloff(1.402,1.673,.261,.216)+.37*falloff(-1.31,-1.135,.368,.376)
    +.41*falloff(-2.77,-.34,.81,2.15)+.65*exp(-Math.max(0,z+2.21)*3.8)
    +.52*falloff(1.67,.15,.35,.36)+.38*falloff(-.52,.22,.48,.42);
  c.multiplyScalar(.74*(1-Math.min(.9,shade)));
  const fire=falloff(.03,-1.85,1.18,.89), lamp=falloff(1.5,.15,.91,.78);
  const q = z+.43*x;
  const beam=Math.max(0,Math.min(1,(.69-Math.abs(q-1.18))*10,(3.06-Math.abs(x))*4));
  const sun=beam*Math.min(1,Math.abs(q-1.18)*9)*Math.min(1,Math.abs(x+.59)*7)
    *Math.min(1,Math.abs(x-1.02)*8)*.54;
  c.r*=1+sun+1.55*fire+.43*lamp;
  c.g*=1+sun*.72+.45*fire+.21*lamp;
  c.b*=1+sun*.49;
  return c;
}

export function createModel() {
  let seed=92418;
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const pick=a=>a[Math.floor(rand()*a.length)];
  const root=new T.Group();
  root.name='WalnutLibrary';
  root.scale.setScalar(.488);
  const wood=new Batch('WaxedWalnut',.46), metal=new Batch('AgedBrass',.34,.71);
  const textile=new Batch('WoolAndLinen',.91), paper=new Batch('ClothboundVolumes',.77);
  const leather=new Batch('SaddleLeather',.49), clay=new Batch('GlazedCeramics',.32);
  const matte=new Batch('PaintAndStone',.78), glow=new Batch('AmberSilk',.65,0,0xffaa49);
  const glass=new Batch('Daylight',.41,0,0x475c63), ember=new Batch('CoalLight',.73,0,0xff5103);
  const foliage=new Batch("Foliage",.69);
  foliage.mat.side=T.DoubleSide;
  const batches=[foliage,wood,metal,textile,paper,leather,clay,matte,glow,glass,ember];
  const unitBox=new T.BoxGeometry(1,1,1), plane=new T.PlaneGeometry(1,1);
  const matrix=new T.Matrix4(), normal=new T.Matrix3(), point=new T.Vector3(), dir=new T.Vector3();
  const basis = (x,y,z,rx,ry,rz) =>
    new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')).setPosition(x,y,z);
  let frame=new T.Matrix4();
  function here(x,y,z,yaw,fn,rx=0,rz=0) {
    const prev=frame;
    frame=prev.clone().multiply(basis(x,y,z,rx,yaw,rz));
    fn();
    frame=prev;
  }
  function stamp(b,c,g,x=0,y=0,z=0,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0) {
    matrix.copy(frame).multiply(basis(x,y,z,rx,ry,rz)).scale(V(sx,sy,sz));
    normal.getNormalMatrix(matrix);
    const base=b.p.length/3, attrs=g.attributes, fixed=typeof c==='function'?null:C(c);
    for (let i=0;i<attrs.position.count;i++) {
      point.fromBufferAttribute(attrs.position,i).applyMatrix4(matrix);
      dir.fromBufferAttribute(attrs.normal,i).applyNormalMatrix(normal);
      b.p.push(point.x,point.y,point.z);
      b.n.push(dir.x,dir.y,dir.z);
      const paint=fixed||c(point.x,point.y,point.z,dir);
      b.c.push(paint.r,paint.g,paint.b);
    }
    if(g.index)for(const i of g.index.array)b.i.push(i+base);
    else for(let i=0;i<attrs.position.count;i++)b.i.push(i+base);
  }
  const box=(b,c,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>stamp(b,c,unitBox,x,y,z,w,h,d,rx,ry,rz);
  const face=(b,c,x,y,z,w,h,rz=0,rx=0)=>stamp(b,c,plane,x,y,z,w,h,1,rx,0,rz);
  const soft=(b,c,x,y,z,w,h,d,r,rx=0)=>stamp(b,c,new RoundedBoxGeometry(w,h,d,2,r),x,y,z,1,1,1,rx);
  const orb=(b,c,x,y,z,w,h=w,d=w,n=12)=>stamp(b,c,new T.SphereGeometry(1,n,8),x,y,z,w,h,d);
  const cyl=(b,c,x,y,z,r,h,top=r,n=20)=>stamp(b,c,new T.CylinderGeometry(top,r,h,n),x,y,z);
  const ring=(b,c,x,y,z,r,t,rx=PI/2,ry=0)=>stamp(b,c,new T.TorusGeometry(r,t,6,32),x,y,z,1,1,1,rx,ry);
  function rod(b,c,p,q,r,top=r,n=8) {
    const a=V(...p), d=V(...q).sub(a), length=d.length();
    const shape=new T.CylinderGeometry(top,r,length,n);
    shape.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()));
    a.addScaledVector(d,length/2);
    stamp(b,c,shape,a.x,a.y,a.z);
  }
  function cord(b,c,points,r,loop=false,n=24) {
    const path=new T.CatmullRomCurve3(points.map(p=>V(...p)),loop);
    stamp(b,c,new T.TubeGeometry(path,n,r,6,loop));
  }
  const sweep=(b,c,x,y,z,profile,n=24)=>stamp(b,c,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),n),x,y,z);
  const tile=(c,x,y,z,w,d,angle=0)=>face(textile,(u,v,t)=>floorLight(C(c),u,t),x,y,z,w,d,angle,-PI/2);

  // Stepped cutaway base and tongue-and-groove oak boards.
  for(const [y,h,w,d,c] of [[-.195,.18,6.85,5.79,dark],[-.093,.032,6.88,5.82,brass],[-.053,.059,6.82,5.76,walnut],[-.019,.012,6.78,5.73,heart]])
    box(c===brass?metal:wood,c,0,y,0,w,h,d);
  const plank=new T.PlaneGeometry(1,1,23,3);
  for(let i=0;i<30;i++) {
    const z=-2.755+i*.19;
    let x=-3.37;
    while(x<3.369) {
      const w=Math.min(3.37-x,(x===-3.37?.51:1.69)+1.2*rand());
      const pigment=pick([0x935d3b,0x996441,0x9d6846,0x835333,0x8b5637]);
      const grain=rand()*8;
      stamp(wood,(u,v,t)=>floorLight(C(pigment,.91+.071*sin(98*t+sin(u*3+grain))),u,t),
        plank,x+w/2,0,z,w-.004,.186,1,-PI/2);
      x+=w;
    }
  }

  // Three floor-to-ceiling arched fanlights. Return trim on the outer
  // elevation gives a finished silhouette when orbiting around the room.
  box(matte,0x36493e,0,2.766,-2.726,6.74,5.532,.207);
  box(matte,0x425b4e,-3.263,2.766,0,.206,5.532,5.675);
  here(-3.16,0,0,PI/2,()=>{
    for(const s of [-1,1]) {
      here(0,0,s===1?0:-.206,s===1?0:PI,()=>{
        for(let i=-1;i<=1;i++) here(i*1.781,0,0,0,()=>{
          const spring=4.29, radius=.72, sill=1.01;
          const arch=new T.Shape();
          arch.moveTo(-radius,sill);
          arch.lineTo(radius,sill);
          arch.lineTo(radius,spring);
          arch.absarc(0,spring,radius,0,PI,false);
          arch.closePath();
          stamp(glass,(_x,y)=>C(0xd6ecf0,.45+.22*y),new T.ShapeGeometry(arch,24),0,0,.012);
          for(const [r,t,c] of [[.785,.05,walnut],[.732,.029,brass],[.69,.032,iron],[.587,.014,iron]]) {
            stamp(c===brass?metal:wood,c,new T.TorusGeometry(r,t,6,32,PI),0,spring,.065);
            if(r>.6) for(const side of [-1,1]) box(c===brass?metal:wood,c,side*r,(spring+sill)/2,.065,2*t,spring-sill,.078);
          }
          for(let j=1;j<6;j++) {
            const a=j*PI/6;
            rod(wood,iron,[0,spring,.057],[.686*cos(a),spring+.686*sin(a),.057],.014);
          }
          stamp(wood,iron,new T.TorusGeometry(.218,.019,6,24,PI),0,spring,.071);
          for(const xx of [-.24,.24])box(wood,iron,xx,2.65,.06,.031,3.28,.054);
          for(let j=0;j<6;j++)box(wood,iron,0,sill+(spring-sill)*j/5,.072,1.39,j===5?.062:.032,.073);
          box(matte,stone,0,sill-.047,.08,1.647,.104,.174);
          box(wood,walnut,0,.87,.049,1.56,.076,.11);
          box(wood,heart,0,.47,.024,1.46,.689,.058);
          box(wood,walnut,0,.462,.061,1.327,.561,.035);
        });
        box(wood,walnut,0,.141,.094,5.68,.282,.195);
        for(const x of [-2.66,-.89,.89,2.66]) {
          box(wood,heart,x,2.76,.048,.148,5.52,.112);
          box(wood,edge,x,2.76,.113,.076,5.52,.024);
          box(wood,walnut,x,5.168,.113,.226,.152,.155);
        }
      });
    }
  });
  for(const [y,w,h,c] of [[5.31,.308,.108,walnut],[5.409,.373,.078,edge],[5.502,.413,.136,heart],[5.59,.463,.054,walnut]]) {
    box(wood,c,0,y,-2.641,6.78,h,w);
    box(wood,c,-3.196,y,0,w,h,5.75);
  }
  // Rear exterior: recessed panelled joinery and a pair of brass reveals.
  for(let i=-2;i<=2;i++) for(const y of [1.377,4.077]) {
    box(wood,heart,i*1.318,y,-2.84,1.255,2.56,.061);
    box(wood,edge,i*1.318,y,-2.88,1.109,2.39,.026);
    box(wood,walnut,i*1.318,y,-2.905,1.062,2.33,.037);
  }
  for(const y of [.09,2.74,5.35]) {
    box(wood,heart,0,y,-2.891,6.73,.114,.141);
    box(metal,brass,0,y,-2.965,6.73,.024,.014);
  }

  // Individual cloth and Morocco bindings. End-on strips are single faces
  // with embossed foil bands, while the book bodies have pale page edges.
  const bindings=[0x254441,0x742d20,0x243740,0x906339,0x343022,0x864a32,
    0x4e2625,0x455142,0xb78a54,0x2d4d4f,0x674735,0xaf946a,0x422d2c,0x24312e];
  function books(w,bottom,height,z) {
    const half=w/2-.033;
    const gap=rand()<.27;
    const stackW=gap?.268:0;
    let x=-half;
    let dye=pick(bindings);
    while(x<half-stackW-.038) {
      const thick=Math.min(half-stackW-x,.038+.049*rand());
      if(rand()<.66)dye=pick(bindings);
      const h=height*(.599+rand()*.306);
      const d=.174+rand()*.058, front=z+.022*rand();
      const mid=x+thick/2, base=bottom+.003;
      const tint=C(dye,.72+.25*rand());
      box(paper,(_x,_y,_z,n)=>n.y>.5?C(0xbaa683):tint,mid,base+h/2,front-d/2,thick-.0029,h,d);
      if(rand()<.89) {
        for(const off of [.108,.811,.868])face(paper,brass,mid,base+off*h,front+.001,thick*.817,.006);
        if(rand()<.61) {
          face(paper,rand()<.5?dark:0x752d1a,mid,base+.648*h,front+.001,thick*.872,h*.173);
          for(const j of [-1,1])face(paper,0xd0ae74,mid,base+(.648+.034*j)*h,front+.002,thick*.58,.0051);
        }
      }
      x+=thick;
    }
    if(gap) {
      let y=bottom;
      for(let i=0;i<4;i++) {
        const thick=.024+rand()*.028;
        const dx=half-.148+.024*rand();
        box(paper,pick(bindings),dx,y+thick/2,z-.074,.226,thick,.167);
        face(paper,i%2===0?linen:brass,dx,y+thick/2,z+.01,.196,thick*.59);
        y+=thick;
      }
    }
  }
  function casework(x,w,upper) {
    const base=upper?2.836:0, cap=upper?5.287:2.526, bottom=base+(upper?.124:.626);
    const rows=upper?6:5;
    const pitch=(cap-bottom)/rows;
    here(x,0,-2.243,0,()=>{
      box(wood,dark,0,(base+cap)/2,-.322,w,cap-base,.104);
      for(const side of [-1,1]) {
        const u=side*(w/2-.039);
        box(wood,walnut,u,(base+cap)/2,-.125,.074,cap-base,.35);
        box(wood,edge,u,(base+cap)/2,.055,.038,cap-base,.028);
        for(const y of [cap-.089,base+.078])box(wood,heart,u,y,.058,.099,.131,.129);
        box(metal,brass,u,cap-.162,.045,.093,.019,.117);
      }
      for(let j=0;j<rows;j++) {
        const y=bottom+j*pitch;
        box(wood,walnut,0,y-.021,-.141,w-.098,.042,.35);
        box(wood,edge,0,y-.016,.036,w-.114,.018,.018);
        books(w-.123,y,pitch-.032,-.047);
      }
      box(wood,heart,0,cap-.018,-.157,w,.056,.39);
      if(!upper) for (const s of [-1,1]) {
        const k=s*(w-.158)*.25;
        box(wood,heart,k,.31,-.024,(w-.166)/2,.563,.138);
        box(wood,edge,k,.31,.052,(w-.263)/2,.499,.024);
        box(wood,walnut,k,.31,.067,(w-.326)/2,.458,.027);
        orb(metal,brass,s*.077,.476,.103,.026);
      }
    });
  }
  for(let i=-2;i<=2;i++)casework(.061+i*1.27,1.27,true);
  for(const x of [-2.576,-1.475,1.475,2.576])casework(x,1.101,false);

  // Loft deck, exposed beams, open stringers and continuous rail.
  const deck=2.836;
  box(wood,heart,.043,deck-.114,-1.936,6.485,.198,1.311);
  for(let i=0;i<8;i++)box(wood,i%2===0?edge:walnut,.043,deck-.009,-1.357-i*.158,6.465,.018,.156);
  for(const [dy,h,d,c] of [[-.246,.097,.139,heart],[-.129,.15,.121,walnut],[-.021,.062,.184,edge],[-.066,.012,.184,brass]])
    box(c===brass?metal:wood,c,.043,deck+dy,-1.273,6.504,h,d);
  for(const x of [-2.95,-1.979,-.979,.979,1.979,2.949]) {
    box(wood,walnut,x,2.551,-1.817,.119,.206,1.063);
    box(wood,heart,x,2.416,-1.963,.098,.107,.61,-.55);
  }
  function newel(x,y,z) {
    box(wood,heart,x,y+.464,z,.111,.928,.111);
    for(const h of [.139,.764])box(wood,edge,x,y+h,z,.133,.045,.133);
    box(metal,brass,x,y+.927,z,.144,.032,.144);
    orb(metal,brass,x,y+.993,z,.057);
  }
  const railZ=-1.349;
  for(let j=0;j<=4;j++) newel(-2.036+j*1.299,deck,railZ);
  for(let j=0;j<32;j++) {
    const x=-2.036+(j+.5)*1.299/8;
    cyl(metal,iron,x,deck+.464,railZ,.014,.842,.014,8);
    if(j%2===0) {
      for(const y of [.267,.632])cyl(metal,brass,x,deck+y,railZ,.025,.052,.025,8);
      orb(metal,iron,x,deck+.448,railZ,.031,.084,.031,8);
    }
  }
  for(const y of [.082,.839,.885])box(y===.885?wood:metal,y===.885?edge:iron,.562,deck+y,railZ,5.27,y===.885?.07:.043,y===.885?.094:.044);
  const run=3.812, step=run/16, rise=deck/16, front=2.559;
  for(let i=0;i<16;i++) {
    const z=front-step*(i+.5), y=(i+1)*rise;
    box(wood,walnut,-2.556,y-.033,z,1.019,.066,step+.039);
    box(wood,edge,-2.556,y-.026,z+step/2+.014,1.022,.043,.035);
    box(metal,brass,-2.556,y+.002,z+step/2-.014,.942,.006,.013);
    if(i%5===0) newel(-2.086,y,z);
    else {
      cyl(metal,iron,-2.086,y+.431,z,.017,.862,.017,8);
      for(const h of [.156,.69])cyl(metal,brass,-2.086,y+h,z,.026,.047,.026,8);
    }
  }
  const slope=atan2(deck,run), length=hypot(deck,run);
  box(wood,edge,-2.064,deck+.881,-1.25,.121,.071,.235);
  box(wood,walnut,-2.558,deck-.031,-1.276,1.022,.062,.086);
  for(const x of [-2.983,-2.138])box(wood,heart,x,deck/2-.084,front-run/2,.128,.199,length-.145,slope);
  box(wood,walnut,-2.086,deck/2+rise/2+.874,front-run/2,.086,.085,length-.152,slope);
  box(metal,iron,-2.086,deck/2+rise/2+.79,front-run/2,.05,.041,length-.152,slope);

  // Limestone mantel with a cast-iron insert, logs and flames.
  here(0,0,-2.142,0,()=>{
    box(wood,heart,0,1.26,-.317,1.844,2.52,.286);
    box(wood,walnut,0,1.794,-.166,1.704,1.328,.049);
    box(matte,stone,0,.063,.115,1.976,.126,.884);
    box(matte,0x554337,0,.139,.174,1.707,.029,.627);
    box(matte,black,0,.598,.021,1.561,.911,.209);
    for(const s of [-1,1]) {
      const x=s*.732;
      box(matte,stone,x,.544,.064,.283,.917,.562);
      box(matte,0x907e67,x,.572,.351,.151,.658,.012);
      for(const y of [.181,.92])box(matte,0xe3d5b7,x,y,.093,.367,.152,.607);
      for(let i=-1;i<=1;i++)box(matte,0xbeb097,x+i*.05,.555,.37,.028,.627,.024);
      box(metal,iron,s*.54,.555,.256,.068,.862,.091);
      box(metal,brass,s*.506,.555,.307,.016,.862,.022);
    }
    for(const [y,w,h,d,c] of [[.932,1.154,.127,.51,iron],[1.025,1.795,.181,.584,stone],
      [1.129,1.871,.066,.647,0xb7a488],[1.192,1.988,.073,.688,0xe3d2b9]])box(matte,c,0,y,.062,w,h,d);
    for(let j=-2;j<=2;j++) {
      const x=j*.163;
      orb(ember,0xff5924,x,.242,.233,.18,.081,.09);
      for(let q=0;q<2;q++) {
        const h=(.226+.286*rand())*(q===0?1:.674);
        const f=new T.LatheGeometry([[.007,0],[.084,.028],[.092,.126],[.064,.268],
          [.04,.476],[.026,.714],[.012,.876],[.001,1]].map(([r,v])=>new T.Vector2(r*(q?.661:1),h*v)),12);
        const p=f.attributes.position;
        for(let i=0;i<p.count;i++) {
          const t=p.getY(i)/h;
          p.setX(i,p.getX(i)+.111*t*sin(5*t+j+q));
        }
        f.computeVertexNormals();
        stamp(q===0?ember:glow,0xff7711,f,x,.253,.216+.073*q);
      }
      rod(wood,0x331c13,[x-.145,.252,.307],[x+.124,.342,.285],.047);
    }
    for(let j=-4;j<=4;j++)rod(metal,iron,[j*.108,.166,.375],[j*.108,.348,.395],.013);
    for(const y of [.203,.326])rod(metal,iron,[-.516,y,.39],[.516,y,.39],.017);

    // Layered landscape miniature above the fireplace.
    const frameY=1.856;
    for(const [z,w,h,c] of [[-.097,1.34,1.044,dark],[-.062,1.294,.989,brass],[-.026,1.214,.916,heart],[.005,1.166,.873,gold]])
      box(c===brass||c===gold?metal:wood,c,0,frameY,z,w,h,.046);
    face(matte,0xd6a378,0,frameY,.03,1.11,.824);
    stamp(matte,0xffdc96,new T.CircleGeometry(.081,32),.223,frameY+.162,.037);
    for(let row=0;row<4;row++) {
      const shape=new T.Shape();
      shape.moveTo(-.554,-.411);
      for(let i=0;i<=26;i++)shape.lineTo(-.554+1.108*i/26,.07-row*.112+sin(.47*i+row*2)*.075+rand()*.069);
      shape.lineTo(.554,-.411); shape.closePath();
      stamp(matte,[0x9a7253,0x665a49,0x424c3d,0x1d3534][row],new T.ShapeGeometry(shape),0,frameY,.042+.004*row);
    }
    for(const s of [-1,1]) {
      const x=.693*s;
      sweep(metal,brass,x,1.229,.177,[[.084,0],[.07,.023],[.026,.048],[.014,.203],[.042,.236],[.042,.254]],16);
      cyl(textile,linen,x,1.583,.177,.028,.206);
      orb(glow,gold,x,1.707,.177,.017,.037,.017);
    }
  });

  // Vegetable-dyed kilim with concentric borders and braided fringe.
  const carpetX=.349, carpetZ=.624;
  here(carpetX,.018,carpetZ,0,()=>{
    box(textile,0x6b3028,0,-.009,0,3.958,.018,3.497);
    const coral=0x813d2b, oat=0xd5b88b, indigo=0x1b4142, ochre=0xbf7b41;
    for(const [n,c] of [indigo,oat,coral,indigo,oat,indigo,coral].entries()) {
      const margin=[0,.039,.072,.126,.254,.291,.331][n];
      stamp(textile,(u,v,t)=>floorLight(C(c),u,t),new T.PlaneGeometry(1,1,30,30),
        0,n*.0007,0,3.956-2*margin,3.497-2*margin,1,-PI/2);
    }
    const diamond=(x,z,a,b,c,h)=>tile(c,x,.006+h*.0006,z,a,b,PI/4);
    for(const side of [-1,1]) {
      for(let i=0;i<65;i++)tile(oat,-1.964+i*.061,.001,side*1.785,.017,.107);
      for(let i=-8;i<=8;i++) {
        const x=i*.213;
        diamond(x,side*1.555,.095,.095,i%2?oat:ochre,0);
        diamond(x,side*1.555,.049,.049,coral,1);
      }
      for(let i=-6;i<=6;i++) {
        diamond(side*1.785,i*.217,.095,.095,i%2?oat:ochre,0);
        diamond(side*1.785,i*.217,.049,.049,coral,1);
      }
    }
    for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++) {
      const x=i*.64, z=j*.54;
      diamond(x,z,.326,.326,indigo,0);
      diamond(x,z,.267,.267,(i+j)%2?oat:ochre,1);
      diamond(x,z,.212,.212,coral,2);
      tile(indigo,x,.008,z,.11,.11);
      diamond(x,z,.061,.061,oat,5);
      for(const s of [-1,1])diamond(x+s*.248,z,.049,.049,oat,0);
    }
  });

  const tobacco=0x85421d, hide=0x743319, seam=0x5e2817;
  function legs(w,d) {
    for(const i of [-1,1]) for(const j of [-1,1]) {
      const x=i*w/2, z=j*d/2;
      rod(wood,heart,[x,.039,z],[x*.902,.27,z*.93],.038,.053,12);
      cyl(metal,brass,x,.062,z,.04,.053,.041);
    }
  }
  function piping(w,d,y) {
    const points=[];
    for(const [cx,cz,phase] of [[w,d,0],[-w,d,PI/2],[-w,-d,PI],[w,-d,PI*1.5]]) {
      for(let j=0;j<=4;j++) {
        const a=phase+j*PI/8;
        points.push([cx+.066*cos(a),y,cz+.066*sin(a)]);
      }
    }
    cord(leather,seam,points,.007,true,64);
  }
  here(1.048,.001,.539,-.401,()=>{
    legs(.926,.804);
    soft(wood,heart,0,.263,0,1.118,.122,.986,.052);
    soft(leather,hide,0,.338,0,1.141,.181,1.026,.077);
    soft(leather,tobacco,0,.454,.082,.859,.19,.903,.089);
    piping(.354,.374,.448);
    here(0,.817,-.367,0,()=>{
      soft(leather,hide,0,0,0,1.019,.998,.306,.138);
      soft(leather,tobacco,0,.041,.135,.85,.797,.163,.079);
      soft(leather,hide,0,.449,.086,.926,.166,.282,.081);
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++) {
        const x=i*.26, y=.058+j*.198;
        orb(leather,seam,x,y,.215,.023,.023,.011);
        orb(leather,hide,x,y,.221,.014,.014,.008);
      }
      for(const side of [-1,1]) {
        soft(leather,hide,side*.503,.117,.071,.173,.721,.38,.074);
        for(let j=0;j<12;j++)orb(metal,brass,side*.498,-.168+j*.051,.263,.01);
      }
    },-.163);
    for (const s of [-1,1]) {
      soft(leather,hide,s*.49,.528,.036,.208,.422,.921,.091);
      soft(leather,tobacco,s*.499,.727,.042,.258,.203,.965,.099,-.064);
      for(let i=0;i<7;i++)orb(metal,brass,s*.49,.348+i*.042,.496,.011);
      for(let i=0;i<=10;i++) {
        const a=PI*i/10;
        orb(metal,brass,s*.499+.091*cos(a),.686+.071*sin(a),.522,.011);
      }
    }
    // Small olive lumbar pillow, tucked into the back cushion.
    soft(textile,0x38574c,-.064,.655,-.023,.628,.292,.217,.093,-.171);
    soft(textile,0x647960,-.064,.655,-.011,.606,.278,.206,.091,-.171);
  });
  here(.317,.001,1.653,-.49,()=>{
    legs(.644,.438);
    soft(wood,heart,0,.239,0,.774,.094,.549,.042);
    soft(leather,tobacco,0,.338,0,.823,.179,.594,.078);
    piping(.342,.223,.357);
    for(let j=-2;j<=2;j++)orb(leather,hide,j*.134,.428,0,.014,.006,.014);
  });

  function volume(x,y,z,angle,c,w=.277,d=.201,h=.049) {
    here(x,y,z,angle,()=>{
      box(paper,linen,0,h/2,0,w-.012,h-.008,d-.012);
      for(const s of [0,h])box(paper,c,0,s,0,w,.006,d);
      box(paper,c,0,h/2,d/2,w,h,.01);
      for(const s of [-1,1])box(paper,brass,s*w*.363,h/2,d/2+.006,.01,h,.002);
    });
  }

  // Pedestal table, open folio, mug, saucer and reading glasses.
  here(-.481,.027,.244,-.28,()=>{
    sweep(wood,walnut,0,0,0,[[.259,0],[.262,.048],[.205,.076],[.091,.094],[.043,.195],
      [.046,.342],[.083,.392],[.044,.46],[.061,.504],[.21,.536]]);
    cyl(wood,heart,0,.552,0,.429,.054);
    cyl(wood,edge,0,.589,0,.458,.028);
    ring(metal,brass,0,.581,0,.456,.008);
    here(-.042,.61,.11,-.18,()=>{
      for(const s of [-1,1]) {
        box(paper,enamel,s*.122,.011,0,.245,.016,.311);
        box(paper,linen,s*.122,.038,0,.227,.04,.292,0,0,-s*.087);
        for(let j=0;j<12;j++)box(paper,0x6e6252,s*.122,.06,-.108+j*.019,.159,.0017,.0042,0,0,-s*.087);
      }
      box(textile,0x93341f,.042,.068,.112,.017,.003,.19);
    });
    const x=.198,z=-.137;
    cyl(clay,linen,x,.617,z,.098,.023);
    sweep(clay,enamel,x,.623,z,[[.046,0],[.068,.104],[.071,.122],[.066,.126],[.06,.117],[.059,.098]],20);
    cyl(wood,0x2d160d,x,.733,z,.062,.006);
    ring(clay,enamel,x+.071,.693,z,.039,.008,0);
    for(const s of [-1,1]) {
      ring(metal,brass,-.182+s*.051,.611,-.169,.046,.003);
      rod(metal,brass,[-.182+s*.095,.611,-.169],[-.189-s*.051,.622,-.212],.003);
    }
  });

  // Turned brass floor lamp with a pleated silk shade and a warm inner liner.
  here(1.824,.029,.071,0,()=>{
    sweep(metal,brass,0,0,0,[[.221,0],[.229,.024],[.176,.055],[.083,.069],[.042,.163],[.022,.186],
      [.019,1.264],[.064,1.326],[.052,1.391],[.029,1.466]]);
    orb(glow,linen,0,1.51,0,.102,.143,.102);
    const shade=new T.CylinderGeometry(.232,.347,.439,96,1,true);
    const p=shade.attributes.position;
    for(let i=0;i<p.count;i++)if((i%97)%2) {
      p.setX(i,p.getX(i)*.952);
      p.setZ(i,p.getZ(i)*.952);
    }
    shade.computeVertexNormals();
    stamp(glow,0xffc577,shade,0,1.61,0);
    cyl(glow,0xffd590,0,1.61,0,.306,.426,.205,32);
    ring(metal,brass,0,1.39,0,.341,.012);
    ring(metal,brass,0,1.831,0,.228,.011);
    orb(metal,brass,0,1.86,0,.029,.048,.029);
  });

  // A potted ficus with arched, individually folded leaves.
  here(2.588,.001,-1.179,0,()=>{
    sweep(clay,0x97603b,0,0,0,[[.203,0],[.234,.063],[.274,.439],[.293,.462],[.293,.515],[.248,.516],[.249,.448]]);
    cyl(matte,dark,0,.479,0,.256,.024);
    for (const y of [.092,.42,.484])ring(clay,0xb4804d,0,y,0,y<.1?.235:.282,.009);
    for(let j=0;j<7;j++) {
      const angle=j*2.399, h=1.12+.904*rand(), r=.196+.253*rand();
      const x=r*cos(angle),z=r*sin(angle);
      rod(wood,heart,[x*.18,.437,z*.18],[x,h,z],.021,.01);
      for(let k=0;k<9;k++) {
        const v=.445+k*.065, y=.437+(h-.437)*v;
        here(x*(.18+.82*v),y,z*(.18+.82*v),angle+k*2.297,()=>{
          const length=.179+rand()*.216, width=.063+rand()*.052;
          const leaf=new T.PlaneGeometry(1,1,2,8);
          const p=leaf.attributes.position;
          for(let i=0;i<p.count;i++) {
            const u=p.getX(i)*2,t=.5-p.getY(i);
            p.setXYZ(i,u*width*(.01+Math.pow(sin(t*PI),.71)),.137*sin(t*2.51)-.051*t-.032*abs(u),t*length);
          }
          leaf.computeVertexNormals();
          stamp(foliage,pick([0x27493b,0x33593b,0x577439,0x436637,0x425930]),leaf);
          cord(wood,0x87934e,[[0,.002,0],[0,.102,length*.45],[0,.032,length*.96]],.003,false,7);
        });
      }
    }
  });

  for (let i=0;i<4;i++)volume(1.386,.031+i*.057,1.665,.15+rand()*.28,pick(bindings),.302,.209,.053);
  // Adjustable library picture lights and an armillary globe.
  for(let i=-2;i<=2;i++) {
    const x=.061+i*1.27;
    rod(metal,brass,[x,5.287,-2.331],[x,5.287,-1.929],.022);
    rod(metal,brass,[x-.29,5.248,-1.929],[x+.29,5.248,-1.929],.056,.056,12);
    rod(glow,gold,[x-.252,5.213,-1.902],[x+.252,5.213,-1.902],.026);
  }
  here(-1.319,.001,-1.121,.256,()=>{
    sweep(wood,walnut,0,0,0,[[.277,0],[.286,.038],[.23,.064],[.12,.076],[.067,.134],
      [.041,.264],[.068,.333],[.04,.391],[.051,.427],[.094,.467],[.04,.496]]);
    ring(metal,brass,0,.866,0,.368,.021,0);
    ring(metal,brass,0,.866,0,.384,.017);
    here(0,.866,0,0,()=>{
      orb(clay,0x2b6161,0,0,0,.309,.309,.309,32);
      for(let j=-3;j<4;j++)ring(metal,brass,0,.31*sin(j*.383),0,.31*cos(j*.383),.003);
      for(let i=0;i<6;i++)ring(metal,brass,0,0,0,.308,.003,0,i*PI/6);
      ring(metal,gold,0,0,0,.334,.013,0);
      cyl(metal,brass,0,0,0,.011,.79);
      for(const s of [-1,1])orb(metal,gold,0,s*.39,0,.025);
    },0,.39);
  });

  // Bake soft occlusion under the mezzanine and warm pools at the lamps.
  // These tints are shared by the source and the exported PBR materials.
  for (const b of batches) {
    if(![glow,glass,ember].includes(b)) {
      for(let i=0;i<b.p.length;i+=3) {
        const x=b.p[i], y=b.p[i+1], z=b.p[i+2];
        if(y<.034 && y>-.007) continue;
        const inset=z< -1.284 && z> -2.661;
        let k=.83;
        if(inset && y<2.647)k*=.409+.23*Math.min(1,Math.abs(2.615-y));
        if(inset && y>2.84 && y<5.31)k*=.683;
        if(z< -2.17 && z> -2.591 && y<5.27) k*=.98-.54*Math.max(0,Math.min(1,(-z-2.243)*3.35));
        const lamp=exp(-((x-1.824)**2+(y-1.61)**2+(z-.071)**2)*1.63);
        const fire=exp(-(x*x+(y-.48)**2+(z+1.805)**2)*1.433);
        const dx=x-.061-Math.round((x-.061)/1.27)*1.27;
        const strip=inset?exp(-(dx*dx*4+(y-5.05)**2*1.8+(z+2.19)**2*2)):0;
        b.c[i]*=k*(1+lamp*1.36+fire*3.2+strip*1.82);
        b.c[i+1]*=k*(1+lamp*.49+fire*.89+strip*.983);
        b.c[i+2]*=k*(1+lamp*.112+fire*.096+strip*.454);
      }
    }
    for (let i=0;i<b.c.length;i++) b.c[i]=Math.min(1,b.c[i]);
    root.add(b.finish());
  }
  return {root};
}
