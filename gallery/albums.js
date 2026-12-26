// 标签相册会随索引更新。手工选片也可以直接判断 asset.slug。
export const albums = [
  { name: '载具', match: asset => asset.tags?.includes('载具') },
  { name: '玩具风', match: asset => asset.tags?.includes('玩具风') },
];
