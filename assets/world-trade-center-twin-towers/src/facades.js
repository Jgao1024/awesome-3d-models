/**
 * Original PBR aluminum-glass facade, wholly created from mathematical
 * color and relief patterns, not a traced or re-used image. Mipmaps make
 * the tall, closely spaced window stripes stable in normal gallery views.
 */
import * as T from 'three';
const clamp=x=>Math.min(1,Math.max(0,x));
const blend=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x);};
const hash=(a,b,c=0)=>{let n=Math.imul(a+17,0x45d9f3b)^Math.imul(b+27,0x119de1f3)^Math.imul(c+41,0x27d4eb2d);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967296;};
export function facadeMaterial(){
  const W=1024,H=2048,N=57,M=99,albedo=new Uint8Array(W*H*4),north=new Uint8Array(W*H*4),finish=new Uint8Array(W*H*4),height=new Float32Array(W*H);
  function put(buf,i,r,g,b){buf[i]=Math.round(Math.max(0,Math.min(255,r)));buf[i+1]=Math.round(Math.max(0,Math.min(255,g)));buf[i+2]=Math.round(Math.max(0,Math.min(255,b)));buf[i+3]=255;}
  for(let y=0;y<H;y++){
    const v=(y+.5)/H,Y=v*M,j=Math.floor(Y),fy=Y-j;
    const spandrel=1-smooth(.065,.125,Math.min(fy,1-fy));
    const band=(1-smooth(.012,.024,Math.abs(v-.365)))+(1-smooth(.012,.024,Math.abs(v-.672)));
    for(let x=0;x<W;x++){
      const U=(x+.5)/W*N,i=Math.floor(U),fx=U-i,d=Math.min(fx,1-fx),q=y*W+x,k=q*4;
      const r=hash(i,j,7),grain=(hash(i,Math.floor(j/5),9)-.5),darkness=hash(i,Math.floor(j/3),19);
      // Metallic bands include a tiny bright edge and a shaded inner reveal.
      const rib=1-smooth(.203,.252,d),edge=1-smooth(.014,.052,Math.abs(d-.201));
      const gleam=(.28+.72*Math.sin(Math.PI*clamp(1-d/.23)));
      const glassRGB=[67+11*r+5*darkness,80+11*r+5*darkness,93+10*r+5*darkness];
      const shadow=1-.18*(1-smooth(.225,.33,d));
      const metalRGB=[176+12*gleam-8*edge,183+12*gleam-8*edge,188+12*gleam-8*edge];
      // A restrained neutral strip separates rows; two broad visual bands
      // have slightly darker/finer panels. These are decorative not surveyed.
      const barr=clamp(spandrel*.80+band*.29);
      const panelRGB=[blend(glassRGB[0]*shadow,115,barr),blend(glassRGB[1]*shadow,126,barr),blend(glassRGB[2]*shadow,139,barr)];
      put(albedo,k,blend(panelRGB[0],metalRGB[0],rib)+grain*1.8,blend(panelRGB[1],metalRGB[1],rib)+grain*1.8,blend(panelRGB[2],metalRGB[2],rib)+grain*1.8);
      height[q]=rib*.64+spandrel*(1-rib)*.045;
      const rough=blend(.25,.42,rib)+band*.05, metal=blend(.27,.67,rib);
      put(finish,k,255,rough*255,metal*255);
    }
  }
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const ix0=Math.max(x-1,0),ix1=Math.min(x+1,W-1),y0=Math.max(y-1,0),y1=Math.min(y+1,H-1);
    const dx=(height[y*W+ix0]-height[y*W+ix1])*2.15,dy=(height[y0*W+x]-height[y1*W+x])*.65,n=1/Math.hypot(dx,dy,1);
    put(north,(y*W+x)*4,(dx*n*.5+.5)*255,(dy*n*.5+.5)*255,(n*.5+.5)*255);
  }
  const texture=(data,name,space)=>{const t=new T.DataTexture(data,W,H,T.RGBAFormat);t.name=name;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.colorSpace=space;t.flipY=false;t.needsUpdate=true;return t;};
  const maps={map:texture(albedo,'Original satin aluminum and recessed glass — albedo',T.SRGBColorSpace),normalMap:texture(north,'Original narrow vertical reveal — normal',T.NoColorSpace)};
  const m=texture(finish,'Original metallic roughness',T.NoColorSpace);
  return new T.MeshStandardMaterial({name:'Original silver facade PBR',color:0xffffff,metalness:1,roughness:1,metalnessMap:m,roughnessMap:m,...maps,normalScale:new T.Vector2(.85,.85)});
}

export function addFacades(group,material,frameFor,inner,bottom,top){
  const P=[],N=[],UV=[],I=[];
  for(let side=0;side<4;side++){
    const F=frameFor(side),o=P.length/3;
    const points=[F(-inner,bottom,.156),F(inner,bottom,.156),F(inner,top,.156),F(-inner,top,.156)];
    const a=new T.Vector3(...points[0]),b=new T.Vector3(...points[1]),c=new T.Vector3(...points[2]),normal=b.sub(a).cross(c.sub(a)).normalize();
    for(let j=0;j<4;j++){P.push(...points[j]);N.push(normal.x,normal.y,normal.z);}
    UV.push(0,0,1,0,1,1,0,1);I.push(o,o+1,o+2,o,o+2,o+3);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(P,3));geo.setAttribute('normal',new T.Float32BufferAttribute(N,3));geo.setAttribute('uv',new T.Float32BufferAttribute(UV,2));geo.setIndex(I);geo.computeTangents();geo.computeBoundingBox();geo.computeBoundingSphere();
  const m=new T.Mesh(geo,material);m.name='Satin vertical facade / original relief and glass PBR';m.castShadow=true;group.add(m);
}
