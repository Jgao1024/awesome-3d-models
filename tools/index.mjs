import './three.mjs';
import { readdir, readFile, writeFile, access } from 'node:fs/promises';
import { loadSource } from '../shared/source.js';
import { pathToFileURL } from 'node:url';

const root = new URL('../', import.meta.url);
const exists = url => access(url).then(() => true, () => false);
const json = data => JSON.stringify(data, null, 2) + '\n';

function readDocument(bytes) {
  if (bytes.toString('ascii', 0, 4) !== 'glTF' || bytes.readUInt32LE(4) !== 2 ||
      bytes.toString('ascii', 16, 20) !== 'JSON') throw new Error('需要 GLB 2.0');
  return JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)));
}

function readClips(doc, labels) {
  return (doc.animations ?? []).map((clip, i) => {
    const name = clip.name || 'animation_' + i;
    const duration = Math.max(...clip.samplers.map(s => doc.accessors[s.input].max[0]));
    return { name, label: labels[name] || name, duration: +duration.toFixed(4) };
  });
}

function readStats(doc) {
  let meshes = 0, triangles = 0;
  const visit = index => {
    const node = doc.nodes?.[index];
    if (!node) return;
    if (node.mesh !== undefined) {
      meshes++;
      for (const primitive of doc.meshes[node.mesh].primitives ?? []) {
        if ((primitive.mode ?? 4) !== 4) continue;
        const count = primitive.indices !== undefined
          ? doc.accessors[primitive.indices].count
          : doc.accessors[primitive.attributes.POSITION].count;
        triangles += count / 3;
      }
    }
    for (const child of node.children ?? []) visit(child);
  };
  for (const node of doc.scenes?.[doc.scene ?? 0]?.nodes ?? []) visit(node);
  return { triangles, meshes, skins: doc.skins?.length || 0 };
}

export async function buildIndex() {
  const assets = [];
  const folders = (await readdir(new URL('assets/', root), { withFileTypes: true }))
    .filter(folder => folder.isDirectory())
    .map(folder => folder.name)
    .sort();

  for (const slug of folders) {
    const path = 'assets/' + slug + '/';
    const base = new URL(path, root);
    if (!/^[a-z0-9][a-z0-9-]*$/.test(slug))
      throw new Error('目录名使用小写英文、数字和连字符 ' + slug);
    const metaFile = new URL('meta.json', base);
    if (!await exists(metaFile)) throw new Error('缺少 meta.json ' + slug);
    const meta = JSON.parse(await readFile(metaFile, 'utf8'));
    if (meta.slug !== slug) throw new Error('meta.json 的 slug 与目录名不一致 ' + slug);

    const link = async file => file && await exists(new URL(file, base)) ? path + file : null;
    const srcUrl = await link(meta.sourceEntry);
    const glbUrl = await link(meta.glbFile);
    if (!srcUrl && !glbUrl) throw new Error('缺少模型文件 ' + slug);

    const labels = Object.fromEntries((meta.animations ?? []).map(c => [c.name, c.label]));
    const source = srcUrl ? await loadSource(meta, base) : null;
    Object.assign(labels, source?.labels);

    const glb = glbUrl && await readFile(new URL(glbUrl, root));
    const animationMap = new Map();
    for (const c of source?.clips ?? []) {
      animationMap.set(c.name, {
        name: c.name,
        label: labels[c.name] || c.name,
        duration: +c.duration.toFixed(4),
      });
    }

    let stats = null;
    if (glb) {
      const doc = readDocument(glb);
      for (const c of readClips(doc, labels)) animationMap.set(c.name, c);
      await writeFile(new URL('glb-info.json', base), JSON.stringify(doc));
      stats = readStats(doc);
    }

    assets.push({
      ...meta,
      srcUrl,
      glbUrl,
      motionsUrl: await link(meta.motionsFile),
      previewUrl: await link('preview.png'),
      glbBytes: glb?.length,
      stats,
      animations: [...animationMap.values()],
    });
  }

  await writeFile(new URL('assets-index.json', root), json(assets));
  console.log('索引已更新，共 ' + assets.length + ' 个模型');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await buildIndex();
