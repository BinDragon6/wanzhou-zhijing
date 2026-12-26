import http from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,extname,sep} from 'node:path';
import {spawn} from 'node:child_process';
const root=resolve(fileURLToPath(new URL('../../',import.meta.url)));
const dev=process.argv.includes('--dev'),open=process.argv.includes('--open');
const port=Number(process.env.ARCANA_PORT||8821);
const url='http://127.0.0.1:'+port;
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.woff':'font/woff','.ttf':'font/ttf','.mp4':'video/mp4','.webm':'video/webm','.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg','.glb':'model/gltf-binary','.gltf':'model/gltf+json','.wasm':'application/wasm','.task':'application/octet-stream','.data':'application/octet-stream','.bin':'application/octet-stream','.hdr':'application/octet-stream','.onnx':'application/octet-stream'};
let last=Date.now();
const app=http.createServer(async(req,res)=>{
  try{
    if(!['GET','HEAD'].includes(req.method)||!['127.0.0.1:'+port,'localhost:'+port].includes(req.headers.host))throw Error();
    let path=decodeURIComponent(new URL(req.url,url).pathname).slice(1);
    if(path==='alive'){last=Date.now();res.writeHead(200,{'Content-Type':'text/plain','Cache-Control':'no-store'}).end('arcana-local-2026');return}
    if(!path||path==='arcana'||path==='arcana/')path='arcana/index.html';
    if(path.includes('..')||path.includes('\\')||path.includes(':'))throw Error();
    if(!/^(arcana\/(?:assets\/|lib\/|index.html$|style.css$|motion.css$|expansion.css$|main.js$)|src\/|vendor\/|assets\/|node_modules\/(?:three\/|cannon-es\/|fflate\/))/.test(path)&&!(dev&&/^arcana\//.test(path)))throw Error();
    const file=resolve(root,path),type=types[extname(path).toLowerCase()];
    if(!file.startsWith(root+sep)||!type||!(await stat(file)).isFile())throw Error();
    // MediaPipe uses importScripts. Serve the ES module sources as a classic
    // worker here too, just as the standalone, Android and Toy bundles do.
    const data=path==='arcana/lib/vision-worker.js'
      ?(await (await import('esbuild')).build({entryPoints:[file],bundle:true,format:'iife',write:false})).outputFiles[0].contents
      :await readFile(file);
    res.writeHead(200,{'Content-Type':type,'Content-Length':data.length,'X-Content-Type-Options':'nosniff','Permissions-Policy':'camera=(self), microphone=(self)','Cache-Control':dev?'no-store':'private,max-age=60'});
    res.end(req.method==='HEAD'?undefined:data);
  }catch{res.writeHead(404).end('Not found')}
});
function show(){
 if(!open)return;
 spawn(process.platform==='win32'?'explorer.exe':process.platform==='darwin'?'open':'xdg-open',[url],{stdio:'ignore',detached:true,windowsHide:true}).unref();
}
app.on('error',async e=>{
 if(e.code==='EADDRINUSE'){
  try{if(await(await fetch(url+'/alive')).text()==='arcana-local-2026'){show();return}}catch{}
 }
 console.error(e.message);process.exitCode=1;
});
app.listen(port,'127.0.0.1',()=>{console.log('Arcana  '+url);show();if(open)setInterval(()=>{if(Date.now()-last>210000)app.close()},15000).unref()});
