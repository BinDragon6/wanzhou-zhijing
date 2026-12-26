import fs from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {dirname, resolve} from 'node:path';
import {createHash} from 'node:crypto';

// Rebuild the classic worker from pinned Apache-2.0 Sherpaw Emscripten glue.
// npm install --prefix .cache/voice --no-save @sherpaw/kws@0.3.0
const root=fileURLToPath(new URL('../',import.meta.url));
const require=createRequire(resolve(root,'../.cache/voice/package.json'));
const src=dirname(require.resolve('@sherpaw/kws/core'));
const data=fs.readFileSync(resolve(src,'wasm-CP0rq9dg.js'),'utf8');
const sha=s=>createHash('sha256').update(s).digest('hex');
if(sha(data)!=='122c98b161abd39a6ff11dc6c5bfcb0ecbcd334ddb66e4e96065fb944bf05596')throw Error('Unexpected @sherpaw/kws glue version');
const wasm=fs.readFileSync(resolve(src,'prebuilt/kws.wasm'));
if(sha(wasm)!=='b75814d1f900cc99efc7de51ae561ffb2517456307488ec4387689c953b9b983')throw Error('Unexpected WebAssembly runtime');
const dest=resolve(root,'assets/voice');
const licenses=['NOTICE.txt','Apache-2.0.txt','Julius-MIT.txt'].map(file=>fs.readFileSync(resolve(dest,file),'utf8'));
const header='/*!\n'+licenses.join('\n').replaceAll('*/','* /')+'\n*/\n';
const loader=data.slice(data.indexOf('async function Module(moduleArg'),data.indexOf('var kws_default = Module;')).replaceAll('import.meta.url','self.location.href');
const adapt=fs.readFileSync(resolve(root,'lib/voice-fit.js'),'utf8').replace(/^export /gm,'');
const repeat=fs.readFileSync(resolve(root,'lib/voice-repeat.js'),'utf8').replace(/^import [^\n]+\n/m,'').replace(/^export /gm,'');
const engine=[adapt,repeat,...['english','phones','japanese','engine'].map(n=>fs.readFileSync(resolve(root,'lib/voice-'+n+'.js'),'utf8').replace(/^export /gm,''))].join('\n');
fs.writeFileSync(resolve(dest,'keyword-worker.js'),header+loader+'\n'+engine);
fs.writeFileSync(resolve(dest,'kws.wasm'),wasm);
