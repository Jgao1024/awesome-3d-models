import * as T from 'three';

// Shanghai Tower, Pudong. Metres, +Y up, office entrance at +Z. Gallery scale 1:200.
// Public design references, including sections and the V-strike:
// https://www.gensler.com/projects/shanghai-tower
// https://www.gensler.com/uploads/document/242/file/Shanghai_Tower_Facade_Design_Process_11_10_2011.pdf
// https://global.ctbuh.org/resources/papers/download/1006-the-parametric-design-of-shanghai-towers-form-and-facade.pdf
// https://sstl.cee.illinois.edu/papers/aeseancrisst15/177_Wang_Multi-Modal.pdf
// Interpretive exterior. Corner radii, crown cut, podium and landscape are approximations.
const {sin,cos,PI,abs,min,max,round,floor,atan2} = Math;
const tau=2*PI, deg=PI/180;
const v=(x,y,z)=>new T.Vector3(x,y,z);
const up=v(0,1,0);
const polar=(a,r,y=0)=>v(sin(a)*r,y,cos(a)*r);
const turn=(x,y,z,a)=>v(x*cos(a)+z*sin(a),y,z*cos(a)-x*sin(a));
const color=(t,s=1)=>new T.Color(t).multiplyScalar(s);
const hash=(x,y=0)=>{
  const k=sin(x*37.111+y*113.7)*9841.21;
  return k-floor(k);
};
const add=(p,x,y,z)=>v(p.x+x,p.y+y,p.z+z);
const lerp=(p,q,t)=>p.clone().lerp(q,t);
function inset(p,d){
  const s=1-d/Math.hypot(p.x,p.z);
  return v(p.x*s,p.y,p.z*s);
}
const steel=color(0x8b9da5), silver=color(0xbac9cf), navy=color(0x344b55);
const alu=color(0x72868e), shadow=color(0x243943), warm=color(0xffdda0);
const stone=color(0xbdbbb1), brass=color(0xc69359), bronze=color(0x865c3c);

class Batch {
  p=[]; c=[]; ind=[];
  constructor(label,roughness,metalness,options={}){
    this.mat=new T.MeshStandardMaterial({name:label,roughness,metalness,vertexColors:true,...options});
  }
  point(p,c){
    this.p.push(p.x,p.y,p.z);
    this.c.push(min(255,round(c.r*255)),min(255,round(c.g*255)),min(255,round(c.b*255)));
    return this.p.length/3-1;
  }
  quad(a,b,c,d){this.ind.push(a,b,d,b,c,d)}
  face(c,...ps){
    const k=this.p.length/3;
    for(const p of ps)this.point(p,c);
    for(let i=2;i<ps.length;i++)this.ind.push(k,k+i-1,k+i);
  }
  // Close a strip round the section. Point order is clockwise in X,Z from +Z.
  sleeve(rows,c,reverse=false,split=false){
    let last;
    rows.forEach((row,j)=>{
      const ids=row.map((p,i)=>this.point(p,typeof c==='function'?c(i,j):c));
      if(split)ids.push(this.point(row[0],c));
      if(j)for(let i=0;i<row.length;i++){
        const k=split?i+1:(i+1)%row.length;
        if(reverse)this.quad(last[k],last[i],ids[i],ids[k]);
        else this.quad(last[i],last[k],ids[k],ids[i]);
      }
      last=ids;
    });
  }
  finish(root){
    if(!this.ind.length)return;
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
    g.setAttribute('color',new T.Uint8BufferAttribute(this.c,3,true));
    g.setIndex(this.ind);
    g.computeVertexNormals();
    const m=new T.Mesh(g,this.mat);
    m.name=this.mat.name;
    m.castShadow=true;
    root.add(m);
    this.p=[];this.c=[];this.ind=[];
  }
}
const list=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const circle=(r,y,n=64,x=0,z=0)=>list(n,i=>add(polar(tau*i/n,r,y),x,0,z));
function cap(b,c,row,top,center){
  const k=b.point(center,c);
  const ids=row.map(p=>b.point(p,c));
  for(let i=0;i<ids.length;i++){
    const j=(i+1)%ids.length;
    if(top)b.ind.push(k,ids[i],ids[j]);
    else b.ind.push(k,ids[j],ids[i]);
  }
}
function drum(b,c,r,y,h,n=64,x=0,z=0,r2=r){
  const a=circle(r,y,n,x,z), d=circle(r2,y+h,n,x,z);
  b.sleeve([a,d],c);
  cap(b,c,a,false,v(x,y,z));
  cap(b,c,d,true,v(x,y+h,z));
}
function bar(b,c,p,q,r,n=5,ends=false){
  const t=q.clone().sub(p).normalize();
  const x=(abs(t.y)<.95?v(0,1,0):v(1,0,0)).cross(t).normalize();
  const z=x.clone().cross(t);
  const row=o=>list(n,i=>o.clone().addScaledVector(x,r*sin(i*tau/n)).addScaledVector(z,r*cos(i*tau/n)));
  const a=row(p),d=row(q);
  b.sleeve([a,d],c);
  if(ends){cap(b,c,a,false,p);cap(b,c,d,true,q)}
}
function box(b,c,p,w,h,d,a=0){
  const pts=[];
  for(const z of [-d/2,d/2])for(const y of [-h/2,h/2])for(const x of [-w/2,w/2])
    pts.push(turn(x,y,z,a).add(p));
  for(const ids of [[0,1,5,4],[0,4,6,2],[1,0,2,3],[4,5,7,6],[5,1,3,7],[6,7,3,2]])
    b.face(c,...ids.map(i=>pts[i]));
}

// Tangent circular arcs. 38 lights on each bowed side, 10 around each corner.
// The folded joint on one corner opens out towards the top of the crown.
const N=144, transition=23.3*deg, rc=18.6, offset=44.6;
const radius=rc+offset*sin(PI/3)/sin(transition);
const shift=(radius-rc)*cos(transition)-offset*.5;
const plan=list(N,i=>{
  const k=floor((i+5)/48), u=i-48*k;
  const a=(2*k-1)*PI/3;
  if(u>5)return polar(a+PI/3+(u-24)*transition/19,radius).add(polar(a+PI/3,-shift));
  const p=polar(a+u*(PI/3-transition)/5,rc).add(polar(a,offset));
  if(k!==0&&k!==3)return p;
  const delta=[-7.6,-5,-2.6,-1.05,-.35,0,0,.4,1.2,2.4,3.9][u>=0?u:11+u];
  return inset(p,-delta);
});
const scale=y=>Math.pow(.55,y/632);
const twist=y=>tau*y/(3*632);
function point(i,y,d=0){
  const p=plan[(i+N)%N], q=turn(p.x*scale(y),y,p.z*scale(y),twist(y));
  return d?inset(q,d):q;
}
const contour=(y,d=0)=>list(N,i=>point(i,y,d));
const top=i=>631.6-17.3*Math.pow(1-i/(N-1),1.07)-1.22*sin(tau*i/(N-1));
const zones=[0,37.95,103.65,173.85,244.05,318.75,393.4,470,546.6,599.2];
const levels=[6,14,15,15,16,16,17,17,10];
const heights=(z)=>{
  const y=zones[z], h=zones[z+1]-y;
  if(!z)return [0,8.45,14.85,21.25,27.65,32.8,37.95];
  if(z===8)return [546.6,552.3,558,563.7,569.4,575.1,580.35,585.6,590.2,594.7,599.2];
  const n=levels[z],pitch=z>=6?4.3:4.5;
  return [...list(n-1,j=>y+j*pitch),y+((n-2)*pitch+h)/2,y+h];
};
const allHeights=[...zones.slice(0,-1).flatMap((_,i)=>heights(i).slice(0,-1)),599.2];

// Tinted low-e glass with a diffuse skylight gradient and subtle pane-to-pane
// variation. The front skin remains translucent even without an HDR environment.
function shell({skin,frame,edge,seal,screen}){
  const rings=allHeights.map(y=>contour(y));
  for(let j=1;j<=7;j++)rings.push(list(N,i=>point(i,599.2+(top(i)-599.2)*j/7)));
  const rows=rings.map((row,j)=>row.map((p,i)=>{
    const f=p.y/632;
    const phase=tau*i/N;
    const horizon=.065*sin(3*phase+2)+.03*cos(7*phase+1)+.11;
    const sky=.52+.48/(1+Math.exp((horizon-f)*34));
    const sheen=sky*(.78+.25*sin(3*phase-.75)+.09*cos(.46*i+4*f)+.09*hash(i,j));
    const c=color(0x437d98).lerp(color(0xa5cee5),.06+f*.79).multiplyScalar(sheen);
    return skin.point(p,i<3?color(0x204264):c);
  }));
  for(let i=0;i<N;i++){
    const l=(i+N-1)%N,k=(i+1)%N;
    for(let j=1;j<rows.length;j++)skin.quad(rows[j-1][i],rows[j-1][k],rows[j][k],rows[j][i]);
    const fold=i===0||i===N-1, major=i%6===0;
    const width=fold?.52:major?.134:.081, depth=fold?.64:.19;
    const post=rings.map(row=>{
      const p=row[i];
      const dir=(fold||i===1)?v(p.z,0,-p.x):row[k].clone().sub(row[l]);
      dir.y=0;
      dir.normalize().multiplyScalar(width/2);
      const out=inset(p,fold?-.24:.009),back=inset(p,depth);
      return [out.clone().sub(dir),out.clone().add(dir),back.clone().add(dir),back.clone().sub(dir)];
    });
    const batch=fold?edge:frame;
    batch.sleeve(post,fold?silver:major?alu:color(0x516d7b));
    batch.face(silver,...post.at(-1));
  }
  rings.forEach((row,j)=>{
    if(!j)return;
    const crown=j===rings.length-1;
    const dy=crown?.4:.114, d=crown?1.08:.36;
    const r=(h,s)=>row.map(p=>inset(add(p,0,h,0),s));
    const a=r(-dy,crown?-.09:.03),b=r(dy,crown?-.09:.03),c=r(dy,d),e=r(-dy,d);
    const batch=crown?edge:seal;
    batch.sleeve([a,b],crown?silver:alu,false,crown);
    if(crown){
      batch.sleeve([b,c],silver,false,true);
      batch.sleeve([e,a],navy,false,true);
      batch.sleeve([c,e],alu,false,true);
    }else{
      // Bevelled section, with a 356 mm deep girt behind its transom.
      batch.sleeve([b,r(.178,.44),r(.094,.622),r(-.094,.622),r(-.178,.44),a],alu,false,true);
    }
  });
  // Intake and exhaust louvres at the top of each neighbourhood.
  for(let z=0;z<8;z++){
    const hi=zones[z+1],lo=heights(z).at(-3);
    screen.sleeve([contour(lo,.62),contour(hi,.62)],shadow);
    for(let j=0;j<10;j++){
      const y=lo+(hi-lo)*(j+.5)/10;
      screen.sleeve([contour(y-.19,.43),contour(y+.19,.52)],j===5?navy:alu);
    }
  }
}

// Low planting, individual branching trunks and layered leaf masses. No sprites.
function tree({leaf,earth},p,h,k){
  const bark=color(0x665347);
  bar(earth,bark,p,add(p,0,h*.79,0),h*.034,7);
  for(let i=0;i<4;i++){
    const a=k+tau*i/3;
    const o=p.clone().add(polar(a,i===3?0:h*.144,h*(i===3?.83:.58+hash(k,i)*.15)));
    if(i<3)bar(earth,bark,add(p,0,h*.35,0),o,h*.015,5);
    const radius=h*(.19+.084*hash(k+21,i));
    const c=color(i===3?0x729348:0x426f42,.78+.35*hash(i,k));
    const rings=[-.86,-.17,.57,.92].map((t,j)=>list(6,l=>{
      const r=radius*[.48,1,.77,.36][j];
      return o.clone().add(polar(l*tau/6+j*.21,r*(.85+.35*hash(l+i,j+k)),radius*t*1.2));
    }));
    leaf.sleeve(rings,(l,j)=>color(c,.53+.23*j+.08*hash(l,k)));
    leaf.face(color(c,.52),...rings[0].slice().reverse());
    leaf.face(color(c,1.24),...rings.at(-1));
  }
}
function tower(b){
  const {inner,structure,light,deck,support}=b;
  for(let z=0;z<9;z++){
    const ys=heights(z),base=ys[0],limit=ys.at(-1);
    const h=z===8?limit:ys.at(-3);
    const R=48.8*scale(h)-(z===8?3.5:3.05);
    const n=z<4?120:96;
    const levels=ys.filter(y=>y<=h);
    const rows=[];
    levels.forEach((y,j)=>{
      rows.push(circle(R+.06,y,n));
      if(j<levels.length-1)rows.push(circle(R,y+(j===0?.63:.98),n));
    });
    inner.sleeve(rows,(i,j)=>{
      if(!(j%2))return color(0x425963,.88+.06*hash(i,j));
      return color(z>5?0x547589:0x4a697a,.78+.35*hash(i,z)+.14*hash(i,j));
    });
    for(let i=0;i<n;i++){
      const a=i*tau/n;
      const q=(ang,y)=>polar(ang,R+.14,y);
      structure.face(navy,q(a-.0018,base),q(a+.0018,base),q(a+.0018,h),q(a-.0018,h));
      for(let j=0;j<levels.length-1;j++){
        const y=levels[j];
        if(hash(floor(i/3),y)>(j===0?.65:.954)){
          const c=color(j===0?0xffd8a2:0xffe7b9,.7+.26*hash(i,j));
          light.face(c,q(a+.003,y+1.16),q(a+tau/n-.003,y+1.16),
            q(a+tau/n-.003,y+2.28),q(a+.003,y+2.28));
        }
      }
    }
    for(let j=0;j<levels.length;j++){
      const y=levels[j],edge=contour(y,.54);
      if(!j||j===levels.length-1){
        const surface=contour(y,.12);
        cap(deck,j?navy:stone,surface,true,v(0,y,0));

        if(y!==0){
          const bottom=contour(y-.52,.12);
          cap(deck,navy,bottom,false,v(0,y-.52,0));
          deck.sleeve([bottom,surface],alu);
        }
      }else{
        // The struts land on a continuous radial perimeter girt at each floor.
        structure.sleeve([circle(R+.21,y-.37,64),circle(R+.21,y+.5,64)],alu);
        for(let i=0;i<N;i+=4){
          const p=edge[i],a=atan2(p.x,p.z);
          const s=polar(a,R-.04,y);
          bar(support,alu,p,s,.1095,5);
          // Clamps on the long radial braces.
          if(p.distanceToSquared(s)>121)bar(support,steel,p,lerp(p,s,.057),.163,5);
          bar(support,steel,p,point(i,levels[j-1],.54),.052,4);
          if(j===levels.length-2)bar(support,steel,p,point(i,h,.54),.052,4);
        }
      }
    }
    if(z===0){
      for(let i=0;i<32;i++){
        const a=i*tau/32;
        const p=polar(a,R+.96);
        drum(structure,steel,.58,0,27.22,10,p.x,p.z);
        for(const y of [5.36,13.14,20.19])drum(light,warm,.66,y,.21,10,p.x,p.z);
      }
    }
    if(z>0&&z<8){
      for(let i=0;i<3;i++){
        const a=twist(base)+(2*i-1)*PI/3+.125;
        const p=polar(a,R+5.55,base);
        box(deck,color(0xb19b87),add(p,0,.44,0),10,.88,3.35,a);
        for(const side of [-1,1]){
          box(b.alloy,brass,p.clone().add(turn(0,.43,side*1.98,a)),10,.2,.62,a);
          box(deck,navy,p.clone().add(turn(0,.18,side*1.93,a)),9.5,.36,.46,a);
        }
        box(b.leaf,color(0x46643a),add(p,0,1.06,0),9.6,.38,3,a);
        for(let j=-1;j<=1;j++){
          const q=p.clone().add(turn(j*3,1.24,0,a));
          tree(b,q,3.1+hash(i+j,z)*1.2,z*3+i+j);
          for(const side of [-1,1]){
            const o=q.clone().add(turn(.62*side,-.2,1.29,a));
            drum(b.leaf,color(side===1?0x689945:0x385438),.51,o.y,.64,7,o.x,o.z,.36);
          }
        }
        for(const side of [-1,1]){
          const o=p.clone().add(turn(6.1*side,0,.08,a));
          const chair=(x,z)=>{
            const q=o.clone().add(turn(x,0,z,a));
            box(deck,navy,add(q,0,.21,0),.6,.42,.58,a);
            box(b.alloy,brass,add(q,0,.46,0),.74,.09,.73,a);
            box(b.alloy,bronze,q.clone().add(turn(0,.74,.32*Math.sign(z),a)),.74,.56,.09,a);
          };
          chair(0,-1);chair(0,1);
          drum(structure,navy,.122,base,.72,7,o.x,o.z);
          drum(deck,stone,.53,base+.72,.083,12,o.x,o.z);
        }
      }
    }
    if(z===8)continue;
    // A two-storey belt truss between adjacent glass cylinders.
    drum(deck,navy,R-.07,h,limit-h-.53,48);
    for(let i=0;i<24;i++){
      const a=tau*i/24, q=tau*(i+1)/24;
      const joint=(t,y)=>polar(t,R+.96,y);
      bar(structure,alu,joint(a,h),joint(a,limit-.45),.36,6);
      bar(structure,steel,joint(a,h),joint(q,limit-.45),.26,5);
      bar(structure,steel,joint(q,h),joint(a,limit-.45),.26,5);
    }
  }
}

function crown({edge,structure,deck,screen,light,support}){
  // Fin trusses and roof access catwalks surround the central damper enclosure.
  const y=599.2;
  for(let i=0;i<N;i+=4){
    const apex=point(i,top(i),.77);
    const heel=point(i,y,.84);
    const toe=inset(heel,4.36);
    box(structure,alu,add(toe,0,.12,0),.92,.24,.94,atan2(toe.x,toe.z));
    bar(edge,steel,heel,apex,.235,7);
    bar(edge,alu,toe,apex,.216,6);
    for(let j=0;j<5;j++){
      const p=lerp(toe,apex,j/5);
      const q=lerp(heel,apex,(j+.5)/5);
      bar(support,silver,p,q,.113,5);
      if(j<4)bar(support,alu,q,lerp(toe,apex,(j+1)/5),.113,5);
    }
    if(i<N-4)bar(structure,silver,apex,point(i+4,top(i+4),.77),.18,6);
  }
  drum(deck,alu,21.6,y,.36,72);
  for(const r of [16.9,18.9,21.6]){
    for(let j=0;j<72;j++)bar(edge,steel,polar(tau*j/72,r,y+.44),polar(tau*(j+1)/72,r,y+.44),.11,6);
  }
  drum(screen,navy,15.5,y+.36,5.34,72);
  drum(edge,steel,15.8,y+5.7,.65,72);
  drum(deck,alu,14.4,y+6.35,.36,72);
  drum(structure,shadow,10.5,y+6.71,.8,64);
  drum(edge,silver,10.74,y+7.51,.48,64);
  drum(screen,navy,9.6,y+7.99,.48,64);
  drum(deck,steel,8.3,y+8.47,.33,64);
  // Radial tracks, service bridges, rail posts and rooftop maintenance plant.
  for(let j=0;j<24;j++){
    const i=6*j;
    const p=point(i,y+.22,4.2), a=atan2(p.x,p.z);
    const s=polar(a,21.04,y+.22),d=s.distanceTo(p);
    box(deck,j%2?steel:alu,lerp(p,s,.5),1.26,.26,d,a);
    for(const k of [-1,1]){
      const q=turn(.58*k,0,0,a);
      const from=s.clone().add(q),to=p.clone().add(q);
      bar(edge,steel,add(from,0,1.05,0),add(to,0,1.05,0),.053,5);
      for(let l=0;l<=3;l++){
        const o=lerp(from,to,l/3);
        bar(edge,silver,add(o,0,-.21,0),add(o,0,1.05,0),.046,5);
      }
    }
    box(deck,navy,add(p,0,-.11,0),1.43,.22,.61,a);
    if(j%3===1){
      const t=a-.139, o=polar(t,22.95,y);
      box(deck,steel,add(o,0,.68,0),2.64,1.36,2.35,t);
      box(screen,navy,add(o,0,1.45,0),2.51,.18,2.3,t);
      for(let k=-4;k<=4;k++)box(edge,alu,o.clone().add(turn(k*.25,1.59,0,t)),.136,.13,2.2,t);
    }
    const q=polar(a,10.75,y+7.03);
    const l=polar(a,14.3,y+6.78);
    bar(edge,silver,q,l,.108,5);
    const u=polar(a,7.4,y+8.87);
    bar(edge,alu,polar(a,.94,y+8.87),u,.073,5);
  }
  drum(deck,alu,1.44,y+8.8,.5,24);
  drum(edge,silver,.96,y+9.3,.19,24);
  for(let j=0;j<48;j++){
    const a=tau*j/48, q=tau*(j+1)/48;
    bar(structure,silver,polar(a,15.53,y),polar(a,15.53,y+5.74),.129,6);
    if(j%4===0){
      box(deck,steel,polar(a,17.9,y+1.12),2.2,1.65,1.17,a);
      box(screen,navy,polar(a,17.9,y+1.97),1.8,.07,.96,a);
      for(let k=-2;k<=2;k++)box(edge,silver,polar(a,17.9,y+2.02).add(turn(k*.33,0,0,a)),.054,.06,.98,a);
    }
    const topRail=t=>polar(t,16.9,y+1.64);
    bar(edge,silver,polar(a,16.9,y+.45),topRail(a),.054,5);
    bar(edge,steel,topRail(a),topRail(q),.061,6);
    if(j%6===0)drum(light,warm,.168,y+1.63,.32,8,topRail(a).x,topRail(a).z);
  }
}

// A curved banqueting hall, glazed concourse and terraced event garden.
// Landscape reference: https://www.swagroup.com/projects/shanghai-tower/
function podium(b){
  const {stonework,edge,retail,alloy,deck,light,leaf}=b;
  const gold=color(0xb68956);
  const arc=(i,y,trim=0)=>{
    const t=i*tau/112;
    const x=-78+(20+trim-5*cos(t))*sin(t);
    const z=-5+(61+trim)*cos(t);
    return v(x,y,z);
  };
  const rim=(y,d=0)=>list(112,i=>arc(i,y,d));
  const ledge=(batch,c,y,h,d,e=d)=>{
    const l=rim(y,d),r=rim(y+h,e);
    cap(batch,color(c,.56),l,false,v(-78,y,-5));
    batch.sleeve([l,r],c);
    cap(batch,c,r,true,v(-78,y+h,-5));
  };
  ledge(stonework,stone,.01,.69,0);
  for(let k=0;k<3;k++){
    const y=.7+k*5.5;
    for(let i=0;i<112;i++){
      const c=hash(i,k)>.93?color(0x947455):color(0x335267,.74+.43*hash(i+12,k));
      retail.face(c,arc(i,y),arc(i+1,y),arc(i+1,y+5.11),arc(i,y+5.11));
      bar(edge,steel,arc(i,y),arc(i,y+5.11),.112,5);
    }
    ledge(edge,steel,y+5.11,.39,.54);
  }
  ledge(deck,shadow,17.2,.68,.24);
  ledge(alloy,gold,17.88,1.1,.65,1.86);
  const wave=i=>28.6+1.55*sin(tau*i/112-.4)+1.06*cos(tau*i*2/112);
  for(let i=0;i<112;i++){
    const l=wave(i),r=wave(i+1);
    alloy.face(color(gold,.9+.17*hash(i,6)),arc(i,18.98,1.86),arc(i+1,18.98,1.86),
      arc(i+1,r,1.86),arc(i,l,1.86));
    for(let j=0;j<4;j++){
      const t=i+j/4;
      bar(alloy,j%2?gold:brass,arc(t,18.96,1.88),arc(t,wave(t),1.88),.103,5);
    }
    bar(edge,stone,arc(i,l,1.86),arc(i+1,r,1.86),.199,6);
    deck.face(bronze,arc(i,l,1.86),arc(i+1,r,1.86),arc(i+1,26.2),arc(i,26.2));
  }
  cap(stonework,stone,rim(26.2),true,v(-78,26.2,-5));
  for(let j=0;j<7;j++){
    const z=-47+14*j,x=-81+3*Math.pow((z+5)/51,2);
    const a=(z+5)*.008;
    const p=v(x,26.2,z);
    const seat=p.clone().add(turn(7.49,0,0,a));
    box(deck,shadow,add(seat,0,.23,0),.61,.46,8.6,a);
    for(let i=-2;i<=2;i++)box(alloy,brass,seat.clone().add(turn(i*.173,.516,0,a)),.158,.113,8.71,a);
    box(stonework,stone,add(p,0,.29,0),14,.58,10,a);
    box(leaf,color(0x63814a),add(p,0,.66,0),13.7,.16,9.73,a);
    for(let i=0;i<3;i++){
      const q=turn(i*4.8-4.8,.74,hash(i,j)*4-2,a).add(p);
      tree(b,q,3.2+2.4*hash(j,i),i+3*j);
    }
  }
  for(let i=-3;i<=3;i++){
    const z=i*10-5,x=-66-i*i*.35;
    box(edge,alu,v(x,26.57,z),5.5,.74,9);
    for(let j=0;j<6;j++)box(retail,color(0x496671),v(x,27,z+1.41*j-3.525),5.45,.13,1.31);
  }
  for(const z of [-29,11]){
    box(edge,steel,v(-95,6.11,z),15,.5,22);
    for(let j=-4;j<=4;j++){
      box(retail,color(0x48697a),v(-96,6.435,z+j*2.31),12.44,.15,2.19);
      box(alloy,brass,v(-102.2,6.554,z+j*2.31),.161,.09,2.2);
    }
    for(let i=0;i<6;i++){
      const h=.16*(i+1);
      box(stonework,stone,v(-105.17+i*.49,h/2,z),.49,h,17.4);
    }
    for(const t of [-1,1]){
      const z0=z+t*8.15;
      for(const x of [-105,-102.9])bar(edge,alu,v(x,.03,z0),v(x,1.23+(x+105)*.32,z0),.06,6);
      bar(edge,silver,v(-105,1.23,z0),v(-102.9,1.902,z0),.074,7);
    }
    box(stonework,stone,v(-97.26,.48,z),10.44,.96,17.4);
    for(let i=-2;i<=2;i++){
      const x=-98;
      const a=z+i*2.4;
      box(retail,navy,v(x-1.32,2.88,a),4.5,3.86,2.39);
      box(edge,silver,v(x-3.61,2.88,a-1.17),.09,3.86,.093);
      box(alloy,brass,v(x-3.67,2.68,a-.85),.11,1.1,.075);
    }
    box(light,warm,v(-101.57,4.96,z),.39,.3,11.91);
    box(edge,steel,v(-99.2,5.26,z),5.1,.3,12.33);
    box(alloy,bronze,v(-95,5.77,z),14,.2,21);
    for(const j of [-1,1])drum(edge,alu,.4,0,5.68,12,-100,z+j*8);
    for(let j=0;j<9;j++)box(light,warm,v(-101.5,5.65,z-8+j*2),.36,.11,.65);
  }
}
function rounded(x,y,z,w,d,r){
  return list(36,i=>{
    const j=floor(i/9);
    return polar(i%9*PI/16+j*PI/2,r,y).add(v(x+(j<2?1:-1)*(w/2-r),0,z+(!j||j===3?1:-1)*(d/2-r)));
  });
}
function slab(b,c,x,z,w,d,r,y,h,bevel=0,base=true){
  const a=rounded(x,y,z,w,d,r);
  const e=rounded(x,y+h,z,w-2*bevel,d-2*bevel,r-bevel);
  b.sleeve([a,e],c);
  if(base)cap(b,color(c,.66),a,false,v(x,y,z));
  cap(b,c,e,true,v(x,y+h,z));
}
function entrance({edge,retail,alloy,deck,light,stonework}){
  // Revolving door drums and a cantilevered, rounded drop-off canopy.
  for(let j=-1;j<=1;j++){
    const x=j*8.5,z=50.1;
    drum(retail,color(0x284a57),2.89,0,4.53,28,x,z);
    drum(alloy,brass,3.05,4.53,.38,28,x,z);
    for(let i=-3;i<=3;i++){
      const a=i*.46;
      const p=add(polar(a,2.93),x,0,z);
      bar(edge,silver,p,add(p,0,4.54,0),.074,6);
    }
  }
  slab(alloy,bronze,0,59,44,21,5.4,6.57,.22);
  slab(edge,alu,0,59,44.8,21.8,5.8,6.79,.83,-.36);
  slab(edge,silver,0,59,45.52,22.52,6.16,7.62,.19,.17,false);
  slab(retail,color(0x638292),0,59,44.31,21.28,5.8,7.81,.09);
  for(let j=-6;j<=6;j++){
    box(edge,steel,v(j*3.08,7.96,59),.083,.13,20.12);
    for(let i=-2;i<=2;i++)drum(light,warm,.184,6.48,.105,8,j*3.08,59+i*4);
  }
  for(const x of [-15,15]){
    drum(edge,alu,.89,0,6.57,24,x,62);
    drum(stonework,navy,1.01,0,.39,24,x,62);
    drum(alloy,brass,1.05,6,.49,24,x,62,1.28);
  }
  for(let j=-1;j<=1;j++){
    const x=j*8.5;
    box(edge,alu,v(x,5.63,51.67),6.55,1.44,1.83);
    box(light,warm,v(x,5.23,52.63),5.92,.19,.11);
    for(const side of [-1,1]){
      const z=52.87;
      box(edge,silver,v(x+side*.14,2.13,z),.085,4.26,.21);
      box(alloy,brass,v(x+side*.41,1.48,z+.17),.082,1.35,.17);
    }
  }
  for(const x of [-17,17]){
    box(stonework,shadow,v(x*.73,1.02,67),1.51,2.04,.52);
    for(let i=0;i<5;i++)box(alloy,brass,v(x*.73,1.78-i*.19,67.28),1.07,.059,.05);
  }
  for(let j=-8;j<=8;j++){
    const x=j*2.7;
    if(!j)continue;
    drum(deck,shadow,.187,0,.99,8,x,72);
    drum(edge,silver,.2,.99,.096,8,x,72);
  }
}
function landscape(b){
  const {stonework,deck,edge,leaf,light,retail,alloy}=b;
  slab(deck,color(0x465053),-9,4,210,180,24,-2.26,1.42,-.52);
  slab(stonework,color(0xb1afa7),-9,4,211.04,181.04,24.52,-.84,.84,.7,false);
  for(let i=0;i<14;i++){
    const z=50.3+i*3.12;
    box(stonework,color(0x898e8e),v(0,.019,z),97,.038,.15);
  }
  for(let i=-7;i<=7;i++)box(stonework,color(0x949993),v(i*6.35,.043,72),.11,.072,40);
  for(const side of [-1,1]){
    const x=side*46;
    slab(stonework,stone,x,69,36,15,6.7,.04,.8,.1);
    slab(retail,color(0x408582),x,69,34.3,13.3,6.1,.84,.08);
    slab(leaf,color(0x3a5c35),x,69,25,6.36,3,.92,.66,.2);
    for(let k=-2;k<=2;k++)tree(b,v(x+k*4.46,1.58,69),4.89+hash(k,side)*3,k+side);
    for(let i=0;i<5;i++){
      const p=v(side*(31+i*7),0,81);
      bar(edge,navy,p,add(p,0,5.16,0),.11,7);
      drum(light,warm,.22,5.15,1.11,10,p.x,p.z);
      drum(deck,navy,.25,6.26,.15,10,p.x,p.z);
    }
  }
  for(let j=-5;j<=5;j++){
    const z=j*11;
    for(let k=0;k<4;k++){
      const x=57.55+k*2.91;
      box(stonework,color(k===2?0x929391:0xa6a49e),v(x,.015,z),2.78,.03,10.83);
    }
    if(j%2===0){
      box(stonework,stone,v(68,.36,z),1.6,.72,6.3);
      box(leaf,color(0x486042),v(68,1.06,z),1.4,.68,6.1);
      for(let k=-2;k<=2;k++)box(alloy,brass,v(66.7+k*.16,.47,z),.13,.17,5.9);
      for(let k=-1;k<=1;k++)box(deck,navy,v(66.7,.21,z+k*2.5),.78,.42,.21);
    }
  }
  for(let i=-3;i<=3;i++){
    const z=-10+16*i;
    if(abs(z+29)<17||abs(z-11)<17)continue;
    slab(stonework,stone,-103,z,6.5,10,2.9,0,.61,.05);
    slab(leaf,color(0x425a3a),-103,z,5.92,9.4,2.77,.61,.95,.12);
    for(const side of [-1,1])tree(b,v(-103,1.56,z+side*2.44),5.3+hash(i,side),i+side);
  }
  for(const [x,z,w,d] of [[79,-6,18,110],[-6,-75,138,12],[-86,66,32,14],[77,65,15,20],[-80,-73,17,12]]){
    const r=min(w,d)*.36;
    slab(stonework,stone,x,z,w,d,r,0,.7,.06);
    slab(leaf,color(0x49623d),x,z,w-1,d-1,r-.44,.7,.61,.12);
    const n=floor(max(w,d)/5.3);
    for(let j=0;j<n;j++){
      const dx=(hash(j,x)-.5)*5;
      const p=v(x+(w>d?w*((j+.5)/n-.5):dx),1.31,z+(w>d?dx:d*((j+.5)/n-.5)));
      tree(b,p,5.19+hash(j,z)*4.2,j+x);
    }
  }
}
export function createModel(){
  const root=new T.Group();
  root.name='ShanghaiTower';
  const b={
    skin:new Batch('OuterLowE',.172,.32,{transparent:true,opacity:.684,depthWrite:false,side:T.DoubleSide}),
    frame:new Batch('GlazingBars',.38,.37),
    seal:new Batch('PerimeterTransoms',.42,.32),
    edge:new Batch('StainlessSteel',.25,.54),
    screen:new Batch('Ventilation',.53,.19),
    structure:new Batch('BeltTrusses',.44,.34),
    support:new Batch('RadialStruts',.38,.31),
    inner:new Batch('InnerCurtainWall',.29,.36),
    light:new Batch('InteriorLight',.41,.12,{emissive:0x835120}),
    deck:new Batch('Decking',.72,.14),
    alloy:new Batch('AnodisedBronze',.32,.4),
    retail:new Batch('PodiumGlass',.18,.35),
    leaf:new Batch('Planting',.91,0),
    stonework:new Batch('Granite',.83,.03),
    earth:new Batch('Bark',.91,.01),
  };
  shell(b);
  tower(b);
  crown(b);
  podium(b);
  entrance(b);
  landscape(b);
  for(const geo of Object.values(b))geo.finish(root);
  root.scale.setScalar(.005);
  return {root};
}
