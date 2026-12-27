// Optional reproducible local-only compact GLB packaging. Never invokes CI or deployment.
import {createRequire} from 'node:module';import {resolve} from 'node:path';import {stat,readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';
const req=createRequire(process.env.TAJ_DEV_MODULES?resolve(process.env.TAJ_DEV_MODULES,'package.json'):import.meta.url);
const {NodeIO}=req('@gltf-transform/core'),{KHRDracoMeshCompression}=req('@gltf-transform/extensions'),draco=req('draco3dgltf');
const [input,output,decoded]=process.argv.slice(2);if(!input||!output)throw Error('node dev/pack.mjs input.glb output.glb [decoded.glb]');
const io=new NodeIO().registerExtensions([KHRDracoMeshCompression]).registerDependencies({'draco3d.encoder':await draco.createEncoderModule(),'draco3d.decoder':await draco.createDecoderModule()});
const sha=b=>createHash('sha256').update(b).digest('hex'),doc=await io.read(input);
const t0=doc.getRoot().listTextures().map(t=>sha(t.getImage())).sort();
doc.createExtension(KHRDracoMeshCompression).setRequired(true).setEncoderOptions({method:KHRDracoMeshCompression.EncoderMethod.EDGEBREAKER,encodeSpeed:6,decodeSpeed:5,quantizationBits:{POSITION:19,NORMAL:13,TEX_COORD:18,COLOR:10,GENERIC:16},quantizationVolume:'mesh'});
await io.write(output,doc);
const test=await io.read(output),p=test.getRoot().listMeshes().flatMap(m=>m.listPrimitives()),t1=test.getRoot().listTextures().map(t=>sha(t.getImage())).sort();
if(JSON.stringify(t0)!==JSON.stringify(t1))throw Error('Texture bytes mismatch');
if(decoded){for(const e of test.getRoot().listExtensionsUsed())if(e.extensionName==='KHR_draco_mesh_compression')e.dispose();await new NodeIO().write(decoded,test);}
console.log(JSON.stringify({before:(await stat(input)).size,after:(await stat(output)).size,decodedTriangles:p.reduce((n,x)=>n+x.getIndices().getCount()/3,0),meshes:p.length,textures:t1,sha256:sha(await readFile(output))}));
