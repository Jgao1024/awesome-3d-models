// 路由只使用 hash，不需要服务器重写，适用于 GitHub Pages 的任意部署子路径。
export const home = () => ({ type:'category', id:'all', q:'' });
export const categoryNames = asset => (asset.category || '').split(' / ').filter(Boolean);

export function parseRoute(hash) {
  if (!hash || hash === '#' || hash === '#/') return home();
  if (!hash.startsWith('#/')) return null;
  const [path, query=''] = hash.slice(2).split(/\?(.*)/s);
  const parts = path.split('/');
  const type = parts[0];
  const named = type === 'category' && parts[1] === 'name' && parts.length === 3;
  if (!['model','category','album'].includes(type) || (!named && parts.length !== 2)) return null;
  try {
    const id = decodeURIComponent(parts[named ? 2 : 1]);
    if (!id) return null;
    const q = type === 'model' ? '' : new URLSearchParams(query).get('q') || '';
    return { type: named ? 'classification' : type, id, q };
  } catch { return null; }
}

export function routeHash({type,id,q=''}) {
  const path = type === 'classification' ? 'category/name' : type;
  return '#/'+path+'/'+encodeURIComponent(id)+
    (type !== 'model' && q ? '?'+new URLSearchParams({q}).toString() : '');
}
