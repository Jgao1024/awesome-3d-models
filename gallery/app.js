import { settings, capabilities, plot, playhead, inspect } from './settings.js';
import { albums } from './albums.js';
import { icon } from './icons.js';


const $ = selector => document.querySelector(selector);
const el = (tag, text) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
};
for (const i of document.querySelectorAll('[data-icon]')) i.replaceWith(icon(i.dataset.icon));
const mobile = matchMedia('(max-width: 960px)');
const favoriteKey = 'model-gallery:favorites';
let favorites = new Set();
try { favorites = new Set(JSON.parse(localStorage.getItem(favoriteKey) || '[]')); } catch {}
const collections = [
  {name:'所有模型', icon:'cube', match:()=>true},
  {name:'个人收藏', icon:'heart', match:a=>favorites.has(a.slug)},
  {name:'带有动画', icon:'film', match:a=>a.animations.length>0},
  {name:'静态模型', icon:'cube', match:a=>!a.animations.length},
  {name:'带骨骼角色', icon:'bone', match:a=>(a.stats?.skins||0)>0},
  {name:'有源码', icon:'code', match:a=>!!a.srcUrl},
  {name:'仅 GLB', icon:'file', match:a=>!a.srcUrl},
  ...albums
];
let all=[], results=[], collection=collections[0], current, view, model;
let mode='src', request=0, action='', elapsed=0, length=0, playing=true, frame=0;
let prefs, selected;
function configure(){
  capabilities(model);
  if(model) view.configure(prefs);
  plot(selected,prefs.curves);
}
settings(options=>{
  prefs=options;
  configure();
});
function showInfo(open){
  $('#insights').hidden=!open;
  $('#info').setAttribute('aria-expanded',open);
  $('#detail').classList.toggle('show-info',open);
  if(open && model) inspect(current,model,mode);
}
$('#info').onclick=()=>showInfo($('#insights').hidden);
$('#hideInfo').onclick=()=>showInfo(false);
const pressed = (btn,yes)=>btn.setAttribute('aria-pressed',yes);
const showMenu = () => document.body.classList.toggle(mobile.matches?'overlay':'collapsed');
$('#sidebar').onclick=showMenu;
$('#scrim').onclick=showMenu;
mobile.onchange=()=>document.body.classList.remove('overlay','collapsed');

function navigation() {
  $('#library').replaceChildren();
  $('#albums').replaceChildren();
  for (const item of collections) {
    const button=el('button');
    const items=all.filter(item.match);
    pressed(button,item===collection);
    if (item.icon || !items[0]?.previewUrl) button.append(icon(item.icon||'album'));
    else {
      const preview=el('img');
      preview.src=items[0].previewUrl;
      preview.alt='';
      button.append(preview);
    }
    button.append(item.name,el('small',items.length));
    button.onclick=()=>{
      collection=item;
      document.body.classList.remove('overlay');
      $('#query').value='';
      browse();
    };
    $(item.icon?'#library':'#albums').append(button);
  }
  $('#title').textContent=collection.name;
  $('#count').textContent=results.length+' 项';
}
function filter() {
  const q=$('#query').value.trim().toLowerCase();
  results=all.filter(collection.match).filter(a=>
    [a.slug,a.name,a.subtitle,a.category,...(a.tags||[]),...a.animations.flatMap(c=>[c.name,c.label])]
      .join(' ').toLowerCase().includes(q));
  navigation();
}
function layout(detail) {
  $('#empty').hidden=!!results.length;
  $('#modes').hidden=!detail;
  $('#detail').hidden=!detail;
  $('#grid').hidden=detail;
  $('#gridBtn').hidden=$('#inspector').hidden=!detail;
  $('header').classList.toggle('preview',detail);
}
function browse() {
  showInfo(false);
  ++request;
  stopFrame();
  view?.clear();
  model=null;
  selected=null;
  configure();
  filter();
  layout(false);
  $('#empty').textContent=$('#query').value?'没有匹配的模型':'这里还没有模型';
  $('#grid').replaceChildren();
  for (const asset of results) {
    const button=el('button');
    const tile=el('div');
    if (asset.previewUrl) {
      const img=el('img');
      img.src=asset.previewUrl;
      img.alt='';
      img.loading='lazy';
      tile.append(img);
    } else tile.append(icon('cube'));
    if (favorites.has(asset.slug)) tile.append(icon('heart'));
    button.append(tile,el('strong',asset.name),el('span',asset.subtitle||asset.category));
    button.onclick=()=>openAsset(asset);
    $('#grid').append(button);
  }
}
$('#gridBtn').onclick=browse;
$('#inspector').onclick=()=>{
  if(!$('#insights').hidden){showInfo(false);return;}
  const hidden=$('#detail').classList.toggle('wide');
  $('#inspector').title=hidden?'显示详情栏':'收起详情栏';
  $('#inspector').setAttribute('aria-expanded',!hidden);
};
$('#query').oninput=browse;
$('#query').onkeydown=e=>{ if(e.key==='Enter' && results.length) openAsset(results[0]); };

function favoriteState() {
  const yes=favorites.has(current.slug);
  $('#favorite').title=yes?'取消收藏':'加入收藏';
  pressed($('#favorite'),yes);
}
$('#favorite').onclick=()=>{
  if (favorites.has(current.slug)) favorites.delete(current.slug);
  else favorites.add(current.slug);
  try { localStorage.setItem(favoriteKey,JSON.stringify([...favorites])); } catch {}
  favoriteState();
  filter();
  if (!results.includes(current)) browse();
};

async function readText(url,title) {
  const dialog=$('dialog');
  $('#stats').hidden=true;
  $('dialog a').hidden=$('dialog pre').hidden=false;
  $('dialog b').textContent=title;
  $('dialog a').href=url;
  $('pre').textContent='读取中…';
  stopFrame();
  dialog.showModal();
  try {
    const r=await fetch(url);
    if(!r.ok) throw Error(r.statusText);
    $('pre').textContent=await r.text();
    $('pre').scrollTop=0;
  } catch { $('pre').textContent='无法读取文件'; }
}
$('#back').onclick=()=>$('dialog').close();
$('#guide').onclick=e=>{e.preventDefault();readText($('#guide').href,'建模指南');};
function filesFor(a) {
  $('#files').replaceChildren();
  for (const [url,label,symbol] of [[a.srcUrl,'建模源码','code'],[a.motionsUrl,'动作源码','film'],[a.glbUrl,'GLB 模型','cube']]) {
    if(!url) continue;
    const row=el('div');
    const link=el('button');
    const filename=url.split('/').pop();
    link.append(icon(symbol),el('span',label),el('small',url===a.glbUrl?(a.glbBytes/1e6).toFixed(2)+' MB':filename));
    link.onclick=()=>url===a.glbUrl?switchMode('glb'):readText(url,filename);
    const download=el('a');
    download.title='下载 '+filename;
    download.href=url;
    download.download=filename;
    download.append(icon('download'));
    row.append(link,download);
    $('#files').append(row);
  }
}
function sourceInfo(a) {
  const rows = [['来源', a.origin], ['作者', a.credit], ['授权', a.license]].filter(([, value]) => value);
  $('#origin').hidden = !rows.length && !a.sourceUrl;
  const box = $('#originInfo');
  box.replaceChildren();
  for (const [label, value] of rows) {
    const row = el('div');
    row.append(el('span', label), el('b', value));
    box.append(row);
  }
  if (a.sourceUrl) {
    const link = el('a', '查看原始页面');
    link.href = a.sourceUrl;
    link.target = '_blank';
    link.rel = 'noopener';
    box.append(link);
  }
}
function openAsset(a) {
  if (!a) return;
  current=a;
  layout(true);
  $('h1').textContent=a.name;
  $('#subtitle').textContent=a.subtitle||'';
  const chips=[...new Set([...(a.category||'').split(' / ').filter(Boolean),...(a.tags||[])])];
  $('#tags').replaceChildren(...chips.map(s=>el('span',s)));
  favoriteState();
  sourceInfo(a);
  filesFor(a);
  $('#src').disabled=!a.srcUrl;
  $('#src').title=a.srcUrl?'Three.js 源码':'此模型仅提供 GLB，没有源码';
  $('#glb').disabled=!a.glbUrl;
  action=a.defaultAction;
  playing=true;
  elapsed=0;
  switchMode(a.srcUrl?'src':'glb',false);
}
const seek=$('#seek'), clock=$('#time'), speed=$('#speed');
let last=0;
function stopFrame() {
  cancelAnimationFrame(frame);
  frame=last=0;
}
function invalidate() {
  if (!frame && model && !document.hidden && !$('dialog').open) frame=requestAnimationFrame(tick);
}
function tick(now) {
  frame=0;
  if (!model || document.hidden || $('dialog').open) return;
  const delta=last?Math.min(.1,(now-last)/1000):0;
  const running=playing && model.clips.length && length>0;
  if (model.clips.length) {
    if(running && last) elapsed=(elapsed+delta*parseFloat(speed.value))%length;
    seek.value=length ? 1000*elapsed/length : 0;
    seek.style.setProperty('--done',seek.value/10+'%');
    clock.textContent=elapsed.toFixed(2);
    playhead(length?elapsed/length:0);
  }
  last=running || prefs.rotate ? now : 0;
  const moving=view.render(elapsed,delta);
  if(moving || running) invalidate();
}
document.onvisibilitychange=()=>document.hidden ? stopFrame() : invalidate();
$('dialog').onclose=invalidate;
function playback() {
  invalidate();
  $('#play').replaceChildren(icon(playing?'pause':'play'));
  $('#play').title=playing?'暂停':'播放';
}
function choose(index,reset=true) {
  const clip=model.clips[index];
  selected=clip;
  plot(clip,prefs.curves);
  if (!clip) return;
  action=clip.name;
  length=clip.duration;
  if(reset) { elapsed=0; playing=true; }
  view.select(index);
  if(reset) view.focus(current.actionViews?.[clip.name]);
  $('#duration').textContent=length.toFixed(2)+' s';
  [...$('#tracks').children].forEach((b,i)=>pressed(b,i===index));
  playback();
}
async function switchMode(next,keep=true) {
  if(keep && model && next===mode) return;
  const id=++request;
  stopFrame();
  const previous=keep && !!model;
  model=null;
  mode=next;
  selected=null;
  configure();
  pressed($('#src'),mode==='src');
  pressed($('#glb'),mode==='glb');
  $('#motion').hidden=$('.transport').hidden=true;
  $('#status').textContent='加载中…';
  try {
    const { viewer, readModel } = await import('./viewer.js');
    if (id!==request) return;
    view??=viewer($('canvas'),invalidate);
    const loaded=await readModel(current,mode);
    if(id!==request) return;
    model=loaded;
    view.show(model,current,previous);
    selected=null;
    configure();
    if(!$('#insights').hidden) inspect(current,model,mode);
    $('article dl').replaceChildren();
    for(const [key,value] of Object.entries(model.summary).slice(0,4)){
      $('article dl').append(el('dt',key.replace('（宽 × 高 × 深）','')),el('dd',value.toLocaleString()));
    }
    $('#tracks').replaceChildren();
    $('#total').textContent=model.clips.length;
    const labels=new Map(current.animations.map(c=>[c.name,c.label]));
    if (model.clips.length) {
      model.clips.forEach((c,i)=>{
        const button=el('button');
        button.append(icon(c.name),model.labels?.[c.name]||labels.get(c.name)||c.name||'动作 '+(i+1),el('small',+c.duration.toFixed(2)+' s'));
        button.title=c.name;
        button.onclick=()=>choose(i);
        $('#tracks').append(button);
      });
    } else {
      const note=el('p','此模型仅包含静态网格，没有内置动作。');
      note.className='motionNote';
      $('#tracks').append(note);
      length=0;
    }
    $('#motion').hidden=false;
    $('.transport').hidden=!model.clips.length;
    const index=model.clips.findIndex(c=>c.name===action);
    choose(Math.max(index,0),index===-1);
    $('#status').textContent='';
    invalidate();
  } catch (err) {
    if (id!==request) return;
    console.error(err);
    view?.clear();
    $('#status').textContent='预览失败，请检查文件或浏览器的 WebGL 支持。';
  }
}
$('#reset').onclick=()=>view?.reset();
$('#src').onclick=()=>switchMode('src');
$('#glb').onclick=()=>switchMode('glb');
$('#play').onclick=()=>{playing=!playing;playback();};
$('#seek').oninput=e=>{playing=false;elapsed=length*e.target.value/1000;playback();};
document.onkeydown=e=>{
  if($('dialog').open || e.target.matches('input,select')) return;
  if(e.key==='Escape') {
    if($('#settings').matches(':popover-open')) return;
    if(!$('#insights').hidden) showInfo(false);
    else if(document.body.classList.contains('overlay')) showMenu();
    else browse();
  }
  if (!model) return;
  if(e.code==='Space' && !e.target.matches('button')) {e.preventDefault();$('#play').click();}
  if(e.key==='ArrowRight'||e.key==='ArrowLeft') openAsset(results[results.indexOf(current)+(e.key==='ArrowRight'?1:-1)]);
};
try {
  all=await (await fetch('./assets-index.json',{cache:'no-store'})).json();
  filter();
  if(results.length===1) openAsset(results[0]);
  else browse();
} catch(err) {
  $('#empty').hidden=false;
  $('#empty').textContent='无法加载图库索引，请通过本地服务或 GitHub Pages 打开。';
  console.error(err);
}
