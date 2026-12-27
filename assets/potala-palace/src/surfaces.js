/*
 * All micro-surfaces below are newly synthesized and periodic. The albedo and
 * normal map pairs use the same height field, so mortar and rock relief coincide.
 */
import * as T from 'three';
const{floor,abs,sin,cos,exp,sqrt}=Math,TAU=Math.PI*2;
const sat=x=>Math.min(1,Math.max(0,x)),mix=(a,b,t)=>a+(b-a)*t;
const lattice=(i,j,k)=>{let x=Math.imul(i,374761393)^Math.imul(j,668265263)^Math.imul(k,1274126177);x=Math.imul(x^(x>>>13),1274126177);return((x^(x>>>16))>>>0)/4294967296;};
const mod=(n,p)=>(n%p+p)%p;
function pn(u,v,A,B,seed){let x=u*A,y=v*B,i=floor(x),j=floor(y),a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);const K=mod(i,A),L=mod(j,B),K1=(K+1)%A,L1=(L+1)%B;return mix(mix(lattice(K,L,seed),lattice(K1,L,seed),a),mix(lattice(K,L1,seed),lattice(K1,L1,seed),a),b);}
let cache;
export function surfaces(){
 if(cache)return cache;const maps={};
 for(const [kind,S] of [['plaster',512],['earth',512],['roof',256],['masonry',256],['wood',128]]){
  const data=new Uint8Array(S*S*4),norm=new Uint8Array(data.length),height=new Float32Array(S*S);
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const u=x/S,v=y/S,j=y*S+x,i=4*j,grit=lattice(x,y,26)-.5,macro=pn(u,v,4,4,73),chip=pn(u,v,42,39,92),patch=pn(u,v,12,11,9),fine=pn(u,v,102,101,44);let lum,r,g,b,h;
   if(kind==='plaster'||kind==='masonry'){
    const m=kind==='masonry',rows=m?13:19,ed=v*rows+.28*(pn(u,v,6,7,18)-.5)+.28*(pn(u,v,32,21,32)-.5);const row=mod(floor(ed),rows),fy=ed-floor(ed);
    const X=u*(m?6:8)+lattice(row,7,2)*2+.37*(patch-.5),ix=floor(X),fx=X-ix;
    const dist=Math.min(Math.min(fy,1-fy)*1.12,Math.min(fx,1-fx)*2.65);const shoulder=exp(-dist*dist/(m?.0032:.0047));
    const stone=lattice(mod(ix,m?6:8),row,22),exposed=sat((.73-pn(u,v,5,4,43))*2.5),pit=sat((.36-chip)*4.8)*sat((.61-fine)*3.3),wash=.46*macro+.32*patch+.22*chip;
    h=(m?.54:.34)*wash+(m?.17:.088)*stone-(m?.28:.19)*shoulder*(m?1:exposed)-.095*pit+(.03*grit);
    lum=(m?.70:.82)+.14*wash+(m?.13:.055)*stone-(m?.14:.115)*shoulder*(m?1:exposed)-.07*pit+grit*.085;
    r=lum+.016*(1-patch);g=lum+.002;b=lum-.027*(1-wash);
   }else if(kind==='earth'){
    const warp=pn(u,v,6,5,11)*.92+pn(u,v,11,13,28)*.23,vein=abs(sin(TAU*(v*13+u*5+warp))),slab=abs(sin(TAU*(v*31+u*12+warp*2+.25*patch))),gaps=exp(-vein*vein/.050);
    const soil=pn(u,v,5,6,34),clusters=pn(u,v,29,34,67),dark=(1-macro)*.075,lichen=sat((soil-.63)*4.4);
    h=.34*patch+.15*clusters+.16*soil+.09*fine-.15*gaps-.04*(1-slab)+grit*.026;
    lum=.61+.26*patch+.13*clusters+.065*fine-.125*gaps-.04*(1-slab)-dark+grit*.092;
    r=lum+.026*(1-lichen);g=lum+.01*lichen;b=lum-.037*(.5+lichen);
   }else if(kind==='roof'){
    const row=abs(sin(TAU*(v*47+pn(u,v,8,8,70)*.63))),cross=pn(u,v,57,12,17);
    h=.25*macro+.14*chip+.18*row+.05*grit;lum=.74+.14*patch+.06*row+.055*cross+.047*grit;r=lum+.008;g=lum;b=lum-.007;
   }else{const fiber=pn(u,v,37,4,14),grain=pn(u,v,73,9,28);h=.24*fiber+.08*grain+.05*grit;lum=.76+.16*fiber+.035*grain+.05*macro+.042*grit;r=lum+.016;g=lum;b=lum-.012;}
   data[i]=Math.round(sat(r)*255);data[i+1]=Math.round(sat(g)*255);data[i+2]=Math.round(sat(b)*255);data[i+3]=255;height[j]=h;
  }
  const gradient=kind==='earth'?3.4:kind==='roof'?1.7:2.45;for(let y=0;y<S;y++)for(let x=0;x<S;x++){const at=(X,Y)=>height[mod(Y,S)*S+mod(X,S)],nx=(at(x-1,y)-at(x+1,y))*gradient,ny=(at(x,y-1)-at(x,y+1))*gradient,n=1/sqrt(nx*nx+ny*ny+1),i=(y*S+x)*4;norm[i]=Math.round((nx*n*.5+.5)*255);norm[i+1]=Math.round((ny*n*.5+.5)*255);norm[i+2]=Math.round((n*.5+.5)*255);norm[i+3]=255;}
  const tex=(arr,space,suffix)=>{const q=new T.DataTexture(arr,S,S,T.RGBAFormat);q.name=kind+'_'+suffix;q.wrapS=q.wrapT=T.RepeatWrapping;q.magFilter=T.LinearFilter;q.minFilter=T.LinearMipmapLinearFilter;q.generateMipmaps=true;q.anisotropy=4;q.colorSpace=space;q.flipY=false;q.needsUpdate=true;return q;};
  maps[kind]={map:tex(data,T.SRGBColorSpace,'handmade_surface'),normalMap:tex(norm,T.NoColorSpace,'microrelief')};
 }return cache=maps;
}
