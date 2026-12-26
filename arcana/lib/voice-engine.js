// The two streaming Zipformers share one WebAssembly runtime. Only the
// active mode has an open search graph. Each acoustic lane sees a different
// phase of the 320 ms decoder stride, without copying the neural weights.
let wasm,matcher,repeats,calls,vocabulary,zh,en,rate=0,engines=[],audioPtr=0,capacity=0;
let mode='',language='zh',clock=0,lastSound=0,quiet=0,lastWord=-Infinity,generation=0;
let manual='',hint='',ignoreHitsUntil=0,englishVocabulary=englishWords;
let englishCandidate=null,bodyCandidate=null;
let mobile=false,noiseFloor=.00001,preRoll=null,multilingual=false,embedded=false,configured=false;
let queue=Promise.resolve();
let mandarinOnly=false,modelUrls;
const encodedModels={},pendingAssets=new Map();
const recent=new Map();
const files = [
  ['/encoder.onnx',675349,12827909], ['/decoder.onnx',0,675349],
  ['/joiner.onnx',12827909,13081319], ['/tokens.txt',13081319,13082946]
];
async function bytes(encoded,path) {
  let buf;
  if (encoded) {
    if(encoded.startsWith('gzip:'))encoded=encoded.slice(5);
    buf=Uint8Array.fromBase64?Uint8Array.fromBase64(encoded):Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
  }else{
    const response=await fetch(path,{credentials:'same-origin'});
    if (!response.ok) throw Error('无法载入 '+path);
    buf=new Uint8Array(await response.arrayBuffer());
  }
  if(buf[0]!==0x1f||buf[1]!==0x8b)return buf;
  const stream=new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
function pointer(text) {
  const size=wasm.lengthBytesUTF8(text)+1, p=wasm._malloc(size);
  if(!p)throw Error('语音引擎内存不足');
  wasm.stringToUTF8(text,p,size);
  return p;
}

function report(label,lang,extra={}){
 // The single English word "Explosion" can coincide with half of a Mandarin
 // seal. Let the second syllable arrive before accepting a destructive cast.
 // This delay applies to that one English word in automatic mode only.
 if(mode==='hand'&&language==='auto'){
   if(lang==='en'&&label==='爆裂魔法'&&!extra.resolved){
     if(clock-lastWord>.65&&!englishCandidate)englishCandidate={label,lang,extra,until:clock+.465};
     return;
   }
   if(lang!=='en')englishCandidate=null;
 }
 if(mode==='body'&&matcher.matching&&matcher.started&&!extra.custom&&!extra.settled){
   if(!bodyCandidate)bodyCandidate={label,lang,extra,until:clock+.36};
   return;
 }
 if(!label||matcher.training||clock<ignoreHitsUntil||clock-lastWord<.33||clock-(recent.get(label)??-10)<(mode==='body'?1.23:.96))return;
 if(mode&&vocabulary.some(v=>v.label===label&&v.mode&&v.mode!==mode))return;
 recent.set(label,clock);lastWord=clock;
 if(mode==='wand'&&extra.tokens?.length>=5&&!extra.custom)repeats.observe(label,lang,clock);
 self.postMessage({type:'hit',text:label,lang,generation,at:clock,...extra});
}
function clearLanes(){
 englishCandidate=null;bodyCandidate=null;preRoll=null;
 for(const engine of engines)for(const id of engine.lanes)wasm._SherpaOnnxResetKeywordStream(engine.handle,id);
 calls?.reset();
}
function openEngine(data,layout,entries,lang){
 if(!entries.length)return;
 const lines=entries.flatMap(({phrases,score,threshold},i)=>phrases.map(p=>p+' :'+score+' #'+threshold+' @k'+i));
 for(const [name,begin,end] of layout)wasm.FS.writeFile(name,data.subarray(begin,end));
 const args=[...layout.map(f=>f[0]),lines.join('\n')].map(pointer);
 let handle;
 try {handle=wasm._SherpawCreateKeywordSpotter(...args,5)}
 finally{
   for(const p of args)wasm._free(p);
   for(const [name] of layout)wasm.FS.unlink(name);
 }
 if(!handle)throw Error('咒语识别器未能初始化');
 const engine={handle,entries,lang,lanes:[]};
 engines.push(engine);
 // Stagger short wand commands more densely to catch initial consonants.
 const wand=mode==='wand'&&lang==='zh';
 const offsets=mobile?(wand?[0,.10,.20]:[0,.16]):
   (wand?[0,.04,.08,.12,.16,.20,.24,.28]:[0,.08,.16,.24]);
 for(const offset of offsets){
   const id=wasm._SherpaOnnxCreateKeywordStream(handle);
   if(!id)throw Error('无法建立语音通道');
   engine.lanes.push(id);if(offset)feed(engine,id,new Float32Array(Math.round(rate*offset)));
 }
}
async function loadModel(key,path){
 let encoded=encodedModels[key];
 // Only legacy callers supply model strings directly. Keep their optional
 // sources available for a later language switch without a network path.
 if(!mobile||key==='model')delete encodedModels[key];
 if(embedded&&!encoded){
   encoded=await new Promise(resolve=>{
     pendingAssets.set(key,resolve);
     self.postMessage({type:'asset',key});
   });
   if(!encoded)throw Error('无法载入 '+path);
 }
 return bytes(encoded,modelUrls[key]||path);
}
async function configure(next,lang){
 if(mandarinOnly)lang='zh';
 // No wand command has a Japanese-only reading. Retain the two usable
 // languages for that page, preserving the player's choice on return.
 if(next==='wand'&&lang==='ja')lang='auto';
 if(configured&&next===mode&&lang===language)return;
 const useZh=lang==='zh'||lang==='auto';
 const useEn=multilingual&&(lang==='en'||lang==='auto');
 const useKana=multilingual&&(lang==='auto'||lang==='ja'||lang==='en'&&next==='wand');
 const [mandarin,english,kana]=await Promise.all([
   useZh&&!zh?loadModel('model','mandarin.bin'):null,
   useEn&&!en?loadModel('english','english.bin'):null,
   useKana&&!calls?loadModel('japanese','kana.bin'):null
 ]);
 if(mandarin&&mandarin.length!==13082946||english&&english.length!==5253530)throw Error('语音模型不完整');
 if(mandarin)zh=mandarin;
 if(english)en=english;
 if(kana)calls=new AcousticCalls(kana,rate,label=>report(label,mode==='wand'?'en':'ja',{phonetic:true}));
 for(const e of engines){
   for(const id of e.lanes)wasm._SherpaOnnxDestroyOnlineStream(id);
   wasm._SherpaOnnxDestroyKeywordSpotter(e.handle);
 }
 // Drop decoded optional assets when returning to Mandarin on a phone.
 if(mobile&&lang==='zh'){en=null;calls=null}
 engines=[];repeats.reset();mode=next;language=lang;hint='';englishCandidate=bodyCandidate=preRoll=null;calls?.reset();
 matcher.setScope(mode==='body'?vocabulary.filter(x=>x.mode==='body').map(x=>x.label):null);
 const accept=entry=>!mode||!entry.mode||entry.mode===mode;
 if(useZh)openEngine(zh,files,vocabulary.filter(accept),'zh');
 if(useEn){
   const words=englishVocabulary.filter(x=>accept(vocabulary.find(v=>v.label===x.label)||x));
   openEngine(en,englishFiles,words,'en');
 }
 configured=true;
}
async function init(message){
 mobile=!!message.mobile;
 if(mobile)lastSound=-Infinity;
 embedded=!!message.embedded;
 mandarinOnly=!!message.mandarinOnly;
 modelUrls={model:message.modelUrl,english:message.englishUrl,japanese:message.japaneseUrl};
 multilingual=!mandarinOnly&&(message.multilingual??!!(message.mode||message.englishModel||message.japaneseModel));
 if(!embedded)Object.assign(encodedModels,{model:message.model,english:message.englishModel,japanese:message.japaneseModel});
 const binary=await bytes(message.wasm,message.wasmUrl||'kws.wasm');
 wasm=await Module({wasmBinary:binary,locateFile:()=> 'kws.wasm'});
 vocabulary=message.vocabulary;rate=message.sampleRate;
 if(message.englishVocabulary)englishVocabulary=message.englishVocabulary;
 repeats=new WandRepeats(rate);
 matcher=new Pronunciation(rate,report=>{
   if(['saved','cancel','timeout'].includes(report.stage)){ignoreHitsUntil=clock+.57;clearLanes()}
   self.postMessage({type:'adapt',...report});
 });
 await configure(message.mode||'',message.language||'zh');
 status('ready');
}
function status(type){
 self.postMessage({type,mode,language,lanes:engines.reduce((n,e)=>n+e.lanes.length,0)});
}
function feed(engine,id,pcm){
 const detector=engine.handle;
 if(pcm.byteLength>capacity){
   if(audioPtr)wasm._free(audioPtr);
   capacity=pcm.byteLength;audioPtr=wasm._malloc(capacity);
   if(!audioPtr)throw Error('语音缓冲区内存不足');
 }
 wasm.HEAPF32.set(pcm,audioPtr/4);
 wasm._SherpaOnnxOnlineStreamAcceptWaveform(id,rate,audioPtr,pcm.length);
 while(wasm._SherpaOnnxIsKeywordStreamReady(detector,id)){
   wasm._SherpaOnnxDecodeKeywordStream(detector,id);
   const result=wasm._SherpaOnnxGetKeywordResult(detector,id);
   if(!result)throw Error('本地识别出错');
   try{
     const code=wasm.UTF8ToString(wasm._SherpawKeywordResultKeyword(result));
     if(!code)continue;
     wasm._SherpaOnnxResetKeywordStream(detector,id);
     const entry=engine.entries[Number(code.slice(1))];
     if(!entry)continue;
     const tokens=[],timestamps=[];
     for(let i=0;i<wasm._SherpawKeywordResultCount(result);i++){
       tokens.push(wasm.UTF8ToString(wasm._SherpawKeywordResultToken(result,i)));
       timestamps.push(wasm._SherpawKeywordResultTimestamp(result,i));
     }
     report(entry.label,engine.lang,{tokens,timestamps,threshold:entry.threshold});
   }finally{wasm._SherpaOnnxDestroyKeywordResult(result)}
 }
}
function processPCM(pcm){
 const dt=pcm.length/rate;clock+=dt;
 if(englishCandidate&&clock>=englishCandidate.until){
   const candidate=englishCandidate;englishCandidate=null;
   report(candidate.label,candidate.lang,{...candidate.extra,resolved:true});
 }
 let energy=0;
 for(let i=0;i<pcm.length;i++){
   const v=Math.min(1,Math.max(-1,pcm[i]));pcm[i]=v;energy+=v*v;
 }
 const fit=matcher.process(pcm,energy,clock);
 if(fit&&clock-lastWord>.72){
   bodyCandidate=null;
   report(fit,'custom',{custom:true});
 }else if(bodyCandidate&&(!matcher.started||clock>=bodyCandidate.until)){
   const candidate=bodyCandidate;bodyCandidate=null;
   report(candidate.label,candidate.lang,{...candidate.extra,settled:true});
 }
 // Preserve the normal decoder's priority. Only independent recent hits
 // can seed the short-lived, local fallback. Its output never teaches it.
 const echo=mode==='wand'&&!matcher.training?repeats.push(pcm,clock):null;
 const meanSq=energy/pcm.length;
 const gate=mobile?Math.min(.00035,Math.max(.000022,noiseFloor*4.2)):.00000225;
 if(meanSq>gate)lastSound=clock;
 else if(mobile)noiseFloor+=(meanSq-noiseFloor)*.06;
 if(clock-lastSound>(mobile?.85:1.12)){
   // Retain just the last quiet block for weak initial consonants. No
   // decoder work until speech resumes, and never across a discard.
   if(mobile&&!matcher.training)preRoll=pcm;
   quiet+=dt;return;
 }
 const onset=preRoll;preRoll=null;
 if(quiet>.44)clearLanes();quiet=0;
 if(matcher.training)return;
 for(const engine of engines)for(const id of engine.lanes){
   if(onset)feed(engine,id,onset);
   feed(engine,id,pcm);
 }
 if(calls&&(language==='auto'||language==='ja'&&mode!=='wand'||language==='en'&&mode==='wand')){
   calls.push(pcm,energy,mode,language,hint,manual);
 }
 if(echo&&clock-lastWord>.72)report(echo.label,echo.lang,{repeated:true});
}
async function handle(data){
   if(data.type==='init')await init(data);
   else if(data.type==='sync'&&matcher){manual=data.label;matcher.setLabel(manual)}
   else if(data.type==='hint')hint=data.label;
   else if(data.type==='configure'&&matcher){await configure(data.mode,data.language);status('configured')}
   else if(data.type==='learn'&&matcher){clearLanes();repeats.reset();matcher.begin(data.label)}
   else if(data.type==='cancelLearn'&&matcher)matcher.cancel();
   else if(data.type==='discard'&&matcher){
     generation=data.generation??generation+1;matcher.clear();repeats.reset();hint='';
     clearLanes();recent.clear();lastWord=-Infinity;ignoreHitsUntil=Math.max(ignoreHitsUntil,clock+.10);
   }
   else if(data instanceof Float32Array&&matcher)processPCM(data);
}
self.onmessage=({data})=>{
 // Model replies unblock the current configuration. Keep all other control
 // messages and PCM in arrival order, including during rapid mode changes.
 if(data.type==='asset'){
   pendingAssets.get(data.key)?.(data.encoded);pendingAssets.delete(data.key);
   return;
 }
 queue=queue.then(()=>handle(data)).catch(error=>{
   self.postMessage({type:'error',message:error.message||String(error)});
 });
 return queue;
};
