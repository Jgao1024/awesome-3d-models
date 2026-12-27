import * as T from 'three';
import {facadeMaterial,addFacades} from './facades.js';

// Original exterior architectural display. All dimensions and placement are
// illustrative scene units, not a construction drawing or an engineering model.
const R=Math.PI/2, TAU=Math.PI*2;
const rng=(a,b,c=0)=>{let x=Math.imul(a+17,0x45d9f3b)^Math.imul(b+27,0x119de1f3)^Math.imul(c+41,0x27d4eb2d);x=Math.imul(x^(x>>>16),0x45d9f3b);return ((x^(x>>>16))>>>0)/4294967296;};
const col=h=>new T.Color(h);
const materials={
  silver:{color:0xb3bdc6,metalness:.48,roughness:.45},
  rib:{color:0xd0d5d8,metalness:.43,roughness:.44},
  aluminumEdge:{color:0x8c97a2,metalness:.45,roughness:.49},
  glass:{color:0xffffff,vertexColors:true,metalness:.25,roughness:.41},
  dark:{color:0x3a444d,metalness:.17,roughness:.56},
  shadow:{color:0x222a33,metalness:.22,roughness:.58},
  roof:{color:0x737777,metalness:.10,roughness:.84},
  stone:{color:0xcbc7bd,metalness:0,roughness:.90},
  tile:{color:0xffffff,vertexColors:true,metalness:0,roughness:.83},
  joint:{color:0x8e9293,metalness:0,roughness:.95},
  road:{color:0x454d54,metalness:0,roughness:.98},
  stripe:{color:0xe2d9b4,metalness:0,roughness:.85},
  concrete:{color:0xaaa9a5,metalness:0,roughness:.85},
  water:{color:0x548c99,metalness:.36,roughness:.18},
  bronze:{color:0x86613e,metalness:.66,roughness:.48},
  greenery:{color:0xffffff,vertexColors:true,metalness:0,roughness:1},
  wood:{color:0x665340,metalness:0,roughness:.86},
  white:{color:0xe4e2dc,metalness:.15,roughness:.50},
  red:{color:0x9c3d2a,metalness:.15,roughness:.52},
};
const materialPool={};
function mat(k){return materialPool[k]??=new T.MeshStandardMaterial({...materials[k],name:k});}

function buildGroup(parent,name,x=0,y=0,z=0){
  const group=new T.Group();group.name=name;group.position.set(x,y,z);parent.add(group);
  const bins=new Map();
  function bin(k){if(!bins.has(k))bins.set(k,{p:[],n:[],c:[],i:[]});return bins.get(k);}
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),v=new T.Vector3(),nw=new T.Vector3();
  function quad(k,points,tint){
    // Four vertices in counterclockwise order, all world-local to group.
    const B=bin(k),o=B.p.length/3;
    a.fromArray(points[0]);b.fromArray(points[1]);c.fromArray(points[2]);
    nw.crossVectors(b.sub(a),c.sub(a)).normalize();
    const C=tint??new T.Color(0xffffff);
    for(const q of points){B.p.push(...q);B.n.push(nw.x,nw.y,nw.z);if(materials[k].vertexColors)B.c.push(C.r,C.g,C.b);}
    B.i.push(o,o+1,o+2,o,o+2,o+3);
  }
  function triangles(k,points,tint){
    const B=bin(k),o=B.p.length/3;
    a.fromArray(points[0]);b.fromArray(points[1]);c.fromArray(points[2]);
    nw.crossVectors(b.sub(a),c.sub(a)).normalize();
    const C=tint??new T.Color(0xffffff);
    for(const q of points){B.p.push(...q);B.n.push(nw.x,nw.y,nw.z);if(materials[k].vertexColors)B.c.push(C.r,C.g,C.b);}
    B.i.push(o,o+1,o+2);
  }
  function geom(k,g,x,y,z,rx=0,ry=0,rz=0,tint){
    const B=bin(k),o=B.p.length/3;
    const M=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(1,1,1));
    const N=new T.Matrix3().getNormalMatrix(M),P=g.attributes.position,G=g.attributes.normal;
    const C=tint??new T.Color(0xffffff);
    for(let i=0;i<P.count;i++){
      v.fromBufferAttribute(P,i).applyMatrix4(M);B.p.push(v.x,v.y,v.z);
      nw.fromBufferAttribute(G,i).applyNormalMatrix(N);B.n.push(nw.x,nw.y,nw.z);
      if(materials[k].vertexColors)B.c.push(C.r,C.g,C.b);
    }
    if(g.index){for(const i of g.index.array)B.i.push(o+i);}
    else for(let i=0;i<P.count;i++)B.i.push(o+i);
    g.dispose();
  }
  const box=(k,x,y,z,w,h,d,ry=0,tint)=>geom(k,new T.BoxGeometry(w,h,d),x,y,z,0,ry,0,tint);
  const cylinder=(k,x,y,z,rt,rb,h,seg=24)=>geom(k,new T.CylinderGeometry(rt,rb,h,seg),x,y,z);
  function beam(k,a0,b0,w,dep=w){
    const p=new T.Vector3(...a0),q=new T.Vector3(...b0),diff=q.clone().sub(p);
    const center=p.addScaledVector(diff,.5),quat=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),diff.clone().normalize()),E=new T.Euler().setFromQuaternion(quat);
    geom(k,new T.BoxGeometry(w,diff.length(),dep),center.x,center.y,center.z,E.x,E.y,E.z);
  }
  function torus(k,x,y,z,r,t,tint){geom(k,new T.TorusGeometry(r,t,7,64),x,y,z,-R,0,0,tint);}
  function ball(k,x,y,z,r,tint,detail=2){geom(k,new T.IcosahedronGeometry(r,detail),x,y,z,0,0,0,tint);}
  function finish(){
    for(const [key,B] of bins.entries()){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(B.p,3));
      g.setAttribute('normal',new T.Float32BufferAttribute(B.n,3));
      if(B.c.length)g.setAttribute('color',new T.Float32BufferAttribute(B.c,3));
      g.setIndex(B.i);
      g.computeBoundingBox();g.computeBoundingSphere();
      const m=new T.Mesh(g,mat(key));m.name=name+'_'+key;m.castShadow=true;m.receiveShadow=true;group.add(m);
    }
    return group;
  }
  return {group,quad,triangles,geom,box,cylinder,torus,beam,ball,finish};
}

// Local facade coordinate helper: each face is generated as a continuous,
 // chamfer-cornered exterior surface and not as a structural column assembly.
function facadeFrame(side,z){return (x,y,depth=0)=>{const a=side*R,p=z+depth;return [x*Math.cos(a)+p*Math.sin(a),y,-x*Math.sin(a)+p*Math.cos(a)];};}
function panel(B,k,F,x0,x1,y0,y1,depth=0,tint){
  B.quad(k,[F(x0,y0,depth),F(x1,y0,depth),F(x1,y1,depth),F(x0,y1,depth)],tint);
}
function faceBox(B,k,F,x,y,depth,width,height,thick,side,tint){
  const q=F(x,y,depth);
  B.box(k,...q,width,height,thick,side*R,tint);
}
function chamferMass(B,w,h,y0,y1,k){
  const x=w/2,cut=w*.024, P=[[-x+cut,x], [x-cut,x], [x,x-cut], [x,-x+cut], [x-cut,-x], [-x+cut,-x], [-x,-x+cut], [-x,x-cut]];
  for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];B.quad(k,[[a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],y1,b[1]],[a[0],y1,a[1]]]);}
  for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];B.triangles(k,[[0,y1,0],[a[0],y1,a[1]],[b[0],y1,b[1]]]);B.triangles(k,[[0,y0,0],[b[0],y0,b[1]],[a[0],y0,a[1]]]);}
}

function tower(parent,name,where,H,north,skin){
  const [x,z]=where, B=buildGroup(parent,name,x,.42,z);
  const w=10.2, half=w*.5, inner=half*.952, H0=6.15, cap=H-.36;
  chamferMass(B,w-.10,H,0,H,'aluminumEdge');
  // Tall facade rendered with original mipmapped metal/roughness, albedo,
  // and tangent-space normal maps to prevent subpixel aliasing. The lower
  // decorative arcade and roof parapets remain genuine three-dimensional relief.
  addFacades(B.group,skin,side=>facadeFrame(side,half),inner,H0,cap);
  for(let side=0;side<4;side++){
    const F=facadeFrame(side,half);
    // Satin edge panels bridge the fine exterior stripes at the chamfer corners.
    faceBox(B,'silver',F,-inner-.095,H/2,.122,.165,H,.20,side);
    faceBox(B,'silver',F,inner+.095,H/2,.122,.165,H,.20,side);
    // Subtle visible horizontal bands; geometric cladding not engineering details.
    faceBox(B,'silver',F,0,cap+.13,.235,inner*2,.29,.22,side);
    
    // Lobby's iconic high pointed arcade: continuous glazed recess, stylized
    // tapered forks extending toward the narrow vertical facade.
    panel(B,'shadow',F,-inner,inner,.16,H0,.025);
    const bays=19, p=inner*2/bays;
    for(let i=0;i<bays;i++){
      const xc=-inner+(i+.5)*p;
      const t=col(0x2d3941).multiplyScalar(.93+.17*rng(i,side,6));
      panel(B,'glass',F,xc-p*.47,xc+p*.47,.2,4.84,.165,t);
      // Monumental pale stems and ogee-inspired taper. Satin faces, side shadow.
      faceBox(B,'silver',F,xc,1.97,.235,p*.20,3.85,.21,side);
      // Three elegant upper ribs emerging from each tall lower stem.
      for(const k of [-1,0,1]){
        const dx=k*p/3, slices=8;
        for(let st=0;st<slices;st++){
          const u=st/slices, v=(st+1)/slices, yf=3.60+u*2.58, yt=3.60+v*2.58;
          const s=(q)=>q*q*(3-2*q);
          const xb=xc+dx*s(u),xt=xc+dx*s(v), wb=(k===0? .065:.057)*(1-.30*u), wt=(k===0?.065:.057)*(1-.30*v);
          const q0=F(xb-wb,yf,.345),q1=F(xb+wb,yf,.345),q2=F(xt+wt,yt,.345),q3=F(xt-wt,yt,.345);
          B.quad('rib',[q0,q1,q2,q3]);
          B.quad('aluminumEdge',[F(xb+wb,yf,.128),F(xt+wt,yt,.128),q2,q1]);
          B.quad('silver',[F(xb-wb,yf,.128),q0,q3,F(xt-wt,yt,.128)]);
        }
      }
      // Slim glazing mullions below the high vault-like feature.
      faceBox(B,'dark',F,xc-p*.32,1.83,.20,.025,3.24,.065,side);
      faceBox(B,'dark',F,xc+p*.32,1.83,.20,.025,3.24,.065,side);
      faceBox(B,'aluminumEdge',F,xc, .61,.20,p*.80,.045,.072,side);
    }
    faceBox(B,'silver',F,0,.14,.23,inner*2,.17,.28,side);
    faceBox(B,'dark',F,0,5.99,.153,inner*2,.17,.038,side);
  }
  // Roof surface and decorative exterior skyline features.
  B.box('roof',0,H+.018,0,w*.94,.09,w*.94);
  for(let side=0;side<4;side++){
    const F=facadeFrame(side,w*.476);
    if(!north){
      // South tower's visible rooftop terrace railing and contrasting dark band.
      faceBox(B,'silver',F,0,H+.19,0,w*.95,.14,.095,side);
      faceBox(B,'dark',F,0,H+.27,-.035,w*.94,.29,.065,side);
      for(let i=0;i<31;i++){faceBox(B,'silver',F,-w*.463+i*w*.926/30,H+.42,0,.047,.36,.058,side);}
      faceBox(B,'silver',F,0,H+.61,0,w*.95,.050,.067,side);
    }else{
      faceBox(B,'silver',F,0,H+.16,0,w*.96,.25,.13,side);
    }
  }
  if(north){
    // Generic silhouette of the familiar mast: deliberately decorative,
    // no construction or radio-system details.
    B.box('aluminumEdge',0,H+.42,0,2.2,.79,2.2);
    B.box('silver',0,H+.91,0,1.72,.20,1.72);
    const mast=[
      [0,.57,.38,1.32],[1.32,.38,.26,2.6],[3.92,.26,.20,3.8],
      [7.72,.20,.095,4.95],[12.67,.095,.048,3.9],[16.57,.048,.02,1.0]
    ];
    for(let i=0;i<mast.length;i++){const [b,rb,rt,h]=mast[i];B.cylinder(i%2?'white':'silver',0,H+1+b+h/2,0,rt,rb,h,14);}
    for(const h of [1.9,4.7,8.5,11.0,14.8]){
      const rad=h<5?.64:h<12?.39:.21;
      B.cylinder('silver',0,H+1+h,0,rad,rad,.085,18);
    }
    B.cylinder('red',0,H+1+17.75,0,.028,.030,.25,10);
    // Modest roof blocks as visual accents only.
    for(const p of [[-2.6,-2.3],[2.4,-2.1],[-2.5,2.55],[2.4,2.0]])B.box('roof',p[0],H+.18,p[1],.92,.25,.82);
  }else{
    B.box('roof',0,H+.17,0,6.9,.26,6.9);
    B.box('silver',0,H+.31,0,6.95,.08,6.95);
    B.box('dark',0,H+.39,0,5.9,.10,5.9);
    B.box('silver',0,H+.50,0,2.8,.12,2.8);
  }
  B.finish();
}

function lowBuilding(parent,name,pos,w,d,h){
  const B=buildGroup(parent,name,pos[0],.42,pos[1]);
  B.box('concrete',0,h/2,0,w,h,d); B.box('roof',0,h+.035,0,w*.95,.08,d*.95);
  for(let s=0;s<4;s++){
    const sw=s%2?d:w, depth=s%2?w/2:d/2,F=facadeFrame(s,depth);
    panel(B,'shadow',F,-sw*.48,sw*.48,.24,h-.38,.03);
    const ceil=Math.max(2,Math.floor(h/.54)),columns=Math.max(8,Math.floor(sw/.42)), dx=sw*.96/columns,dy=(h-.62)/ceil;
    for(let i=0;i<columns;i++){
      const p=-sw*.48+i*dx;
      faceBox(B,'silver',F,p,h*.50,.255,.071,h-.2,.14,s);
      for(let j=0;j<ceil;j++){
        panel(B,'glass',F,p+.029,p+dx-.03,.25+j*dy,.25+(j+1)*dy-.105,.165,col(0x445460).multiplyScalar(.79+.31*rng(i,j,s+11)));
      }
    }
    for(let j=0;j<=ceil;j++)faceBox(B,'silver',F,0,.18+j*dy,.25,sw*.97,.09,.14,s);
    faceBox(B,'silver',F,0,h-.18,.25,sw*.99,.32,.15,s);
  }
  B.box('concrete',0,h+.11,0,w+.34,.17,d+.34);
  for(const x of [-w*.21,w*.21])B.box('dark',x,h+.22,0,w*.12,.17,d*.17);
  B.finish();
}

function tree(B,x,z,seed){
  B.cylinder('wood',x,.76,z,.056,.082,.78,8);
  const hues=[0x64775a,0x697c55,0x596c51,0x7e8b61];
  for(let i=0;i<5;i++){
    const a=i*TAU/5+.11*seed, rr=i===0?0:.28;
    B.ball('greenery',x+Math.cos(a)*rr,1.29+(i%3)*.14,z+Math.sin(a)*rr,.37+.13*rng(seed,i),col(hues[(i+seed)%4]),2);
  }
}

function plaza(root){
  const B=buildGroup(root,'Composed plaza and stone podium');
  // Museum-display abstraction of the landscaped plaza.
  const w=33.6,d=30, tile=.62;
  B.box('concrete',0,.12,0,w,.24,d);
  B.box('stone',0,.26,0,w-.5,.12,d-.5);
  const pW=29.4,pD=25.8;
  B.box('joint',0,.342,0,pW,.044,pD);
  for(let i=0;i<Math.floor(pW/tile);i++){
    for(let j=0;j<Math.floor(pD/tile);j++){
      const x=-pW*.5+(i+.5)*tile,z=-pD*.5+(j+.5)*tile;
      const g=.88+.16*rng(i,j,3);
      B.quad('tile',[[x-tile*.487,.372,z+tile*.487],[x+tile*.487,.372,z+tile*.487],[x+tile*.487,.372,z-tile*.487],[x-tile*.487,.372,z-tile*.487]],col(0xd2cbbd).multiplyScalar(g));
    }
  }
  // Outer paths and simple streets terminate the diorama without a city map.
  B.box('road',0,.31,-d*.5+1.13,w-.85,.051,1.48);
  B.box('road',w*.5-1.07,.31,0,1.45,.051,d-1.03);
  B.box('road',-w*.5+1.07,.31,0,1.45,.051,d-1.03);
  B.box('road',0,.31,d*.5-1.13,w-.85,.051,1.48);
  for(let n=-12;n<=12;n+=2){
    for(let z of [-d/2+1.13,d/2-1.13])B.box('stripe',n,.344,z,1.05,.008,.042);
  }
  for(let n=-11;n<=11;n+=2){
    for(let x of [-w/2+1.08,w/2-1.08])B.box('stripe',x,.344,n,.042,.008,1.05);
  }
  B.box('silver',0,.095,0,w+.07,.08,d+.07);
  // Circular fountain and neutral bronze globe, a stylized motif rather than
  // a reproduction of the protected original sculpture.
  const x=1.9,z=-3.8;
  B.cylinder('stone',x,.42,z,2.20,2.24,.14,72);
  B.cylinder('dark',x,.50,z,1.92,1.95,.04,64);
  B.cylinder('water',x,.525,z,1.87,1.87,.012,64);
  B.torus('stone',x,.56,z,2.065,.069);
  B.torus('water',x,.552,z,1.64,.012);
  B.cylinder('bronze',x,.73,z,.38,.53,.43,32);
  B.ball('bronze',x,1.20,z,.53,undefined,3);
  // Radial stone pattern demarcates the central meeting place.
  for(let i=0;i<24;i++){
    let a=i*TAU/24,p0=[x+Math.cos(a)*2.31,.382,z+Math.sin(a)*2.31],p1=[x+Math.cos(a)*3.38,.382,z+Math.sin(a)*3.38];
    B.beam('joint',p0,p1,.028,.028);
  }
  // Landscaped low borders, trees and benches with original generic shapes.
  let seed=0;
  for(const [px,pz,axis] of [[-11.1,-11.4,0],[-7.1,-11.4,0],[8.6,-10.2,0],[12.0,2.4,1],[-2.0,11.3,0],[1.1,11.3,0],[11.55,10.65,1]]){
    B.box('stone',px,.49,pz,axis?1.1:2.8,.24,axis?2.8:1.1);
    B.box('greenery',px,.625,pz,axis?.91:2.6,.035,axis?2.6:.91,0,col(0x545f43));
    tree(B,px-(axis?0:.63),pz-(axis?.63:0),seed++);
    tree(B,px+(axis?0:.63),pz+(axis?.63:0),seed++);
    B.box('wood',px,.64,pz+(axis?0:.77),axis?.33:1.31,.11,axis?1.31:.33);
  }
  // Slim square lanterns are quiet scale cues around the piazza.
  for(const [px,pz] of [[-12,-2],[12,-4],[0,3],[4,-9],[9,11],[-11,8]]){
    B.cylinder('aluminumEdge',px,1.06,pz,.035,.04,1.35,8);
    B.box('white',px,1.77,pz,.16,.18,.16);
    B.box('dark',px,1.875,pz,.2,.04,.2);
  }
  B.finish();
}

export async function createModel(){
  if(typeof document==='undefined'&&typeof process!=='undefined'&&process.versions?.node){const {installNodePixels}=await import('./node-pixels.js');installNodePixels();}
  for(const k of Object.keys(materialPool))delete materialPool[k];
  const skin=facadeMaterial();
  const root=new T.Group();root.name='Original twin towers — historic exterior study';
  plaza(root);
  // A skewed pair, flanked by representative low-rise exterior masses.
  tower(root,'North Tower • silver mast',[-6.9,-5.3],66.4,true,skin);
  tower(root,'South Tower • rooftop terrace',[5.6,5.45],66.05,false,skin);
  lowBuilding(root,'Hotel silhouette',[-7.3,7.6],9.0,3.25,10.7);
  lowBuilding(root,'Plaza building A',[6.0,-10.5],12.2,3.8,4.8);
  lowBuilding(root,'Plaza building B',[12.22,-3.8],4.3,8.8,4.55);
  lowBuilding(root,'Plaza building C',[-1.6,-11.75],4.1,3.0,3.6);
  // Uniform scaling keeps the model within the project viewer's normal range.
  root.scale.setScalar(.072);
  return root;
}
