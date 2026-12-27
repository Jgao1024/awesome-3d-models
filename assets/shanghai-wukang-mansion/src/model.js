import * as T from 'three';

// I.S.S. Normandie Apartments, original block. Local drafting units: metres.
// +Z faces Huaihai Middle Road. The building turns back along Wukang Road.
// Plans and elevations: https://sghexport.shobserver.com/html/baijiahao/2021/04/27/418852.html
// Conservation: https://www.xuhui.gov.cn/xhda/xhda/xhbl/xhnj/2021/01/26/9f8086927641192c01773e27e163350a.html
// Roof: https://www.jfdaily.com/sgh/detail?id=781270
// Proportions inferred from the published drawings, not survey coordinates.
const {PI,cos,sin,abs,max,min,round,ceil,hypot}=Math, tau=2*PI;
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const colour=(c,l=1)=>new T.Color(c).multiplyScalar(l);
const stone=0xb0a18d, trim=0xcbb698, sill=0x9b8b77, shadow=0x786053,
      iron=0x302e2c, frame=0x303e3d, brass=0xbc935e, paint=0x88452e;
const radius=3.91, turn=PI-.456, bow=radius*turn, south=57.75;
const base=4.02, deck=7.46, step=3.44, attic=deck+5*step, roof=28.2;
const arc=(s,d=0)=>[(radius+d)*sin(s/radius),(radius+d)*cos(s/radius)-radius];
function north(s,d=0) {
  const [x,z]=arc(-bow,d);
  return [x-s*cos(turn),z-sin(turn)*s];
}
const corners=[
  [0,0],[south,0],[south,-30.9],north(62),north(43),north(43,-8.2),
  [43.5,-17.2],[48,-17.2],[48,-12.3],[32.6,-12.3],[32.6,-16],
  north(33.4,-4.6),north(33.4),north(21.4),north(21.4,-4.2),
  [15.9,-11.3],[11.2,-11.3],north(12.1,-1.45),north(12.1),north(0)
];
const outline=[...corners,...Array.from({length:35},(_,i)=>arc(-bow*(35-i)/36))];

function straight([x,z],[xx,zz]) {
  const L=hypot(xx-x,zz-z), a=(xx-x)/L,b=(zz-z)/L;
  const f=(u,y,d=0)=>V(x+a*u-b*d,y,z+b*u+a*d);
  f.L=L;
  return f;
}
function curvedFace(s,y,d=0) {
  const [x,z]=arc(s-bow,d);
  return V(x,y,z);
}
const world=(x,y,z)=>V(x,y,z);

// Material batches stay within a 16-bit index range. Each quad owns its
// normal, except on turned balusters and round shafts which share rings.
class Batch {
  constructor(root,label,roughness,metalness=0){
    this.root=root;
    this.mat=new T.MeshStandardMaterial({name:label,vertexColors:true,
      side:T.DoubleSide,roughness,metalness});
    this.serial=0;
    this.clear();
  }
  clear(){ this.p=[]; this.c=[]; this.i=[]; }
  vertex(p,c){
    this.p.push(p.x,p.y,p.z);
    this.c.push(min(255,round(c.r*255)),min(255,round(c.g*255)),min(255,round(c.b*255)),255);
    return this.p.length/3-1;
  }
  face(c,...pts){
    if(this.p.length>190000)this.flush();
    const first=this.p.length/3;
    if(typeof c==='number')c=colour(c);
    pts.forEach((p,j)=>this.vertex(p,Array.isArray(c)?c[j]:c));
    for(let j=2;j<pts.length;j++)this.i.push(first,first+j-1,first+j);
  }
  flush(){
    if(!this.i.length)return;
    const g=new T.BufferGeometry();
    g.setIndex(this.i);
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
    g.setAttribute('color',new T.Uint8BufferAttribute(this.c,4,true));
    g.computeVertexNormals();
    const m=new T.Mesh(g,this.mat);
    m.name=this.mat.name+'_'+(++this.serial);
    m.castShadow=true;
    this.root.add(m);
    this.clear();
  }
}

function panel(b,c,f,l,r,y,t,d){
  b.face(c,f(l,y,d),f(r,y,d),f(r,t,d),f(l,t,d));
}
function block(b,c,f,l,r,y,t,a,d,ends=true) {
  const p=f(l,y,d),q=f(r,y,d),u=f(r,t,d),v=f(l,t,d),
        P=f(l,y,a),Q=f(r,y,a),U=f(r,t,a),W=f(l,t,a);
  b.face(c,p,q,u,v); b.face(c,Q,P,W,U);
  b.face(c,v,u,U,W); b.face(c,P,Q,q,p);
  if(ends){ b.face(c,P,p,v,W); b.face(c,q,Q,U,u); }
}
function band(b,c,f,l,r,y,t,a,d) {
  const n=f.radial?ceil((r-l)/.35):1;
  for(let i=0;i<n;i++){
    const x=l+(r-l)*i/n,z=l+(r-l)*(i+1)/n;
    block(b,c,f,x,z,y,t,a,d,n===1);
  }
  if(n>1)for(const x of [l,r]){
    // At the bay joints the same profile continues on the next run.
    if(x>.001&&abs(x*3/bow-round(x*3/bow))<1e-6)continue;
    b.face(c,f(x,y,a),f(x,y,d),f(x,t,d),f(x,t,a));
  }
}
function shaft(b,c,p,profile,n=8){
  if(b.p.length>189000)b.flush();
  let k;
  for(const [h,r] of profile){
    const start=b.p.length/3;
    for(let j=0;j<n;j++){
      const a=tau*j/n;
      b.vertex(V(p.x+sin(a)*r,p.y+h,p.z+cos(a)*r),colour(c,.86+.14*cos(a)));
      if(k!==undefined){
        const u=(j+1)%n;
        b.i.push(k+j,k+u,start+u,k+j,start+u,start+j);
      }
    }
    k=start;
  }
  for(const i of [0,profile.length-1]){
    const [h,r]=profile[i],points=[];
    for(let j=0;j<n;j++){
      const a=(i===0?-1:1)*tau*j/n;
      points.push(V(p.x+sin(a)*r,p.y+h,p.z+cos(a)*r));
    }
    b.face(c,...points);
  }
}
function rod(b,c,p,q,r,s=r,n=5) {
  const dir=q.clone().sub(p).normalize();
  const x=V(0,1,0);
  if(abs(dir.y)>.94)x.set(1,0,0);
  x.cross(dir).normalize();
  const z=dir.clone().cross(x);
  const at=(o,a,d)=>o.clone().addScaledVector(x,cos(a)*d).addScaledVector(z,sin(a)*d);
  for(let j=0;j<n;j++){
    const a=tau*j/n,h=tau*(j+1)/n;
    b.face(c,at(p,a,r),at(p,h,r),at(q,h,s),at(q,a,s));
  }
}
function cap(b,c,plan,y){
  const tris=T.ShapeUtils.triangulateShape(plan.map(([x,z])=>new T.Vector2(x,z)),[]);
  const pts=plan.map(([x,z])=>V(x,y,z));
  for(const [i,j,k] of tris)b.face(c,pts[i],pts[k],pts[j]);
}
function solid(b,c,plan,y,t){
  cap(b,c,plan,t); cap(b,c,plan,y);
  plan.forEach((p,i)=>{
    const f=straight(p,plan[(i+1)%plan.length]);
    panel(b,c,f,0,f.L,y,t,0);
  });
}
export function createModel(){
  const root=new T.Group();
  const axes=corners.slice(1).map((p,i)=>straight(corners[i],p));
  const bend=Object.assign((...args)=>curvedFace(...args),{L:bow,radial:true});
  root.name='WukangMansion';
  let seed=192412;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const between=(a,b)=>a+(b-a)*random();
  const pick=a=>a[Math.floor(a.length*random())];
  const masonry=new Batch(root,'Coursed_brick',.87);
  const lime=new Batch(root,'Cast_stone',.83);
  const metal=new Batch(root,'Ironwork',.42,.48);
  const glass=new Batch(root,'French_windows',.26,.27);
  const wood=new Batch(root,'Shopfronts',.68);
  const street=new Batch(root,'Pavement',.95);
  const leaf=new Batch(root,'Planting',.91);
  const B=(...a)=>block(lime,...a);
  const M=(...a)=>block(metal,...a);
  const W=(...a)=>block(wood,...a);

  // Split each storey around recessed window openings. Courses alternate
  // a half-brick. The joints show the recessed mortar bed of each strip.
  function wall(f,l,r,y,t,brick,c,shade=1){
    const n=f.radial?ceil((r-l)/.38):1;
    for(let i=0;i<n;i++){
      const k=brick?0x996b57:c;
      panel(brick?masonry:lime,colour(k,shade),f,l+(r-l)*i/n,l+(r-l)*(i+1)/n,y,t,brick?-.025:0);
    }
    if(!brick)return;
    const h=step/41,w=.266;
    for(let j=Math.floor((y-deck)/h);j<(t-deck)/h;j++){
      const bottom=max(y,deck+j*h+.005),top=min(t,deck+(j+1)*h-.005);
      if(top-bottom<.012)continue;
      const off=(j%2)*w/2;
      const ao=min(1,.26+(attic-top)*.43)*shade;
      for(let i=Math.floor((l-off)/w);i*w+off<r;i++){
        const L=max(l,i*w+off+.006),R=min(r,(i+1)*w+off-.006);
        if(R-L<.018)continue;
        const v=between(.79,1.18)*ao*(f.occlusion?.((L+R)/2,bottom)??1);
        const tint=pick([0x904732,0xa5563d,0xaf6348,0x9f4c35,0xa55139,0x8d482e]);
        panel(masonry,colour(tint,v),f,L,R,bottom,top,0);
      }
    }
  }
  function glazing(f,l,r,y,t,d,n=6,m=5,c=frame,shop=false) {
    const tint=pick(shop?[0x543928,0x392e2a,0x644733,0x334542]:
      [0x49606a,0x596e75,0x405460,0x4e6672,0x647878,0x605c54,0x768285]);
    const light=between(.84,1.45);
    const strike=random()>.7;
    for(let i=0;i<n;i++){
      const x=l+(r-l)*i/n,u=l+(r-l)*(i+1)/n;
      const k=light*between(.86,1.12);
      const a=colour(tint,k*.54),b=colour(tint,k*1.33);
      panel(glass,[a,a,b,b],f,x,u,y,t,d);
      if(strike&&i<n/2)panel(wood,colour(0xab9677,.66),f,x,u,t-.45,t,d+.017);
    }
    for(let i=0;i<=n;i++){
      const x=l+(r-l)*i/n,w=i===0||i===n ? .034 : i%2 ? .011 : .024;
      if(i%2===0||shop)M(c,f,x-w,x+w,y,t,d-.01,d+.054);
      else panel(metal,c,f,x-w,x+w,y,t,d+.048);
    }
    for(let i=0;i<=m;i++){
      const h=y+(t-y)*i/m,w=i===0||i===m ? .037 : i===m-1 ? .025 : .013;
      if(i===0||i===m||i===m-1)band(metal,c,f,l-.035,r+.035,h-w,h+w,d+.005,d+.074);
      else {
        const k=f.radial?5:1;
        for(let j=0;j<k;j++)panel(metal,c,f,l+(r-l)*j/k,l+(r-l)*(j+1)/k,h-w,h+w,d+.037);
      }
    }
  }
  function opening(f,l,r,y,t,brick,style=0,shade=1){
    const c=colour(brick?0x6c3828:0x86796c,shade);
    for(const x of [l,r])lime.face(c,f(x,y,-.185),f(x,y,.002),f(x,t,.002),f(x,t,-.185));
    for(const h of [y,t]){
      const n=f.radial?6:1;
      for(let i=0;i<n;i++){
        const x=l+(r-l)*i/n,u=l+(r-l)*(i+1)/n;
        lime.face(c,f(x,h,-.19),f(u,h,-.19),f(u,h,.002),f(x,h,.002));
      }
    }
    glazing(f,l+.014,r-.014,y+.026,t-.026,-.173,style===2?4:style===3?8:6,style===1?6:5);
    band(lime,colour(sill,shade),f,l-.11,r+.11,y-.098,y,-.14,.115);
    band(lime,colour(shadow,shade),f,l-.065,r+.065,y-.14,y-.098,-.02,.074);
  }
  function pediment(f,x,w,h){
    const a=w/2+.18;
    for(const s of [-1,1]){
      const u=x+s*(w/2+.08);
      B(stone,f,u-.074,u+.074,deck+.04,h,-.045,.09);
      B(trim,f,u-.116,u+.116,h-.145,h+.03,-.04,.154);
    }
    band(lime,stone,f,x-a,x+a,h,h+.165,-.045,.165);
    band(lime,trim,f,x-a-.05,x+a+.05,h+.16,h+.236,-.04,.24);
    const y=h+.236;
    for(let side of [-1,1]){
      const l=x+side*a;
      lime.face(sill,f(x,y,.14),f(l,y,.14),f(x,y+.41,.14));
      const z=f(x,y+.398,.23),p=f(l,y,.23);
      lime.face(trim,p,z,f(x,y+.495,.23),f(l,y+.097,.23));
      lime.face(stone,f(l,y+.097,.23),f(x,y+.495,.23),f(x,y+.495,-.03),f(l,y+.097,-.03));
      lime.face(sill,p,z,f(x,y+.398,.13),f(l,y,.13));
    }
  }
  function condenser(f,x,h){
    const w=.455;
    W(0x482820,f,x-w,x+w,h,h+.612,-.034,.469);
    for(const a of [-1,1]){
      const u=x+w*a;
      W(0x924c35,f,u-.027,u+.027,h-.02,h+.638,-.04,.512);
    }
    for(let j=0;j<7;j++){
      const y=h+j*.099;
      wood.face(j===0||j===6?0xa8674b:0x904931,
        f(x-w,y,.523),f(x+w,y,.523),f(x+w,y+.053,.46),f(x-w,y+.053,.46));
    }
    W(0x9b5037,f,x-w-.032,x+w+.032,h+.61,h+.65,-.035,.531);
  }

  // The lower consoles have an S-shaped side silhouette and paired scrolls.
  function bracket(f,x,y,scale){
    const pts=[[0,0],[.92,0],[.88,-.16],[.77,-.27],[.77,-.45],[.71,-.61],
      [.56,-.8],[.33,-1.03],[.21,-1.24],[.26,-1.34],[.23,-1.45],[.14,-1.49],[0,-1.49]];
    const pt=(i,s)=>f(x+s*.12*scale,y+pts[i][1]*scale,pts[i][0]*scale-.035);
    for(let i=0;i<pts.length-1;i++){
      lime.face(i%4?stone:trim,pt(i,-1),pt(i,1),pt(i+1,1),pt(i+1,-1));
      for(let s of [-1,1])lime.face(sill,pt(i,s),pt(i+1,s),f(x+s*.12*scale,y-.52*scale,.089*scale));
    }
    for(const s of [-1,1]){
      const p=f(x+s*.12*scale,y-.48*scale,.549*scale-.035);
      const q=f(x+s*.148*scale,y-.48*scale,.549*scale-.035);
      rod(lime,trim,p,q,.164*scale,.142*scale,10);
      for(let j=0;j<10;j++){
        const pt=k=>f(x+s*.148*scale,y+(-.48+.142*sin(tau*k/10))*scale,(.549+.142*cos(tau*k/10))*scale-.035);
        lime.face(sill,q,pt(j),pt(j+1));
      }
    }
  }
  function railing(f,l,r,y,d,h=.89,ends=false){
    for(const [z,w] of [[.092,.043],[h-.11,.024],[h,.061]])
      band(metal,iron,f,l,r,y+z-w/2,y+z+w/2,d-.034,d+.034);
    const n=ceil((r-l)*(f.radial?1+d/radius:1)/.15);
    for(let j=0;j<=n;j++){
      const u=l+(r-l)*j/n,thick=j===0||j===n||j%6===0;
      const w=thick?.026:.014;
      M(iron,f,u-w,u+w,y+(thick?-.022:.085),y+h-.011,d-.018,d+.018);
      if(thick)M(iron,f,u-.042,u+.042,y+.636,y+.711,d-.042,d+.042);
      if(ends&&thick&&j<n-4){
        for(const side of [-1,1]){
          const middle=u+3*(r-l)/n;
          const p=f(middle,y+.413,d+.029);
          const z=middle+side*2*(r-l)/n;
          for(const dh of [.14,.732])rod(metal,iron,p,f(z,y+dh,d+.029),.018,.018,4);
        }
      }
    }
    if(ends)for(const u of [l,r]){
      for(const z of [.09,h-.11,h])M(iron,f,u-.029,u+.029,y+z-.024,y+z+.024,-.02,d);
      for(let k=.11;k<d-.07;k+=.15)M(iron,f,u-.017,u+.017,y+.09,y+h,d-k-.016,d-k+.016);
    }
  }
  function balcony(f,x,y,w){
    const a=w/2+.19;
    band(lime,shadow,f,x-a,x+a,y-.191,y-.12,-.04,.818);
    band(lime,sill,f,x-a-.045,x+a+.045,y-.121,y,-.036,.876);
    for(const u of [x-a+.16,x+a-.16])bracket(f,u,y-.19,.63);
    railing(f,x-a+.012,x+a-.012,y,.797,.924,true);
  }
  function cornice(f,side){
    const L=f.L;
    for(const [y,depth] of [[deck,1.035],[attic,1.136],[roof,.635]]){
      const a=y===roof?.43:.398;
      for(const [c,b,h,d] of [[0x654d42,-a,.055,.66],[0x887363,-a+.055,.111,.81],[0xaa9a84,-a+.166,.13,.946],
        [trim,-a+.296,a-.296,1],[sill,0,.054,.951]])
        band(lime,c,f,0,L,y+b,y+b+h,-.059,depth*d);
      if(y===roof){
        const n=round(L/.73);
        for(let j=0;j<n;j++){
          const u=L*(j+.5)/n;
          B(stone,f,u-.138,u+.138,y-.642,y-.428,-.018,.433);
          B(trim,f,u-.168,u+.168,y-.482,y-.399,-.029,.493);
        }
      }
    }
    for(const [h,y,d] of [[.136,base-.071,.074],[.098,deck+.034,1.021],
      [.134,deck+.89,1.04],[.08,deck+1.024,1.065],[.104,attic-.562,.07],
      [.119,roof-.789,.09],[.135,roof+1.62,.144],[.121,roof+1.755,.213]])
      band(lime,trim,f,0,L,y,y+h,-.06,d);
    railing(f,0,L,attic+.049,1.036,.902,true);
    if(side)for(const d of [deck,attic]){
      for(const x of [0,L])B(stone,f,x-.09,x+.09,d-.08,d+.92,0,.991);
    }
  }

  function frontage(f,n,road){
    const southFace=road==='south', rounded=f.radial;
    const pitch=f.L/n;
    cornice(f,!southFace&&!rounded);
    for(let i=0;i<n;i++){
      const l=pitch*i,r=l+pitch,x=(l+r)/2;
      const french=rounded?i===1:southFace&&[1,7,13].includes(i);
      const w=rounded?2.02:southFace?2.069:1.94;
      for(let j=0;j<7;j++){
        const y=j===0?base:deck+step*(j-1),t=j===6?roof:deck+j*step;
        const brick=j>0&&j<6;
        const cover=j===1||j===6||french&&j>1;
        const bottom=y+(cover?.184:j===0?.694:.864);
        const head=y+(j===1?2.578:j===0?2.414:2.822);
        const c=j===0?stone:0xaf9f88;
        f.occlusion=(s,h)=>{
          const v=t-h;
          const shadow=(center,span,drop)=>min(1,.48+v/drop+max(0,abs(s-center)-span)*1.54);
          if(french&&j<5)return shadow(x,1.254,2.04);
          if(j<5)return min(shadow(x,1.03,1.22),shadow(x,.476,1.782));
          return 1;
        };
        const u=x-w/2,v=x+w/2;
        for(const [a,b,h,k] of [[l,u,y,t],[v,r,y,t],[u,v,y,bottom],[u,v,head,t]])
          wall(f,a,b,h,k,brick,c,j===0?.722:1);
        opening(f,u,v,bottom,head,brick,cover?1:0);
        if(j===0){
          for(let z=1;z<7;z++){
            const y=base+.429*z;
            for(const [a,b] of y>bottom&&y<head?[[l,u],[v,r]]:[[l,r]])
              panel(lime,0x877664,f,a,b,y,y+.013,.018);
          }
          for(let k=0;k<6;k++){
            const a=u+(v-u)*k/6,b=a+w/6;
            panel(lime,colour(stone,between(.67,.87)),f,a+.008,b-.008,head+.016,head+.318,.027);
          }
        }
        if(j===1&&!french)pediment(f,x,w,head);
        if(j>1&&j<6&&french)balcony(f,x,y,w);
        if(j>0&&j<6){
          // Bladed terracotta covers fitted in the preservation works.
          if(!french&&j>1)condenser(f,x+(rounded?(i===0?.62:-.62):0),y+.053);
          if(j===1&&i>0&&!rounded)condenser(f,l+.139,y+1.914);
        }
        if(j===6){
          for(const a of [l+.135,r-.135])B(stone,f,a-.093,a+.093,y+.116,roof-.801,-.022,.065);
        }
      }
      // Recessed panels in the parapet and solid piers between turned spindles.
      const h=roof+1.616;
      band(lime,stone,f,l,r,roof,h,-.231,0);
      band(lime,sill,f,l+.209,r-.209,h-.986,h-.196,-.035,.052);
      band(lime,stone,f,l+.313,r-.313,h-.892,h-.278,.026,.083);
      B(stone,f,l,l+.155,roof,h,-.194,.109);
      for(const a of [l+.214,r-.214]){
        bracket(f,a,deck-.304,1);
        bracket(f,a,attic-.304,.768);
      }
      const gap=rounded?.493:.664;
      for(const [a,b] of [[l,l+gap],[r-gap,r]])
        band(lime,stone,f,a,b,deck+.126,deck+.896,.78,.998);
      const count=round((pitch-2*gap)*(rounded?1.23:1)/.246);
      for(let j=0;j<count;j++){
        const p=f(l+gap+(j+.5)*(pitch-2*gap)/count,deck+.126,.897);
        shaft(lime,stone,p,[[0,.107],[.055,.106],[.098,.067],[.21,.115],[.306,.112],
          [.425,.06],[.589,.049],[.678,.071],[.702,.102],[.776,.103]],7);
      }
    }
    if(!rounded)for(let i=0;i<n;i++){
      const l=i*pitch,r=l+pitch;
      // Brushed stone courses at the springers and around the keystone.
      for(const y of [2.2,2.651,3.101,3.551]){
        const offset=max(0,(pitch*.353+.315)**2-(y-1.801)**2)**.5;
        const w=max(.0,pitch/2-offset);
        if(w>.05){
          panel(lime,0x91826e,f,l,l+w,y,y+.016,.019);
          panel(lime,0x91826e,f,r-w,r,y,y+.016,.019);
        }
      }
    }
    if(southFace)for(const i of [3,6,9,12,15]){
      const u=i*pitch-.417;
      shaft(metal,0x584337,f(u,deck+.12,.076),[[0,.053],[attic-deck-.4,.053]],7);
      for(let j=0;j<5;j++)M(paint,f,u-.073,u+.073,deck+1.6+j*step,deck+1.66+j*step,.006,.143);
    }
  }

  // A deep arcade with a continuous soffit on Route Joffre. Its three
  // corner arches follow concentric curves. North arches contain shop glazing.
  function number1850(f,x,y,z){
    for(const [i,segments] of ['12','0123456','02356','012345'].entries()){
      const l=x+(i-1.5)*.225;
      for(const s of segments){
        const j=Number(s);
        if(j===0||j===3||j===6){
          const h=y+(j===0?.243:j===6?.122:0);
          M(brass,f,l-.078,l+.078,h-.014,h+.014,z-.048,z+.018);
        }else{
          const u=l+(j<3?.065:-.065),h=y+(j===1||j===5?.123:0);
          M(brass,f,u-.012,u+.012,h+.008,h+.111,z-.04,z+.015);
        }
      }
    }
  }
  function arcade(f,n,open){
    const pitch=f.L/n,depth=open?-.525:-.412;
    for(let i=0;i<n;i++){
      const l=i*pitch,r=l+pitch,x=l+pitch/2;
      const a=pitch*.353,h=1.801,outer=a+.291;
      for(let side of [-1,1]){
        const L=side<0?l:x+a,R=side<0?x-a:r;
        for(let j=0;j<4;j++){
          const y=h*j/4;
          B(colour(stone,between(.86,1)),f,L,R,y,y+h/4,depth,0);
          B(0x877363,f,L,R,y+.002,y+.015,.001,.019);
        }
        B(sill,f,L-.015,R+.015,0,.206,depth-.045,.063);
        B(trim,f,L-.043,R+.043,h-.116,h+.022,depth-.056,.096);
      }
      const angle=(k,R,d)=>f(x-R*cos(PI*k/18),h+R*sin(PI*k/18),d);
      for(let k=0;k<18;k++){
        const u=x-a*cos(PI*k/18),v=x-a*cos(PI*(k+1)/18);
        for(const d of [0,depth])lime.face(d===0?stone:0x897768,
          angle(k,a,d),angle(k+1,a,d),f(v,base,d),f(u,base,d));
        lime.face(0x907b6b,angle(k,a,0),angle(k+1,a,0),angle(k+1,a,depth),angle(k,a,depth));
        const k1=k+.022,k2=k+.978,z=k===8||k===9?.106:.049;
        lime.face(colour(stone,between(.83,1.05)),angle(k1,a,z),angle(k2,a,z),
          angle(k2,outer,z),angle(k1,outer,z));
        lime.face(sill,angle(k1,a,z),angle(k2,a,z),angle(k2,a,-.007),angle(k1,a,-.007));
      }
      for(const [L,R] of [[l,x-a],[x+a,r]]){
        for(const d of [0,depth])panel(lime,d===0?stone:0x897768,f,L,R,h,base,d);
      }
      if(open){
        for(const side of [-1,1]){
          const a1=x+side*a;
          lime.face(sill,f(a1,0,0),f(a1,h,0),f(a1,h,depth),f(a1,0,depth));
        }
      }else{
        glazing(f,x-a,x+a,.285,h,-.174,6,3);
        B(sill,f,x-a,x+a,0,.285,-.265,.124);
        for(let k=0;k<18;k++){
          glass.face(0x41565b,f(x,h,-.19),angle(k,a,-.19),angle(k+1,a,-.19));
          if(k%3===0)rod(metal,frame,f(x,h,-.153),angle(k,a,-.153),.023);
          for(const R of [a*.53,a*.78])rod(metal,frame,angle(k,R,-.148),angle(k+1,R,-.148),.019);
        }
        for(const b of [x-a,x+a])lime.face(sill,f(b,0,0),f(b,h,0),f(b,h,depth),f(b,0,depth));
      }
      if(!open)continue;
      const z=-2.653;
      const door=i===7&&!f.radial;
      const c=door?0x6c5334:pick([0x23504b,0x883b2b,0x553f32,0x3e4945]);
      band(wood,0x543d30,f,l,r,0,base,z-.232,z-.186);
      glazing(f,l+.162,r-.162,.186,2.837,z-.119,4,2,c,true);
      for(const t of [l+.072,r-.072])W(c,f,t-.075,t+.075,0,3.415,z-.194,z+.062);
      band(wood,c,f,l,r,0,.222,z-.176,z+.036);
      band(wood,c,f,l,r,2.86,3.422,z-.162,z+.048);
      band(metal,brass,f,l,r,3.344,3.385,z+.018,z+.091);
      if(door){
        for(let side of [-1,1]){
          const u=x+side*1.097;
          W(0x534331,f,u-.126,u+.126,0,2.877,z-.125,z+.128);
          M(brass,f,u-.174,u+.174,2.534,2.834,z-.086,z+.169);
          M(brass,f,u-.196,u+.196,.044,.36,z-.089,z+.194);
        }
        number1850(f,x,3.012,z+.084);
        // Gold numerals below the fanlight, under the springing of the arch.
        W(0x342c26,f,x-.661,x+.661,2.146,2.534,z-.126,z+.027);
        for(const h of [2.152,2.518])M(brass,f,x-.68,x+.68,h,h+.018,z+.008,z+.042);
        number1850(f,x,2.224,z+.068);
        for(const u of [x-.754,x+.754]){
          M(brass,f,u-.022,u+.022,.135,2.811,z-.092,z+.039);
          M(brass,f,u-.231,u+.231,.122,.308,z-.082,z+.021);
        }
        for(const u of [x-.121,x+.121])M(brass,f,u-.027,u+.027,.758,1.408,z-.082,z+.038);
      }
      if(!f.radial){
        // Two shallow display shelves and inset panelling beside the lobby.
        if(!door){
          for(const a of [-1,1]){
            const u=x+.813*a;
            W(c,f,u-.719,u+.719,.177,.484,z-.174,z+.031);
            M(brass,f,u-.747,u+.747,.472,.529,z-.172,z+.052);
            for(const k of [-1,1])M(0x665035,f,u+k*.616-.014,u+k*.616+.014,.488,2.86,z-.128,z-.046);
            M(0x665035,f,u-.627,u+.627,2.324,2.36,z-.128,z-.043);
          }
        }
        const o=f(x,3.487,-1.49);
        shaft(metal,0x443931,o,[[0,.172],[.13,.162],[.237,.051],[.54,.041]]);
        shaft(lime,0xf5ce93,o,[[-.209,.084],[-.155,.149],[.007,.154]]);
      }
      const count=f.radial?8:1;
      for(let j=0;j<count;j++){
        const u=l+j*pitch/count,v=u+pitch/count;
        lime.face(0x796956,f(u,base,z-.208),f(v,base,z-.208),f(v,base,0),f(u,base,0));
      }
    }
  }
  frontage(axes[0],15,'south'); arcade(axes[0],15,true);
  frontage(bend,3,'bow'); arcade(bend,3,true);
  for(const [index,n] of [[18,3],[12,3],[3,5]]){
    frontage(axes[index],n,'north');
    arcade(axes[index],n,false);
  }
  // Shop end walls and corner connections.
  {
    const f=straight(arc(-bow),arc(-bow,-2.84));
    panel(lime,0x927c6c,f,0,f.L,0,base,0);
  }

  // North light courts. Glazed galleries join the apartments to the two
  // stair and lift cores. Their recessed spandrels stay in deeper shade.
  function secondary(f,index){
    const gallery=[8,14,15].includes(index),east=index===1;
    const n=ceil(f.L/(gallery?5.6:4.55)),pitch=f.L/n;
    const solidWall=pitch<2.34;
    const k=gallery?.66:east?.91:.77;
    if(solidWall){
      panel(lime,stone,f,0,f.L,0,base,0);
    }else{
      for(let i=0;i<n;i++){
        const l=i*pitch,r=l+pitch;
        panel(lime,colour(stone,k),f,l,r,0,base,-.063);
        B(sill,f,l,l+.246,0,base,-.115,.053);
        B(sill,f,r-.248,r,0,base,-.11,.054);
        glazing(f,l+.269,r-.269,.258,3.263,.004,6,4,frame,true);
        B(0x50443d,f,l+.204,r-.204,3.279,3.697,-.108,.216);
      }
    }
    for(let j=0;j<7;j++){
      const y=j===0?base:deck+(j-1)*step,t=j===6?roof:deck+j*step;
      const brick=!gallery&&j>0&&j<6;
      for(let i=0;i<n;i++){
        const a=i*pitch,b=a+pitch;
        if(solidWall){
          wall(f,a,b,y,t,brick,stone,k);
          continue;
        }
        const gap=gallery?.141:pitch*.264;
        const l=a+gap,r=b-gap,h=y+(gallery?.943:1),z=y+(gallery?2.953:2.67);
        for(const [u,v,m,q] of [[a,l,y,t],[r,b,y,t],[l,r,y,h],[l,r,z,t]])
          wall(f,u,v,m,q,brick,stone,k);
        opening(f,l,r,h,z,brick,gallery?3:2,k);
        if(gallery)B(0x9a8972,f,a,b,y+.136,y+.24,-.02,.097);
        if(east&&brick&&i%3===1)condenser(f,r-.521,y+.253);
      }
    }
    for(const y of [base,deck,attic,roof]) {
      B(sill,f,0,f.L,y-.224,y-.088,-.06,.169);
      B(stone,f,0,f.L,y-.088,y+.026,-.053,.242);
    }
    for(let i=0;i<n;i++){
      B(sill,f,pitch*i,pitch*(i+1),roof,roof+1.194,-.216,0);
      B(stone,f,pitch*i,pitch*(i+1),roof+1.19,roof+1.31,-.248,.045);
    }
    if(f.L>2.6)shaft(metal,0x655442,f(.161,0,.107),[[0,.064],[roof,.064]],7);
  }
  axes.forEach((f,i)=>{ if(![0,3,12,18].includes(i))secondary(f,i); });
  cap(lime,0x686258,outline,roof);
  for(let x=0;x<south-.5;x+=2.75)B(0x514f48,world,x,x+.036,roof,roof+.023,x<8?(-6-.42*x):-10.89,-.3);

  // Low service doors, stepped flue heads and four vent housings across
  // the main bar of the block.
  for(const x of [9.12,21.7,34.27,46.84]){
    const z=-5.03;
    B(shadow,world,x-.874,x+.874,roof-.03,roof+.113,z-.81,z+.81);
    B(sill,world,x-.713,x+.713,roof+.101,roof+1.62,z-.659,z+.659);
    M(0x49443d,world,x-.823,x+.823,roof+1.602,roof+1.752,z-.748,z+.748);
    shaft(metal,0x49413c,V(x,roof+1.735,z),[[0,.151],[.279,.151],[.31,.199],[.369,.199]]);
    for(let j=0;j<4;j++)M(shadow,world,x-.496,x+.496,roof+.81+j*.152,roof+.864+j*.152,z+.652,z+.701);
  }
  function stair(x,z,w,d,h){
    const f=straight([x,z],[x+w,z]);
    B(sill,f,0,w,roof-.033,roof+h,-d,0);
    B(shadow,f,-.145,w+.145,roof+h-.121,roof+h+.046,-d-.118,.118);
    B(0x635e57,f,-.102,w+.102,roof+h+.034,roof+h+.155,-d-.095,.095);
    W(0x53483c,f,.376,1.598,roof+.029,roof+2.265,0,.049);
    glazing(f,w-2.145,w-.419,roof+.831,roof+2.292,.023,4,3);
    const side=straight([x,z-d],[x,z]);
    for(let i=0;i<2;i++)glazing(side,.45+i*d/2,(i+1)*d/2-.45,roof+.847,roof+2.28,.028,4,3);
    const back=straight([x+w,z-d],[x,z-d]);
    glazing(back,.64,w-.64,roof+.824,roof+2.278,.029,6,3);
  }
  stair(24.6,-10.1,6.84,5.472,3.05);
  stair(49.6,-12.2,4.984,4.968,2.751);
  for(const [x,z] of [[30.89,-15.95],[48.48,-18.23]]){
    B(paint,world,x-.68,x+.68,roof-.01,roof+3.864,z-.686,z+.686);
    for(let j=1;j<23;j++)B(0x995e43,world,x-.69,x+.69,roof+j*.162,roof+j*.162+.019,z-.697,z+.697);
    for(const [h,d,w,c] of [[3.596,.125,.799,shadow],[3.721,.168,.94,trim],[3.889,.407,.768,stone],
      [4.296,.171,.899,sill],[4.467,.113,.994,trim],[4.58,.247,.806,stone],[4.827,.132,.679,sill]])
      B(c,world,x-w,x+w,roof+h,roof+h+d,z-w,z+w);
    B(0x383430,world,x-.506,x+.506,roof+4.959,roof+4.982,z-.506,z+.506);
  }

  for(const x of [6.75,38.983]){
    shaft(metal,0x635d53,V(x,roof,-4.1),[[0,.136],[.316,.136],[.419,.079],[2.712,.06],[2.816,.104]]);
  }
  // Sidewalk and curved kerb follow the same survey line as the shopfronts.
  const edge=(d)=>[[0,d],[59.12,d],[59.12,-31.7],north(62.76,d),
    ...Array.from({length:36},(_,i)=>arc(-bow+i*bow/36,d))];
  solid(street,0x373e44,edge(7.36),-.936,-.167);
  solid(street,0x898779,edge(1.646),-.196,0);
  const road=(...a)=>block(street,...a);
  const avenue=straight(north(62.76),north(0));
  const main=straight([0,0],[59.12,0]);
  for(const f of [avenue,bend,main]){
    const n=ceil(f.L/.997);
    for(let j=0;j<n;j++){
      const l=j*f.L/n,r=(j+1)*f.L/n;
      band(street,colour(0xd9a03a,between(.86,1.02)),f,l+.008,r-.008,-.16,.029,1.598,1.718);
      if(!f.radial){
        road(0x716f65,f,l,l+.022,.002,.018,.357,1.601);
        road(0x847e72,f,l+.025,r,.001,.014,.765,.784);
      }
    }
    if(f.radial)continue;
    for(let j=0;j<9;j++){
      const a=f===main?.245+j*.751:f.L-10+j*.751;
      road(0xe6e1cb,f,a,a+.392,-.177,-.143,1.959,7.272);
    }
    for(let j=0;j<2;j++)road(0xdfaa43,f,f===main?8.606:0,f===main?f.L:f.L-11.312,-.175,-.14,6.84+j*.232,6.936+j*.232);
    for(let x=f===main?9:1.2;x<f.L-(f===main?3:14);x+=5.35){
      road(0xe8e0cd,f,x,x+2.384,-.179,-.136,4.331,4.446);
    }
    for(let x=3;x<f.L-1;x+=10.108){
      road(0x292c29,f,x,x+.544,-.178,-.146,1.728,2.02);
      for(let j=0;j<7;j++)road(0x5c5649,f,x+.028+j*.076,x+.048+j*.076,-.144,-.118,1.741,2.008);
    }
  }
  // Course the terrazzo into the curve. Darken the paving along the shop
  // line and under each pier to preserve contact even in unshadowed viewers.
  for(const f of [main,bend]){
    const n=f.radial?18:90;
    const w=(f.radial?bow:south)/n;
    const shade=(s,d)=>{
      const dark=abs(s/w%6-3)/3;
      return colour(0x9d9989,(.38+.62*(d+2.702)/3.14)*(1-.18*dark));
    };
    for(let i=0;i<n;i++)for(let j=0;j<5;j++){
      const l=w*i,r=l+w,a=-2.689+j*.594,d=a+.594;
      street.face([shade(l,a),shade(l,d),shade(r,d),shade(r,a)],f(l,.026,a),f(l,.026,d),f(r,.026,d),f(r,.026,a));
      if(j===4)road(0x636054,f,l,r,.001,.028,d,d+.053);
    }
  }
  function lamp(f,x,light=false){
    const p=f(x,0,1.337),h=light?5.658:7.674;
    shaft(metal,0x383d3d,p,[[0,.192],[.224,.192],[.273,.144],[.925,.116],[1.03,.093],[h,.071]],9);
    const q=f(x,h-.41,1.337);
    if(light){
      M(iron,f,x-.265,x+.265,h-2.527,h-.902,1.34,1.71);
      for(let j=0;j<3;j++){
        const y=h-1.214-j*.496;
        const o=f(x,y,1.778);
        for(let k=0;k<12;k++){
          const point=i=>f(x+.184*sin(tau*i/12),y+.184*cos(tau*i/12),1.778);
          glass.face([0xdf3a1e,0x56482c,0x1b3b32][j],o,point(k),point(k+1));
        }
        M(iron,f,x-.211,x+.211,y+.194,y+.243,1.676,1.941);
      }
      M(0x1c524a,f,x-1.554,x,h-.657,h-.211,1.265,1.416);
      for(const a of [x-1.421,x-.541])M(trim,f,a,a+.346,h-.459,h-.405,1.389,1.452);
    }else{
      rod(metal,iron,q,f(x,h+.037,3.51),.056,.047,7);
      M(iron,f,x-.136,x+.136,h-.043,h+.086,3.34,4.27);
      B(0xf2e4be,f,x-.118,x+.118,h-.104,h-.038,3.389,4.239);
    }
  }
  lamp(main,8.242); lamp(main,41.367);
  lamp(avenue,16.822); lamp(avenue,51.322,true);

  // Spreading plane trees lean into the roadway. Split the crowns into
  // irregular lobes with individual sprays anchored to the outer facets.
  function foliage(p,w,h,a,shade=1,flowers=false){
    const n=7,rows=4;
    const hue=pick(flowers?[0x63732d,0x637333]:[0x5c7635,0x707d2b,0x4a6c33,0x7a883c,0x52713b]);
    const pts=[];
    for(let j=0;j<=rows;j++){
      const t=PI*(j/rows-.5);
      pts.push(Array.from({length:n},(_,i)=>{
        if(j===0||j===rows)return V(p.x,p.y+h*sin(t),p.z);
        const theta=tau*(i+.39*j)/n,dist=cos(t)*between(.81,1.116);
        return V(p.x+w*cos(theta)*dist,p.y+h*(sin(t)+between(-.15,.15)),p.z+a*sin(theta)*dist);
      }));
    }
    for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
      const k=(i+1)%n;
      const u=pts[j][i],v=pts[j][k],q=pts[j+1][i],r=pts[j+1][k];
      const c=colour(hue,shade*(.275+j*.198)*between(.74,1.17));
      if(j>0)leaf.face(c,u,v,q);
      if(j<rows-1)leaf.face(c,v,r,q);
      if(j===0||j===rows-1)continue;
      const b=u.clone().lerp(q,random());
      for(let phase=0;phase<3;phase++){
        const theta=phase*2.085+random(),s=between(.217,.384)*w;
        const dx=s*cos(theta),dz=s*sin(theta);
        const pt=(u,v,y)=>V(b.x+u*dx+v*dz,b.y+s*y,b.z+u*dz-v*dx);
        const c=flowers&&j===2?pick([0xe87d3a,0xfbc565,0xc04238,0xb03028]):colour(hue,between(.62,1.609)*shade);
        leaf.face(c,b,pt(.62,-.42,.41),pt(1.35,0,.623),pt(.62,.442,.161));
      }
    }
  }
  function plane(f,x,h,w){
    const y=.068,z=1.047;
    road(0x575246,f,x-.614,x+.614,.009,y,z-.571,z+.571);
    for(const s of [-1,1]){
      const a=x+.602*s;
      road(sill,f,a-.059,a+.059,.008,.131,z-.628,z+.628);
      road(stone,f,x-.544,x+.544,.008,.118,z+s*.579-.048,z+s*.579+.048);
    }
    for(let j=0;j<6;j++){
      const a=tau*j/6;
      rod(wood,0x77664b,f(x,y+.23,z),f(x+.48*cos(a),y+.016,z+.48*sin(a)),.109,.035);
    }
    const base=f(x,y,z),bend=f(x-.12,.26*h,z+.146),fork=f(x+.162,h*.48,z+.456);
    rod(wood,0x857159,base,bend,.262,.179,9);
    rod(wood,0x938169,bend,fork,.191,.182,8);
    for(let i=0;i<5;i++){
      const theta=tau*i/5;
      const dx=cos(theta)*w,dz=sin(theta)*w;
      const a=f(x+dx*.42,h*between(.541,.72),z+.793+dz*.361);
      rod(wood,0x7a684e,fork,a,.122,.077,6);
      for(let j=0;j<4;j++){
        const phase=tau*j/4+random();
        const xx=x+dx*.71+w*.373*cos(phase), zz=max(1.612,z+.914+dz*.59+w*.33*sin(phase));
        const b=f(xx,h*between(.663,.985),zz);
        rod(wood,0x6e6147,a,b,.074,.034,5);
        const twig=f(xx+cos(phase+.73)*w*.595,b.y+.602,max(1.609,zz+w*.462*sin(phase+.73)));
        rod(wood,0x716448,b,twig,.037,.017,4);
        foliage(twig,w*.242,h*.068,w*.231,.912);
        foliage(b,w*between(.298,.489),h*between(.091,.144),w*between(.305,.464),.885+.14*cos(phase));
      }
    }
  }
  plane(avenue,5.26,9.77,3.37);
  plane(avenue,23.82,10.72,3.22);
  plane(avenue,44.183,8.513,2.85);
  plane(main,54.32,9.19,2.976);
  plane(main,34.882,8.07,2.719);

  function tub(f,x,d,w){
    W(0x893722,f,x-w,x+w,.035,.528,d-.288,d+.288);
    for(const y of [.056,.484])M(brass,f,x-w-.027,x+w+.027,y,y+.062,d-.304,d+.304);
    for(let j=0;j<5;j++){
      const u=x-w+2*w*(j+.5)/5;
      foliage(f(u,.592,d),.27,.252,.318,1.14,true);
    }
    for(const u of [x-w+.114,x+w-.114])W(iron,f,u-.074,u+.074,0,.084,d-.252,d+.252);
  }
  for(const i of [3,7,11,13])tub(main,i*3.85,1.075,.928);
  tub(avenue,47.59,.999,.788);
  tub(bend,bow*.521,.44,.665);

  // Setbacks to the glazed shops and court gardens.
  for(const [x,len] of [[20.46,7.75],[42.237,7.65]]){
    const a=x+len;
    for(const i of [x,a])B(stone,avenue,i-.167,i+.167,0,1.267,-.443,-.114);
    for(const i of [x,a-1.97]){
      B(0x978878,avenue,i,i+1.968,0,.421,-.411,-.106);
      railing(avenue,i,i+1.96,.409,-.226,.738);
      for(let j=0;j<4;j++)foliage(avenue(i+.258+.461*j,.535,-1.153),.45,.687,.642,.745);
    }
  }
  for(const b of [masonry,lime,metal,glass,wood,street,leaf])b.flush();
  // Gallery units, centring and orientation chosen for the shallow corner view.
  root.scale.setScalar(.05);
  root.rotation.y=.696;
  root.position.set(-.907,.0468,1.415);
  return root;
}
