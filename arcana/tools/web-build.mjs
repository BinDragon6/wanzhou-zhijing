import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gzipSync} from 'node:zlib';
import {build,transformSync} from 'esbuild';

const root=fileURLToPath(new URL('../../',import.meta.url));
const out=resolve(root,'dist-web');
const read=file=>readFileSync(resolve(root,file));
const source=file=>read(file).toString('utf8');
const entries=new Map();

rmSync(out,{recursive:true,force:true});
mkdirSync(out,{recursive:true});

function write(name,data,group='First screen'){
  assert(!entries.has(name),name);
  const file=join(out,name);
  mkdirSync(dirname(file),{recursive:true});
  writeFileSync(file,data);
  entries.set(name,group);
}

const manifest={mandarinOnly:false};
function asset(key,name,data,group){
  write(name,data,group);
  manifest[key]='./'+name;
}
const gzip=file=>gzipSync(read(file),{level:9});
const js={minify:true,legalComments:'inline',charset:'utf8',target:'chrome108'};
const minify=file=>transformSync(source(file),js).code;

for(const name of ['dummy','sentinel','wand','chest','eclipse-owl']){
  asset('art/'+name,'assets/art/'+name+'.bin',gzip('arcana/assets/art/'+name+'.glb'));
}
asset('rift/data','assets/rift/starforge.bin',read('arcana/assets/rift/starforge.bin'),'Lazy Rift');
asset('rift/atlas','assets/rift/atlas.jpg',read('arcana/assets/rift/atlas.jpg'),'Lazy Rift');

const vision=(key,name,data)=>asset('vision/'+key,'assets/vision/'+name,data,'Lazy Vision');
vision('wasm','vision_wasm.bin',gzip('vendor/vision/wasm/vision_wasm_internal.wasm'));
vision('hand','hand.bin',gzip('assets/hand_landmarker.task'));
vision('pose','pose.bin',gzip('assets/pose_landmarker_lite.task'));
vision('module','vision_bundle.mjs',minify('vendor/vision/vision_bundle.mjs'));
vision('wasmJs','vision_wasm_internal.js',minify('vendor/vision/wasm/vision_wasm_internal.js'));

const voice=(key,name,data)=>asset('voice/'+key,'assets/voice/'+name,data,'Lazy Voice');
voice('worker','keyword-worker.js',minify('arcana/assets/voice/keyword-worker.js'));
voice('wasm','kws.bin',gzip('arcana/assets/voice/kws.wasm'));
voice('model','mandarin.bin',gzip('arcana/assets/voice/mandarin.bin'));
voice('english','english.bin',gzip('arcana/assets/voice/english.bin'));
voice('japanese','kana.bin',gzip('arcana/assets/voice/kana.bin'));

async function bundle(entry,format){
  const result=await build({...js,absWorkingDir:root,entryPoints:[entry],format,platform:'browser',
    write:false,bundle:true,define:{'window.__ARCANA_TOY__':'true','globalThis.__ARCANA_TOY__':'true'}});
  return result.outputFiles[0].contents;
}
write('main.js',await bundle('arcana/main.js','esm'));
asset('vision/worker','vision-worker.js',await bundle('arcana/lib/vision-worker.js','iife'),'Lazy Vision');

const icons=['grimoire','power','motion','curse','secret'];
const iconPaths={};
for(const name of icons){
  const size=name==='secret'?'1152:384':'768:768';
  let file='assets/icons/'+name+'.webp',data;
  try{
    data=execFileSync(process.env.FFMPEG_PATH||'ffmpeg',[
      '-hide_banner','-loglevel','error','-i',join(root,'arcana/assets/'+name+'.png'),
      '-vf','scale='+size+':flags=lanczos','-c:v','libwebp','-quality','82','-compression_level','6',
      '-frames:v','1','-f','webp','pipe:1'
    ],{windowsHide:true,maxBuffer:4_000_000});
  }catch{
    file='assets/icons/'+name+'.png';
    data=read('arcana/assets/'+name+'.png');
  }
  iconPaths[name]='./'+file;
  write(file,data,name==='grimoire'?'First screen':'Other icons');
}

write('crest.svg',read('assets/crest.svg'));
for(const [css,path] of Object.entries({
  'style.css':'arcana/style.css','motion.css':'arcana/motion.css','expansion.css':'arcana/expansion.css',
  'mobile.css':'android/mobile/mobile.css','toy.css':'arcana/toy/toy.css'
})){
  let text=source(path).replaceAll('/assets/crest.svg','./crest.svg');
  for(const name of icons)text=text.replaceAll('/arcana/assets/'+name+'.png',iconPaths[name]);
  write(css,transformSync(text,{...js,loader:'css',minify:true}).code);
}

write('toy-boot.js',await bundle('arcana/toy/toy-shell.js','iife'));
const html=source('arcana/index.html')
  .replace(/<script type="importmap">[\s\S]*?<\/script>/,
    '<link id="touchStyle" rel="stylesheet" href="./mobile.css" media="not all">\n'+
    '  <link rel="stylesheet" href="./toy.css">\n'+
    '  <script>window.__ARCANA_TOY__=true;window.__ARCANA_MOBILE__=matchMedia("(pointer:coarse)").matches||(navigator.maxTouchPoints>0&&!matchMedia("(pointer:fine)").matches);'+
    'window.__ARCANA_ASSETS__='+JSON.stringify(manifest)+'</script>')
  .replace('/assets/crest.svg','./crest.svg')
  .replace('<script type="module" src="/arcana/main.js">','<script src="./toy-boot.js"></script>\n<script type="module" src="./main.js">')
  .replaceAll('href="/arcana/','href="./');
assert(!/importmap|;base64,/.test(html)&&html.includes('./toy-boot.js')&&html.includes('window.__ARCANA_ASSETS__'));
assert(!/\b(?:src|href)=["'](?!\.\/)/i.test(html),'Only relative entry URLs are allowed');
write('index.html',html);
write('.nojekyll','');

for(const [name,file] of Object.entries({
  three:'node_modules/three/LICENSE','cannon-es':'node_modules/cannon-es/LICENSE',
  fflate:'node_modules/fflate/LICENSE',mediapipe:'vendor/vision/LICENSE',
  'voice-notice':'arcana/assets/voice/NOTICE.txt','apache-2':'arcana/assets/voice/Apache-2.0.txt',
  'julius-mit':'arcana/assets/voice/Julius-MIT.txt'
}))write('licenses/'+name+'.txt',read(file),'Licenses');

let total=0;
for(const name of entries.keys())total+=readFileSync(join(out,name)).length;
console.log('Built static web bundle:',entries.size,'files,', (total/1048576).toFixed(2),'MiB ->',out);
