import {NodeIO} from '@gltf-transform/core';
import {KHRDracoMeshCompression} from '@gltf-transform/extensions';
import {draco} from '@gltf-transform/functions';
import Draco from 'draco3dgltf';
const [source,dest,decoded]=process.argv.slice(2);if(!source||!dest||!decoded)throw new Error('Usage: node compress.mjs input.glb output.glb decoded.glb');
const [encoder,decoder]=await Promise.all([Draco.createEncoderModule(),Draco.createDecoderModule()]);
const io=new NodeIO().registerExtensions([KHRDracoMeshCompression]).registerDependencies({'draco3d.encoder':encoder,'draco3d.decoder':decoder});
const doc=await io.read(source);
await doc.transform(draco({method:'edgebreaker',encodeSpeed:5,decodeSpeed:5,quantizePosition:20,quantizeNormal:14,quantizationVolume:'mesh'}));
await io.write(dest,doc);
const loaded=await io.read(dest);
for(const e of loaded.getRoot().listExtensionsUsed())if(e.extensionName==='KHR_draco_mesh_compression')e.dispose();
await io.write(decoded,loaded);
console.log('DRACO compression and decode complete');

