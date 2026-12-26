import { build } from 'esbuild';
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
if (!process.argv[2]) throw Error('Missing asset directory');
const out = resolve(process.argv[2], 'www');
const read = file => readFile(join(root, file), 'utf8');
const copy = async (src, dest = src) => {
  await mkdir(dirname(join(out, dest)), {recursive: true});
  await cp(join(root, src), join(out, dest), {recursive: true});
};
const write = (dest, data) => writeFile(join(out, dest), data);
await mkdir(join(out, 'arcana'), {recursive: true});

// Bundle the current desktop sources without changing their behaviour outside the APK.
const android = {
  name: 'android',
  setup(builder) {
    builder.onLoad({filter: /[\\/]arcana[\\/](main|lib[\\/](display|shelf))\.js$/}, async ({path}) => {
      let contents = await readFile(path, 'utf8');
      function patch(before, after) {
        if (!contents.includes(before)) throw Error('Game source changed, check Android hook: ' + before);
        contents = contents.replace(before, () => after);
      }
      if (path.endsWith('main.js')) {
        // Some devices advertise the paired mouse as their primary pointer.
        patch("this.touch=matchMedia('(pointer:coarse)').matches;", "this.touch=true;");
        // Recreate the drawing buffer after camera startup. Some WebView/GPU pairs
        // leave the WebGL surface clipped to the incoming video frame dimensions.
        patch("requestAnimationFrame(()=>this.resize());", [
          "requestAnimationFrame(()=>{",
          "    this.display.renderer.setSize(el('game').width-1,el('game').height,false);",
          "    this.resize();",
          "});"
        ].join('\n'));
        patch("this.clearInput=bindInput(this);", [
          "this.clearInput=bindInput(this);",
          "window.addEventListener('arcana-background', () => {",
          "  this.clearInput();",
          "  for (const d of [this.vision,this.voice]) if(d.active||d.opening)d.stop();",
          "});",
          "window.arcanaBack=()=>{",
          "  if(!this.panels.view&&!this.demo&&!this.clean)return false;",
          "  document.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape',bubbles:true,cancelable:true}));",
          "  return true;",
          "};"
        ].join('\n'));
      } else if (path.endsWith('display.js')) {
        // Keep CPU headroom for hand/pose inference on the default mobile preset.
        patch("Math.min(devicePixelRatio||1,maxDpr,Math.sqrt(budget/(w*h)))",
              "Math.min(devicePixelRatio||1,maxDpr,Math.sqrt(budget/(w*h)),this.tracking && low?960/w:Infinity)");
      } else {
        const method = contents.match(/  download\(\)\{[\s\S]*?\n  \}/)?.[0];
        if (!method?.includes('exportBars(this.g)')) throw Error('Check the backup export hook');
        patch(method, "  download(){window.prompt('arcana.saveLoadout',exportBars(this.g));}");
      }
      return {contents, loader: 'js'};
    });
  }
};
const bundle = (src, dest, format) => build({
  absWorkingDir: root, entryPoints: [src], outfile: join(out, dest),
  bundle: true, platform: 'browser', target: 'chrome108', format,
  minify: true, legalComments: 'inline', plugins: [android]
});

const html = (await read('arcana/index.html'))
  .replace(/<script type="importmap">.*?<\/script>/, '<link rel="stylesheet" href="/arcana/mobile.css">')
  .replace('<script type="module" src="/arcana/main.js"></script>',
    '<script src="/arcana/mobile.js"></script>\n<script type="module" src="/arcana/main.js" onerror="document.getElementById(\'progress\').textContent=\'加载失败，请更新 Android 系统 WebView 后重试\'"></script>');
if (html.includes('importmap') || !html.includes('mobile.js') || !html.includes('mobile.css'))
  throw Error('Unexpected game entry page');
await Promise.all([
  write('arcana/index.html', html),
  bundle('arcana/main.js', 'arcana/main.js', 'esm'),
  bundle('arcana/lib/vision-worker.js', 'arcana/vision-worker.js', 'iife'),
  ...['style.css', 'motion.css', 'expansion.css', 'assets'].map(file => copy('arcana/' + file)),
  copy('android/mobile/mobile.js', 'arcana/mobile.js'),
  copy('android/mobile/mobile.css', 'arcana/mobile.css'),
  copy('vendor/vision'), copy('assets/crest.svg'),
  copy('assets/hand_landmarker.task'), copy('assets/pose_landmarker_lite.task'),
  copy('node_modules/three/LICENSE', 'licenses/three.txt'),
  copy('node_modules/cannon-es/LICENSE', 'licenses/cannon-es.txt'),
  copy('node_modules/fflate/LICENSE', 'licenses/fflate.txt')
]);
const js = await readFile(join(out, 'arcana/main.js'), 'utf8');
for (const hook of ['arcana-background', 'arcana.saveLoadout', 'vision-worker.js'])
  if (!js.includes(hook)) throw Error('Missing hook or worker: ' + hook);
