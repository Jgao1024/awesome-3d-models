// 标签相册会随索引更新。手工选片也可以直接判断 asset.slug。
const has = tag => asset => asset.tags?.includes(tag);

export const albums = [
  { name: '载具', match: has('载具') },
  { name: '玩具风', match: has('玩具风') },
  { name: '二次元人物', match: has('二次元人物') },
  { name: '角色人物', match: has('角色人物') },
  { name: '动物生物', match: has('动物生物') },
  { name: '汽车赛车', match: has('汽车赛车') },
  { name: '建筑城市', match: has('建筑城市') },
  { name: '室内设计', match: has('室内设计') },
  { name: '树木山石', match: has('树木山石') },
  { name: '官方测试模型', match: has('官方测试模型') },
];
