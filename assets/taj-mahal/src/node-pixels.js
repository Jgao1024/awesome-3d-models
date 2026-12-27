// Minimal PNG pixel surface for the repository's Node GLTFExporter/GLTFLoader pass.
// A real lossless RGBA8 encoder/decoder; browser source and GLB use native image APIs.
// Installs only missing Node APIs. No dependency or network access.
import {deflateSync,inflateSync} from 'node:zlib';
const tab=Uint32Array.from({length:256},(_,i)=>{for(let j=0;j<8;j++)i=i&1?(i>>>1)^0xedb88320:i>>>1;return i>>>0});
const crc=a=>{let c=0xffffffff;for(const v of a)c=tab[(c^v)&255]^(c>>>8);return(c^0xffffffff)>>>0};
const chunk=(k,s)=>{const h=Buffer.from(k),r=Buffer.alloc(12+s.length);r.writeUInt32BE(s.length);h.copy(r,4);s.copy(r,8);r.writeUInt32BE(crc(r.subarray(4,8+s.length)),8+s.length);return r};
const png=(raw,w,h)=>{const ih=Buffer.alloc(13);ih.writeUInt32BE(w,0);ih.writeUInt32BE(h,4);ih[8]=8;ih[9]=6;
 const stride=w*4,line=Buffer.alloc((stride+1)*h);for(let y=0;y<h;y++){line[(stride+1)*y]=1;for(let x=0;x<stride;x++)line[(stride+1)*y+1+x]=(raw[y*stride+x]-(x<4?0:raw[y*stride+x-4]))&255;}
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ih),chunk('IDAT',deflateSync(line,{level:8})),chunk('IEND',Buffer.alloc(0))]);};
async function decode(blob){const a=Buffer.from(await blob.arrayBuffer());if(a.toString('ascii',1,4)!=='PNG')throw Error('Expected repository RGBA PNG image');const width=a.readUInt32BE(16),height=a.readUInt32BE(20),pieces=[];let off=8;for(;off<a.length;){const n=a.readUInt32BE(off),t=a.toString('ascii',off+4,off+8);if(t==='IDAT')pieces.push(a.subarray(off+8,off+8+n));off+=12+n;if(t==='IEND')break;}
 const data=new Uint8ClampedArray(width*height*4),s=inflateSync(Buffer.concat(pieces)),w=width*4;for(let y=0;y<height;y++){const f=s[(w+1)*y];for(let i=0;i<w;i++){const j=y*w+i,v=s[(w+1)*y+i+1],l=i>=4?data[j-4]:0,u=y?data[j-w]:0,ul=y&&i>=4?data[j-w-4]:0;let bias=0;if(f===1)bias=l;else if(f===2)bias=u;else if(f===3)bias=(l+u)>>>1;else if(f===4){const p=l+u-ul,A=Math.abs(p-l),B=Math.abs(p-u),C=Math.abs(p-ul);bias=A<=B&&A<=C?l:B<=C?u:ul;}else if(f!==0)throw Error('PNG row filter');data[j]=(v+bias)&255;}}return {width,height,data,close(){}};}
export function installNodePixels(){
 if(typeof globalThis.document!=='undefined')return;
 globalThis.self??=globalThis;globalThis.createImageBitmap??=decode;
 globalThis.ImageData??=class{constructor(data,width,height){Object.assign(this,{data,width,height});}};
 globalThis.OffscreenCanvas??=class{constructor(width,height){Object.assign(this,{width,height});}getContext(type){if(type!=='2d')throw Error('Node pixel surface supports only 2d');return{putImageData:(img,x,y)=>{if(x||y||img.width!==this.width||img.height!==this.height)throw Error('Wrong surface dimensions');this.pixels=img.data;},translate(){},scale(){}};}
 async convertToBlob({type}){if(type!=='image/png')throw Error('Node pixel surface supports PNG only');return new Blob([png(this.pixels,this.width,this.height)],{type});}};
}
