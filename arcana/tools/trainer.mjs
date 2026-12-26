import {build} from 'esbuild';
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
const root=fileURLToPath(new URL('../../',import.meta.url));
const source=name=>readFile(resolve(root,'arcana/trainer/'+name),'utf8');
const [css,index,js,...art]=await Promise.all([source('room.css'),source('index.html'),
 build({entryPoints:[resolve(root,'arcana/trainer/player.js')],write:false,platform:'browser',format:'iife',legalComments:'inline',bundle:true,minify:true,target:'chrome108'}),
 ...['motion','power'].map(name=>readFile(resolve(root,'arcana/assets/'+name+'.png'),'base64'))]);
const sprites=art.map((src,i)=>'.sheet'+i+'{background-image:url(data:image/png;base64,'+src+')}').join('');
const file=index.replace('/*STYLE*/',()=>css+sprites).replace('/*CODE*/',()=>js.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'));
const out='万咒之境-体感演武场.html';
await writeFile(resolve(root,out),file);
console.log(out,(Buffer.byteLength(file)/1048576).toFixed(2)+' MiB');
