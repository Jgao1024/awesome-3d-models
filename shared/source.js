/** 浏览器和导出器共用工厂选择与动作发现规则。base 指向素材目录。 */
export async function loadSource(meta, base) {
  const source = await import(new URL(meta.sourceEntry, base).href);
  const factory = source[meta.factory || 'createModel'] ?? source.default;
  if (typeof factory !== 'function') throw new Error('找不到建模函数，请检查 meta.json 的 factory');
  const model = await factory();
  const root = model.root ?? model;
  if (!root.isObject3D) throw new Error('建模函数需要返回 Object3D 或 { root }');
  const motions = meta.motionsFile ? await import(new URL(meta.motionsFile, base).href) : source;
  const clips = motions.createAnimations
    ? await motions.createAnimations(model)
    : model.animations ?? root.animations;
  const labels = motions.labels ?? {};
  const sample = motions.sample ? (name, t) => motions.sample(model, name, t) : null;
  return { root, clips, labels, sample };
}
