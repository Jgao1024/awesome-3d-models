// 邮车「Chestnut · No. 7」动作拆解模块
// 作用：把原本混在 van.update() 里的一整块程序运动，拆成 6 个独立、可任选的动作。
// 两种用法：
//   1. 源码模式实时播放：new MotionPlayer(van).play('Drive')，每帧 player.update(dt)
//   2. 导出 GLB：bakeVanAnimations(van) 把同样的动作采样成标准 AnimationClip，内嵌进 .glb
//      之后在 Blender / 任何 Three.js 项目里用 AnimationMixer 按名字切换即可。

import * as THREE from 'three';

export const VAN_MOTIONS = [
  { name: 'Idle', label: '怠速待机', duration: 2.4, loop: true },
  { name: 'Drive', label: '巡航直行', duration: 0.8, loop: true },
  { name: 'TurnLeft', label: '左转行驶', duration: 0.8, loop: true },
  { name: 'TurnRight', label: '右转行驶', duration: 0.8, loop: true },
  { name: 'Brake', label: '刹车点头', duration: 1.0, loop: true },
  { name: 'WindUp', label: '蓄力上发条', duration: 2.0, loop: true },
];

const TAU = Math.PI * 2;
const RIG_CACHE = new WeakMap(); // 不用 userData 存引用，避免 GLTFExporter 遇到循环引用

// 给邮车内部零件起规范的名字（GLB 导出与动画轨道绑定都靠这些名字）
export function tagVanNodes(van) {
  const root = van.root || van;
  if (RIG_CACHE.has(root)) return RIG_CACHE.get(root);

  root.name = 'VanRoot';
  const body = root.children.find((c) => c.isGroup && Math.abs(c.position.y) < 1e-4);
  const steers = root.children
    .filter((c) => c.isGroup && Math.abs(c.position.y - 0.277) < 1e-3)
    .sort((a, b) => a.position.x - b.position.x || a.position.z - b.position.z);
  // 按位置标记：x 正为车辆左側（面朝 +Z 时左手边为 +X），z 正为车头
  const byKey = {};
  for (const s of steers) {
    const side = s.position.x > 0 ? 'L' : 'R';
    const row = s.position.z > 0 ? 'F' : 'R';
    const code = row + side; // FL, FR, RL, RR
    s.name = 'Steer' + code;
    const wheel = s.children.find((c) => c.isGroup);
    wheel.name = 'Wheel' + code;
    byKey['steer_' + code] = s;
    byKey['wheel_' + code] = wheel;
  }

  body.name = 'VanBody';
  const key = body.children.find((c) => c.isGroup && Math.abs(c.position.z + 1.407) < 1e-2);
  key.name = 'WindKey';
  const cargoes = body.children
    .filter((c) => c.isGroup && Math.abs(c.position.y - 1.898) < 1e-2)
    .sort((a, b) => a.position.x - b.position.x);
  cargoes.forEach((c, i) => { c.name = 'Cargo' + i; });

  const nodes = [root, body, key, ...Object.values(byKey).filter((n) => n.name.startsWith('Steer')), ...Object.values(byKey).filter((n) => n.name.startsWith('Wheel')), ...cargoes];
  const base = new Map();
  for (const n of nodes) {
    base.set(n, {
      pos: n.position.clone(),
      rot: new THREE.Euler(n.rotation.x, n.rotation.y, n.rotation.z, n.rotation.order),
      quat: n.quaternion.clone(),
    });
  }
  const rig = {
    root, body, key, cargoes, base,
    steerFL: byKey.steer_FL, steerFR: byKey.steer_FR, steerRL: byKey.steer_RL, steerRR: byKey.steer_RR,
    wheelFL: byKey.wheel_FL, wheelFR: byKey.wheel_FR, wheelRL: byKey.wheel_RL, wheelRR: byKey.wheel_RR,
  };
  RIG_CACHE.set(root, rig);
  return rig;
}

function resetToBase(rig) {
  for (const [node, b] of rig.base) {
    node.position.copy(b.pos);
    node.rotation.set(b.rot.x, b.rot.y, b.rot.z, b.rot.order);
  }
}

function setSteer(rig, angle) {
  rig.steerFL.rotation.y = angle;
  rig.steerFR.rotation.y = angle;
}

function spinWheels(rig, rad) {
  rig.wheelFL.rotation.x = rad;
  rig.wheelFR.rotation.x = rad;
  rig.wheelRL.rotation.x = rad;
  rig.wheelRR.rotation.x = rad;
}

function bounceBody(rig, u, intensity = 1) {
  // u ∈ [0, 1) 为周期进度；全部用整数倍频保证首尾无缝循环
  rig.body.rotation.z = 0.012 * intensity * Math.sin(TAU * 4 * u);
  rig.body.rotation.x = 0.009 * intensity * Math.cos(TAU * 5 * u);
  rig.body.position.y = intensity * (0.011 * Math.sin(TAU * 4 * u) + 0.005 * Math.sin(TAU * 7 * u));
  rig.cargoes.forEach((c, i) => {
    c.position.y += 0.013 * intensity * (1 + Math.cos(TAU * 6 * u + i * 2));
    c.rotation.x += 0.067 * intensity * Math.sin(TAU * 5 * u + i);
  });
}

// 在指定时间 t（秒）把 van 摆成动作 name 的姿态（无状态函数，可从任意时刻采样）
export function applyVanMotion(van, name, t) {
  const rig = tagVanNodes(van);
  resetToBase(rig);
  const meta = VAN_MOTIONS.find((m) => m.name === name) || VAN_MOTIONS[0];
  const u = ((t / meta.duration) % 1 + 1) % 1;
  const baseKeyZ = rig.base.get(rig.key).rot.z;

  switch (name) {
    case 'Idle': {
      // 怠速微颤 + 发条 2.4 秒转一整圈
      rig.body.position.y = 0.002 * Math.sin(TAU * 4 * u);
      rig.body.rotation.z = 0.003 * Math.sin(TAU * 2 * u);
      rig.key.rotation.z = baseKeyZ - TAU * u;
      rig.cargoes.forEach((c, i) => { c.position.y += 0.003 * Math.sin(TAU * 2 * u + i); });
      break;
    }
    case 'Drive': {
      // 0.8 秒内车轮整 3 圈、发条整 1 圈，无缝循环
      spinWheels(rig, TAU * 3 * u);
      rig.key.rotation.z = baseKeyZ - TAU * u;
      bounceBody(rig, u, 1);
      break;
    }
    case 'TurnLeft': {
      spinWheels(rig, TAU * 3 * u);
      rig.key.rotation.z = baseKeyZ - TAU * u;
      bounceBody(rig, u, 1);
      setSteer(rig, 0.42);
      rig.body.rotation.z += 0.052;
      break;
    }
    case 'TurnRight': {
      spinWheels(rig, TAU * 3 * u);
      rig.key.rotation.z = baseKeyZ - TAU * u;
      bounceBody(rig, u, 1);
      setSteer(rig, -0.42);
      rig.body.rotation.z -= 0.052;
      break;
    }
    case 'Brake': {
      // 车轮减速滚动 + 车身前倾点头再回弹
      const distance = 1 - (1 - u) ** 3;
      spinWheels(rig, TAU * distance);
      rig.key.rotation.z = baseKeyZ - TAU * distance;
      const dip = Math.sin(Math.PI * Math.min(1, u * 2.4));
      rig.body.rotation.x += 0.06 * Math.max(0, dip);
      rig.body.position.y += 0.01 * Math.max(0, dip);
      break;
    }
    case 'WindUp': {
      // 发条高速转 3 整圈（原版 wind 时方向为负），车身高频蓄力抖动
      rig.key.rotation.z = baseKeyZ - TAU * 3 * u;
      rig.body.position.y = 0.0035 * Math.sin(TAU * 24 * u);
      rig.body.rotation.z = 0.004 * Math.sin(TAU * 18 * u);
      rig.cargoes.forEach((c, i) => {
        c.position.y += 0.016 * Math.abs(Math.sin(TAU * 12 * u + i * 1.7));
        c.rotation.x += 0.05 * Math.sin(TAU * 8 * u + i);
      });
      break;
    }
    default:
      break;
  }
  rig.root.updateMatrixWorld(true);
}

// 把全部动作（或指定动作名列表）采样烘焙成标准 THREE.AnimationClip 数组，供 GLTFExporter 使用
export function bakeVanAnimations(van, { fps = 30, names = null } = {}) {
  const rig = tagVanNodes(van);
  resetToBase(rig);
  rig.root.updateMatrixWorld(true);

  const list = names ? VAN_MOTIONS.filter((m) => names.includes(m.name)) : VAN_MOTIONS;
  const candidates = [...rig.base.keys()];

  const clips = [];
  for (const m of list) {
    const steps = Math.max(2, Math.round(m.duration * fps));
    const times = [];
    const posData = new Map(candidates.map((n) => [n, []]));
    const quatData = new Map(candidates.map((n) => [n, []]));

    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * m.duration;
      applyVanMotion(van, m.name, t);
      times.push(t);
      for (const n of candidates) {
        // 保持相邻四元数在同一半球，避免整圈结束时突然反向。
        const previous = quatData.get(n);
        const q = n.quaternion;
        if (previous.length && q.dot(new THREE.Quaternion().fromArray(previous, previous.length-4)) < 0) {
          q.set(-q.x, -q.y, -q.z, -q.w);
        }
        posData.get(n).push(n.position.x, n.position.y, n.position.z);
        quatData.get(n).push(n.quaternion.x, n.quaternion.y, n.quaternion.z, n.quaternion.w);
      }
    }

    const tracks = [];
    for (const n of candidates) {
      // 转向时前轮保持固定角度。应与静止姿态比较，不能只与第一帧比较。
      const p = posData.get(n), q = quatData.get(n);
      const { pos, quat } = rig.base.get(n);
      const pChanged = times.some((_, i) => new THREE.Vector3().fromArray(p, 3*i).distanceToSquared(pos) > 1e-10);
      const qChanged = times.some((_, i) => new THREE.Quaternion().fromArray(q, 4*i).angleTo(quat) > 1e-5);
      if (pChanged) tracks.push(new THREE.VectorKeyframeTrack(`${n.name}.position`, times, p));
      if (qChanged) tracks.push(new THREE.QuaternionKeyframeTrack(`${n.name}.quaternion`, times, q));
    }
    clips.push(new THREE.AnimationClip(m.name, m.duration, tracks));
  }

  resetToBase(rig);
  rig.root.updateMatrixWorld(true);
  return clips;
}

export const sample = applyVanMotion;
export const createAnimations = bakeVanAnimations;
export const labels = Object.fromEntries(VAN_MOTIONS.map(m => [m.name, m.label]));

// 源码模式下的动作播放器（直接驱动零件，无需 AnimationMixer，支持按名称切换）
export class MotionPlayer {
  constructor(van) {
    this.van = van;
    this.current = 'Idle';
    this.time = 0;
    this.loop = true;
  }
  get names() { return VAN_MOTIONS.map((m) => m.name); }
  play(name, { loop = null } = {}) {
    this.current = name;
    this.time = 0;
    if (loop !== null) this.loop = loop;
  }
  update(dt) {
    const meta = VAN_MOTIONS.find((m) => m.name === this.current) || VAN_MOTIONS[0];
    this.time += dt;
    applyVanMotion(this.van, meta.name, this.time);
    if (!meta.loop && this.time >= meta.duration) {
      this.play('Idle');
    }
  }
}
