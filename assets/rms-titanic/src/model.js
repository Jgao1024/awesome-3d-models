/**
 * RMS Titanic / H&W 401, as fitted in April 1912. Original procedural exterior.
 * Dimensions in metres (keel baseline Y=0; stem at -X; starboard at -Z).
 * North Atlantic liner, not the film set, wreck, Olympic or planned design.
 * See ../RESEARCH.md for contemporary evidence and the limits of the reconstruction.
 */
import * as T from 'three';

const L=269.06, B=28.19, H=L/2, WL=10.54, TAU=2*Math.PI, sides=[-1,1];
const clip=(x,a,b)=>Math.max(a,Math.min(x,b)), mix=(a,b,t)=>a+(b-a)*t;
const add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]);
const mul=(a,k)=>a.map(v=>v*k), unit=a=>mul(a,1/(Math.hypot(...a)||1));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const lerp=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
const sequence=(a,b,spacing)=>{const n=Math.max(1,Math.ceil((b-a)/spacing));return Array.from({length:n+1},(_,i)=>mix(a,b,i/n));};
function table(rows,pos,col=1){
  if(pos<=rows[0][0])return rows[0][col];
  for(let k=1;k<rows.length;k++)if(pos<=rows[k][0]){
    const a=rows[k-1],b=rows[k],h=b[0]-a[0],t=(pos-a[0])/h,d=(b[col]-a[col])/h;
    const slope=(p,q)=>(p*q<=0)?0:2*p*q/(p+q);
    const d0=k>1?slope(d,(a[col]-rows[k-2][col])/(a[0]-rows[k-2][0])):d;
    const d1=k+1<rows.length?slope(d,(rows[k+1][col]-b[col])/(rows[k+1][0]-b[0])):d;
    return (2*t*t*t-3*t*t+1)*a[col]+(t*t*t-2*t*t+t)*h*d0+(-2*t*t*t+3*t*t)*b[col]+(t*t*t-t*t)*h*d1;
  }
  return rows.at(-1)[col];
}
// Breadth curves at successive waterlines. A fine entrance, long parallel body
// and lower cutaway under the rounded counter are deliberately not symmetrical.
const breadth=[[0,0],[.025,.105],[.06,.253],[.1,.405],[.16,.605],[.22,.786],[.28,.904],[.34,.974],[.405,1],[.57,1],[.64,.985],[.70,.950],[.765,.877],[.82,.765],[.875,.635],[.92,.49],[.955,.376],[.978,.263],[.992,.145],[.998,.065],[1,0]];
const lv=[[0,-126,111,.48],[.55,-127,111.9,.68],[1.6,-128.4,112.5,.80],[3.15,-129.2,113.2,.89],[5,-130.8,113.8,.955],[7.2,-131.9,115.2,.982],[WL,-133.8,122.5,1],[13.5,-134.15,129,1],[16,-134.33,132.2,1],[19.73,-134.53,134.53,.997]];
const sheer=x=>3.28*Math.pow(Math.max(0,-x/H),2.5)+1.79*Math.pow(Math.max(0,x/H),2.2);
const cY=x=>19.73+sheer(x), bY=x=>22.47+sheer(x), aY=x=>25.21+sheer(x)*.65, boatY=x=>28.11+sheer(x)*.55;
function waterPoint(u,level,side){
  const left=table(lv,level,1),right=table(lv,level,2),k=table(lv,level,3),x=mix(left,right,u);
  // Flare and fine sections below the waterline; after run narrows alongside shafts.
  let w=table(breadth,u)*B*.5*k;
  const deep=Math.max(0,1-level/WL);
  w*=1-deep*(Math.max(0,(.29-u)/.29)*.66+Math.max(0,(u-.61)/.39)*.75);
  return [x,level+sheer(x)*clip((level-WL)/(19.73-WL),0,1),side*w];
}
const width=x=>Math.max(0,table(breadth,clip((x+H)/L,0,1))*B*.5*.997);
function wetWidth(x,level){
  const a=table(lv,level,1),b=table(lv,level,2);
  return waterPoint(clip((x-a)/(b-a),0,1),level,1)[2];
}
const PAL={ coal:['Coal-dust edge below rim',0x24292b,.68,.075],roof:['Painted light grey canvas over deckhouses',0xd8d9d2,.86,.02], sill:['Dark varnished teak glazing rebates',0x6c5644,.55,.08], anchor:['Painted forged iron',0x20272a,.6,.2],
  black:['Blue-black topside enamel',0x111619,.43,.12], red:['Dry red-oxide antifouling',0x87352e,.69,.055],
  plate:['Steel lap in shadow',0x1c2226,.54,.14], seam:['Subtle shell plate butt',0x1a1d21,.56,.10], shelter:['Weathered ivory under the covered promenade',0x707a7c,.77,.035], tape:['Ochre sheer line and lettering',0xbfa05d,.61,.15],
  white:['Warm white marine enamel',0xf1f0eb,.58,.02], shade:['Recessed white and sill',0xcbd0cc,.66,.06],
  dark:['Sooted iron and black coating',0x15191b,.52,.12], soot:['Deep flue or sheltered cavity',0x0e161b,.88,.015],
  glass:['Weather-screen grey glass',0x34434a,.20,.22], glass2:['Grey-green shaded glazing',0x222c32,.28,.13],
  port:['Deadlight rim, rubbed steel',0x363b3a,.59,.24], brass:['Aged brass',0xa38753,.5,.44],
  deck:['Scrubbed weather deck',0xb8aa93,.88,0], deck2:['Alternate timber boards',0xb3a58f,.9,0], join:['Plank caulking',0x847a65,.86,.025],
  wood:['Oiled teak',0x70533b,.65,.03], buff:['White Star buff, approximate',0xc18a52,.54,.04],
  buffSeam:['Funnel bands',0xb78350,.57,.08], wire:['Galvanised standing rigging',0x75787a,.52,.23],
  boat:['Lifeboat exterior enamel',0xe9e7df,.64,.03], canvas:['Stowed canvas and boat covers',0xd3d0c5,.91,0],
  bronze:['Dulled manganese bronze',0x9b7951,.54,.47], green:['Starboard running lamp',0x436f61,.36,.1],
  signalRed:['Port running lamp',0x99443c,.38,.1], light:['Deck lamp',0xd3bf92,.42,.15]
};
export function createModel(){
  const root=new T.Group();root.name='RMS_Titanic_1912';root.scale.setScalar(.02);
  root.userData={subject:'Harland and Wolff 401, April 1912',geometryUnits:'metres before root scale',overallLength_m:L,mouldedBreadthReference_m:B,geometrySource:'original procedural study',lifeboats:{ordinary:14,cutters:2,collapsible:4},coordinateSystem:'keel y=0, bow at negative x'};
  const materials=Object.fromEntries(Object.entries(PAL).map(([id,[name,color,roughness,metalness]])=>[id,new T.MeshStandardMaterial({name,color,roughness,metalness,side:T.DoubleSide})]));
  let bucket=new Map(), part;
  function end(){
    if(!part)return;
    for(const [key,{p,i}] of bucket){
      if(!i.length)continue;
      // Clip collapsed tips before export; no unused zero-normal vertices.
      const used=new Int32Array(p.length/3).fill(-1),out=[],idx=[];
      for(const n of i){if(used[n]<0){used[n]=out.length/3;out.push(p[3*n],p[3*n+1],p[3*n+2]);}idx.push(used[n]);}
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(out,3));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
      const mesh=new T.Mesh(g,materials[key]);mesh.name=part.name+'_'+key;part.add(mesh);
    }
  }
  function begin(name){end();part=new T.Group();part.name=name;root.add(part);bucket=new Map();}
  function geom(m,pts,idx){
    // GLB stores float32; reject collapsed triangle tips in that exact precision.
    pts=pts.map(p=>p.map(Math.fround));
    let t=bucket.get(m);if(!t)bucket.set(m,t={p:[],i:[]});const o=t.p.length/3;
    for(const p of pts)t.p.push(p[0],p[1],p[2]);
    // Equal end stations at stem/keel become one triangle, not zero-area faces.
    for(let k=0;k<idx.length;k+=3){const a=pts[idx[k]], b=pts[idx[k+1]],c=pts[idx[k+2]];
      const n=cross(sub(b,a),sub(c,a));if(n[0]*n[0]+n[1]*n[1]+n[2]*n[2]<1e-13)continue;
      t.i.push(o+idx[k],o+idx[k+1],o+idx[k+2]);}
  }
  function quad(m,a,b,c,d){geom(m,[a,b,c,d],[0,1,2,0,2,3]);}
  function grid(m,rows,reverse=false){const count=rows[0].length,idx=[];for(let j=0;j<rows.length-1;j++)for(let i=0;i<count-1;i++){const a=j*count+i,b=a+1,c=b+count,d=a+count;idx.push(...(reverse?[a,d,c,a,c,b]:[a,b,c,a,c,d]));}geom(m,rows.flat(),idx);}
  function box(m,x,y,z,dx,dy,dz){
    const i=x-dx/2,j=x+dx/2,k=y-dy/2,l=y+dy/2,n=z-dz/2,o=z+dz/2;
    const a=[i,k,n],b=[j,k,n],c=[j,k,o],d=[i,k,o],e=[i,l,n],f=[j,l,n],g=[j,l,o],h=[i,l,o];
    quad(m,a,b,c,d);quad(m,e,h,g,f);quad(m,d,c,g,h);quad(m,a,e,f,b);quad(m,a,d,h,e);quad(m,b,f,g,c);
  }
  // Oriented tapered tube with smooth sides and separate end normals.
  function rod(m,a,b,r0,r1=r0,n=8,caps=true){
    const axis=unit(sub(b,a)),e=unit(cross(Math.abs(axis[1])<.84?[0,1,0]:[1,0,0],axis)),f=cross(axis,e);
    const rings=[a,b].map((v,j)=>Array.from({length:n},(_,i)=>add(v,add(mul(e,Math.cos(TAU*i/n)*(j?r1:r0)),mul(f,Math.sin(TAU*i/n)*(j?r1:r0))))));
    const idx=[];for(let i=0;i<n;i++){const k=(i+1)%n;idx.push(i,k,n+k,i,n+k,n+i);}
    geom(m,rings.flat(),idx);
    if(caps)for(let j=0;j<2;j++){let ids=[];for(let k=1;k<n-1;k++)ids.push(...(j?[0,k,k+1]:[0,k+1,k]));geom(m,rings[j],ids);}
  }
  const line=(m,points,r=.05,n=5)=>{for(let i=1;i<points.length;i++)rod(m,points[i-1],points[i],r,r,n,false);};
  const upright=(m,x,y,z,h,r1,r2=r1,n=10)=>rod(m,[x,y,z],[x,y+h,z],r1,r2,n);
  function disk(m,c,e,f,r,n=12,inner=0){
    const ring=(rad)=>Array.from({length:n},(_,i)=>add(c,add(mul(e,rad*Math.cos(TAU*i/n)),mul(f,rad*Math.sin(TAU*i/n)))));
    const out=ring(r),ids=[];if(!inner){for(let j=1;j<n-1;j++)ids.push(0,j,j+1);geom(m,out,ids);}
    else {for(let j=0;j<n;j++){let k=(j+1)%n;ids.push(j,k,n+k,j,n+k,n+j);}geom(m,out.concat(ring(inner)),ids);}
  }
  const stations=sequence(0,1,.00625).concat(breadth.map(b=>b[0])).sort((a,b)=>a-b).filter((n,i,a)=>i===0||n-a[i-1]>.0001);
  begin('Hull_RivetedShellAndSheer');
  for(const s of sides){
    for(const [mat,levels] of [['red',lv.filter(r=>r[0]<=WL).map(r=>r[0])],['black',[WL,13.5,16,19.73]]]){
      grid(mat,levels.map(v=>stations.map(u=>waterPoint(u,v,s))),s<0);
    }
    // Two quiet plate lap lines follow the sheer; the ochre sheer stripe is separate.
    for(const h of [14.2,17.5]){const band=[h,h+.045].map(v=>stations.map(u=>{const p=waterPoint(u,v,s);p[2]+=s*.015;return p}));grid('plate',band,s<0);}
    // Staggered hints of riveted strake butts on the black skin. Small enough
    // to read on inspection without turning the intact paint into a wireframe.
    const borders=[10.69,12.50,14.35,16.28,18.09,19.59];
    for(let j=0;j<borders.length-1;j++)for(let x=-116+(j%2)*3.62;x<120;x+=7.31){
      const pos=(px,h)=>[px,h+sheer(px)*clip((h-WL)/(19.73-WL),0,1),s*(wetWidth(px,h)+.02)];
      grid('seam',[[pos(x,borders[j]),pos(x+.023,borders[j])],[pos(x,borders[j+1]),pos(x+.023,borders[j+1])]],s<0);
    }
    const shadeBand=(m,x0,x1,base,offset,h,extra=0)=>grid(m,[offset,offset+h].map(d=>sequence(x0,x1,1.5).map(x=>[x,base(x)+d,s*(width(x)+extra)])),s<0);
    shadeBand('tape',-H,H,cY,-.14,.22,.035);
  }
  const keel=stations.map(u=>waterPoint(u,0,1));grid('red',[keel.map(p=>[p[0],0,-p[2]]),keel]); 
  // Cambered weather decks, with lengthwise timber tones. Avoid a photo texture
  // (which would give changing resolution, and different source/GLB results).
  function deck(x0,x1,Y,W,material='deck',n=26,depth=.22){
    const X=sequence(x0,x1,2.55);const at=(x,t,dy=0)=>[x,Y(x)+.105*(1-t*t)+dy,W(x)*t];
    // Staggered planks. Pale scrubbed wood instead of wide colored stripes.
    const boards=material==='deck'?Math.min(84,Math.max(22,Math.ceil(W((x0+x1)/2)*2/.29))):n;
    for(let j=0;j<boards;j++){const a=2*j/boards-1,b=2*(j+1)/boards-1;
      grid(material==='deck'&&((j*7+j*j)%19===3||j%13===5)?'deck2':material,[X.map(x=>at(x,a)),X.map(x=>at(x,b))],true);
      if(material==='deck'&&x1-x0<190&&j!==0){
        const seam=.010/Math.max(1,W((x0+x1)/2));
        grid('join',[X.map(x=>at(x,a,.004)),X.map(x=>at(x,a+seam,.004))],true);
      }
    }
    for(const s of sides)grid('shade',[X.map(x=>at(x,s,-depth)),X.map(x=>at(x,s))],s<0);
    for(const x of [x0,x1]){const w=W(x);if(w>.05)box('shade',x,Y(x)-depth/2,0,.05,depth,2*w);}
  }
  deck(-H,H,cY,width,'roof',6);
  deck(-96.37,-81.26,x=>cY(x)+.012,width,'deck');
  deck(87.23,102.48,x=>cY(x)+.012,width,'deck');
  // Side shells on the two raised ends enclose the recessed forward & after wells.
  function raisedEnd(x0,x1){
    const X=sequence(x0,x1,1.1);
    for(const s of sides){
      grid('white',[X.map(x=>[x,cY(x)+.045,s*width(x)]),X.map(x=>[x,bY(x),s*width(x)])],s<0);
      // White above the sheer stripe, not a second yellow line. The
      // 1912 Southampton photograph clearly shows the forecastle's scuttles.
      for(let x=x0+2.1;x<x1-1.;x+=2.76){if(width(x)<1.2)continue;const slope=(width(x+.08)-width(x-.08))/.16;
        const e=unit(mul([1,0,s*slope],s)),f=[0,1,0],n=unit(cross(e,f)),c=add([x,cY(x)+1.37,s*width(x)],mul(n,.035));
        disk('glass2',c,e,f,.206,11);
      }
    }
    deck(x0,x1,bY,width);let x=x0===-H?x1:x0;box('white',x,(cY(x)+bY(x))/2,0,.16,bY(x)-cY(x),2*width(x));
  }
  raisedEnd(-H,-96.4);raisedEnd(102.5,H);
  function hullPort(x,v,s,r=.21){
    const w=wetWidth(x,v),d=.12,j=(wetWidth(x+d,v)-wetWidth(x-d,v))/(2*d);
    const e=mul(unit([1,0,s*j]),s),up=[0,1,0],nn=unit(cross(e,up));const p=[x,v+sheer(x)*clip((v-WL)/(19.73-WL),0,1),s*w],center=add(p,mul(nn,.04));
    disk('port',center,e,up,r*1.09,16,r*.86);disk('soot',add(center,mul(nn,.006)),e,up,r*.87,16);
  }
  for(const s of sides)for(const [h,x0,x1,pitch,r] of [[17.95,-114,116,2.08,.24],[15.17,-103,116,2.31,.214],[12.24,-102,111,2.87,.182]]){
    let n=0;for(let x=x0;x<x1;x+=pitch,n++){if((n%23===11||n%23===12)||(h<13&&((x>-56&&x<-43)||(x>36&&x<43))))continue;hullPort(x,h,s,r);}
  }
  for(const side of sides)for(const [x,h,doorW,doorH] of [[-77.5,17.0,1.8,1.85],[-70.6,17.0,1.45,1.82],[58.2,17.0,1.55,1.86],[-53,14.34,1.6,1.85],[73,14.3,1.55,1.81],[-100,17.2,1.9,1.82]]){
    const z0=wetWidth(x,h),slope=(wetWidth(x+.1,h)-wetWidth(x-.1,h))/.2;
    const pt=(u,v,extra=.046)=>[x+u,h+sheer(x)*clip((h-WL)/(19.73-WL),0,1)+v,side*(z0+slope*u+extra)];
    const w=doorW/2,d=doorH/2;quad('plate',pt(-w,-d),pt(w,-d),pt(w,d),pt(-w,d));
    quad('black',pt(-w+.075,-d+.075,.052),pt(w-.075,-d+.075,.052),pt(w-.075,d-.075,.052),pt(-w+.075,d-.075,.052));
    line('port',[pt(.2,-.04,.083),pt(.45,-.04,.083)],.027,6);
  }
  // Paired bilge keels, visible when inspected from underneath.
  for(const s of sides){const X=sequence(-74,65,3.6);grid('red',[X.map(x=>[x,2.6,s*(wetWidth(x,2.6)-.03)]),X.map(x=>[x,2.17,s*(wetWidth(x,2.6)+.74*Math.min(1,(x+75)/9,(66-x)/9))])],s>0);}
  begin('Midship_CabinsPromenadesAndNavigationBridge');
  // C and B blocks follow hull breadth; open A promenade has an inset deckhouse.
  const bandW=x=>Math.max(0,width(x)-.07);
  function house(x0,x1,Y,Z,half,mat='white'){
    const X=sequence(x0,x1,2.75);
    for(const s of sides)grid(mat,[X.map(x=>[x,Y(x),s*half(x)]),X.map(x=>[x,Z(x),s*half(x)])],s<0);
    for(const x of [x0,x1]){const w=half(x);quad(mat,[x,Y(x),-w],[x,Y(x),w],[x,Z(x),w],[x,Z(x),-w]);}
  }
  const W0=x=>Math.min(bandW(x),14.05);
  house(-81.25,87.2,cY,bY,W0);deck(-81.25,87.2,bY,W0,'deck',24);
  const Bhalf=x=>Math.min(13.78,W0(x)-.16);house(-77.0,74.8,bY,aY,Bhalf);
  const AW=x=>Math.min(13.92,W0(x)-.10);
  deck(-77.2,75.35,aY,AW);
  const inner=x=>x< -39?9.4:x< -31?9.4+(x+39)*.05:x>49?8.35:9.8;
  house(-74.0,73.6,aY,boatY,inner,'shelter');
  const topW=x=>Math.min(13.84,AW(x)-.02)-4.2*clip((x-65.4)/5.45,0,1);
  deck(-77.0,75.4,boatY,topW);
  // Surface panels reference the local tangent, not the global Z plane.
  function pane(mat,x,y,s,W,w,h,offset=.025){
    const x1=x-w/2,x2=x+w/2, p=(x0,y0)=>[x0,y0,s*(W(x0)+offset)];
    const rows=[[p(x1,y-h/2),p(x2,y-h/2)],[p(x1,y+h/2),p(x2,y+h/2)]];grid(mat,rows,s<0);
  }
  for(const s of sides){
    for(const [x0,x1,pitch,Z,W,level] of [[-79.3,83,2.0,cY,W0,0],[-75.5,72.7,2.43,bY,Bhalf,1],[-71.5,72,2.62,aY,inner,2]]){
      let n=0;for(let x=x0;x<=x1;x+=pitch,n++){if(n%20===12||n%20===13)continue;
        const wide=level===1&&(x<-32||x>20&&x<48);
        const w=level===0?.66:wide?1.15:.92,h=level===0?.72:1.14,y=Z(x)+1.47;
        pane('shade',x,y,s,W,w+.15,h+.15);
        pane(n%5===2?'glass':'glass2',x,y,s,W,w,h,.043);
        if(wide)pane('white',x,y,s,W,.055,h,.057);
      }
    }
    // Glazed forward 192-foot A-deck screen. Geometry at the edge is
    // open aft: the viewer can look past the real columns to the inner wall.
    const x0=-75.5,x1=x0+58.52,X=sequence(x0,x1,1.35);
    const outside=x=>AW(x)-.06;
    for(const [a,b] of [[.0,1.00],[2.23,2.84]])grid('white',[X.map(x=>[x,aY(x)+a,s*outside(x)]),X.map(x=>[x,aY(x)+b,s*outside(x)])],s<0);
    for(let i=0;i<X.length-1;i++){
      const x=(X[i]+X[i+1])*.5,w=X[i+1]-X[i];const fw=x<-43?.34:.255;
      pane(i%7<3?'glass':'glass2',x,aY(x)+1.62,s,outside,w-fw,1.17,.014);
      pane('white',X[i],aY(X[i])+1.63,s,outside,fw,1.24,.026);
      pane('shade',x,aY(x)+.999,s,outside,w-.050,.065,.040);
      if(x<-46&&i%2===0)pane('white',x,aY(x)+1.61,s,outside,.055,1.14,.034);
    }
    // Slender columns, low white bulwark and three horizontal rails in the open portion.
    const open=sequence(x1,66.25,2.02);
    for(const x of open)box('white',x,(aY(x)+boatY(x))/2,s*(AW(x)-.16),.165,boatY(x)-aY(x),.24);
    grid('white',[open.map(x=>[x,aY(x),s*AW(x)]),open.map(x=>[x,aY(x)+.49,s*AW(x)])],s<0);
    for(const h of [.76,1.05])line(h>1?'wood':'white',open.map(x=>[x,aY(x)+h,s*AW(x)]),h>1?.065:.035);
  }
  // Deckhouse front with wheelhouse windows, projecting bridge wings and
  // open wing cabs. Black apron under hood, individual mullions above sill.
  const by=boatY(-75.7),front=-76.4,wide=10.45;
  // Navigational shelter sweeps around the ends; distinct front-pane frames,
  // open wings and enclosed officers' deckhouse behind instead of a monolithic slab.
  function bridgeX(z){const q=Math.abs(z)/wide;return front+1.70*Math.pow(q,4);}
  const zrow=sequence(-wide,wide,.6);const sideRear=-69.35;
  const ring=(y,edge=0)=>zrow.map(z=>[bridgeX(z)-edge,y,z*(1+edge*.04)]);
  for(const [h0,h1,mat] of [[0,1.06,'white'],[1.06,2.38,'shade'],[2.38,2.72,'white']]){
    grid(mat,[ring(by+h0),ring(by+h1)],false);
  }
  const glassZ=sequence(-10.05,10.05,1.38);
  for(let j=0;j<glassZ.length-1;j++){
    const a=glassZ[j]+.08,b=glassZ[j+1]-.08,g=(z,h,e)=>[bridgeX(z)-e,by+h,z];
    quad('sill',g(a,1.15,.033),g(b,1.15,.033),g(b,2.29,.033),g(a,2.29,.033));
    quad(j%4===1?'glass':'glass2',g(a+.053,1.205,.042),g(b-.053,1.205,.042),g(b-.053,2.24,.042),g(a+.053,2.24,.042));
    if(j>0)quad('white',g(a-.115,1.06,.048),g(a+.03,1.06,.048),g(a+.03,2.39,.048),g(a-.115,2.39,.048));
  }
  grid('white',[ring(by,.19),zrow.map(z=>[sideRear,by,z*1.014])]);
  const roof=ring(by+2.73,.29),rear=zrow.map(z=>[sideRear+.22,by+2.73,z*1.016]);grid('roof',[roof,rear],true);
  line('white',roof.map(p=>[p[0],p[1]-.04,p[2]]),.105,7);
  for(const ss of sides){
    const zs=ss*wide,xx=bridgeX(zs);
    quad('white',[xx,by,zs],[sideRear,by,zs],[sideRear,by+2.67,zs],[xx,by+2.67,zs]);
    for(let x=xx+.7;x<sideRear-.54;x+=1.22)box('glass2',x,by+1.79,zs+ss*.024,1.03,1.02,.045);
    const zz=ss*12.24;
    box('white',-73.75,by+.14,zz,4.3,.29,4.22);
    const r=[[xx-.34,by+.18,zs],[xx-.24,by+.18,ss*13.8],[-74.5,by+.18,ss*14.47],[-71.40,by+.18,ss*14.47]];
    for(let i=1;i<r.length;i++){
      const a=r[i-1],b=r[i];
      quad('white',a,b,add(b,[0,.92,0]),add(a,[0,.92,0]));
      line('wood',[add(a,[0,.95,0]),add(b,[0,.95,0])],.065,6);
    }
    box(ss<0?'green':'signalRed',-74.2,by+1.29,ss*14.48,.30,.24,.14);
    // Angular glazed returns on the bridge deck ends, as on the 1912 photos.
    const by2=bY(-77.0);
    quad('glass2',[-77.04,by2+1.34,ss*8.4],[-77.04,by2+1.34,ss*12.35],[-77.04,by2+2.32,ss*12.35],[-77.04,by2+2.32,ss*8.4]);
    for(let z=8.4;z<12.4;z+=.83)box('white',-77.10,by2+1.82,ss*z,.062,1.06,.11);
    const ay=aY(-74);
    quad('glass2',[-74.19,ay+1.21,ss*7.9],[-74.19,ay+1.21,ss*12.22],[-74.19,ay+2.4,ss*12.22],[-74.19,ay+2.4,ss*7.9]);
    for(let z=8.1;z<12.2;z+=.9)box('white',-74.22,ay+1.8,ss*z,.062,1.25,.12);
  }
  for(const [xx,yy,w] of [[-81.36,cY(-81.25),9.65],[-77.12,bY(-77.0),7.0],[-74.11,aY(-74),6.4]]){
    for(const z of sequence(-w,w,2.42))box('glass2',xx,yy+1.55,z,.062,.94,1.06);
    box('wood',xx-.016,yy+1.05,0,.076,2.05,.78);
  }

  begin('WeatherDecks_FittingsAndFurniture');
  // Enclosed deckhouses on the boat deck, with individually glazed windows,
  // inset doors, a restrained roof overhang and raised coamings.
  function topHouse(x0,x1,z,w,h,typ='roof'){
    const x=(x0+x1)*.5,y=boatY(x),d=x1-x0;
    box('white',x,y+h/2,z,d,h,w);box('shade',x,y+.18,z,d+.05,.36,w+.06);
    box('white',x,y+h+.065,z,d+.37,.16,w+.31);box(typ,x,y+h+.158,z,d+.19,.05,w+.15);
    for(const s of sides){for(let px=x0+1.55,idx=0;px<x1-1.1;px+=2.22,idx++){
      const zz=z+s*(w*.5+.02);
      if(idx%10===8){box('wood',px,y+1.04,zz,.78,2,.07);box('glass2',px,y+1.52,zz+s*.045,.54,.62,.026);}
      else box('glass2',px,y+1.62,zz,.76,.90,.06);
    }}
    return y+h+.18;
  }
  const officersRoof=topHouse(-69.6,-44.4,0,12,2.67);
  topHouse(-43.9,-33.7,-.6,10.5,2.85);topHouse(-32.6,-15.4,0,9.2,1.86);
  topHouse(-11.5,13.4,0,7.75,2.05);topHouse(17.2,30.5,0,8.35,2.49);
  topHouse(32.0,52.5,0,8.05,2.10);topHouse(53.2,67.8,0,7.88,2.67);
  // Two protected staircase skylights. The glass dome below the forward
  // weather cover is intentionally not exposed on deck.
  function skylight(x,y,z,dx,dz){
    box('shade',x,y+.12,z,dx+.36,.32,dz+.36);
    const x0=x-dx/2,x1=x+dx/2,z0=z-dz/2,z1=z+dz/2;
    quad('glass', [x0,y+.29,z0],[x0,y+1.0,z],[x1,y+1.0,z],[x1,y+.29,z0]);
    quad('glass2',[x0,y+1.0,z],[x0,y+.29,z1],[x1,y+.29,z1],[x1,y+1.0,z]);
    for(const xx of sequence(x0,x1,1.0))line('white',[[xx,y+.31,z0],[xx,y+1.04,z],[xx,y+.31,z1]],.073,5);
    line('white',[[x0,y+1.03,z],[x1,y+1.03,z]],.1);
    for(const s of sides)line('white',[[x0,y+.62,z+s*dz*.25],[x1,y+.62,z+s*dz*.25]],.055);
  }
  skylight(-39.1,boatY(-39.1)+3.08,-.7,6.6,4.6);skylight(23.9,boatY(23.9)+2.70,0,5.1,4.6);
  for(const x of [-28.4,-7.7,20.3,39.5,57.8])for(const z of [-2.35,2.35]){
    const y=boatY(x)+3.08;box('shade',x,y,z,2.55,.30,1.64);for(let k=-.9;k<1.2;k+=.4)box('dark',x+k,y+.18,z,.16,.05,1.30);
  }
  function railPath(points,heavy=false){
    const lift=(p,h)=>[p[0],p[1]+h,p[2]];for(let j=0;j<points.length;j++){const p=points[j];rod('white',p,lift(p,.99),heavy?.060:.044,heavy?.055:.04,6);}
    for(const [h,m,r] of [[.37,'white',.032],[.65,'white',.035],[.98,heavy?'wood':'white',heavy?.078:.050]])line(m,points.map(p=>lift(p,h)),r,5);
  }
  for(const s of sides){
    for(const [x0,x1,Y,W] of [[-133.9,-96.5,bY,width],[-95.8,-81.7,cY,width],[75.7,87.2,bY,W0],[87.8,102.0,cY,width],[102.7,134.18,bY,width],[-71.6,75.0,boatY,topW]]){
      railPath(sequence(x0,x1,2.15).map(x=>[x,Y(x)+.05,s*(W(x)-.13)]),true);
    }
    for(const x of [-95.8,102.8]){const w=width(x);railPath(sequence(0,w-1.27,2.25).map(z=>[x,bY(x)+.09,s*z]));}
  }
  // A small raised standard-compass platform above the midships deckhouse.
  const cy=boatY(0)+2.27;for(const x of [-1.8,1.8])for(const z of [-1.6,1.6])rod('white',[x,cy,z],[x,cy+2.12,z],.11,.11,7);
  box('wood',0,cy+2.16,0,4.38,.18,3.9);upright('brass',0,cy+2.27,0,1.0,.31,.24);upright('brass',0,cy+3.26,0,.28,.35,.25);
  for(const s of sides)railPath([[-2.05,cy+2.29,s*1.86],[0,cy+2.29,s*1.86],[2.05,cy+2.29,s*1.86]]);
  function bench(x,y,z,s=1){
    for(const a of [-.77,.77]){box('dark',x+a,y+.36,z,.13,.65,.4);box('dark',x+a,y+.69,z+s*.24,.13,.99,.12);}
    for(const off of [-.18,0,.18])box('wood',x,y+.69,z+off,2.1,.09,.13);
    for(const h of [.92,1.14])box('wood',x,y+h,z+s*.25,2.1,.13,.09);
  }
  for(const s of sides)for(const x of [-19,-12,-5,2,9,17,24])bench(x,boatY(x)+.11,s*8.8,s);
  function stairs(x,y,z,slope,dx,dy,n=10){
    for(let i=0;i<n;i++){const t=(i+.5)/n;box('deck2',x+dx*t,y+dy*t,z,Math.abs(dx)/n+.035,.13,1.38);}
    for(const side of sides){
      line('white',[[x,y-.12,z+side*.66],[x+dx,y+dy-.12,z+side*.66]],.09);
      line('white',[[x,y+.84,z+side*.65],[x+dx,y+dy+.84,z+side*.65]],.055);
      for(const t of [0,.5,1])upright('white',x+dx*t,y+dy*t,z+side*.65,.88,.041,.041,5);
    }
  }
  for(const s of sides){stairs(-91.7,cY(-92)+.11,s*6.9,1,-4.95,bY(-96.4)-cY(-92));stairs(98,cY(98)+.10,s*6.7,1,4.65,bY(102.5)-cY(98));stairs(80.8,bY(81)+.1,s*7.2,1,-5.9,aY(75)-bY(81));}
  // Raised cargo hatches, with battened canvas, and paired electric crane
  // pedestals; these sit below the ship's long promenade, not on its roof.
  function cargoHatch(x,y,w,d){box('dark',x,y+.28,0,w,.56,d);box('canvas',x,y+.59,0,w+.1,.17,d+.1);
    for(let a=-w*.43;a<w*.49;a+=1.25)box('wood',x+a,y+.69,0,.13,.066,d+.03);}
  for(const [x,w,d,Y] of [[-104.9,5.7,4.3,bY],[-89.0,5.2,4.8,cY],[-82.8,1.6,3.3,cY],[91.3,4.6,3.7,cY],[98.4,4,3.6,cY],[111.1,3.9,3.6,bY]])cargoHatch(x,Y(x)+.16,w,d);
  function winch(x,y,z,scale=1){
    const k=scale;box('dark',x,y+.14*k,z,2.48*k,.28*k,1.49*k);
    for(const zz of [-.51,.51])box('plate',x,y+.55*k,z+zz*k,.78*k,.89*k,.16*k);
    rod('dark',[x,y+.83*k,z-1.02*k],[x,y+.83*k,z+1.02*k],.45*k,.45*k,10);
    for(const ss of [-1,1])rod('brass',[x,y+.83*k,z+ss*.74*k],[x,y+.83*k,z+ss*.82*k],.51*k,.51*k,10);
  }
  function bollard(x,y,z){box('plate',x,y+.08,z,1.73,.16,.73);for(const dx of [-.47,.47]){upright('dark',x+dx,y+.12,z,.64,.235,.235,10);upright('plate',x+dx,y+.75,z,.09,.29,.29);}}
  for(const s of sides){for(const x of [-120,-110,-101]){if(width(x)>1.8)bollard(x,bY(x)+.11,s*(width(x)-1.15));}
    for(const x of [106.5,115.7,126.3])bollard(x,bY(x)+.1,s*(width(x)-1.45));winch(-113,bY(-113)+.15,s*2.5,1.2);winch(119.3,bY(119.3)+.15,s*2.38,1.0);}
  function crane(x,y,z,dir){
    upright('shade',x,y,z,1.2,.8,.78,12);box('white',x,y+2.06,z,1.6,1.75,1.4);
    const p=[x,y+3.4,z],q=[x+dir*6.63,y+4.84,z-Math.sign(z)*1.6];line('white',[p,q],.16,7);
    const top=[x-dir*.22,y+4.61,z];line('white',[[x,y+2.4,z],top],.13);
    line('wire',[top,q],.048);line('wire',[q,[q[0],y+3.55,q[2]]],.035);
    box('glass2',x+dir*.812,y+2.40,z,.055,.57,.90);
  }
  for(const s of sides){crane(-83.3,cY(-83.3)+.1,s*7.65,-1);crane(90.1,cY(90.1)+.1,s*7.45,1);crane(104.3,bY(104.3)+.1,s*6.65,-1);crane(72.4,aY(72.4)+.1,s*11.42,1);}
  function deckLight(x,y,z,dir){upright('shade',x,y,z,1.27,.046,.041,7);rod('white',[x,y+1.22,z],[x+.28*dir,y+1.22,z],.039,.039,7);box('light',x+.30*dir,y+1.15,z,.18,.17,.19);}
  for(const ss of sides)for(let x=-61;x<66;x+=9.7)deckLight(x,boatY(x)+.10,ss*10.06,ss);
  for(const ss of sides){
    for(const x of [-63,-51,-28,-12,13,27,40,53,66]){const y=boatY(x);box('white',x,y+.27,ss*7.95,1.18,.52,.71);box('dark',x,y+.55,ss*7.95,1.08,.08,.57);}
    // Small boat-deck bulkhead posts and doors, with proper rails near edges.
    for(let x=-70;x<=66;x+=6.72){const y=boatY(x);box('shade',x,y+.1,ss*10.7,.66,.20,.58);line('white',[[x,y+.2,ss*10.7],[x,y+.64,ss*10.7]],.055,7);}
  }
  for(const x of [-117,-109]){const y=bY(x);upright('anchor',x,y+.1,0,.78,.30,.36,12);upright('plate',x,y+.87,0,.11,.39,.37,12);}
  // Light docking bridge across the poop, with a pair of telegraph pedestals.
  const dock=bY(106.0);for(const z of [-8,-3.8,3.8,8])rod('white',[106.5,dock+.05,z],[106.5,dock+2.14,z],.13,.105);
  box('white',106.5,dock+2.26,0,2.26,.25,17.7);box('deck',106.5,dock+2.42,0,2.23,.08,17.64);
  for(const px of [105.49,107.51])railPath(sequence(-8.75,8.75,1.75).map(z=>[px,dock+2.46,z]),true);
  for(const z of [-6.9,6.9]){upright('brass',106.5,dock+2.47,z,.93,.16,.12,9);upright('brass',106.5,dock+3.39,z,.18,.26,.23);}
  // Oval, aft-raked funnels are true lofted shells with a dark inner wall,
  // open lip, internal plate and thin exterior steam escape pipes.
  begin('Four_Elliptical_Raked_Funnels');
  const funnels=[-60.9,-25.4,10.1,45.6];
  const ovalR=(cx,base,y,rx,rz)=>Array.from({length:33},(_,i)=>[cx+(y-base)/6+rx*Math.cos(TAU*i/32),y,rz*Math.sin(TAU*i/32)]);
  for(let j=0;j<4;j++){
    const cx=funnels[j],base=boatY(cx)+(j===0?2.76:2.09),top=51.65,rx=3.77,rz=2.92;
    const shell=(m,y1,y2,a,b,c=a,d=b,rev=false)=>grid(m,[ovalR(cx,base,y1,a,b),ovalR(cx,base,y2,c,d)],!rev);
    shell('white',base-.68,base+.06,rx+.48,rz+.46);
    shell('buff',base+.04,top-5.49,rx,rz);shell('coal',top-5.49,top-5.29,rx,rz);shell('dark',top-5.29,top,rx,rz);
    shell('plate',top-.22,top+.005,rx+.07,rz+.07);shell('dark',top+.005,top+.005,rx+.07,rz+.07,rx-.32,rz-.31);
    shell('soot',top-3.15,top+.005,rx-.32,rz-.31,rx-.32,rz-.31,true);
    let inside=ovalR(cx,base,top-3.10,rx-.32,rz-.31);geom('soot',inside.slice(0,-1),Array.from({length:30},(_,k)=>[0,k+2,k+1]).flat());
    for(let y=base+2.46;y<top-5.75;y+=2.48)shell('buffSeam',y,y+.042,rx+.012,rz+.012);
    for(const z of [-.82,.82]){const xx=cx+(top-base)/6;line('dark',[[xx-rx*.74,top-1.13,z],[xx+rx*.72,top-1.13,z]],.102,6);}
    for(const d of [-1,1]){const y2=top+(j===3?-.55:.25);rod('buffSeam',[cx+d*(rx+.15),base+.08,0],[cx+(y2-base)/6+d*(rx+.15),y2,0],.125,.119,9);}
    if(j<3){const yy=top-7.6;const q=[cx+(yy-base)/6-rx-.27,yy,0];for(const z of [-.39,0,.39])upright('brass',q[0],q[1],z,.67,.12,.17);}
    for(const s of sides)for(const d of [-1,1]){
      const up=top-6.2;const r=[cx+(up-base)/6+d*rx*.62,up,s*rz*.80],foot=[cx+d*8.3,boatY(cx+d*8.3)+.15,s*8.18];
      line('wire',[r,foot],.009,6);
    }
  }
  begin('Twenty_Boats_and_Welin_Davits');
  // 14 clinker lifeboats, 2 smaller emergency cutters and four flat-folded
  // boats. Nos. 1 & 2 are swung farther out; A/B and C/D have separate stowage.
  function lifeboat(x,y,z,len,w,style,covered=false){
    const collapsed=style==='collapsible',half=w/2;
    const profile=t=>Math.pow(Math.max(0,1-Math.pow(Math.abs(t),2.65)),.68);
    const tvalues=sequence(-1,1,.125), sheerB=t=>.21*Math.pow(Math.abs(t),2.5);
    for(const side of sides){
      const mk=(height,breadth)=>tvalues.map(t=>[x+t*len/2,y+height+sheerB(t),z+side*half*breadth*profile(t)]);
      if(collapsed){grid('canvas',[mk(.06,.78),mk(.34,1)],side<0);grid('wood',[mk(.32,1),mk(.43,1)],side<0);}
      else{
        grid('boat',[mk(.02,.07),mk(.22,.51),mk(.65,.88),mk(1.15,1)],side<0);
        grid('wood',[mk(1.13,1.00),mk(1.19,1.009)],side<0);grid('canvas',[mk(.5,.55),mk(1.12,.94)],side>0);
      }
    }
    for(const t of (collapsed?[-.56,-.22,.22,.56]:[-.66,-.43,-.19,.05,.29,.53,.72])){
      const depth=half*profile(t)*1.78;box('wood',x+t*len/2,y+(collapsed?.42:.85),z,.22,.11,Math.max(.2,depth));
    }
    if(covered||collapsed){for(const s of sides){grid('canvas',[tvalues.map(t=>[x+t*len/2,y+(collapsed?.43:1.17)+sheerB(t),z+s*half*profile(t)*.97]),tvalues.map(t=>[x+t*len/2,y+(collapsed?.48:1.38)+sheerB(t),z])],s<0);}
      for(const t of [-.64,-.24,.24,.64])line('join',[[x+t*len/2,y+(collapsed?.45:1.19)+sheerB(t),z-half*profile(t)*.96],[x+t*len/2,y+(collapsed?.50:1.4)+sheerB(t),z],[x+t*len/2,y+(collapsed?.45:1.19)+sheerB(t),z+half*profile(t)*.96]],.034,5);
    }else {for(const t of [-.70,0,.68]){const d=half*profile(t);box('deck2',x+t*len/2,y+.48,z,.57,.10,1.1*d);}}
  }
  for(const s of sides){
    const configs=[[-68.2,7.62,'cutter'],[-57.7,9.14,'ordinary'],[-46.5,9.14,'ordinary'],[-35.3,9.14,'ordinary'],[27.4,9.14,'ordinary'],[38.7,9.14,'ordinary'],[50.0,9.14,'ordinary'],[61.3,9.14,'ordinary']];
    for(const [n,[x,len,style]] of configs.entries()){
      const y=boatY(x),out=style==='cutter'?13.74:11.95,z=s*out,w=style==='cutter'?2.26:2.74;
      lifeboat(x,y+.82,z,len,w,style,style==='ordinary');
      for(const end of [-1,1]){
        const px=x+end*len*.375,iz=s*(out-1.38),oz=s*out;
        upright('shade',px,y+.04,iz,1.48,.21,.16);
        const path=[[px,y+1.20,iz],[px+end*.04,y+1.98,iz+s*.10],[px+end*.15,y+2.52,iz+s*.37],[px+end*.22,y+2.78,oz-s*.37],[px+end*.16,y+2.79,oz],[px+end*.06,y+2.57,oz+.03*s]];
        line('white',path,.082,7);rod('wire',path.at(-1),[px,y+1.83,oz],.009,.009,5);
        box('wood',px,y+.35,oz,.37,.53,1.48);
      }
    }
    lifeboat(-59.9,officersRoof+.1,s*3.89,8.36,2.44,'collapsible');
    lifeboat(-68.2,boatY(-68.2)+.20,s*10.60,8.36,2.44,'collapsible');
  }


  begin('Deck_Ventilation_and_Gear');
  function cowl(x,y,z,sz,dir){
    // Segmented bent bell vent; outer ivory shell and a shaded actual mouth.
    const steps=[[0,0,.36],[0,.78,.36],[.025,1.10,.38],[.13,1.38,.44],[.35,1.57,.55],[.59,1.64,.63],[.74,1.65,.65]];
    const ring=([dx,h,r],k)=>{const tilt=clip((k-1)/(steps.length-2),0,1)*Math.PI/2;
      return Array.from({length:13},(_,j)=>{const p=TAU*j/12,si=Math.sin(p),co=Math.cos(p);return [x+dir*sz*(dx+r*co*Math.cos(tilt)),y+sz*(h-r*co*Math.sin(tilt)),z+sz*r*si];});};
    grid('white',steps.map(ring),dir>0);
    const end=steps.at(-1);const pt=[x+dir*sz*(end[0]-.012),y+sz*end[1],z];disk('soot',pt,[0,1,0],[0,0,dir],sz*.629,12);
    upright('shade',x,y,z,sz*.13,sz*.47,sz*.45,10);
  }
  for(const s of sides)for(const [x,zd,f,dir] of [[-54.2,7.25,1.21,1],[-34.6,7.23,1.26,-1],[-26.4,6.28,1.08,1],[-17.3,5.88,1.37,-1],[-4,5.6,1.17,1],[8.9,6.27,1.27,-1],[20.8,6.09,1.20,1],[34.4,6.32,1.24,-1],[45.5,6.30,1.10,1],[65.7,6.24,1.10,-1],[70.0,4.1,1.04,1]])cowl(x,boatY(x)+.12,s*zd,f,dir);
  for(const s of sides)for(const x of [-102,112])cowl(x,bY(x)+.12,s*3.35,.92,x<0?1:-1);
  for(const s of sides){
    // Shell hawse aperture and the distinctive dark bow anchor seated against the shell.
    const xx=-125.0,level=17.38,J=(wetWidth(xx+.08,level)-wetWidth(xx-.08,level))/.16;
    const e=unit(mul([1,0,s*J],s)),f=[0,1,0],nn=unit(cross(e,f)),p=[xx,level+sheer(xx)*.76,s*(wetWidth(xx,level)+.13)];
    disk('anchor',p,e,f,.95,24);disk('soot',add(p,mul(nn,.025)),e,f,.76,24);
    const anchorBase=add(add(p,mul(nn,.18)),[-.57,-2.01,0]);
    rod('anchor',add(p,mul(nn,.16)),anchorBase,.23,.18,12);
    for(const dx of [-1,1]){
      const a=add(anchorBase,mul(e,dx*.34)),b=add(add(anchorBase,mul(e,dx*1.15)),[0,.36,0]);
      line('anchor',[anchorBase,a,b],.22,10);
      const tip=add(add(anchorBase,mul(e,dx*1.31)),[0,.91,0]);
      geom('plate',[b,add(b,mul(e,dx*.38)),tip,add(b,mul(nn,.30))],[0,1,2,0,2,3,1,3,2]);
    }
    line('plate',[[-114.9,bY(-114.9)+.24,s*2.55],[-119,bY(-119)+.28,s*2.12],[-123.5,bY(-123.5)+.26,s*1.2]],.10,8);
  }
  const centreAnchorX=-120;box('plate',centreAnchorX,bY(centreAnchorX)+.14,0,4.8,.16,1.35);
  line('dark',[[centreAnchorX-1.9,bY(centreAnchorX)+.34,0],[centreAnchorX+1.8,bY(centreAnchorX)+.33,0]],.18);
  for(const d of sides)line('dark',[[centreAnchorX+1.5,bY(centreAnchorX)+.35,0],[centreAnchorX+1.78,bY(centreAnchorX)+.38,d*.7],[centreAnchorX+1.03,bY(centreAnchorX)+.40,d*1.04]],.14);
  begin('Masts_Marconi_Aerial_and_StandingRigging');
  const mastDefs=[[-98.3,bY(-98.3),72.7],[82.1,bY(82.1),72.7]],mastTops=[];
  for(let i=0;i<2;i++){
    const [x,y,top]=mastDefs[i],aft=(h)=>x+(h-y)/6.4;
    const start=[x,y,0],q1=[aft(y+16),y+16,0],q2=[aft(top-8),top-8,0],q3=[aft(top),top,0];
    rod('buffSeam',start,q1,.52,.37,16);rod('buffSeam',q1,q2,.37,.19,14);rod('buffSeam',q2,q3,.19,.075,12);
    const footY=bY(x);upright('shade',x,footY+.04,0,.35,.9,.73);
    for(const h of [y+8,y+14,top-15])upright('dark',aft(h),h,0,.14,h>50?.326:.54);
    for(const ss of sides){
      const high=[aft(top-9.9),top-9.9,ss*.16],mid=[aft(y+20),y+20,ss*.29];
      const j=i?90:-87;line('wire',[high,[j,cY(j)+.29,ss*(width(j)-.55)]],.012,6);
      line('wire',[mid,[j+ss*.85,cY(j)+.25,ss*(width(j)-.63)]],.012,6);
      line('wire',[[aft(top-17),top-17,ss*.14],[i?100:-112,i?cY(100)+.18:bY(-112)+.24,ss*(i?6:4.1)]],.009,5);
    }
    const cap=[aft(top),top,0],susp=[aft(top-2),top-2,0],boomx=aft(top-4.4),yy=top-4.4;
    const endpoint=boomx+(i?-1:1)*10.2, aerialY=yy-.61;
    rod('wire',[endpoint,aerialY,-2.21],[endpoint,aerialY,2.21],.027,.027,7);
    for(const s of sides)line('wire',[susp,[endpoint,aerialY,s*2.14]],.008,5);
    // Short cargo derricks and very slender hoist/standing lines below.
    if(i===0)for(const s of sides){const a=[x+.63,y+4.5,0],b=[x+10.0,y+1.0,s*4.2];rod('white',a,b,.15,.11,9);line('wire',[[aft(y+14),y+14,0],b],.008,5);}
    if(i===1)for(const s of sides){const a=[x+.3,y+5.9,0],b=[x+8,y+.8,s*5.1];rod('white',a,b,.13,.10,8);line('wire',[[aft(y+15),y+15,0],b],.008,5);}
    mastTops.push([endpoint,aerialY]);line('wire',[[aft(top-16.4),top-16.4,0],i?[129,bY(129)+.4,0]:[-132.6,bY(-132.6)+.5,0]],.012,6);
    if(!i){
      const h=39.5,mx=aft(h)-.59;upright('white',mx,h,0,.43,.60,.94,24);upright('white',mx,h+.4,0,1.13,.92,.97,24);upright('white',mx,h+1.51,0,.10,1.01,1.0,24);
      // A crow's nest was on the foremast only.
      for(const h0 of [h+1.47,h+1.69])rod('dark',[mx-.53,h0,-.04],[mx-.53,h0,.04],.09,.09,5);
    }
  }
  for(const z of [-2.13,-.71,.71,2.13]){
    const pts=sequence(0,1,.1).map(t=>[mix(mastTops[0][0],mastTops[1][0],t),mix(mastTops[0][1],mastTops[1][1],t)-1.65*4*t*(1-t),z]);line('wire',pts,.0034,6);
  }
  for(const z of [-.71,.71])line('wire',[[-46.0,mastTops[0][1]-1.15,z],[-47.2,boatY(-47.2)+3.27,z]],.0058,5);
  // Small red house pennant, with a white star made of original vector faces.
  // Its pose, like the set of the running rigging, is illustrative.
  const pos=[mastDefs[1][0]+(72.40-mastDefs[1][1])/6.4+.035,72.40,0];
  function flagPoint(u,v,back=0){return [pos[0]+u*2.55,pos[1]-v*1.02+.095*Math.sin(u*3.4),.18*Math.sin(u*4.9)+back];}
  const flag=[flagPoint(0,0),flagPoint(.42,.02),flagPoint(1,0),flagPoint(.75,.5),flagPoint(1,1),flagPoint(.42,.98),flagPoint(0,1)];
  geom('signalRed',flag,[0,1,5,0,5,6,1,2,3,1,3,5,5,3,4]);
  for(const v of [-.010,.010]){const ctr=flagPoint(.32,.49,v),pts=[ctr];for(let k=0;k<10;k++){const a=-Math.PI/2+k*Math.PI/5,r=k%2?.11:.25;pts.push(flagPoint(.32+r*.43*Math.cos(a),.49+r*Math.sin(a),v));}geom('white',pts,Array.from({length:10},(_,k)=>[0,k+1,(k+1)%10+1]).flat());}
  begin('Stern_RudderAndThreeScrews');
  // The centre wheel follows H&W's as-fitted note for No.401 (three, not
  // Olympic's frequently reproduced four); the precise blade foil is interpretative.
  function prop(x,y,z,r,hand){
    const hub=r*.157;rod('bronze',[x-1.04,y,z],[x+.54,y,z],hub*1.12,hub*.94,22);
    rod('bronze',[x+.54,y,z],[x+1.20,y,z],hub*.94,hub*.28,22);
    for(let k=0;k<3;k++){
      const a0=TAU*k/3+.31,levels=[[.16,.10],[.28,.24],[.48,.34],[.71,.31],[.89,.22],[.982,.095],[1,.012]];
      const at=(t,w,surf)=>{const a=a0+hand*(t*.64+w*.55),rr=r*t;return [x+hand*w*(.72+1.3*t)+surf*.065*Math.sin(Math.PI*t),y+rr*Math.cos(a),z+rr*Math.sin(a)];};
      const face=sign=>levels.map(([t,c])=>[-1,-.5,0,.5,1].map(f=>at(t,c*f,sign)));const P=face(1),N=face(-1);
      grid('bronze',P,false);grid('bronze',N,true);
      for(const j of [0,4])grid('bronze',[P.map(row=>row[j]),N.map(row=>row[j])],j===4);
      for(const j of [0,P.length-1])grid('bronze',[P[j],N[j]],j===0);
    }
  }
  for(const s of sides){
    // Fair the projecting twin bossings into the lower afterbody.
    const X=[93.7,97.0,101.6,106.8,111.1,113.35],C=[4.73,4.84,4.91,4.97,4.93,4.85],Z=[4.68,4.96,5.32,5.71,6.00,6.15],V=[1.35,1.51,1.72,1.54,.91,.56],W=[1.25,1.29,1.28,1.13,.75,.54];
    const rings=X.map((xx,i)=>Array.from({length:17},(_,j)=>[xx,C[i]+V[i]*Math.cos(TAU*j/16),s*(Z[i]+W[i]*Math.sin(TAU*j/16))]));
    grid('red',rings,s<0);
    rod('bronze',[112.9,4.85,s*6.13],[116.1,4.85,s*6.23],.51,.50,14);
    rod('red',[108.0,8.14,s*5.5],[113.3,4.8,s*6.1],.49,.36,11);
    prop(116.3,4.85,s*6.23,3.60,s);
  }
  rod('red',[109.9,4.58,0],[120.0,4.58,0],.82,.56,19);prop(120.5,4.58,0,2.59,1);
  // The cast sternpost sweeps upwards into the counter above the hub.
  const post=[[116.0,7.15],[119.2,7.65],[122,8.74],[123.2,10.75],[126.5,14.22],[124.10,15.12],[120.15,12.44],[117.21,10.95],[113.7,10.47]];
  for(const s of sides){const pts=post.map(([x,y])=>[x,y,s*.42]);geom('red',pts,[0,1,8,1,7,8,1,2,7,2,6,7,2,3,6,3,4,6,4,5,6]);}
  for(let i=0;i<post.length;i++){let a=post[i],b=post[(i+1)%post.length];quad('red',[...a,.42],[...b,.42],[...b,-.42],[...a,-.42]);}
  const rudder=[[122.85,.50],[126.24,.52],[127.79,1.79],[128.08,5.02],[127.35,9.07],[125.20,12.84],[123.76,12.33],[123.02,8.07]];
  for(const s of sides){const pts=rudder.map(([x,y])=>[x,y,s*.26]);geom('red',pts,[[0,1,7],[1,2,7],[2,3,7],[3,4,7],[4,5,7],[5,6,7]].flat());}
  for(let j=0;j<rudder.length;j++){const a=rudder[j],b=rudder[(j+1)%rudder.length];quad('red',[...a,.26],[...b,.26],[...b,-.26],[...a,-.26]);}
  for(const y of [1.3,5.3,8.5,11.0])rod('red',[122.95,y,0],[123.9,y+.17,0],.30,.26,9);
  begin('Name_And_Port_of_Registry');
  // Small vector lettering remains legible without raster text or external fonts.
  const glyph={T:['00 80','40 49'],I:['10 70','40 49','19 79'],A:['09 40 89','25 65'],N:['09 00 89 80'],C:['81 60 20 01 08 29 69 88'],L:['00 09 89'],V:['00 49 80'],E:['80 00 09 89','05 65'],R:['09 00 60 81 83 64 04','45 89'],P:['09 00 60 81 83 64 04'],O:['20 60 81 88 69 29 08 01 20']};
  function label(text,w,h,project,rad){
    const adv=w/text.length;for(const [i,ch] of [...text].entries())for(const stroke of glyph[ch]||[]){
      const pts=stroke.split(' ').map(pair=>{const u=i*adv+Number(pair[0])/10*adv-w/2,v=(.5-Number(pair[1])/9)*h;return project(u,v)});
      line('tape',pts,rad,6);
    }
  }
  for(const s of sides)label('TITANIC',4.36,.63,(u,v)=>{const x=-118.7+s*u;const h=18.64;return [x,h+sheer(x)*((h-WL)/(19.73-WL))+v,s*(wetWidth(x,h)+.047)]},.038);
  function counter(u,v,h){let a=118,b=table(lv,h,2);for(let i=0;i<30;i++){const m=(a+b)/2;if(wetWidth(m,h)>Math.abs(u))a=m;else b=m;}const x=(a+b)/2;return [x+.105,h+sheer(x)*(h-WL)/(19.73-WL)+v,-u];}
  label('TITANIC',4.37,.55,(u,v)=>counter(u,v,18.84),.033);
  label('LIVERPOOL',3.57,.36,(u,v)=>counter(u,v,18.25),.023);
  end();return {root,animations:[]};
}

