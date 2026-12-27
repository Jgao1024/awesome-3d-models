import * as T from 'three';

import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { loadSource } from '../shared/source.js';

const dracoPath = new URL('../shared/three/examples/jsm/libs/draco/gltf/', import.meta.url).href;

export async function readModel(asset, mode) {
  if (mode === 'src') return loadSource(asset, new URL('./assets/'+asset.slug+'/',document.baseURI));
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const loader = new GLTFLoader();
  // 部分 GLB（如 Draco 压缩的 duck）需要解码器；普通 GLB 不会请求这些文件。
  const draco = new DRACOLoader();
  draco.setDecoderPath(dracoPath);
  loader.setDRACOLoader(draco);
  const gltf = await loader.loadAsync(asset.glbUrl);
  return {root:gltf.scene, clips:gltf.animations};
}

export function viewer(canvas, invalidate=()=>{}) {
  const renderer = new T.WebGLRenderer({canvas, antialias:true, alpha:true, preserveDrawingBuffer:false});

  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=.94;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene();
  const room = new RoomEnvironment();
  const pm = new T.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(room,.04).texture;
  scene.environmentIntensity = .63;
  room.dispose();
  pm.dispose();
  const key = new T.DirectionalLight(0xfff5ea,1.48);
  key.position.set(4,7,5);
  key.castShadow = true;
  Object.assign(key.shadow.camera,{near:.1,far:24,left:-3,right:3,top:3,bottom:-3});
  key.shadow.mapSize.set(1024,1024);
  key.shadow.radius = 11;
  key.shadow.normalBias = .005;
  const rim = new T.DirectionalLight(0xe4ebff,1.7);
  rim.position.set(-3,4,-3);
  scene.add(key,rim,new T.HemisphereLight(0xfffaff,0xddd5ff,.75));
  const floor = new T.Mesh(new T.PlaneGeometry(60,60),new T.ShadowMaterial({opacity:.105,color:0x2d295a}));
  floor.rotation.x = -Math.PI/2;
  floor.receiveShadow = true;
  scene.add(floor);
  const contact = document.createElement('canvas');
  contact.width=contact.height=256;
  const pen = contact.getContext('2d');
  const grad = pen.createRadialGradient(128,128,0,128,128,128);
  grad.addColorStop(0,'#28244057');
  grad.addColorStop(.52,'#28244022');
  grad.addColorStop(1,'#28244000');
  pen.fillStyle=grad;
  pen.fillRect(0,0,256,256);
  const shade = new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:new T.CanvasTexture(contact),transparent:true,depthWrite:false}));
  shade.rotation.x = -Math.PI/2;
  scene.add(shade);
  const camera = new T.PerspectiveCamera(24,1,.01,150);
  const controls = new OrbitControls(camera,canvas);
  controls.enablePan = false;
  controls.maxPolarAngle = Math.PI*.55;
  let model, mixer, action, clip, center, size, angle, elevation;
  let transition, inPreset=false, helpers=[], rotate=false;
  function clearHelpers(){
    for(const h of helpers){
      scene.remove(h);
      h.dispose();
    }
    helpers=[];
  }
  function configure(options) {
    if(!model) return;
    clearHelpers();
    const add=h=>{ helpers.push(h); scene.add(h); };
    const scale=Math.max(size.x,size.y,size.z);
    const gridColor=options.background==='dark'?0x858993:0xaab3c1;
    if(options.floorGrid){
      const grid=new T.GridHelper(scale*4,40,0x70829b,gridColor);
      grid.position.y=floor.position.y;
      grid.material.transparent=true;
      grid.material.opacity=.52;
      add(grid);
    }
    if(options.axes){
      const axes=new T.AxesHelper(scale*.8);
      axes.material.depthTest=false;
      axes.renderOrder=10;
      add(axes);
    }
    if(options.bones && model.hasBones) {
      const skeleton=new T.SkeletonHelper(model.root);
      skeleton.material.depthTest=false;
      skeleton.renderOrder=11;
      add(skeleton);
    }
    for(const material of model.materials) material.wireframe=options.wire;
    rotate=options.rotate;
    controls.autoRotateSpeed=1.25;
    renderer.toneMappingExposure=Number(options.exposure);
    floor.visible=shade.visible=options.shadow;
    key.castShadow=options.shadow;
    invalidate();
  }
  controls.addEventListener('change',invalidate);
  controls.addEventListener('start',()=>{transition=null;inPreset=false;});
  function focus(preset) {
    if(!preset && !inPreset) return;
    inPreset=!!preset;
    const start = controls.getAzimuthalAngle();
    const delta = (preset?.[0] ?? angle)-start;
    transition = {start,delta:Math.atan2(Math.sin(delta),Math.cos(delta)),at:performance.now()};
  }
  function fitDistance(){
    const width = Math.max(size.x,size.z);
    const h = Math.max(size.y*1.38,width*1.39/camera.aspect);
    const dist = h/(2*Math.tan(camera.fov*Math.PI/360)) + width*.5;
    // 高楼的取景距离可能超过默认远裁剪面，按模型尺寸放宽，避免被裁掉。
    camera.far = Math.max(150, dist*4);
    camera.updateProjectionMatrix();
    return dist;
  }
  function reset(yaw=angle, pitch=elevation) {
    if (!model) return;
    transition=null;
    inPreset=false;
    controls.target.copy(center);
    const dist=fitDistance();
    controls.minDistance=dist*.23;
    controls.maxDistance=dist*3;
    camera.position.setFromSphericalCoords(dist,Math.PI/2-pitch,yaw).add(center);
    controls.update();
  }
  function resize(reframe=false) {
    const {clientWidth:w,clientHeight:h}=canvas;
    if (!w||!h) return;
    // 限制超大视窗的绘图缓冲区，同时保留小视窗的 Retina 清晰度。
    renderer.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt(2300000/(w*h))));
    renderer.setSize(w,h,false);
    const oldFit=model && fitDistance();
    camera.aspect=w/h;
    camera.updateProjectionMatrix();
    if(reframe) reset();
    else if(oldFit) {
      // 变更比例时保留用户的观察方向和相对缩放。
      const fit=fitDistance();
      camera.position.sub(controls.target).multiplyScalar(fit/oldFit).add(controls.target);
      controls.minDistance=fit*.23;
      controls.maxDistance=fit*3;
      controls.update();
    }
    invalidate();
  }
  new ResizeObserver(()=>resize()).observe(canvas);
  function clear() {
    if (!model) return;
    clearHelpers();
    mixer.stopAllAction();
    mixer.uncacheRoot(model.root);
    scene.remove(model.root);
    model.root.traverse(o=>{
      if (!o.isMesh) return;
      o.geometry.dispose();
      for (const mat of [].concat(o.material)) {
        for (const value of Object.values(mat)) if (value?.isTexture) value.dispose();
        mat.dispose();
      }
    });
    model=null;
    clip=action=null;
    // 离开模型或切换深层链接时立即清除上一模型的绘图缓冲区。
    renderer.clear();
  }
  function show(next,asset,keepView=false) {
    clear();
    model=next;
    const {root}=model;
    model.materials=new Set();
    const geometries=new Set(), textures=new Set();
    let bones=0,meshes=0,triangles=0,vertices=0,skinned=0,morphs=0;
    root.traverse(o=>{
      if(o.isBone) bones++;
      if(!o.isMesh) return;
      o.castShadow=true;
      o.receiveShadow=false;
      if(o.isSkinnedMesh) skinned++;
      morphs+=o.morphTargetInfluences?.length||0;
      const g=o.geometry, instances=o.isInstancedMesh?o.count:1;
      meshes+=instances;
      vertices+=g.attributes.position.count*instances;
      triangles+=(g.index??g.attributes.position).count*instances/3;
      geometries.add(g);
      for(const m of [].concat(o.material)){
        model.materials.add(m);
        for(const value of Object.values(m)) if(value?.isTexture) textures.add(value);
      }
    });
    model.hasBones=bones>0;
    scene.add(root);
    mixer=new T.AnimationMixer(root);
    const bounds=new T.Box3().setFromObject(root,true);
    center=bounds.getCenter(new T.Vector3());
    size=bounds.getSize(new T.Vector3());
    model.summary={
      '尺寸（宽 × 高 × 深）':size.toArray().map(n=>+n.toFixed(3)).join(' × '),
      '三角面':triangles,'网格实例':meshes,'顶点（含复用）':vertices,
      '独立几何体':geometries.size,'材质':model.materials.size,'纹理':textures.size,
      '骨骼':bones,'蒙皮网格':skinned,'变形目标':morphs,
      '动画片段':model.clips.length,'动画轨道':model.clips.reduce((n,c)=>n+c.tracks.length,0),
    };
    floor.position.y=bounds.min.y-.006;
    shade.position.set(center.x,bounds.min.y-.002,center.z);
    shade.scale.set(size.x*1.45,size.z*1.48,1);
    [angle,elevation]=asset.camera ?? [.10,.065];
    if(!keepView) resize(true);
  }
  function select(index) {
    mixer.stopAllAction();
    clip=model.clips[index];
    if (!clip) return;
    if (!model.sample) action=mixer.clipAction(clip).reset().play();
    invalidate();
  }
  function render(time,dt=0) {
    if (!model) return;
    if (clip && model.sample) model.sample(clip.name,time);
    else if (action) mixer.setTime(time);
    if(transition) {
      const {start,delta,at}=transition;
      const t=T.MathUtils.smoothstep(performance.now()-at,0,550);
      camera.position.setFromSphericalCoords(controls.getDistance(),controls.getPolarAngle(),start+delta*t).add(center);
      controls.update();
      if (t===1) transition=null;
    }
    if(rotate && !transition){
      controls.autoRotate=true;
      controls.update(dt);
      controls.autoRotate=false;
    }
    renderer.render(scene,camera);
    return !!transition || rotate;
  }
  return {show,configure,clear,reset,render,select,resize,focus};
}
