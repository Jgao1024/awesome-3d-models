/* Browser stage: a single WebGL2 volume, pre-lit at bake time. Each piece is
 * sampled in its own animated local coordinates; the art folds in the shader
 * are deliberately not a fluid or event solver. The downloadable GLB uses
 * standard translucent geometry and can be viewed without this shader.
 */
import * as T from 'three';
const lo=new T.Vector3(-3.68,-.23,-3.34),hi=new T.Vector3(3.68,5.55,3.34);
// Original periodic Worley / noise tile supplies small folds even when the viewer zooms.
function foldsTexture(){
 const n=40,bytes=new Uint8Array(n*n*n*4),wrap=(x,m)=>(x%m+m)%m;
 const hash=(x,y,z,s)=>{let k=Math.imul(wrap(x,6)+27,1597334677)^Math.imul(wrap(y,6)+7,3812015801)^Math.imul(wrap(z,6)+19,958689433)^Math.imul(s+7,1103515245);k=Math.imul(k^(k>>>16),2246822519);return ((k^(k>>>13))>>>0)/4294967296;};
 for(let z=0,k=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++,k++){
   const xx=6*x/n,yy=6*y/n,zz=6*z/n;let win=9,f2=9,dx=0,dy=0,dz=0,id=0;
   const ax=Math.floor(xx),ay=Math.floor(yy),az=Math.floor(zz);
   for(let c=az-1;c<=az+1;c++)for(let b=ay-1;b<=ay+1;b++)for(let a=ax-1;a<=ax+1;a++){
     const X=xx-a-(.12+.76*hash(a,b,c,1)),Y=yy-b-(.12+.76*hash(a,b,c,2)),Z=zz-c-(.12+.76*hash(a,b,c,3)),v=X*X+Y*Y+Z*Z;
     if(v<win){f2=win;win=v;dx=X;dy=Y;dz=Z;id=hash(a,b,c,4);}else if(v<f2)f2=v;
   }
   const l=Math.sqrt(win)||1,face=.5+.47*(-.61*dx+.68*dy+.40*dz)/l,edge=Math.min(1,(Math.sqrt(f2)-l)*2.4);
   bytes.set([Math.round(255*Math.max(0,1-l*.93)),Math.round(255*edge),Math.round(255*(.5+.42*(id-.5)+.22*Math.sin(2*Math.PI*(x+2*y-z)/n))),Math.round(255*face)],k*4);
 }
 const tex=new T.Data3DTexture(bytes,n,n,n);tex.format=T.RGBAFormat;tex.type=T.UnsignedByteType;tex.minFilter=tex.magFilter=T.LinearFilter;tex.wrapS=tex.wrapT=tex.wrapR=T.RepeatWrapping;tex.unpackAlignment=1;tex.needsUpdate=true;return tex;
}
export function volumeModel(fields,shade){
 const root=new T.Group();root.name='AshCrown';root.userData={subject:'Original volumetric cloud artwork, no physical scale'};
 const rig={},U={cam:{value:new T.Vector3()},lo:{value:lo},hi:{value:hi},phase:{value:new T.Vector3()}};
 U.folds={value:foldsTexture()};U.budget={value:64};U.sway={value:new T.Vector3()};let seq=0;
 for(const [part,name] of [['veil','GroundVeil'],['column','FoldedColumn'],['crown','RollingCrown']]){
   const f=fields[part],colour=shade(f,part,fields),{x0,y0,z0,nx,ny,nz,h}=f,rgba=new Uint8Array(nx*ny*nz*4);
   for(let z=0,k=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++,k++){
     const d=f.f[k];if(d>.205)continue;
     const c=colour(x0+x*h,y0+y*h,z0+z*h);for(let channel=0;channel<3;channel++)rgba[k*4+channel]=Math.round(Math.sqrt(Math.min(1,c[channel]/255))*255);rgba[k*4+3]=Math.round(255*Math.min(1,c[3]));}
   const tex=new T.Data3DTexture(rgba,nx,ny,nz);tex.format=T.RGBAFormat;tex.type=T.UnsignedByteType;tex.minFilter=tex.magFilter=T.LinearFilter;tex.unpackAlignment=1;tex.needsUpdate=true;
   const group=new T.Group();group.name=name;if(part==='crown')group.position.set(-.03,3.44,-.05);
   const dial=new T.Object3D();dial.name=name+'_PaintFlow';dial.morphTargetInfluences=[0];group.add(dial);rig[part]=group;root.add(group);
   const n=seq++;U['fog'+n]={value:tex};U['inv'+n]={value:new T.Matrix4()};U['org'+n]={value:new T.Vector3(x0-h/2,y0-h/2,z0-h/2)};U['size'+n]={value:new T.Vector3(nx*h,ny*h,nz*h)};
 }
 const g=new T.BoxGeometry(hi.x-lo.x,hi.y-lo.y,hi.z-lo.z);g.translate((hi.x+lo.x)/2,(hi.y+lo.y)/2,(hi.z+lo.z)/2);
 const mat=new T.ShaderMaterial({glslVersion:T.GLSL3,transparent:true,depthWrite:false,side:T.BackSide,uniforms:U,
 vertexShader:`out vec3 endPoint;
 void main(){endPoint=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`
 precision highp sampler3D;
 in vec3 endPoint;
 out vec4 outColor;
 uniform vec3 cam, lo, hi, phase, sway, org0,org1,org2,size0,size1,size2;
 uniform mat4 inv0,inv1,inv2;uniform sampler3D fog0,fog1,fog2,folds;uniform int budget;
 vec4 sampleCloud(sampler3D f,vec3 pos,vec3 org,vec3 size,float roll,int which) {
   vec3 p=pos;
   if(which==2){
     float r=length(p.xz);float turn=.073*sin(p.y*4.+p.z*1.3)+.057*sin(dot(p,vec3(1.83,2.1,1.57)));
     p.xz-=roll*turn*vec2(-p.z,p.x);
     p.y-=roll*.121*sin(4.*r-.45*p.x+2.3*p.y)*(.4+.55*smoothstep(0.,1.4,r));
   }else if(which==1){
     float twist=.21*sin(p.y*1.85);p.xz-=roll*(twist*vec2(-p.z,p.x)+vec2(.085*sin(2.3*p.y),.055*sin(3.*p.y-.1)));
   }else{p.xz/=1.+.083*roll*smoothstep(-.05,.43,p.y);}
   vec3 uv=(p-org)/size;if(any(lessThan(uv,vec3(.002)))||any(greaterThan(uv,vec3(.998)))) return vec4(0.);
   // Warp and erode the softer edge using the same static 3D detail in all views.
   vec4 value=texture(f,uv);if(value.a<.012)return vec4(0.);
   float scale=which==2?.44:(which==1?.53:.61);
   float drift=which==2?sway.z:(which==1?sway.y:sway.x);
   vec3 coord=p*scale+vec3(.26,.41,.08)+roll*vec3(.031,-.058,.031)+drift*vec3(-.026,.022,.018);
   vec4 g=texture(folds,coord), g2=texture(folds,coord*2.18+vec3(.18,.47,.11)+.11*g.rgb);
   vec3 warp=vec3(g.r-.54,g.b-.51,g.g-.35)*vec3(.24,.20,.23);
   value=texture(f,uv+warp/size);value.rgb*=value.rgb; // sqrt-encoded dark smoke keeps extra precision near black
   float micro=g.r*.50+g.g*.13+g2.r*.37;
   value.a=clamp(value.a*(.76+1.22*micro)-(.92-micro)*.28*(1.-.53*value.a),0.,1.);
   float motif=(g.a-.5)*(.49+g.r*.44)+(g2.a-.5)*.28+(g2.g-.30)*.155;
   value.rgb*=clamp(.94+motif,.46,1.51);
   return value;
 }
 void main(){
   vec3 rd=normalize(endPoint-cam),safe=rd+sign(rd)*.00000001+vec3(.000000001),aa=(lo-cam)/safe,bb=(hi-cam)/safe;
   vec3 small=min(aa,bb),large=max(aa,bb);float en=max(0.,max(small.x,max(small.y,small.z))),ex=min(large.x,min(large.y,large.z));
   if(ex<=en)discard;
   const int steps=64;float ds=(ex-en)/float(budget);
   vec3 local=cam+rd*(en+ds*.5);
   vec3 p0=(inv0*vec4(local,1.)).xyz,p1=(inv1*vec4(local,1.)).xyz,p2=(inv2*vec4(local,1.)).xyz;
   vec3 d0=(inv0*vec4(rd*ds,0.)).xyz,d1=(inv1*vec4(rd*ds,0.)).xyz,d2=(inv2*vec4(rd*ds,0.)).xyz;
   vec3 accum=vec3(0.);float Tleft=1.;
   for(int j=0;j<steps;j++){if(j>=budget)break;
     vec4 v=sampleCloud(fog0,p0,org0,size0,phase.x,0);
     vec4 s=sampleCloud(fog1,p1,org1,size1,phase.y,1);
     vec4 c=sampleCloud(fog2,p2,org2,size2,phase.z,2);
     vec3 w=vec3(v.a*6.2,s.a*6.25,c.a*6.35);float sum=w.x+w.y+w.z;
     if(sum>.001){float op=1.-exp(-sum*ds);vec3 colour=(v.rgb*w.x+s.rgb*w.y+c.rgb*w.z)/sum;
       accum+=Tleft*op*colour;Tleft*=1.-op;if(Tleft<.012)break;}
     p0+=d0;p1+=d1;p2+=d2;
   }
   float alpha=1.-Tleft;if(alpha<.003)discard;
   vec3 colour=accum/max(.001,alpha);
   #ifdef TONE_MAPPING
    colour=toneMapping(colour);
   #endif
   outColor=linearToOutputTexel(vec4(colour,alpha));
 }`});
 const art=new T.Mesh(g,mat);art.name='DuskVolume';root.add(art);
 // Viewer enables mesh shadows globally. The enclosing proxy box must never
 // cast an opaque rectangular shadow. Gallery's standard contact shadow remains.
 art.customDepthMaterial=new T.ShaderMaterial({vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'void main(){discard;}'});
 const invRoot=new T.Matrix4(),world=new T.Vector3();
 art.onBeforeRender=(_r,_s,cam)=>{invRoot.copy(root.matrixWorld).invert();cam.getWorldPosition(world);U.cam.value.copy(world).applyMatrix4(invRoot);
   U.budget.value=_r.domElement.clientWidth<520?46:64;let n=0;for(const group of Object.values(rig)){U['inv'+n].value.copy(group.matrix).invert();U.phase.value.setComponent(n,group.children[0].morphTargetInfluences[0]);U.sway.value.setComponent(n,7.5*group.rotation.y);n++;}};
 // The viewer disposes textures it finds on materials; the volume also owns
 // uniforms and its depth material. Tie those to the ordinary dispose event.
 mat.addEventListener('dispose',()=>{for(let i=0;i<3;i++)U['fog'+i].value.dispose();U.folds.value.dispose();art.customDepthMaterial.dispose();});
 return {root,rig};
}
