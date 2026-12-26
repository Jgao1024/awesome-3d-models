import { registerHooks } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const THREE_DIR = path.join(ROOT, 'shared', 'three');
const THREE_MODULE = path.join(THREE_DIR, 'build', 'three.module.js');
const THREE_ADDONS = path.join(THREE_DIR, 'examples', 'jsm') + path.sep;

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'three') return { url: pathToFileURL(THREE_MODULE).href, shortCircuit: true };
    if (specifier.startsWith('three/addons/')) {
      return { url: pathToFileURL(path.join(THREE_ADDONS, specifier.slice('three/addons/'.length))).href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

globalThis.FileReader ??= class FileReader {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((ab) => { this.result = ab; if (this.onloadend) this.onloadend(); });
  }
  readAsDataURL(blob) {
    blob.arrayBuffer().then((ab) => {
      this.result = 'data:' + (blob.type || 'application/octet-stream') + ';base64,' + Buffer.from(ab).toString('base64');
      if (this.onloadend) this.onloadend();
    });
  }
};
