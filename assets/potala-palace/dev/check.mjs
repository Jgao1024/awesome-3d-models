// Verifies the public, compressed GLB with the official Draco decoder, not just JSON.
import {createRequire} from 'node:module';import {resolve} from 'node:path';import {createHash} from 'node:crypto';import {readFile,writeFile} from 'node:fs/promises';
const req=createRequire(process.env.POTALA_DEV_MODULES?resolve(process.env.POTALA_DEV_MODULES,'package.json'):import.meta.url);
const {NodeIO}=req('@gltf-transform/core'),{KHRDracoMeshCompression}=req('@gltf-transform/extensions'),draco=req('draco3dgltf');
const [im,out]=process.argv.slice(2);if(!im)throw Error('usage: node dev/check.mjs model.glb [/tmp/decoded.glb]');
const io=new NodeIO().registerExtensions([KHRDracoMeshCompression]).registerDependencies({'draco3d.decoder':await draco.createDecoderModule()});
const b=await readFile(im),d=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12))),sha=a=>createHash('sha256').update(a).digest('hex');
if(d.images?.some(i=>i.uri||i.bufferView==null)||d.buffers?.some(i=>i.uri))throw Error('unexpected external URI');
const doc=await io.read(im),root=doc.getRoot(),prims=root.listMeshes().flatMap(m=>m.listPrimitives());let tri=0,vx=0;
for(const p of prims){tri+=p.getIndices().getCount()/3;vx+=p.getAttribute('POSITION').getCount();for(const a of p.listAttributes()){for(const v of a.getArray())if(!Number.isFinite(v))throw Error('nonfinite geometry');}}
if(prims.length!==26||tri!==322996||root.listTextures().length!==10)throw Error('geometry/texture coverage mismatch');
if(out){for(const ext of root.listExtensionsUsed())if(ext.extensionName==='KHR_draco_mesh_compression')ext.dispose();await new NodeIO().write(out,doc);}
console.log(JSON.stringify({bytes:b.length,sha256:sha(b),drawMeshes:prims.length,triangles:tri,verticesAfterDecode:vx,images:root.listTextures().map(t=>[t.getName(),sha(t.getImage())]),externalResources:0}));
