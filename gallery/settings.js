const $ = selector=>document.querySelector(selector);
const controls=[...document.querySelectorAll('.prefs input,.prefs select')];
const key='gallery-preview-v1';
function values(){
  return Object.fromEntries(controls.map(el=>[el.id,el.type==='checkbox'?el.checked:el.value]));
}
function restore(data){
  for(const el of controls) if(el.id in data){
    if(el.type==='checkbox') el.checked=!!data[el.id];
    else el.value=data[el.id];
  }
}
export function settings(update) {
  const defaults=values();
  try{ restore(JSON.parse(localStorage.getItem(key)||'{}')); } catch {}
  const system=matchMedia('(prefers-color-scheme: dark)');
  function appearance(){
    const choice=$('#theme').value;
    document.documentElement.dataset.theme=choice==='system'?(system.matches?'dark':'light'):choice;
  }
  system.onchange=appearance;
  function change(){
    appearance();
    const prefs=values();
    const area=$('.viewport');
    const r=Number(prefs.ratio);
    area.style.width=r?'min(100cqw, '+100*r+'cqh)':'100%';
    area.style.height=r?'min(100cqh, '+100/r+'cqw)':'100%';
    area.dataset.bg=prefs.background;
    area.style.setProperty('--bg',prefs.color);
    try{ localStorage.setItem(key,JSON.stringify(prefs)); }catch{}
    update(prefs);
  }
  $('#settings').oninput=e=>{
    if(e.target.id==='color') $('#background').value='color';
    change();
  };
  $('#defaults').onclick=()=>{restore(defaults);change();};
  change();
}

export function capabilities(model) {
  $('#bones').disabled=!model?.hasBones;
  $('#curves').disabled=!model?.clips.some(c=>c.tracks.length);
  $('#boneNote').textContent=model && $('#bones').disabled?'无骨骼':'';
  $('#curveNote').textContent=model && $('#curves').disabled?'无动画':'';
}

let cursor;
export function plot(clip,enabled) {
  const select=$('#track');
  cursor=null;
  $('#chart').hidden=!enabled || !clip?.tracks.length;
  if($('#chart').hidden) return;
  const old=select.value;
  select.replaceChildren(...clip.tracks.map(t=>new Option(t.name,t.name)));
  if(clip.tracks.some(t=>t.name===old)) select.value=old;
  select.onchange=()=>{
    const track=clip.tracks[select.selectedIndex];
    const chart=$('#chart svg');
    const legend=$('#legend');
    const interpolant=track.createInterpolant();
    const samples=Array.from({length:161},(_,i)=>Array.from(interpolant.evaluate(i*clip.duration/160)));
    const channels=Math.min(4,samples[0].length);
    const values=samples.flatMap(s=>s.slice(0,channels));
    const low=Math.min(...values),high=Math.max(...values);
    chart.replaceChildren();
    legend.replaceChildren();
    for(let k=0;k<channels;k++){
      const line=document.createElementNS(chart.namespaceURI,'polyline');
      const color=['#e24748','#14985a','#007aff','#8c4bcc'][k];
      line.setAttribute('points',samples.map((v,i)=>[i*260/160,high===low?40:76-72*(v[k]-low)/(high-low)].join(',')).join(' '));
      line.setAttribute('stroke',color);
      chart.append(line);
      const label=document.createElement('span');
      label.textContent='XYZW'[k];
      label.style.color=color;
      legend.append(label);
    }
    const range=document.createElement('small');
    range.textContent=+low.toFixed(4)+' ~ '+(+high.toFixed(4));
    legend.append(range);
    cursor=document.createElementNS(chart.namespaceURI,'path');
    cursor.setAttribute('d','M0 0V80');
    cursor.setAttribute('stroke','#667082');
    chart.append(cursor);
  };
  select.onchange();
}
export function playhead(fraction) {
  cursor?.setAttribute('transform','translate('+260*fraction+' 0)');
}
function section(name,rows) {
  const h=document.createElement('h2');
  h.textContent=name;
  const dl=document.createElement('dl');
  if(name==='动作') dl.className='clip-stats';
  for (const [label,value] of Object.entries(rows)){
    const dt=document.createElement('dt'), dd=document.createElement('dd');
    dt.textContent=label;
    dd.textContent=value?.toLocaleString()??'—';
    dl.append(dt,dd);
  }
  $('#stats').append(h,dl);
}
export async function inspect(asset,model,mode) {
  const stats=$('#stats');
  stats.hidden=false;
  stats.replaceChildren();
  section((mode==='src'?'Three.js 源码':'GLB')+' · 初始姿态，尺寸为模型单位',model.summary);
  if(model.clips.length) section('动作',Object.fromEntries(model.clips.map((c,i)=>[
    (i+1)+'. '+c.name,+c.duration.toFixed(3)+' 秒 · '+c.tracks.length+' 条轨道 · '+
    c.tracks.reduce((s,t)=>s+t.times.length,0)+' 个关键帧'
  ])));

  stats.scrollTop=0;
  if(!asset.glbUrl) return;
  const token=stats.firstChild;
  try{
    const doc=await (await fetch('./assets/'+asset.slug+'/glb-info.json')).json();
    if(token!==stats.firstChild) return;
    const meta={'文件大小':asset.glbBytes.toLocaleString()+' B','glTF 版本':doc.asset.version,'生成器':doc.asset.generator};
    for(const [k,v] of Object.entries({scenes:'场景',nodes:'节点',meshes:'网格定义',materials:'材质',textures:'纹理',images:'图片',skins:'蒙皮',cameras:'相机',animations:'动画',buffers:'缓冲区',bufferViews:'缓冲视图',accessors:'访问器'})) meta[v]=doc[k]?.length||0;
    meta['使用的扩展']=doc.extensionsUsed?.join(', ')||'无';
    section('GLB 文件',meta);
    const more=document.createElement('details'),header=document.createElement('summary');
    header.textContent='完整 glTF 元数据';
    more.append(header);
    more.ontoggle=()=>{
      if(more.open && more.childElementCount===1){
        const code=document.createElement('pre');
        code.textContent=JSON.stringify(doc,null,2);
        more.append(code);
      }
    };
    stats.append(more);
  }catch{ section('GLB 文件',{'文件大小':asset.glbBytes.toLocaleString()+' B'}); }
}
