// 把引用了外部 .bin 和贴图的 .gltf 打包为单个自包含 GLB。
// 用法：node tools/pack_gltf.mjs <input.gltf> <output.glb>
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const MIME = {
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
  '.webp': 'image/webp', '.ktx2': 'image/ktx2',
};

function decodeDataUri(uri) {
  const match = /^data:([^;,]*)(;base64)?,(.*)$/s.exec(uri);
  if (!match) throw new Error('无法解析 data URI');
  return {
    bytes: match[2] ? Buffer.from(match[3], 'base64') : Buffer.from(decodeURIComponent(match[3])),
    mimeType: match[1] || undefined,
  };
}

async function loadUri(uri, baseDir) {
  if (uri.startsWith('data:')) return decodeDataUri(uri);
  const file = path.resolve(baseDir, decodeURIComponent(uri));
  return { bytes: await readFile(file), mimeType: MIME[path.extname(file).toLowerCase()] };
}

export async function packGltf(input, output) {
  const baseDir = path.dirname(path.resolve(input));
  const doc = JSON.parse(await readFile(input, 'utf8'));
  if (!doc.buffers?.length) throw new Error('glTF 没有缓冲区');
  if (doc.buffers.length > 1) throw new Error('只支持单个缓冲区');

  const parts = [];
  let length = 0;
  const append = (bytes) => {
    const offset = length;
    parts.push(bytes);
    length += bytes.length;
    const pad = (4 - length % 4) % 4;
    if (pad) { parts.push(Buffer.alloc(pad)); length += pad; }
    return offset;
  };

  const buffer = await loadUri(doc.buffers[0].uri, baseDir);
  const bufferOffset = append(buffer.bytes);
  doc.buffers = [{ byteLength: buffer.bytes.length }];
  for (const view of doc.bufferViews ?? []) {
    view.byteOffset = bufferOffset + (view.byteOffset ?? 0);
    view.buffer = 0;
  }

  for (const image of doc.images ?? []) {
    if (image.bufferView !== undefined) continue;
    if (!image.uri) throw new Error('图片既没有 uri 也没有 bufferView');
    const loaded = await loadUri(image.uri, baseDir);
    image.bufferView = doc.bufferViews.length;
    doc.bufferViews.push({ buffer: 0, byteOffset: append(loaded.bytes), byteLength: loaded.bytes.length });
    image.mimeType ??= loaded.mimeType;
    delete image.uri;
  }
  // 贴图也写进了同一个 buffer，长度要覆盖追加后的全部数据。
  doc.buffers[0].byteLength = length;

  const jsonBytes = Buffer.from(JSON.stringify(doc));
  const jsonPad = (4 - jsonBytes.length % 4) % 4;
  const binPad = (4 - length % 4) % 4;
  const total = 12 + 8 + jsonBytes.length + jsonPad + 8 + length + binPad;
  const out = Buffer.alloc(total);
  out.writeUInt32LE(0x46546c67, 0);
  out.writeUInt32LE(2, 4);
  out.writeUInt32LE(total, 8);
  out.writeUInt32LE(jsonBytes.length + jsonPad, 12);
  out.writeUInt32LE(0x4e4f534a, 16);
  jsonBytes.copy(out, 20);
  out.fill(0x20, 20 + jsonBytes.length, 20 + jsonBytes.length + jsonPad);
  const binStart = 20 + jsonBytes.length + jsonPad;
  out.writeUInt32LE(length + binPad, binStart);
  out.writeUInt32LE(0x004e4942, binStart + 4);
  let cursor = binStart + 8;
  for (const part of parts) { part.copy(out, cursor); cursor += part.length; }
  await writeFile(output, out);
  return { bytes: out.length, images: doc.images?.length ?? 0, bufferViews: doc.bufferViews.length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [input, output] = process.argv.slice(2);
  if (!input || !output) {
    console.error('用法: node tools/pack_gltf.mjs <input.gltf> <output.glb>');
    process.exit(1);
  }
  console.log(await packGltf(input, output));
}
