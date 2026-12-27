import * as T from 'three';

// A sectional model of the campanile, in metres before scaling for the gallery.
// +Z faces the portal. The arcades are open all the way to the inner drum.
// Construction proportions: Consorzio Progetto Torre di Pisa, Construction
// features, https://verein-archimedes.at/fileadmin/user_upload/Dokumente/6._TJD_2015/Dr._Ziller_PisaTower.pdf
const { sin, cos, PI, sqrt } = Math, full=PI*2;
const stone=0xe8decb, white=0xf9f3e6, grey=0xb1aca0, green=0x626c67,
      bronze=0x648077, iron=0x373e40, sand=0xc4ad88;
const rgb=(hex,k=1)=>new T.Color(hex).multiplyScalar(k).toArray();
const point=(a,r,y)=>[sin(a)*r,y,cos(a)*r];

// One indexed mesh per finish and architectural unit. Separate rows at each
// arris keep the moulding sharp, with continuous normals along the round.
class Masonry {
  pos=[]; colors=[]; faces=[];
  strip(n,vertex) {
    for(let i=0;i<=n;i++) {
      const k=this.pos.length/3;
      for(let j=0;j<=1;j++) {
        const [p,c,v=1]=vertex(i/n,j);
        this.pos.push(...p);
        this.colors.push(...rgb(c,v));
      }
      if(i) this.faces.push(k-2,k,k-1, k-1,k,k+1);
    }
  }
  quad(a,b,c,d,col,k=1) {
    const k0=this.pos.length/3;
    this.pos.push(...a,...b,...c,...d);
    const v=rgb(col,k);
    this.colors.push(...v,...v,...v,...v);
    this.faces.push(k0,k0+1,k0+3, k0+3,k0+1,k0+2);
  }
  mesh(mat,name) {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3));
    g.setIndex(this.faces);
    g.computeVertexNormals();
    const o=new T.Mesh(g,mat);
    o.name=name;
    return o;
  }
}

// Section entries are [radius, height, optional stone for following band,
// optional brightness]. Common origin can be offset for columns and bells.
function turn(m,profile,c=stone,n=120,x=0,z=0,a=0,end=full) {
  for(let i=0;i+1<profile.length;i++){
    const [,,col=c,k=1,k2=k]=profile[i];
    m.strip(n,(u,v)=>{
      const [r,y]=profile[i+v],t=a+(end-a)*u;
      return [[x+sin(t)*r,y,z+cos(t)*r],col,v?k2:k];
    });
  }
}

function block(m,x,y,z,w,h,d,c,a=0,roll=0,k=1) {
  const p=[];
  for(let l of [-.5,.5]) for(let j of [-.5,.5]) for(let i of [-.5,.5]){
    const xx=x+i*w*cos(roll)-j*h*sin(roll),zz=z+l*d;
    p.push([xx*cos(a)+zz*sin(a),y+i*w*sin(roll)+j*h*cos(roll),zz*cos(a)-xx*sin(a)]);
  }
  for(const ids of [[4,5,7,6],[1,0,2,3],[6,7,3,2],[0,1,5,4],[0,4,6,2],[5,1,3,7]])
    m.quad(...ids.map(i=>p[i]),c,k);
}

// Sweep a section around a semicircular soffit. Extrude the rest of the
// spandrel right up to the level string course, mould the face in relief.
function arcade(m,y,depth,front,span,r,top,c=stone,shade=1) {
  const n=16, p=(t,v,z)=>[-v*cos(t*PI),y+v*sin(t*PI),z];
  m.strip(n,(u,v)=>[p(u,r,v?front:depth),grey,v?.65:.26]);
  for(const z of [front,depth]){
    const back=z===depth;
    m.strip(n,(u,v)=>{
      const a=p(back?1-u:u,r,z);
      if(v) a[1]=top;
      return [a,c,shade*(back?.38:1)];
    });
    for(const sign of [-1,1]) {
      const aa=sign*r,bb=sign*span;
      const [x1,x2]=sign*(back?-1:1)>0?[aa,bb]:[bb,aa];
      m.quad([x1,y,z],[x2,y,z],[x2,top,z],[x1,top,z],c,back?.38:shade);
    }
  }
  for(const [ri,ro,d1,d2,col,k] of [
    [1,1,0,.056,grey,.62],[1,1.07,.056,.078,white,1],
    [1.07,1.09,.078,.025,grey,.66],[1.09,1.19,.025,.045,c,.98],
    [1.19,1.21,.045,.085,white,1],[1.21,1.25,.085,.078,c,1],
    [1.25,1.25,.078,0,grey,.73]
  ]) m.strip(n,(u,v)=>[p(u,(v?ro:ri)*r,front+(v?d2:d1)),col,shade*k]);
}

// An arcade bay is drawn on the chord between two column axes.
function rotateCopies(parent,prototype,n,phase=0){
  for(let i=0;i<n;i++) {
    const o=prototype.clone();
    o.rotation.y=phase+i*full/n;
    o.name=prototype.name+'_'+i;
    parent.add(o);
  }
}
function group(parent,name,y=0) {
  const g=new T.Group();
  g.position.y=y;
  g.name=name;
  parent.add(g);
  return g;
}

// Plinth, double torus, taper, neck rings and leaf reliefs at the echinus.
function column(m,r,h,z,c=stone) {
  const top=h-r*2.35;
  block(m,0,.26*r,z,2.65*r,.52*r,2.65*r,c);
  turn(m,[
    [1.24*r,.52*r,grey],[1.32*r,.66*r],[1.32*r,.83*r],
    [1.04*r,1.05*r,grey],[.98*r,1.26*r],[1.11*r,1.31*r],
    [1.11*r,1.47*r],[1.00*r,1.57*r,c,.8,1],[.948*r,h*.52,c,1,.73],
    [.886*r,top-.36*r],[.99*r,top-.28*r],[.99*r,top-.14*r,grey],
    [.87*r,top],[1.02*r,top+.25*r,c,.69],[1.22*r,top+1.51*r],
    [1.48*r,top+1.71*r],[1.48*r,top+1.86*r]
  ],c,14,0,z);
  for(let i=0;i<10;i++){
    const a=i*full/10;
    const leaf=(u,v,k)=>[sin(a+u)*k*r,top+v*r,z+cos(a+u)*k*r];
    const l=leaf(-.28,.82,1.12), t=leaf(0,1.44,1.46),
          b=leaf(0,.21,1),s=leaf(.28,.82,1.12),mid=leaf(0,1.02,1.46);
    m.quad(b,mid,t,l,c,.93);
    m.quad(b,s,t,mid,c,.85);
  }
  block(m,0,h-.39*r,z,2.99*r,.29*r,2.99*r,c);
  block(m,0,h-.125*r,z,3.24*r,.25*r,3.24*r,white);
}

// Cylinder courses with staggered bond and darker marble inlay. The inner
// wall is shaded above and below to capture the depth of each loggia.
function courses(m,r,y0,h,rows,n,inset=false) {
  const stones=[0xe8dfd0,0xe6d9c8,0xdbd5c8,0xded7c9,0xf2eade,0xebe5d8,0xd6cfc4,0xe4decf];
  for(let j=0;j<rows;j++){
    const stripe=(j+2)%5===0;
    for(let i=0;i<n;i++){
      const c=stripe?(inset?0x655d57:0x80817a):stones[(i*19+j*37+i*j*3)%stones.length];
      m.strip(2,(u,v)=>{
        const t=(j+v)/rows, a=(i+u+(j%2)/2)*full/n;
        const k=inset?.087+.23*sin(PI*t)**.7:.87+.11*sin(PI*t);
        return [point(a,r,y0+t*h),c,k];
      });
    }
  }
}

function cornice(m,r,y) {
  turn(m,[
    [5.6,y-.75,grey,.38],[r-.40,y-.75,grey,.64],
    [r-.29,y-.65],[r-.29,y-.56,green],[r-.27,y-.51],
    [r-.13,y-.51],[r-.13,y-.36,grey],[r-.19,y-.32,grey,.76],
    [r-.19,y-.25],[r,y-.14,white],[r,y-.035],[r-.032,y],
    [5.6,y,grey,.56],[5.6,y-.75]
  ]);
}

function loggia(mat,h) {
  const ring=new T.Group(), core=new Masonry(), shafts=new Masonry();
  const radius=7.415, front=radius*cos(PI/30), span=(front+.247)*Math.tan(PI/30);
  ring.name='Loggia';
  courses(core,6.02,0,h-.74,13,48,true);
  cornice(core,7.98,h);
  for(let j=0;j<6;j++){
    const a=j*full/6;
    block(core,0,1.37,6.018,.74,2.74,.048,0x352e27,a);
    block(core,0,2.73,6.044,.9,.16,.13,grey,a,0,.55);
  }
  ring.add(core.mesh(mat,'Walkway'));
  column(shafts,.229,4.27,radius,0xe9e0d1);
  // Set each column at the common spring point of two adjacent arches.
  const a=-PI/30;
  for(let i=0;i<shafts.pos.length;i+=3){
    const x=shafts.pos[i],z=shafts.pos[i+2];
    shafts.pos[i]=x*cos(a)+z*sin(a);
    shafts.pos[i+2]=z*cos(a)-x*sin(a);
  }
  arcade(shafts,4.27,front-.49,front+.247,span,.585,h-.704);
  rotateCopies(ring,shafts.mesh(mat,'Bay'),30);
  return ring;
}

function portal(m,hardware) {
  const z=7.31;
  // Stepped threshold and the double oak door with iron studwork.
  for(let i=-3;i<4;i++) {
    const top=.355+i*.181, bottom=-.481;
    const start=m.pos.length;
    block(m,0,(top+bottom)*.5,8.86-i*.35,2.38,top-bottom,.35,stone);
    for(let k=start;k<m.pos.length;k+=3)
      if(m.pos[k+1]<-.44)m.pos[k+1]=-.42+m.pos[k]*Math.tan(4.12*PI/180);
  }
  block(m,0,2.48,z,1.78,3.42,.17,0x2e2421);
  for(let i=0;i<10;i++) {
    const x=(i-4.5)*.165;
    block(m,x,2.46,z+.09,.153,3.23,.036,i%2?0x684431:0x55372b);
    for(let j=0;j<4;j++)
      block(hardware,x,1.12+j*.84,z+.13,.04,.04,.05,sand);
  }
  for(let s of [-1,1]){
    block(m,s*1.038,2.57,z,.33,3.65,.41,white);
    block(m,s*1.22,2.57,z-.04,.072,3.65,.3,green);
    for(let j=0;j<4;j++)
      block(hardware,s*.405,1.12+j*.84,z+.108,.8,.093,.027,iron);
    block(hardware,s*.18,2.36,z+.145,.077,.355,.084,sand);
  }
  block(m,0,4.28,z,2.56,.245,.56,white);
  block(m,0,4.455,z,2.72,.113,.64,stone);
  // Inlaid tympanum, alternating voussoirs and turquoise central boss.
  const fan=(a,r,d)=>[-cos(a)*r,4.5+sin(a)*r,z+d];
  for(const [ri,ro,d,c] of [[.001,.26,.196,sand],[.26,.72,.185,green],[.72,.795,.202,white],
    [.795,.868,.21,green],[.868,1.095,.216,stone],[1.095,1.2,.204,grey],[1.2,1.27,.16,white]]){
    for(let i=0;i<24;i++) {
      const a=i*PI/24,b=(i+1)*PI/24;
      m.quad(fan(a,ri,d),fan(b,ri,d),fan(b,ro,d),fan(a,ro,d),ri===.868&&i%2?green:c);
    }
  }
}

function groundOrder(tower,mat,metal,h) {
  const wall=new Masonry(), col=new Masonry(), arch=new Masonry(), hardware=new Masonry();
  // Cut off the skirt parallel to the paving, despite the tilt.
  wall.strip(120,(u,v)=>{
    const a=u*full;
    return [point(a,7.95,v?.21:-.42+sin(a)*7.95*Math.tan(4.12*PI/180)),grey,v?.78:.38];
  });
  turn(wall,[
    [7.95,.21,grey],[7.9,.27,white],[7.84,.42,grey],[7.6,.42],
    [7.6,.55],[7.49,.62],[7.2,.62],[7.2,.95]
  ]);
  courses(wall,7.188,.62,h-1.35,26,45);
  cornice(wall,7.99,h);
  const radius=7.18;
  column(col,.403,7.84,radius);
  const columnMesh=col.mesh(mat,'Engaged_column');
  columnMesh.position.y=.62;
  rotateCopies(tower,columnMesh,15,PI/15);
  arcade(arch,8.46,6.86,7.376,7.376*Math.tan(PI/15),1.21,h-.685,white);
  rotateCopies(tower,arch.mesh(mat,'Blind_arch'),15);
  for(let i=1;i<15;i++){
    const a=i*full/15;
    for(const [w,z,c] of [[1.64,7.169,0x878983],[1.48,7.194,white],
        [1.26,7.217,green],[1.18,7.238,grey],[.956,7.26,white],[.62,7.28,stone],
        [.39,7.302,green],[.28,7.325,white]]) {
      block(wall,0,7.887,z,w,w,.08,c,a,PI/4);
    }
    if(i%4===0){
      block(wall,0,3.03,7.182,.53,1.43,.073,0x3f3d3b,a);
      block(wall,0,2.31,7.22,.76,.13,.21,stone,a);
    }
  }
  portal(wall,hardware);
  tower.add(wall.mesh(mat,'Striped_marble_and_portal'),hardware.mesh(metal,'Hinges'));
}

// Seven cast bells of unequal size hang under the larger openings. Model the
// inside of the skirt too, so the clapper is visible from below.
function bell(m,size) {
  const shape=[
    [.57,-.75],[.58,-.705],[.53,-.64],[.49,-.57],[.48,-.515],
    [.455,-.485],[.41,-.37],[.355,-.11],[.337,-.094],[.34,-.05],
    [.32,-.03],[.307,.16],[.322,.17],[.322,.23],[.296,.245],
    [.292,.3],[.23,.36],[.126,.406],[.112,.525],[.02,.525],
    [.02,.315],[.216,.26],[.25,-.12],[.288,-.31],[.34,-.55],
    [.49,-.75],[.57,-.75]
  ];
  turn(m,shape.map(([r,y],i)=>[r*size,3.02+y*size,i>=19?0x394e45:[1,4,8,12].includes(i)?sand:bronze]),bronze,24,0,4.03);
  turn(m,[[.033,3.03-.98*size],[.085,3.05-.924*size],[.109,3.01-.805*size],
    [.043,3.04-.74*size],[.043,3.37]],iron,10,0,4.03);
  block(m,0,3.74,4.03,.17,.65,.21,iron);
  block(m,0,4.02,4.03,1.93,.22,.33,0x5c483a);
}

function belfry(parent,mat,metal) {
  const drum=new Masonry(), cap=new Masonry(), arch=new Masonry(), rail=new Masonry();
  // Seven bell bays, one access bay, and eight narrower solid piers.
  const span=4.859*Math.tan(PI/16);
  for(let i=0;i<16;i++){
    const a=i*full/16;
    if(i%2) {
      block(drum,0,2.33,4.21,1.859,4.66,1.126,stone,a);
      block(drum,0,2.55,4.779,.375,1.34,.051,grey,a);
      block(drum,0,2.55,4.807,.238,1.186,.041,0x433e34,a);
      block(drum,0,1.91,4.802,.55,.115,.133,stone,a);
    } else if(i!==8) {
      const m=new Masonry();
      bell(m,1.21+.196*cos(a*3));
      const o=m.mesh(metal,'Bell_'+(1+i/2));
      o.rotation.y=a;
      parent.add(o);
    }
  }
  arcade(arch,4.66,3.663,4.859,span,.729,6.41);
  const pilaster=new Masonry();
  block(pilaster,0,2.33,4.278,.46,4.66,1.257,white);
  block(pilaster,0,4.54,4.35,.646,.24,1.31,white);
  block(pilaster,0,.38,4.327,.61,.76,1.322,stone);
  rotateCopies(parent,arch.mesh(mat,'Bell_opening'),16);
  rotateCopies(parent,pilaster.mesh(mat,'Bell_pier'),16,PI/16);
  turn(drum,[
    [7.82,0,grey],[7.82,.47],[7.9,.52,white],[7.9,.63],[7.49,.63],
    [7.49,.08,grey],[4.92,.08,stone],[4.92,.23],[4.89,.32],
    [3.17,.32],[3.17,.12],[2.96,.12,grey],[2.96,-.15],[.01,-.15]
  ]);
  turn(drum,[
    [4.816,5.81,grey],[4.94,5.81,white],[4.94,5.97],[4.88,6.012],
    [4.88,6.31,grey],[5.028,6.36],[5.14,6.54,white],[5.14,6.69],
    [5.02,6.74],[5.02,7.675],[5.132,7.716,white],[5.132,7.83],
    [4.632,7.83],[4.632,6.71],[3.46,6.71],[3.46,6.17],[3.67,6.17]
  ]);
  // Iron grille over the central well.
  turn(drum,[[.01,-.09,0x302d2c],[2.965,-.09,0x302d2c],[2.965,.016],[.01,.016]],0x272522);
  for(let i=-9;i<=9;i++){
    const x=.302*i, length=2*sqrt(2.97**2-x*x);
    block(rail,x,.076,0,.044,.049,length,iron);
    block(rail,0,.076,x,length,.05,.044,iron);
  }
  // Small pendant blocks beneath the upper curb.
  for(let i=0;i<64;i++){
    const a=i*full/64;
    block(drum,0,6.193,4.935,.135,.294,.22,white,a);
    block(drum,0,6.319,4.958,.195,.093,.256,white,a);
    if(i%4===0)block(cap,0,7.911,4.86,.395,.238,.374,stone,a);
    if(i%2===0)block(rail,0,1.072,7.639,.052,.956,.054,iron,a);
  }
  for(let h of [.861,1.15,1.51])
    turn(rail,[[7.659,h-.021],[7.659,h+.021],[7.615,h+.021],[7.615,h-.021],[7.659,h-.021]],iron,96);
  parent.add(drum.mesh(mat,'Bell_chamber'),cap.mesh(mat,'Capstones'),rail.mesh(metal,'Handrail'));
}

function piazza(parent,mat){
  const m=new Masonry();
  // Horizontal paved apron, retaining curb, narrow grass verge.
  turn(m,[
    [12.72,-.51,0x887466],[12.72,-.16,grey],[12.65,-.077,0x92a563],
    [11.384,-.077],[11.384,-.01,white],[11.19,-.01,grey],[11.19,-.174],
    [10.84,-.174,stone],[10.84,-.29,grey],[10.412,-.29],[10.412,-.37],
    [.01,-.37],[.01,-.51],[12.72,-.51]
  ]);
  const slabs=[0xd0c7b8,0xbfb4a6,0xc3b7a8,0xdbcdbc,0xc6baac];
  for(let i=0;i<60;i++) {
    for(let j=0;j<3;j++){
      const a=full*(i+(j%2)*.5)/60,r=10.402-j*.89;
      m.strip(2,(u,v)=>[point(a+.0008+u*(full/60-.0016),r-v*.875,-.349),slabs[(i*83+j*127)%5],j===2&&v?.41:.94]);
    }
  }
  parent.add(m.mesh(mat,'Piazza'));
}

export function createModel() {
  const root=new T.Group();
  root.name='Campanile';
  root.scale.setScalar(.084);
  root.position.y=.084*.51;
  const mat=new T.MeshStandardMaterial({name:'San Giuliano marble',vertexColors:true,roughness:.76});
  const metal=new T.MeshStandardMaterial({name:'Bronze and wrought iron',vertexColors:true,roughness:.53,metalness:.57});
  piazza(root,mat);
  const body=group(root,'Lower_drum');
  body.rotation.z=-4.12*PI/180;
  const base=10.55,h=6.19;
  groundOrder(body,mat,metal,base);
  const gallery=loggia(mat,h);
  let stage=group(body,'Storeys',base);
  for(let i=0;i<6;i++){
    const ring=gallery.clone();
    ring.name='Loggia_'+(i+1);
    stage.add(ring);
    stage=group(stage,'Course_'+(i+1),h);
    // The upper stages progressively compensate for the lean.
    if(i>=2)stage.rotation.z=.121*PI/180;
  }
  stage.rotation.z+=.82*PI/180;
  belfry(stage,mat,metal);
  return {root};
}

