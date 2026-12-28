// Optional local-only final pack. Pinned dependencies live in ./package.json.
// Original textures are preserved byte-for-byte; the gallery ships its own Draco decoder.
import {createRequire} from 'node:module';import {resolve} from 'node:path';import {stat} from 'node:fs/promises';
const req=createRequire(process.env.POTALA_DEV_MODULES?resolve(process.env.POTALA_DEV_MODULES,'package.json'):import.meta.url);
const {NodeIO}=req('@gltf-transform/core'),{KHRDracoMeshCompression}=req('@gltf-transform/extensions'),draco=req('draco3dgltf');
const [input,output]=process.argv.slice(2);if(!input||!output)throw Error('usage: node dev/pack.mjs input.glb output.glb');
const io=new NodeIO().registerExtensions([KHRDracoMeshCompression]).registerDependencies({'draco3d.encoder':await draco.createEncoderModule(),'draco3d.decoder':await draco.createDecoderModule()});
const doc=await io.read(input);
doc.createExtension(KHRDracoMeshCompression).setRequired(true).setEncoderOptions({method:KHRDracoMeshCompression.EncoderMethod.EDGEBREAKER,encodeSpeed:5,decodeSpeed:5,quantizationBits:{POSITION:17,NORMAL:13,TEX_COORD:18,COLOR:8,GENERIC:15},quantizationVolume:'mesh'});
await io.write(output,doc);
const test=await io.read(output);const prim=test.getRoot().listMeshes().flatMap(m=>m.listPrimitives());console.log(JSON.stringify({bytesBefore:(await stat(input)).size,bytesAfter:(await stat(output)).size,decodedTriangles:prim.reduce((n,p)=>n+p.getIndices().getCount()/3,0),meshes:prim.length,textures:test.getRoot().listTextures().length}));
