// 给只有静态网格的 GLB 追加一段名为 Turntable 的 360° 展示旋转。
// 直接修改 GLB 的 JSON/BIN 块，不经过重新导出，原有网格、贴图、蒙皮和动作保持不变。
// 用法：node tools/add_turntable.mjs <slug> [slug ...]
import './three.mjs';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

// 在 three.mjs 注册模块解析钩子之后再加载 three。
const T = await import('three');

const root = new URL('../', import.meta.url);
const NAME = 'Turntable';
const LABEL = '展示旋转（自动生成）';
const DURATION = 8;
const SAMPLES = 49;

function parseGlb(bytes) {
  if (bytes.toString('ascii', 0, 4) !== 'glTF' || bytes.readUInt32LE(4) !== 2)
    throw new Error('需要 GLB 2.0');
  let offset = 12, doc, bin;
  while (offset + 8 <= bytes.length) {
    const length = bytes.readUInt32LE(offset);
    const type = bytes.readUInt32LE(offset + 4);
    const data = bytes.subarray(offset + 8, offset + 8 + length);
    if (type === 0x4e4f534a) doc = JSON.parse(data.toString('utf8'));
    else if (type === 0x004e4942) bin = Buffer.from(data);
    offset += 8 + length;
  }
  if (!doc || !bin) throw new Error('GLB 缺少 JSON 或 BIN 块');
  return { doc, bin };
}

function encodeGlb(doc, bin) {
  const json = Buffer.from(JSON.stringify(doc));
  const jsonPad = (4 - json.length % 4) % 4;
  const binPad = (4 - bin.length % 4) % 4;
  const total = 12 + 8 + json.length + jsonPad + 8 + bin.length + binPad;
  const out = Buffer.alloc(total);
  out.writeUInt32LE(0x46546c67, 0);
  out.writeUInt32LE(2, 4);
  out.writeUInt32LE(total, 8);
  out.writeUInt32LE(json.length + jsonPad, 12);
  out.writeUInt32LE(0x4e4f534a, 16);
  json.copy(out, 20);
  out.fill(0x20, 20 + json.length, 20 + json.length + jsonPad);
  const binStart = 20 + json.length + jsonPad;
  out.writeUInt32LE(bin.length + binPad, binStart);
  out.writeUInt32LE(0x004e4942, binStart + 4);
  bin.copy(out, binStart + 8);
  return out;
}

function addTurntable(doc, bin) {
  doc.animations ??= [];
  if (doc.animations.some(a => a.name === NAME)) return { changed: false, reason: '已包含 Turntable' };
  if (doc.animations.length) return { changed: false, reason: '已有动作，跳过' };
  if ((doc.buffers?.length ?? 0) !== 1) throw new Error('只支持单个缓冲区的 GLB');

  const scene = doc.scenes?.[doc.scene ?? 0];
  if (!scene?.nodes?.length) throw new Error('找不到默认场景的根节点');
  doc.nodes ??= [];
  let rootIndex;
  if (scene.nodes.length === 1) {
    rootIndex = scene.nodes[0];
  } else {
    doc.nodes.push({ name: 'TurntableRoot', children: [...scene.nodes] });
    rootIndex = doc.nodes.length - 1;
    scene.nodes = [rootIndex];
  }
  const node = doc.nodes[rootIndex];
  if (node.matrix) {
    const matrix = new T.Matrix4().fromArray(node.matrix);
    const position = new T.Vector3(), rotation = new T.Quaternion(), scale = new T.Vector3();
    matrix.decompose(position, rotation, scale);
    node.translation = position.toArray();
    node.rotation = rotation.toArray();
    node.scale = scale.toArray();
    delete node.matrix;
  }
  const base = new T.Quaternion().fromArray(node.rotation ?? [0, 0, 0, 1]);

  // 保留原缓冲数据，只裁掉 GLB 块尾部的对齐填充。
  const oldLength = doc.buffers[0].byteLength;
  if (bin.length < oldLength) throw new Error('BIN 块比 buffer.byteLength 短');
  bin = bin.subarray(0, oldLength);
  let length = bin.length;
  const parts = [bin];
  const append = (bytes) => {
    const pad = (4 - length % 4) % 4;
    if (pad) { parts.push(Buffer.alloc(pad)); length += pad; }
    const offset = length;
    parts.push(bytes);
    length += bytes.length;
    return offset;
  };

  const times = new Float32Array(SAMPLES);
  const quats = new Float32Array(SAMPLES * 4);
  const yaw = new T.Quaternion(), q = new T.Quaternion();
  const axis = new T.Vector3(0, 1, 0);
  for (let i = 0; i < SAMPLES; i++) {
    const f = i / (SAMPLES - 1);
    times[i] = +(DURATION * f).toFixed(6);
    yaw.setFromAxisAngle(axis, Math.PI * 2 * f);
    q.copy(base).multiply(yaw).toArray(quats, i * 4);
  }

  doc.bufferViews ??= [];
  const timeView = doc.bufferViews.push({
    buffer: 0,
    byteOffset: append(Buffer.from(times.buffer, times.byteOffset, times.byteLength)),
    byteLength: times.byteLength,
  }) - 1;
  const quatView = doc.bufferViews.push({
    buffer: 0,
    byteOffset: append(Buffer.from(quats.buffer, quats.byteOffset, quats.byteLength)),
    byteLength: quats.byteLength,
  }) - 1;

  const min = [Infinity, Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity, -Infinity];
  for (let i = 0; i < quats.length; i++) {
    const k = i % 4;
    min[k] = Math.min(min[k], quats[i]);
    max[k] = Math.max(max[k], quats[i]);
  }
  doc.accessors ??= [];
  const input = doc.accessors.push({
    bufferView: timeView, componentType: 5126, count: SAMPLES, type: 'SCALAR',
    min: [0], max: [DURATION],
  }) - 1;
  const output = doc.accessors.push({
    bufferView: quatView, componentType: 5126, count: SAMPLES, type: 'VEC4',
    min: min.map(n => +n.toFixed(6)), max: max.map(n => +n.toFixed(6)),
  }) - 1;

  doc.animations.push({
    name: NAME,
    samplers: [{ input, output, interpolation: 'LINEAR' }],
    channels: [{ sampler: 0, target: { node: rootIndex, path: 'rotation' } }],
  });
  doc.buffers[0].byteLength = length;
  return { changed: true, bin: Buffer.concat(parts) };
}

async function processSlug(slug) {
  const base = new URL('assets/' + slug + '/', root);
  const meta = JSON.parse(await readFile(new URL('meta.json', base), 'utf8'));
  if (meta.slug !== slug) throw new Error('meta.json 的 slug 与目录名不一致 ' + slug);
  const file = new URL(meta.glbFile, base);
  const bytes = await readFile(file);
  const { doc, bin } = parseGlb(bytes);
  const result = addTurntable(doc, bin);
  if (!result.changed) {
    console.log('跳过', slug, '-', result.reason);
    return false;
  }
  await writeFile(file, encodeGlb(doc, result.bin));
  meta.animations ??= [];
  if (!meta.animations.some(a => a.name === NAME))
    meta.animations.push({ name: NAME, label: LABEL, duration: DURATION });
  if (!meta.defaultAction) meta.defaultAction = NAME;
  meta.tags = [...new Set([...(meta.tags ?? []).filter(t => t !== '静态模型'), '展示动画'])];
  await writeFile(new URL('meta.json', base), JSON.stringify(meta, null, 2) + '\n');
  console.log('已添加 Turntable', slug);
  return true;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let slugs = process.argv.slice(2);
  if (!slugs.length) {
    slugs = (await readdir(new URL('assets/', root), { withFileTypes: true }))
      .filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
  }
  for (const slug of slugs) await processSlug(slug);
}
