import './three.mjs';
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { loadSource } from '../shared/source.js';
import { buildIndex } from './index.mjs';

const root = new URL('../', import.meta.url);

export async function exportAsset(slug) {
  const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const base = new URL('assets/' + slug + '/', root);
  const meta = JSON.parse(await readFile(new URL('meta.json', base), 'utf8'));
  if (meta.slug !== slug) throw new Error('meta.json 的 slug 与目录名不一致 ' + slug);
  if (!meta.glbFile) throw new Error('缺少 glbFile ' + slug);
  const { root: modelRoot, clips, labels } = await loadSource(meta, base);
  const names = new Set();
  for (const clip of clips) {
    if (!clip.name || names.has(clip.name) || !clip.validate() || !(clip.duration > 0))
      throw new Error('动作需要有效的轨道、时长和唯一名称 ' + clip.name);
    names.add(clip.name);
  }
  const binary = await new GLTFExporter().parseAsync(modelRoot, { binary: true, animations: clips });
  const loaded = await new GLTFLoader().parseAsync(binary, '');
  if (loaded.animations.length !== clips.length) throw new Error('导出丢失动作');
  loaded.animations.forEach((clip, i) => {
    if (clip.name !== clips[i].name || clip.tracks.length !== clips[i].tracks.length)
      throw new Error('轨道不完整 ' + clip.name);
  });
  let meshes = 0, triangles = 0;
  loaded.scene.traverse(node => {
    if (!node.isMesh) return;
    meshes++;
    const g = node.geometry;
    triangles += (g.index ?? g.attributes.position).count / 3;
    if (!Number.isFinite(g.boundingSphere?.radius)) throw new Error('存在无效顶点 ' + node.name);
  });
  if (!meshes) throw new Error('没有可见网格');
  await writeFile(new URL(meta.glbFile, base), new Uint8Array(binary));
  await buildIndex();
  console.log(meta.name, { triangles, meshes }, binary.byteLength, [...names]);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const slug = process.argv[2];
  if (!slug) {
    console.error('用法: node tools/export.mjs <slug>');
    process.exit(1);
  }
  await exportAsset(slug);
}
