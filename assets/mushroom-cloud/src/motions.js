/* Both gallery modes use these same standard tracks. The clock is an editorial
 * playback choice only. "Billow" loops seamlessly; "Unfurl" is a one-way vignette
 * that the gallery can replay. There is no relation to measurements or event time.
 */
import * as T from 'three';
export const labels={Billow:'云冠翻卷（循环）',Unfurl:'烟柱舒展'};
const TAU=Math.PI*2,lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
const pulse=(u,p)=>.5-.5*Math.cos(TAU*u+p);
function pose(part,name,u){
 const a=TAU*u, ne=part==='crown',st=part==='column';
 if(name==='Billow'){
   const v=pulse(u,ne?.36:st?1.80:3.44), vv=pulse(u,ne?2.1:st?.6:1.3);
   const pos=ne?[-.03+.042*Math.sin(a),3.44+.085*v,-.05+.038*Math.sin(a+.62)]:st?[0,0,0]:[.016*Math.sin(a),0,.013*Math.sin(a-.4)];
   const sc=ne?[1+.045*v,1-.025*v,1+.039*vv]:st?[1-.028*vv,1+.032*v,1+.034*vv]:[1+.066*vv,1-.033*v,1+.043*v];
   return [pos,sc,ne?.065*Math.sin(a):st?-.055*Math.sin(a+.3):.018*Math.sin(a-.4),v];
 }
 const e=smooth(u), c=smooth((u-.11)/.79),v=.17+.73*e+.10*Math.sin(TAU*(1.2*u+(ne?.0:st?.25:.45)))*Math.sin(Math.PI*u);
 const pos=ne?[lerp(-.17,.07,c),lerp(1.97,3.59,c),lerp(.04,-.075,c)]:st?[lerp(-.02,.036,e),0,0]:[0,0,0];
 const sc=ne?[lerp(.52,1.09,e),lerp(.70,1.01,c),lerp(.56,1.045,e)]:st?[lerp(.72,1.055,e),lerp(.58,1.052,c),lerp(.72,1.03,e)]:[lerp(.64,1.115,e),lerp(.82,1.0,c),lerp(.71,1.06,e)];
 return [pos,sc,(ne?.17:st?-.14:.045)*(e-.5),v];
}
export function createAnimations(model){
 return [['Billow',8],['Unfurl',7]].map(([name,duration])=>{
   const N=48,times=Array.from({length:N+1},(_,i)=>i*duration/N),tracks=[];
   for(const [id,n] of Object.entries(model.rig)){
     const p=[],s=[],r=[],w=[];
     for(let i=0;i<=N;i++){const [pp,ss,y,m]=pose(id,name,i/N);p.push(...pp);s.push(...ss);r.push(0,Math.sin(y/2),0,Math.cos(y/2));w.push(m);}
     if(p.some(v=>v))tracks.push(new T.VectorKeyframeTrack(n.name+'.position',times,p));
     tracks.push(new T.VectorKeyframeTrack(n.name+'.scale',times,s),new T.QuaternionKeyframeTrack(n.name+'.quaternion',times,r));
     for(const mesh of n.children)tracks.push(new T.NumberKeyframeTrack(mesh.name+'.morphTargetInfluences',times,w));
   }
   return new T.AnimationClip(name,duration,tracks);
 });
}
