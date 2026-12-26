import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// The chassis and each moving assembly are batched separately. All dimensions
// are in road units. +Z is the nose, with the winding spindle at the rear.
export function createVan() {
  const PI = Math.PI, H = PI/2, V = (x,y,z) => new T.Vector3(x,y,z);
  const root = new T.Group(), body = new T.Group(), key = new T.Group();
  root.name = 'Chestnut • No. 7';
  root.add(body);
  const mat = (roughness,metalness,opts) => new T.MeshStandardMaterial({roughness,metalness,vertexColors:true,...opts});
  const enamel = mat(.32,.16), glass = mat(.17,.49,{envMapIntensity:1.4});
  const gilt = mat(.32,.72,{envMapIntensity:1.25}), matte = mat(.74,.02);
  const stop = mat(.24,.09,{emissive:0xff1d04,emissiveIntensity:.6});
  const beam = mat(.21,.15,{emissive:0xffdb86,emissiveIntensity:1.26});
  // Tiny chips along curved edges, and a dustier finish low on the doors.
  enamel.onBeforeCompile = shader => {
    const vary = 'varying vec3 vPaint; varying vec3 vPaintN;\n';
    shader.vertexShader = vary + shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vPaint = position; vPaintN = normal;
    `);
    shader.fragmentShader = vary + shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      vec3 flake = fract(floor(vPaint*220.) * vec3(.1031,.11369,.13787));
      flake += dot(flake, flake.yzx+19.19);
      float grain = fract((flake.x + flake.y)*flake.z);
      vec3 an = abs(vPaintN);
      float edge = 1.-smoothstep(.88,.995,max(an.x,max(an.y,an.z)));
      float dust = 1.-smoothstep(.23,.70,vPaint.y);
      float scuff = edge * smoothstep(.92,1.,grain);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.20,.11,.061), scuff*.72+dust*grain*.36);
      roughnessFactor += dust*.16+grain*.04;
    `);
  };
  const red=0xd23721, deep=0x851e13, milk=0xffe6bc, gold=0xf6b74f, patina=0x915124, chrome=0xd6d2bc,
    gasket=0x352722, steel=0x594941, pane=0x183237, black=0x231e1c;
  let parts = new Map();
  function add(g, m, c, x=0,y=0,z=0, rx=0,ry=0,rz=0) {
    if(g.index) g = g.toNonIndexed();
    g.deleteAttribute('uv');
    const color = new T.Color(c), cols = new Float32Array(3*g.attributes.position.count);
    for(let i=0;i<cols.length;i+=3) color.toArray(cols,i);
    g.setAttribute('color',new T.BufferAttribute(cols,3));
    g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)));
    g.translate(x,y,z);
    if(!parts.has(m)) parts.set(m,[]);
    parts.get(m).push(g);
    return g;
  }
  function flush(group) {
    parts.forEach((list,m) => {
      const mesh = new T.Mesh(mergeGeometries(list),m);
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
    });
    parts.clear();
  }
  function box(m,c,x,y,z,w,h,d,r=0,rx=0,ry=0,rz=0) {
    const g = r ? new RoundedBoxGeometry(w,h,d,r>.06?3:1,r) : new T.BoxGeometry(w,h,d);
    return add(g,m,c,x,y,z,rx,ry,rz);
  }
  function plate(m,c,x,y,z,w,h,r,d,ry=0,rx=0) {
    const a=w/2,b=h/2;
    const path = new T.Shape();
    path.moveTo(a-r,-b);
    path.absarc(a-r,-b+r,r,-H,0);
    path.absarc(a-r,b-r,r,0,H);
    path.absarc(-a+r,b-r,r,H,PI);
    path.absarc(-a+r,-b+r,r,PI,PI+H);
    path.closePath();
    const geom = new T.ExtrudeGeometry(path,{depth:d,curveSegments:3,bevelEnabled:false});
    geom.translate(0,0,-d/2);
    return add(geom,m,c,x,y,z,rx,ry);
  }
  function rod(m,c,a,b,r,s=8) {
    const dir = b.clone().sub(a), p = a.clone().lerp(b,.5);
    const g = new T.CylinderGeometry(r,r,dir.length(),s);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),dir.normalize()));
    return add(g,m,c,p.x,p.y,p.z);
  }
  function oval(m,c,x,y,z,w,h,d,s=12) {
    return add(new T.SphereGeometry(1,s,Math.round(.66*s)).scale(w,h,d),m,c,x,y,z);
  }
  function hoop(m,c,x,y,z,r,t,ry=0,n=24) {
    return add(new T.TorusGeometry(r,t,8,n),m,c,x,y,z,0,ry);
  }
  function lathe(m,c,profile,n=24,rz=0) {
    return add(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),n),m,c,0,0,0,0,0,rz);
  }

  // Pressed body panels and stepped rain gutter.
  box(matte,black,0,.267,0,1.14,.18,2.25,.065);
  box(enamel,red,0,.565,0,1.376,.637,2.38,.101);
  box(enamel,milk,0,1.151,0,1.358,.709,2.358,.141);
  plate(enamel,deep,0,.853,0,1.394,2.389,.117,.049,0,H);
  plate(gilt,gold,0,.887,0,1.393,2.393,.117,.022,0,H);
  plate(enamel,milk,0,.907,0,1.38,2.383,.112,.025,0,H);
  plate(matte,gasket,0,1.471,0,1.381,2.37,.154,.035,0,H);
  box(enamel,milk,0,1.517,0,1.401,.16,2.379,.078);
  plate(gilt,chrome,0,1.484,0,1.41,2.387,.113,.024,0,H);
  // Curved corner window seals, metal reveal and smoked panes.
  function windowAt(x,y,z,w,h,r,angle) {
    for (const [i,m,c,t] of [[0,gilt,chrome,.003],[.012,matte,gasket,.012],[.035,glass,pane,.017]]) {
      plate(m,c,x+Math.sin(angle)*t,y,z+Math.cos(angle)*t,w-2*i,h-2*i,r-i,.016,angle);
    }
  }
  windowAt(0,1.2,-1.179,.984,.422,.109,PI);
  windowAt(0,1.19,1.179,1.142,.466,.108,0);
  rod(gilt,chrome,V(0,.963,1.21),V(0,1.42,1.21),.015);
  // Flat split windscreen wipers and a centered flying-letter badge.
  for (const s of [-1,1]) {
    rod(matte,steel,V(s*.27,.963,1.213),V(s*.435,1.104,1.213),.011);
    rod(matte,black,V(s*.251,1.034,1.219),V(s*.526,1.151,1.219),.014);
    windowAt(s*.679,1.196,.664,.786,.451,.096,s*H);
    windowAt(s*.679,1.205,-.128,.594,.41,.086,s*H);
    // Driver's doors.
    plate(enamel,deep,s*.689,.607,.658,.812,.467,.058,.01,s*H);
    plate(enamel,red,s*.695,.607,.658,.779,.445,.055,.011,s*H);
    box(gilt,chrome,s*.708,.795,.385,.039,.036,.166,.014);
    box(gilt,patina,s*.683,1.177,.227,.011,.526,.013);
    box(gilt,patina,s*.683,1.177,-.49,.011,.526,.013);
    // Side letter and printed speed stripes.
    plate(enamel,milk,s*.683,1.196,-.774,.401,.26,.033,.012,s*H);
    for (const k of [-1,1]) {
      rod(enamel,red,V(s*.693,1.298,-.774+.172*k),V(s*.693,1.172,-.774),.014);
      rod(enamel,red,V(s*.693,1.086,-.774+.172*k),V(s*.693,1.212,-.774+.064*k),.009);
    }
    box(enamel,red,s*.69,1.339,-.774,.016,.026,.38);
    box(enamel,red,s*.69,1.049,-.774,.016,.026,.38);
    // Door mirror.
    rod(gilt,chrome,V(.658*s,.993,.992),V(.79*s,1.072,.921),.016);
    oval(gilt,chrome,s*.796,1.103,.925,.086,.102,.045);
    oval(glass,0x819090,s*.796,1.103,.897,.073,.09,.022);
    // Quarter panel seams, hinges and twin lamps.
    box(matte,deep,s*.493,.608,-1.191,.014,.54,.008);
    box(matte,0x986a4d,s*.523,1.182,-1.18,.011,.52,.008);
    for (const y of [.67,1.315]) {
      box(gilt,chrome,s*.524,y,-1.199,.074,.036,.029,.01);
      rod(gilt,chrome,V(s*.524,y-.032,-1.222),V(s*.524,y+.032,-1.222),.014);
    }
    plate(matte,gasket,s*.563,.584,-1.184,.189,.366,.091,.049);
    plate(gilt,chrome,s*.563,.584,-1.211,.173,.35,.084,.022);
    for(const [y,c,r,m] of [[.66,0xfa2510,.07,stop],[.486,0xffa21d,.058,enamel]]) {
      hoop(gilt,steel,s*.563,y,-1.229,r,.011);
      oval(m,c,s*.563,y,-1.233,r,r,.046,16);
      oval(m,0xffd281,s*.563-.019,y+.023,-1.273,.021,.01,.006,8);
    }
    // Headlamp bezels.
    oval(gilt,chrome,s*.458,.684,1.182,.153,.153,.075,18);
    hoop(gilt,steel,s*.458,.684,1.239,.122,.012);
    oval(beam,0xffe89e,s*.458,.684,1.249,.113,.113,.054,18);
    oval(enamel,0xff9012,s*.458,.459,1.195,.069,.042,.024);
    // Skirt and fenders.
    box(enamel,deep,s*.692,.307,0,.082,.094,.98,.03);
    box(gilt,chrome,s*.696,.276,0,.144,.049,.963,.019);
    for (const z of [-.734,.734]) {
      const arch = (mat,color,x,r,t) => add(new T.TorusGeometry(r,t,7,20,PI),mat,color,x*s,.273,z,0,H);
      arch(matte,gasket,.71,.326,.048);
      arch(enamel,red,.694,.36,.059);
      arch(gilt,chrome,.746,.358,.011);
    }
    box(gilt,chrome,0,.289,1.197*s,1.402,.108,.144,.043);
    box(matte,steel,0,.287,1.27*s,1.32,.024,.019,.009);
    for(const k of [-1,1]) {
      box(gilt,chrome,.373*k,.298,1.249*s,.079,.188,.09,.033);
    }
  }
  // Radiator and nose.
  plate(gilt,chrome,0,.55,1.191,.58,.332,.081,.043);
  plate(matte,black,0,.55,1.216,.542,.302,.069,.01);
  for (let i=-4;i<=4;i++) box(gilt,chrome,i*.054,.55,1.227,.016,.276,.018,.007);
  plate(gilt,gold,0,.786,1.2,.199,.103,.027,.032);
  for(const s of [-1,1]) {
    rod(matte,gasket,V(.077*s,.82,1.219),V(0,.773,1.219),.007);
    for(let j=0;j<3;j++) box(gilt,gold,s*(.19-j*.02),.815-j*.032,1.196,.155-j*.04,.015,.024,.006);
  }
  // Rear brass winged insignia and letter-slot registration badge.
  for(const s of [-1,1]) {
    for(let j=0;j<3;j++) box(gilt,gold,s*(.283-j*.032),.715-j*.048,-1.202,.252-j*.062,.024,.025,.009);
    box(gilt,chrome,s*.45,1.422,-1.18,.081,.029,.022,.009);
  }
  plate(gilt,gold,0,.434,-1.208,.406,.163,.025,.022);
  plate(enamel,0x203e39,0,.434,-1.222,.379,.14,.02,.013);
  plate(enamel,milk,0,.434,-1.232,.159,.092,.011,.007);
  for (const s of [-1,1]) {
    rod(matte,deep,V(.07*s,.473,-1.237),V(0,.424,-1.237),.007);
    oval(gilt,gold,.155*s,.434,-1.231,.012,.012,.01,8);
  }
  // Spindle collar.
  for (const [z,r,c] of [[-1.19,.152,steel],[-1.214,.131,patina],[-1.24,.107,gold],[-1.269,.068,steel]])
    rod(gilt,c,V(0,.8,z),V(0,.8,z-.033),r,24);
  hoop(gilt,gold,0,.8,-1.227,.133,.009);
  rod(gilt,gold,V(0,.8,-1.29),V(0,.8,-1.42),.047,16);

  // Load platform, oak runners, bent brass rails and feet.
  for(const z of [-.77,.346]) {
    for(const s of [-1,1]) {
      box(matte,gasket,s*.493,1.604,z,.095,.026,.117,.013);
      rod(gilt,chrome,V(s*.493,1.597,z),V(s*.493,1.853,z),.021);
      oval(gilt,gold,s*.493,1.856,z,.031,.031,.031,8);
    }
    box(gilt,chrome,0,1.676,z,1.089,.052,.064,.019);
  }
  for(let i=-3;i<=3;i++) {
    box(matte,i%2?0x905230:0xb77943,i*.14,1.712,-.212,.12,.038,1.259,.011);
    for(const z of [-.77,.346]) rod(gilt,chrome,V(i*.14,1.729,z),V(i*.14,1.737,z),.013,6);
  }
  for(const y of [1.754,1.852]) {
    const curve = new T.CurvePath();
    const corners = [[.539,.42],[-.539,.42],[-.539,-.845],[.539,-.845]].map(([x,z])=>V(x,y,z));
    for(let i=0;i<4;i++) {
      const a=corners[i], b=corners[(i+1)%4], c=corners[(i+2)%4];
      curve.add(new T.LineCurve3(a.clone().lerp(b,.087),b.clone().lerp(a,.087)));
      curve.add(new T.QuadraticBezierCurve3(b.clone().lerp(a,.087),b,b.clone().lerp(c,.087)));
    }
    add(new T.TubeGeometry(curve,88,.017,7,true),gilt,y>1.8?gold:chrome);
  }
  flush(body);

  // Biconcave brass winding key, its pivot mounted on the tailgate.
  body.add(key);
  key.position.set(0,.8,-1.407);
  for(const s of [-1,1]) {
    hoop(gilt,gold,s*.209,0,0,.151,.051,0,28);
    hoop(gilt,0xffcf72,s*.209,0,-.043,.144,.011,0,28);
  }
  rod(gilt,gold,V(0,0,-.059),V(0,0,.047),.112,26);
  hoop(gilt,0xffcf72,0,0,-.06,.095,.013);
  rod(gilt,patina,V(0,0,-.063),V(0,0,-.076),.053,6);
  box(matte,steel,0,0,-.076,.073,.012,.005,0,0,0,.35);
  flush(key);
  key.rotation.z = -.61;

  // Lathed rubber tires, steel rims and lug nuts.
  const wheels=[];
  const tire = new T.Group(), wr=.277;
  lathe(matte,0x292420,[[.14,-.095],[.233,-.095],[.264,-.079],[wr,-.052],[wr,.052],[.264,.079],[.233,.095],[.14,.095],[.14,-.095]],28,H);
  for(let i=0;i<26;i++) {
    const a=i*2*PI/26;
    box(matte,0x342d28,0,wr*Math.cos(a),wr*Math.sin(a),.141,.009,.042,0,a);
  }
  hoop(matte,0x403732,.094,0,0,.212,.007,H);
  rod(gilt,steel,V(-.102,0,0),V(.101,0,0),.156,24);
  hoop(gilt,milk,.099,0,0,.164,.022,H);
  oval(gilt,chrome,.104,0,0,.051,.11,.11,16);
  oval(gilt,red,.148,0,0,.022,.067,.067);
  for(let i=0;i<5;i++) {
    const a=i*2*PI/5;
    oval(gilt,gold,.102,.133*Math.cos(a),.133*Math.sin(a),.013,.013,.013,7);
  }
  flush(tire);
  for(const s of [-1,1]) for(const z of [-.734,.734]) {
    const steer = new T.Group(), wheel = tire.clone();
    root.add(steer); steer.add(wheel);
    steer.position.set(.622*s,wr,z);
    wheel.scale.x=s;
    wheels.push({steer,wheel,front:z>0});
  }

  // Each nut is separate cargo. The shell carries fine longitudinal ribs,
  // with four overlapping courses of scales on the cupule.
  const nut = new T.Group();
  const shell=lathe(matte,0xc07639,[[0,-.262],[.025,-.252],[.042,-.225],[.096,-.202],[.135,-.163],[.159,-.096],[.165,-.016],[.153,.078],[.125,.116],[0,.12]],30);
  const pos=shell.attributes.position, cols=shell.attributes.color;
  for(let i=0; i<pos.count; i++) {
    const x=pos.getX(i),z=pos.getZ(i),y=pos.getY(i);
    const rib = Math.sin(13*Math.atan2(z,x)+y)*.074;
    const mul = 1 + rib - .32*Math.max(0,y+.01)*8;
    cols.setXYZ(i,cols.getX(i)*mul,cols.getY(i)*mul,cols.getZ(i)*mul);
  }
  lathe(matte,0x59321b,[[0,.035],[.18,.038],[.185,.07],[.164,.126],[.105,.167],[.024,.189],[0,.187]],22);
  for(const [j,[n,r,y]] of [[18,.175,.071],[16,.155,.113],[14,.122,.145],[9,.077,.17]].entries()) {
    for(let k=0;k<n;k++) {
      const a=(k+j*.5)*2*PI/n;
      const cap=new T.OctahedronGeometry(1).scale(.036,.038,.026).rotateX(-j*.28).rotateY(a);
      add(cap,matte,[0x805433,0x8e5f3a,0x734325,0x673c24][(5*k+j)%4],Math.sin(a)*r,y,Math.cos(a)*r);
    }
  }
  rod(matte,0x482712,V(0,.17,0),V(.031,.252,-.021),.022);
  flush(nut);
  const cargoes = [[-.26,-.479,.31],[.238,-.462,-.55],[.037,.034,.94]].map(([x,z,a])=>{
    const obj=nut.clone();
    obj.position.set(x,1.898,z);
    obj.rotation.set(1.403,a,.18,'YXZ');
    body.add(obj); return obj;
  });

  let roll=0,travel=0,spin=0,velocity=0;
  function update(dt,speed,steer,brake,time,cargo=3,wind=false) {
    const v=Math.min(1,Math.abs(speed)/6), f=1-Math.exp(-dt*9);
    spin += dt*speed/wr;
    travel += dt*speed;
    for (const w of wheels) {
      if(w.front) w.steer.rotation.y += (.47*steer-w.steer.rotation.y)*f;
      w.wheel.rotation.x=spin;
    }
    velocity += (speed-velocity)*f;
    roll += (steer*v*.071-roll)*f;
    body.rotation.z = roll + Math.sin(travel*3.47)*.012*v;
    body.rotation.x = T.MathUtils.clamp((speed-velocity)*.027,-.064,.064) + Math.cos(travel*4.5)*.009*v;
    body.position.y = Math.sin(time*4.12)*.002 + v*(.011*Math.sin(travel*4.54)+.005*Math.sin(travel*7.8));
    key.rotation.z += dt*(wind ? -9.5 : speed*.24);
    stop.emissiveIntensity=brake?3.5:.58;
    for (let i=0;i<3;i++) {
      const obj=cargoes[i];
      obj.visible=i<cargo;
      obj.position.y=1.898+v*.013*(1+Math.cos(travel*5.4+i*2));
      obj.rotation.x = 1.403+.067*v*Math.sin(travel*4.1+i);
    }
  }
  return {root,update};
}
