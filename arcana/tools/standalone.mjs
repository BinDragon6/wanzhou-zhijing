import {build} from 'esbuild';
import {readFile,writeFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('../../',import.meta.url)));
const read=path=>readFile(path,'utf8');
const b64=async path=>(await readFile(path)).toString('base64');
const zip=async path=>gzipSync(await readFile(path),{level:9}).toString('base64');
const encode=async (set,method=zip)=>Object.fromEntries(await Promise.all(Object.entries(set).map(async([name,path])=>[name,await method(path)])));
const bundle=async (entry,format='esm')=>(await build({entryPoints:[entry],bundle:true,platform:'browser',minify:true,legalComments:'inline',format,target:'es2022',write:false})).outputFiles[0].text;
const escape=src=>src.replace(/<\/script/gi,'<\\/script');
const carrier=(id,source)=>`<script type="application/octet-stream" id="${id}">${escape(source)}</script>`;
// Heavy models stay inert until the player opts into each sensor. Use Blob URLs
// inside independent classic workers so file:// needs no web server or CDN.
async function visionAssets(){
  const decode=async data=>{
    const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(data):Uint8Array.from(atob(data),c=>c.charCodeAt(0));
    const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  };
  const url=async(data,kind='text/javascript')=>URL.createObjectURL(new Blob([await decode(data)],{type:kind}));
  const module=await url(files.module);
  const {FilesetResolver}=await import(module);
  const task=await FilesetResolver.forVisionTasks('');
  const normal=!task.wasmBinaryPath.includes('nosimd');
  const [wasmLoaderPath,wasmBinaryPath]=await Promise.all([
    url(normal?files.js:files.fallbackJS),url(normal?files.wasm:files.fallbackWasm,'application/wasm')
  ]);
  return {module,model:body=>decode(body?files.pose:files.task),files:{wasmLoaderPath,wasmBinaryPath}};
}
function init(){
  const get=id=>document.getElementById(id).textContent;
  window.embeddedTracker=()=>{
    const url=URL.createObjectURL(new Blob([get('gestures-src')],{type:'text/javascript'}));
    try{return new Worker(url)}finally{URL.revokeObjectURL(url)}
  };
  window.__ARCANA_VOICE__={
    get worker(){return get('speech-src')},get wasm(){return get('speech-engine')},get model(){return get('speech-model')},
    get english(){return get('speech-en')},get japanese(){return get('speech-ja')}
  };
  window.__ARCANA_ART__=JSON.parse(get('art-objects'));
}
const [js,worker,vision,art,atlas,crest,voice,vm,model]=await Promise.all([
  bundle('arcana/main.js'),bundle('arcana/lib/vision-worker.js','iife'),
  encode({
    module:'vendor/vision/vision_bundle.mjs',task:'assets/hand_landmarker.task',pose:'assets/pose_landmarker_lite.task',
    js:'vendor/vision/wasm/vision_wasm_internal.js',wasm:'vendor/vision/wasm/vision_wasm_internal.wasm',
    fallbackJS:'vendor/vision/wasm/vision_wasm_nosimd_internal.js',fallbackWasm:'vendor/vision/wasm/vision_wasm_nosimd_internal.wasm'
  }),
  encode(Object.fromEntries(['dummy','sentinel','wand','chest','eclipse-owl'].map(name=>[name,'arcana/assets/art/'+name+'.glb']))),
  b64('arcana/assets/grimoire.png'),b64('assets/crest.svg'),read('arcana/assets/voice/keyword-worker.js'),
  zip('arcana/assets/voice/kws.wasm'),zip('arcana/assets/voice/mandarin.bin')
]);
const tracker='const files='+JSON.stringify(vision)+';self.embeddedVision='+visionAssets.toString()+';\n'+worker;
const loaders=[
  carrier('rift-data',await b64('arcana/assets/rift/starforge.bin')),
  carrier('rift-chart',await b64('arcana/assets/rift/atlas.jpg')),
  carrier('art-objects',JSON.stringify(art)),carrier('gestures-src',tracker),carrier('speech-src',voice),
  carrier('speech-engine','gzip:'+vm),carrier('speech-model','gzip:'+model),
  carrier('speech-en','gzip:'+await zip('arcana/assets/voice/english.bin')),carrier('speech-ja','gzip:'+await zip('arcana/assets/voice/kana.bin')),
  '<script>('+init.toString()+')()</script>',
  '<script type="module">'+escape(js)+'</script>'
].join('\n');
const terms=[
  'Three.js r180',await read('vendor/three/LICENSE'),
  'cannon-es 0.20.0',await read('node_modules/cannon-es/LICENSE'),
  'fflate',await read('node_modules/fflate/LICENSE'),
  'MediaPipe Tasks Vision, Hand Landmarker and Pose Landmarker Lite\nhttps://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker\nhttps://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker',await read('vendor/vision/LICENSE'),
  await read('arcana/assets/voice/NOTICE.txt'),await read('arcana/assets/voice/Apache-2.0.txt'),await read('arcana/assets/voice/Julius-MIT.txt')
].join('\n\n');
const style=((await read('arcana/style.css'))+'\n'+(await read('arcana/motion.css'))+'\n'+(await read('arcana/expansion.css'))).replaceAll('/arcana/assets/grimoire.png','data:image/png;base64,'+atlas)
 .replaceAll('/arcana/assets/secret.png','data:image/png;base64,'+await b64('arcana/assets/secret.png'))
 .replaceAll('/arcana/assets/curse.png','data:image/png;base64,'+await b64('arcana/assets/curse.png'))
 .replaceAll('/arcana/assets/motion.png','data:image/png;base64,'+await b64('arcana/assets/motion.png'))
 .replaceAll('/arcana/assets/power.png','data:image/png;base64,'+await b64('arcana/assets/power.png'))
 .replaceAll('/assets/crest.svg','data:image/svg+xml;base64,'+crest);
const source=(await read('arcana/index.html'))
 .replaceAll('/assets/crest.svg','data:image/svg+xml;base64,'+crest)
 .replace(/<link rel="stylesheet"[^>]+>/,()=>'<style>'+style+'</style>').replace(/<link rel="stylesheet"[^>]+>/g,'')
 .replace(/<script type="importmap">.*?<\/script>/,'')
 .replace('<script type="module" src="/arcana/main.js"></script>',()=>loaders)
 .replace('</body>',()=>carrier('third-party-notices',terms)+'\n</body>');
if(!source.includes('gestures-src')||source.includes('src="/arcana/main.js"'))throw Error('壳文件与构建器不匹配');
const output='万咒之境.html';
await writeFile(output,source);
console.log(output+'　'+(Buffer.byteLength(source)/1048576).toFixed(2)+' MiB');
