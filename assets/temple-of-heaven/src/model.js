import * as T from 'three';

// The southern entrance faces +Z. All dimensions below precede the gallery
// scale and are in metres. Proportions follow the Beijing park guide's
// 38.1 m section, with three 2.1 m terraces. Decorative carvings are stylised.
const tau = 2 * Math.PI, bay = tau / 12;
const { sin, cos, asin } = Math;
const polar = (a, r, y) => [sin(a)*r, y, cos(a)*r];
const radial = (a, x, y, z) => [x*cos(a) + z*sin(a), y, z*cos(a) - x*sin(a)];
const tone = (c, k=1) => new T.Color(c).multiplyScalar(k).toArray();

// Assemble indexed, vertex-coloured geometry by finish. One section is shared
// by all copies, both here and in the GLB. Normals are split at moulding edges.
class Batch {
  constructor() {
    this.pos = [];
    this.col = [];
    this.idx = [];
  }
  point(pos, colour) {
    this.pos.push(...pos);
    this.col.push(...colour);
    return this.pos.length / 3 - 1;
  }
  quad(a,b,c,d) {
    this.idx.push(a,b,d, b,c,d);
  }
  face(coords, colour) {
    const ids = coords.map(p => this.point(p,colour));
    this.quad(...ids);
  }
  // Each row of a surface runs from left to right as seen from outside.
  surface(cols,rows,sample,colour) {
    for (let j=0; j<=rows; j++) {
      for (let i=0; i<=cols; i++) {
        const k = this.point(sample(i/cols,j/rows),
          typeof colour === 'function' ? colour(i/cols,j/rows) : colour);
        if (i && j) this.quad(k-cols-2,k-cols-1,k,k-1);
      }
    }
  }
  mesh(name,material) {
    const g = new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(this.col,3));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    const mesh = new T.Mesh(g,material);
    mesh.name = name;
    mesh.castShadow = true;
    return mesh;
  }
}

// A tangent frame can slide across a bay (x), or outward onto a stair (z).
// Roll in the elevation and pitch along the stair are applied before yaw.
function block(buf,colour,a,x,y,z,w,h,d,roll=0,pitch=0) {
  const corner = (i,j,k) => {
    const u = i*w*cos(roll)-j*h*sin(roll);
    const v = j*h*cos(roll)+i*w*sin(roll);
    return radial(a,x+u,y+v*cos(pitch)-k*d*sin(pitch),z+k*d*cos(pitch)+v*sin(pitch));
  };
  const pts = [];
  for (const k of [-.5,.5]) for (const j of [-.5,.5])
    for (const i of [-.5,.5]) pts.push(corner(i,j,k));
  for (const ids of [[4,5,7,6],[1,0,2,3],[0,4,6,2],[5,1,3,7],[6,7,3,2],[0,1,5,4]])
    buf.face(ids.map(i => pts[i]),colour);
}

// Radius-height section, ordered from the foot of a moulding to its crown.
// The final element of each row can specify its finish up to the next row.
function turn(buf,colour,profile,start=0,end=tau,n=64,centre=[0,0,0]) {
  const [x,y,z] = centre;
  for (let i=1; i<profile.length; i++) {
    const [r0,y0,c] = profile[i-1], [r1,y1] = profile[i];
    const at = (u,v) => {
      const a = start+(end-start)*u, r = r0+(r1-r0)*v;
      return [x+r*sin(a),y+y0+(y1-y0)*v,z+r*cos(a)];
    };
    if (r0 && r1) buf.surface(n,1,at,c || colour);
    else {
      const tip = buf.point(at(0,r1 ? 0 : 1), c || colour);
      let prev = buf.point(at(0,r1 ? 1 : 0), c || colour);
      for (let j=1; j<=n; j++) {
        const next = buf.point(at(j/n,r1 ? 1 : 0), c || colour);
        if (r1) buf.idx.push(tip,next,prev);
        else buf.idx.push(prev,next,tip);
        prev = next;
      }
    }
  }
}

const ivory = tone(0xbab5ae), carved = tone(0x958d85), white = tone(0xdad4c9);
const stone = tone(0x877f79), joint = tone(0x746e68);
const red = tone(0x7d2416), redLit = tone(0x903121), redDark = tone(0x451615);
const blue = tone(0x102849), azure = tone(0x113e68), teal = tone(0x15514a);
const mint = tone(0x4b8071), deep = tone(0x0b2336), navy = tone(0x0a1c37);
const gold = tone(0xd2983c), oldGold = tone(0x83522a), gilt = tone(0xffd676);

function terraces(marble) {
  // A quadrant runs from one flight of steps to the next.
  for (let level=0; level<3; level++) {
    const R = [45.4,39.8,34.1][level], y = 2.1*level, top = y+2.1;
    const quarter = tau/4;
    const lathe = (p,c=ivory) => turn(marble,c,p,0,quarter,64);
    lathe([
      [0,y],[R+.08,y],[R+.08,y+.14],[R-.03,y+.21,carved],
      [R-.03,y+.34],[R-.18,y+.44,stone],[R-.18,top-.48],
      [R-.08,top-.38,carved],[R-.08,top-.24,joint],[R+.06,top-.21],
      [R+.06,top-.06],[R,top],[R-.84,top],[R-.84,top-.05,joint],[0,top-.05]
    ]);
    // Slightly darken flagstones at the foot of the next wall or podium.
    const inner = level===2 ? 11.8 : R-5.9;
    const rows = level===2 ? 20 : 5;
    const dr = (R-.85-inner)/rows;
    for (let j=0; j<rows; j++) {
      const r = inner + dr*j;
      const n = Math.round(quarter*r/1.64);
      for (let i=0;i<n;i++) {
        const a = i*quarter/n+.009/r, b = (i+1)*quarter/n-.009/r;
        const shadow = level===2 ? .57*Math.exp(-Math.max(0,r-13.38)/1.69) : .32*Math.exp(-j*.93);
        const k = .928+.071*sin(5.13*i+j*37+1.31*i*j)-shadow;
        turn(marble,tone(level===2 ? 0x747475 : 0x928f8b,k),
          [[r+dr-.018,top-.028],[r,top-.028]],a,b,2);
      }
    }
    // Each marble panel is framed by a coping and an open slot below the rail.
    const radius = R-.41;
    const start = asin(4.22/radius);
    const count = Math.round((quarter-2*start)*radius/2.05);
    const step = (quarter-2*start)/count;
    const span = 2*radius*sin(step/2);
    for (let i=0; i<=count; i++) {
      const a = start+i*step;
      post(marble,a,0,top,radius);
      if (i===count) break;
      const mid = a+step/2;
      const z = radius*cos(step/2);
      const slab = (c,s,h,d,off=0) => block(marble,c,mid,0,top+s,z+off,span-.16,h,d);
      slab(carved,.14,.28,.32);
      slab(ivory,.43,.37,.16);
      slab(white,.635,.077,.224);
      slab(white,.856,.15,.215);
      for (const side of [-1,1]) {
        block(marble,carved,mid,side*span*.278,top+.715,z,.105,.22,.152);
        // Recessed cartouche on each face.
        block(marble,carved,mid,0,top+.431,z+side*.087,span-.54,.222,.022);
        block(marble,ivory,mid,0,top+.431,z+side*.103,span-.61,.157,.016);
      }
      // Projecting drains cast a broken shadow line below the coping.
      block(marble,carved,a,0,top-.335,R+.13,.252,.206,.61);
      block(marble,ivory,a,0,top-.315,R+.44,.32,.135,.196);
      block(marble,stone,a,0,top-.399,R+.49,.189,.053,.144);
    }

    const z = Math.sqrt(radius*radius-4.22*4.22);
    const run = 4.47, pitch = Math.atan2(2.1,run);
    const length = Math.hypot(run,2.1);
    for (let s=0; s<9; s++) {
      const h = 2.1*(9-s)/9;
      const k = z+(s+.5)*run/9;
      block(marble,carved,0,0,y+h/2,k,8.36,h,run/9+.001);
      block(marble,white,0,0,y+h-.043,k+.031,8.36,.086,run/9+.047);
    }
    for (const side of [-1,1]) {
      const x = side*4.22;
      for (const [height,h,w,c] of [[.043,.39,.41,carved],[.35,.385,.197,ivory],[.58,.1,.25,white],[.816,.14,.226,white]]) {
        block(marble,c,0,x,y+1.05+height,z+run/2,w,h,length,0,pitch);
      }
      for (let j=1; j<=3; j++) post(marble,0,x,top-j*.7,z+run*j/3);
    }
  }
}

function post(buf,a,x,y,z) {
  block(buf,ivory,a,x,y+.515,z,.28,1.03,.28);
  block(buf,white,a,x,y+1.024,z,.349,.096,.349);
  turn(buf,ivory,[[.12,1.06],[.165,1.14],[.15,1.28],[.076,1.36],[0,1.394]],0,tau,8,radial(a,x,y,z));
}

function imperialWay(buf) {
  for (let i=0; i<3; i++) {
    const r = [45.4,39.8,34.1][i]-.41;
    const z = Math.sqrt(r*r-4.22**2);
    const y = i*2.1+1.05;
    const length = Math.hypot(4.47,2.1), pitch = Math.atan2(2.1,4.47);
    const ramp = (c,x,h,v,w,d,l) =>
      block(buf,c,0,x,y+h*cos(pitch)-v*sin(pitch),z+2.235+v*cos(pitch)+h*sin(pitch),w,d,l,0,pitch);
    ramp(stone,0,.16,0,2.45,.226,length);
    for (const side of [-1,1]) {
      ramp(ivory,side*1.18,.189,0,.202,.285,length+.084);
      ramp(white,side*.996,.275,0,.065,.057,length);
    }
    // Shallow rippling relief within the sloping stone border.
    for (let j=0; j<28; j++) {
      const v = (j-13.5)*.16;
      ramp(carved,.39*sin(j*.45),.287,v,1.01-.29*cos(j*.9),.061,.164);
      ramp(ivory,.55*sin(j*.45),.321,v,.25+.116*sin(j*.68),.035,.164);
    }
  }
}

// The lower and middle hips join the two painted drums. The top roof
// continues up to the gilt crown. Each barrel tile has a convex section
// and a round cap, with dark glazed channels between adjacent ribs.
function roof(tile,wood,metal,R,y,rise,inner,ribs) {
  const start = -bay/2, end = bay/2, n = ribs*2;
  const strip = (p,c) => turn(tile,c,p,start,end,n);
  const height = t => y+rise*(.38*t+.62*t*t);
  const radius = t => R-(R-inner)*t;
  const rows = inner<2 ? 15 : 9;
  const glaze = tone(0x0c2145);
  strip([[inner-.08,y-.235],[R-.15,y-.235],[R-.05,y-.155],[R,y]],navy);
  tile.surface(n,rows,(u,v)=>polar(start+bay*u,radius(v),height(v)),
    (u,v)=>tone(0x0c2044,1+.12*cos(u*ribs*tau)-.29*v));
  strip([[inner,height(1)],[inner-.255,height(1)+.055],[inner-.255,y-.25]],glaze);
  for (let i=0; i<ribs; i++) {
    const a = start+(i+.5)*bay/ribs;
    const c = tone(0x19365e,1+.16*sin(82*i));
    const w = .102;
    tile.surface(4,rows,(u,t)=>{
      const s = (u-.5)*Math.PI;
      const width = w*(.085+.915*radius(t)/R);
      return radial(a,width*sin(s),height(t)+cos(s)*width*1.22-.007,radius(t));
    },c);
    // Eaves tile noses with a circular highlight and a pendant drip tile.
    const disk = (z,r,colour) => {
      const p = tile.point(radial(a,0,y-.008,z),colour);
      for (let j=0; j<8; j++)
        tile.point(radial(a,r*cos(j*tau/8),y-.008+r*sin(j*tau/8),z),colour);
      for (let j=0; j<8; j++) tile.idx.push(p,p+j+1,p+(j+1)%8+1);
    };
    disk(R+.006,.114,tone(0x245381));
    disk(R+.013,.073,navy);
    const between = a+bay/(2*ribs);
    block(tile,glaze,between,0,y-.145,R-.055,.16,.16,.086,Math.PI/4);
  }
  // Exposed rafter tips in two courses under each overhang.
  const shade = tone(0x142635);
  turn(wood,shade,[
    [inner-.3,y-2.02],[R-1.08,y-.624],[R-.18,y-.435],[R-.14,y-.20],[inner-.3,y-.20]
  ],start,end,n);
  turn(wood,blue,[[R-.21,y-.39],[R-.11,y-.374],[R-.11,y-.299,teal],[R-.10,y-.24]],start,end,n);
  for (let i=0; i<ribs; i++) {
    const a = start+(i+.5)*bay/ribs;
    block(wood,i%2 ? teal : blue,a,0,y-.606,R-1.26,.141,.145,2.12,0,-.155);
    block(metal,oldGold,a,0,y-.445,R-.202,.097,.095,.039);
  }
}

// A painted architrave divided into central panels, lozenge medallions,
// end scrolls and fine gilded fillets.
function frieze(wood,metal,r,y,h) {
  const band = (z,h0,h1,c,buf=wood) =>
    turn(buf,c,[[r-.2,y+h0*h],[r+z,y+h0*h],[r+z,y+h1*h],[r-.2,y+h1*h]],-bay/2,bay/2,18);
  band(.00,0,1,blue);
  band(.04,.01,.131,teal);
  band(.03,.79,.945,teal);
  band(.061,.125,.154,oldGold,metal);
  band(.06,.754,.79,gilt,metal);
  band(.11,.91,1,redDark);
  for (let i=-2; i<=2; i++) {
    const a = i*bay/5, span = r*bay/5;
    const panel = (buf,c,w,t,d,roll=0) =>
      block(buf,c,a,0,y+.453*h,r+d,w,t,.036,roll);
    panel(wood,i%2 ? teal : azure,span*.937,.516*h,.018);
    panel(metal,oldGold,span*.859,.364*h,.041);
    panel(wood,i%2 ? blue : deep,span*.782,.294*h,.064);
    panel(metal,gilt,.265*h,.265*h,.084,Math.PI/4);
    panel(wood,mint,.171*h,.171*h,.107,Math.PI/4);
    for (const side of [-1,1]) {
      block(metal,gold,a,side*span*.245,y+.451*h,r+.092,span*.165,.039*h,.022,side*.35);
    }
  }
}

function brackets(wood,metal,r,R,y) {
  const count = 6;
  const span = bay*r/count;
  for(let i=0; i<count; i++) {
    const a = -bay/2+bay*i/count;
    // Interlocked arms step out towards the eaves with each course.
    for(let j=0; j<3; j++) {
      const reach = (R-r-1.08)*(.26+.37*j);
      const height = y-1.864+j*.374;
      const w = span*(.426+j*.195);
      block(wood,deep,a,0,height-.087,r+.075+reach/2,.218,.21,reach+.41);
      block(wood,j%2 ? azure : teal,a,0,height+.028,r+reach,w,.206,.249);
      block(wood,j%2 ? mint : azure,a,0,height+.07,r+reach+.14,w,.058,.05);
      for (const side of [-1,1]) {
        block(wood,j%2 ? blue : teal,a,side*w*.395,height+.198,r+reach,.202,.191,.298);
        block(metal,oldGold,a,side*w*.395,height+.244,r+reach+.156,.173,.071,.027);
      }
      block(metal,gold,a,0,height-.06,r+reach+.287,.138,.138,.041,Math.PI/4);
    }
    block(wood,teal,a,0,y-1.52,R-1.87,.22,.205,2.14,0,-.45);
    block(wood,redDark,a,0,y-1.07,R-.905,.225,.181,.236,0,-.45);
    block(metal,gold,a,0,y-1.06,R-.768,.109,.118,.056);
  }
}

function hallBay(wood,metal,stonework) {
  const a = -bay/2, b = bay/2;
  turn(stonework,ivory,[
    [0,6.27],[13.45,6.27],[13.45,6.48],[13.28,6.51,carved],
    [13.28,6.683],[13.13,6.74],[12.97,6.74,stone],[0,6.74]
  ],a,b,16);
  // Outer ring of twelve vermilion pillars, with stone plinths and painted necks.
  turn(wood,red,[
    [.425,6.966],[.404,11.93,redDark],[.402,12.18,teal],[.422,12.27,blue],
    [.414,12.59],[.485,12.671],[.485,13.2]
  ],0,tau,16,polar(a,12.22,0));
  turn(stonework,ivory,[
    [.60,6.74],[.6,6.85],[.51,6.96],[.49,7.065],[.419,7.105]
  ],0,tau,16,polar(a,12.22,0));
  for (const y of [12.147,12.358,12.604])
    turn(metal,gold,[[.426,y],[.426,y+.048]],0,tau,16,polar(a,12.22,0));
  const belt = (r,bottom,top,c) => turn(wood,c,[[r,bottom],[r,top]],a,b,24);
  for (const [r,base,y] of [[12.19,12.49,15.89],[9.27,18.69,21.52],[6.76,24.35,27.15]]) {
    belt(r-.13,base,y,deep);
    frieze(wood,metal,r,base,1.03);
    const R = r===12.19 ? 16.05 : r===9.27 ? 13.34 : 10.54;
    brackets(wood,metal,r,R,y);
    belt(r+.096,base-.047,base+.034,redDark);
    belt(R-1.19,y-.888,y-.592,blue);
  }
  frieze(wood,metal,12.14,11.765,.764);
}

function doors(wood,metal) {
  const z = 11.45, width = 6.14/6;
  block(wood,redDark,0,0,9.52,z-.146,6.15,5.58,.206);
  for (let pane=0;pane<6;pane++) {
    const x = (pane-2.5)*width;
    const panel = (c,y,w,h,d,off=0) => block(wood,c,0,x+off,y,z+d,w,h,.07);
    panel(red,7.58,width-.047,1.55,0);
    panel(redDark,7.665,width-.18,1.165,.032);
    panel(red,7.665,width-.256,1.08,.061);
    panel(tone(0x291d22),9.972,width-.082,2.966,.002);
    for(const side of [-1,1]) {
      panel(redLit,9.254,.074,4.99,.114,side*width*.449);
      panel(red,9.938,.044,2.951,.09,side*.28);
      panel(redLit,9.938,.036,2.951,.095,side*.129);
      block(metal,oldGold,0,x+side*.326,8.421,z+.17,.104,.156,.049);
    }
    for (const y of [6.883,8.29,8.574,11.37,11.614]) panel(redLit,y,width-.063,.106,.12);
    for (let j=0;j<8;j++) panel(red,8.78+j*.333,width-.087,.039,.091);
    for (let j=0;j<4;j++) {
      const middle = 9.055+j*.595;
      for (const side of [-1,1]) for (const up of [-1,1]) {
        block(wood,redLit,0,x+side*.144,middle+up*.144,z+.136,.437,.054,.035,-side*up*Math.PI/4);
      }
    }
    block(metal,oldGold,0,x,7.686,z+.126,.205,.205,.038,Math.PI/4);
  }
}

function plaque(wood,metal) {
  const y = 24.76, r = 9.56;
  const firstWood = wood.pos.length, firstMetal = metal.pos.length;
  block(wood,deep,0,0,y,r,1.91,4.014,.318);
  block(metal,oldGold,0,0,y,r+.13,1.926,3.97,.124);
  block(wood,blue,0,0,y,r+.161,1.578,3.686,.123);
  block(metal,gilt,0,0,y,r+.211,1.418,3.53,.058);
  block(wood,tone(0x092553),0,0,y,r+.239,1.335,3.462,.051);
  for (let i=-4;i<=4;i++) {
    for (const side of [-1,1]) {
      block(metal,gold,0,.93*side,y+i*.41,r+.187,.285,.308,.126,Math.PI/4);
      block(metal,gilt,0,.932*side,y+i*.41,r+.281,.127,.199,.078,-.32);
    }
  }
  // Hand-drawn strokes in the plane of the plaque. No font or canvas needed.
  const glyphs = [
    [[1,0,2,1.3],[0,2,3.7,2,2.1,4.3,0,6.4],[2.1,4.3,2.1,10],[2.2,4.4,4,6.3],
     [9.3,.4,5.1,1.8,5,6.2,4.7,8.2,3.6,9.7],[5.1,4,10,4],[7.9,4.1,7.9,10]],
    [[2.7,0,1.6,2.2,.2,3.8],[2,1.6,9.3,1.6],[2.1,4.2,8.8,4.2],[2.2,4.3,2.2,7],
     [.1,7.1,10,7.1],[5.8,1.8,5.8,10]],
    [[1,1,1,6.5,.1,9.8],[1,1,5.1,1,5.1,2.8,1,2.8],[1,5,5.4,5],[1,7.2,5.5,7.2],
     [2.3,3.2,2.3,7.1],[4.2,3.2,4.2,7.1],[2.6,8,1.4,9.7],[3.9,8,5,9.3],
     [5.8,4.4,6.7,3,6.7,1,8.6,1,8.6,3.8,9.9,3.8],[5.9,5.3,9.2,5.3,8,7.6,5.7,9.8],
     [6.2,5.5,7.3,7.6,9.9,9.8]]
  ];
  glyphs.forEach((paths,row)=>{
    for(const p of paths) for (let i=2; i<p.length; i+=2) {
      const ax=p[i-2], ay=p[i-1], bx=p[i], by=p[i+1];
      const size = .101;
      block(metal,gilt,0,((ax+bx)/2-5)*size,y+(1-row)*1.119+(5-(ay+by)/2)*size,
        r+.293,Math.hypot(bx-ax,by-ay)*size+.035,.072,.046,Math.atan2(ay-by,bx-ax));
    }
  });
  // Leave clearance between the tablet and the sloping hip below it.
  for (const [buf,start] of [[wood,firstWood],[metal,firstMetal]]) {
    for (let i=start+1; i<buf.pos.length; i+=3) buf.pos[i] = y + (buf.pos[i]-y)*.885;
  }
}

function crown(metal,glaze) {
  turn(glaze,blue,[[1.93,33.84],[1.78,34.56],[1.48,34.87],[1.06,35.04]],0,tau,72);
  turn(metal,gold,[
    [1.59,34.76],[1.67,34.867],[1.615,34.955,oldGold],[1.451,35.017],
    [1.416,35.216],[1.281,35.426],[.994,35.608],[.836,35.638,oldGold],
    [.811,35.729],[.937,35.756],[.918,35.869],[.584,35.938],[.527,36.143],
    [.698,36.219],[.686,36.314],[.451,36.369],[.421,36.535],
    [.569,36.667],[.693,36.912],[.717,37.176],[.628,37.469],
    [.496,37.691],[.267,37.871],[.147,38.005],[0,38.1]
  ],0,tau,48);
  for (let i=0; i<28; i++) {
    const a=i*tau/28;
    block(metal,gilt,a,0,35.32,1.31,.133,.21,.586,0,.632);
  }
}

export function createModel() {
  const root = new T.Group();
  root.name = 'Qiniandian';
  root.scale.setScalar(.046);
  const finish = (name,roughness,metalness=0) =>
    new T.MeshStandardMaterial({name,vertexColors:true,roughness,metalness});
  const marble = finish('White marble and paving',.87);
  const lacquer = finish('Mineral paint and vermilion lacquer',.58);
  const bronze = finish('Gilded bronze',.327,.62);
  const glazed = finish('Cobalt glazed clay',.425,.19);
  const repeat = (data,name,mat,count,omitEntrance=false) => {
    const proto = data.mesh(name,mat);
    for(let i=0; i<count; i++) {
      if (omitEntrance && i===0) continue;
      const mesh = proto.clone();
      mesh.name = name+'_'+i;
      mesh.rotation.y = i*tau/count;
      root.add(mesh);
    }
  };
  const terrace = new Batch(), relief = new Batch();
  terraces(terrace);
  // Trim the buried ends of the sloping stair curbs at ground level.
  for (let i=1; i<terrace.pos.length; i+=3) terrace.pos[i] = Math.max(0,terrace.pos[i]);
  imperialWay(relief);
  repeat(terrace,'Terraces',marble,4);
  repeat(relief,'ImperialWay',marble,2);
  const entry = new Batch();
  for (let i=0; i<3; i++) {
    const h = .461-i*.154;
    block(entry,carved,0,0,6.272+h/2,13.14+i*.368,5.27,h,.471);
    block(entry,ivory,0,0,6.252+h,13.15+i*.368,5.27,.044,.479);
  }
  repeat(entry,'EntranceSteps',marble,1);

  const wood = new Batch(), metal = new Batch(), stonework = new Batch(), tile = new Batch();
  hallBay(wood,metal,stonework);
  roof(tile,wood,metal,16.05,15.89,3.013,9.06,26);
  roof(tile,wood,metal,13.34,21.52,3.063,6.54,22);
  roof(tile,wood,metal,10.54,27.15,7.88,1.269,18);
  repeat(tile,'GlazedEaves',glazed,12);
  repeat(wood,'Brackets',lacquer,12);
  repeat(metal,'PaintedOrnaments',bronze,12);
  repeat(stonework,'Plinth',marble,12);

  const lattice = new Batch(), fittings = new Batch();
  doors(lattice,fittings);
  repeat(lattice,'Lattice',lacquer,12,true);
  repeat(fittings,'DoorStuds',bronze,12,true);

  const front = new Batch(), gilding = new Batch(), cap = new Batch();
  // A recessed entrance in the southern bay reveals a pair of inner columns.
  block(front,tone(0x170f12),0,0,9.3,6.91,8.76,5.57,.212);
  for (const s of [-1,1]) {
    block(front,redDark,0,s*2.945,9.29,9.31,.19,5.19,4.61);
    turn(front,redDark,[[.462,6.71],[.451,11.946]],0,tau,16,[s*1.86,0,8.59]);
    block(front,red,0,s*2.707,9.31,11.61,.279,5.27,.326);
    block(front,red,0,s*2.358,9.31,11.463,.477,5.27,.203);
  }
  block(front,tone(0x302728),0,0,6.716,9.09,5.54,.063,4.737);
  block(front,redDark,0,0,11.617,11.598,6,.325,.5);
  block(front,red,0,0,6.895,11.604,5.81,.331,.298);
  plaque(front,gilding);
  crown(gilding,cap);
  repeat(front,'SouthEntrance',lacquer,1);
  repeat(gilding,'GoldenFinialAndInscription',bronze,1);
  repeat(cap,'CrownBase',glazed,1);
  return { root };
}
