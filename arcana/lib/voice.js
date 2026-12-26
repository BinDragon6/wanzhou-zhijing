// WenetSpeech partial pinyin tokens preserve tone and pronunciation variants.
// Labels are canonical spell names. The worker only emits a label after a
// real acoustic match. It does not generate a free-form speech transcript.
const lexicon = [
  ['除你武器', 'ch ú n ǐ w ǔ q ì', 'ch ú n í w ǔ q ì', 'ài k è s ī p èi l ì ā m ǔ s ī', 'ài k è s ī p èi l ì y à m ǔ s ī'],
  ['阿瓦达索命', 'ā w ǎ d á s uǒ m ìng', 'ǎ w ǎ d á s uǒ m ìng', 'à w ǎ d á s uǒ m ìng', 'ā w ǎ d á k ěn d à g uā', 'ā w ǎ d á k è d á f ū l ā', 'ā w ǎ d á k ē d á f ú l ā', 'ā w ǎ d á k è d á b ù l ā'],
  ['荧光闪烁', 'y íng g uāng sh ǎn sh uò'],
  ['呼神护卫', 'h ū sh én h ù w èi'],
  ['昏昏倒地', 'h ūn h ūn d ǎo d ì'],
  ['漂浮升空', 'p iāo f ú sh ēng k ōng', 'y ǔ j iā d í m ǔ l è w éi ào s à', 'y ǔ j iā d í m ǔ l ēi w éi ào s à'],
  ['统统石化', 't ǒng t ǒng sh í h uà', 't óng t ǒng sh í h uà'],
  ['盔甲护身', 'k uī j iǎ h ù sh ēn'],
  ['火焰熊熊', 'h uǒ y àn x ióng x ióng'],
  ['万弹齐发', 'w àn t án q í f ā', 'w àn d àn q í f ā'],
  ['飞来飞去', 'f ēi l ái f ēi q ù', 'f ēi l ái zh òu'],
  ['清水如泉', 'q īng sh uǐ r ú q uán'],
  ['爆裂魔法', 'b ào l iè m ó f ǎ', 'ài k è s ī p ǔ l uò sh ēn', 'b ào l iè b a', 'ài k è s ī p ǔ l uó j iǒng', 'āi k è s ī p ǔ l uò sh ēn', 'ài k è s ī p ǔ l uó s ài ēn'],
  ['沉睡的星火', 'ch én sh uì d e x īng h uǒ'],
  ['听从我的召唤', 't īng c óng w ǒ d e zh ào h uàn'],
  ['天降陨石', 't iān j iàng y ǔn sh í'],
  ['雷霆万钧', 'l éi t íng w àn j ūn'],
  ['冰封万里', 'b īng f ēng w àn l ǐ'],
  ['万象天引', 'w àn x iàng t iān y ǐn'],
  ['神罗天征', 'sh én l uó t iān zh ēng'],
  ['时间静止', 'sh í j iān j ìng zh ǐ'],
  ['万物复苏', 'w àn w ù f ù s ū'],
  ['星门开启', 'x īng m én k āi q ǐ'],
  ['螺旋丸', 'l uó x uán w án'],
  ['天照', 't iān zh ào'],
  ['千鸟', 'q iān n iǎo'],
  ['豪火球', 'h áo h uǒ q iú'],
  ['水龙弹', 'sh uǐ l óng t án', 'sh uǐ l óng d àn'],
  ['土流壁', 't ǔ l iú b ì'],
  ['螺旋手里剑', 'l uó x uán sh ǒu l ǐ j iàn', 'l uó x uán sh óu l ǐ j iàn'],
  ['影分身', 'y ǐng f ēn sh ēn'],
  ['神威', 'sh én w ēi'],
  ['麒麟', 'q í l ín'],
  ['裂空斩', 'l iè k ōng zh ǎn'],
  ['绯莲华', 'f ēi l ián h uá'],
  ['解开封印', 'j iě k āi f ēng y ìn'],
  ['烈火重生', 'l iè h uǒ ch óng sh ēng'],
  ['风暴降临', 'f ēng b ào j iàng l ín'],
  ['星河倾泻', 'x īng h é q īng x iè', 'x īng g uāng zh ī y ǔ'],
  ['万剑归宗', 'w àn j iàn g uī z ōng'],
  ['九霄雷狱', 'j iǔ x iāo l éi y ù'],
  ['日月同辉', 'r ì y uè t óng h uī'],
  ['术式顺转·苍','sh ù sh ì sh ùn zh uǎn c āng','sh ùn zh uǎn c āng','sh ù sh ì sh ùn zh uàn c āng','sh ùn zh uàn c āng'],
  ['术式反转·赫','sh ù sh ì f án zh uǎn h è','sh ù sh ì f ǎn zh uǎn h è','f án zh uǎn h è','f ǎn zh uǎn h è'],
  ['虚式·茈','x ū sh ì z ǐ','x ū sh ì c ǐ'],
  ['黑闪','h ēi sh ǎn'],
  ['斩击·解','zh ǎn j ī j iě','zh ǎn j ī sh ù sh ì'],
  ['领域展开','l ǐng y ù zh ǎn k āi'],
  ['无量空处','w ú l iàng k ōng ch ù','w ú l iáng k ōng ch ù','w ú l iàng k ōng ch ǔ','m ǔ l iáo k ù x iū','m ù l iáo k ū x iū','m ǔ l iáo k ū sh ōu'],
  ['伏魔御厨子','f ú m ó y ù ch ú z i','f ú m ó y ù ch ú z ǐ','f ú m ó y ù ch ú'],
  ['盖棺铁围山','g ài g uān t iě w éi sh ān'],
  ['龟派气功波','g uī p ài q ì g ōng b ō','g uī p ài q ì g ōng','g uī b ō q ì g ōng','k ǎ m ěi h ā m ěi h ā','k ǎ m éi h ā m éi h ā','g uī b ō q ì g ōng b ō'],
  ['一刀修罗','y ì d āo x iū l uó','y ī d āo x iū l uó'],
  ['世界·时停','sh ì j iè sh í t íng','sh í t íng','z á w ǎ l ǔ d uō','z ā w ā l ù d uō','zh ā w ā l ù d uō','z ā w ā l ǔ d uō','z ā w ā l uō d uō','z ā w à l ǔ d uō','zh ā w ǎ l ǔ d uō','z ā w ā l ū d uō','z ā w ǎ l ǔ d uō','z à w ā l ǔ d uō','sh í j iān t íng zh ǐ b a'],
  ['誓约胜利之剑','sh ì y uē sh èng l ì zh ī j iàn','g ā l í b àng','k ā l í b àng','k ā l ǐ b àng','k ā l ì b āng','k ǎ l ǐ b àng','k ā l i b āng','āi k è s ī g ā l í b àng'],
  ['超级赛亚人一','ch āo j í s ài r én y ī','s ài y à r én y ī','s ài r én y ī','ch āo j í s ài y à r én y ī','ch āo j í s ài y à r én y ì','ch āo s ài y ī','ch āo y ī','ch āo j í s ài r én y í'],
  ['超级赛亚人二','ch āo j í s ài r én èr','s ài y à r én èr','s ài r én èr','ch āo j í s ài y à r én èr','ch āo j í s ài y à r én ěr','ch āo s ài èr','ch āo èr','ch āo j í s ài r én ěr','s ài r én ěr'],
  ['超级赛亚人三','ch āo j í s ài r én s ān','s ài y à r én s ān','s ài r én s ān','ch āo j í s ài y à r én s ān','ch āo s ài s ān','ch āo s ān'],
  ['超级赛亚人四','ch āo j í s ài r én s ì','s ài y à r én s ì','s ài r én s ì','ch āo j í s ài y à r én s ì','ch āo s ài s ì','ch āo s ì'],
  ['自在极意功','z ì z ài j í y ì g ōng','z ì z ài j í y ì'],
  ['元气弹','y uán q ì d àn','y uán q ì t án'],
  ['终极闪光','zh ōng j í sh ǎn g uāng'],
  ['伽力克炮','j iā l ì k è p ào','g ā l ì k è p ào','q ié l ì k è p ào','j iā k è l ì p ào','g ā k è l ì p ào','q ié k è l ì p ào','j iā l ì p ào'],
  ['气圆斩','q ì y uán zh ǎn'],
  ['魔贯光杀炮','m ó g uàn g uāng sh ā p ào'],
  ['破坏','p ò h uài'],
  ['瞬间移动','sh ùn j iān y í d òng'],
  ['超级赛亚人蓝','ch āo j í s ài r én l án','s ài y à r én l án','s ài r én l án','ch āo j í s ài y à r én l án','ch āo s ài l án','ch āo l án'],
  ['界王拳','j iè w áng q uán'],
];
// An initial weak vowel can be lost to a headset gate, and the two middle
// syllables change tone in fast speech. Still require the complete four
// syllables 瓦达索命. Never let the common two-syllable ending arm a spell.
const killingCurse=lexicon.find(entry=>entry[0]==='阿瓦达索命');
const middleReadings=['w ǎ d á','w ā d á','w à d á','w ǎ d ǎ','w ǎ d ā','w ǎ d à','w á d á','w ā d ā',
  'w ǎ t ā','w à d à','w á d à','w ǎ d a','w ā d ǎ','w ā d à','w á t ā'];
for(const onset of ['ā','ǎ','à','á','a',''])for(const middle of middleReadings){
  const phrase=(onset+' '+middle+' s uǒ m ìng').trim();
  if(!killingCurse.includes(phrase))killingCurse.push(phrase);
}
const vocabulary=lexicon.map(([label,...phrases],i)=>({
  label,phrases,mode:i<12?'wand':i>=lexicon.length-18?'body':'hand',
  // Wands and body calls have an independent visual gate. Keep tighter
  // thresholds for immediately cast chants and short, two-syllable names.
  score:label==='阿瓦达索命'?1.88:i>=lexicon.length-18||i<12?1.44:label.length===2 ? .79 : 1.03,
  threshold:label==='阿瓦达索命'?.09:i>=lexicon.length-18?.135:i<12?.15:label.length===2 ? .35 : .24
}));
export const voicePhrases=Object.freeze(vocabulary.map(v=>v.label));

// AudioWorklet runs on the render thread, collecting mono frames even when
// the game is redrawing a heavy scene. Its output is silence by design.
const captureSource = `
class ArcanaCapture extends AudioWorkletProcessor {
  constructor({processorOptions}) {
    super();
    this.length = Math.round(sampleRate * processorOptions.chunkSec);
    this.samples = new Float32Array(this.length);
    this.pos = 0;
  }
  process(inputs) {
    const channel=inputs[0]?.[0];
    if(!channel)return true;
    for(let i=0;i<channel.length;i++){
      this.samples[this.pos++]=channel[i];
      if(this.pos===this.length){
        this.port.postMessage(this.samples,[this.samples.buffer]);
        this.samples=new Float32Array(this.length);
        this.pos=0;
      }
    }
    return true;
  }
}
registerProcessor('arcana-capture',ArcanaCapture);
`;
const scriptBlob=source=>URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
function errorText(e){
  if(e?.name==='NotAllowedError'||e?.name==='SecurityError')
    return '未获麦克风权限，请在浏览器的网站设置中允许麦克风。';
  if(e?.name==='NotFoundError')return '没找到麦克风，请连接设备后再试。';
  if(e?.name==='NotReadableError'||e?.name==='AbortError')
    return '麦克风正被占用或无法读取，请检查设备。';
  return e?.message||'本地语音启动失败，请重新开启麦克风。';
}

// A short-term activity envelope, not a speech classifier. Session timing
// is the only output. No samples are retained, even across adjacent blocks.
export class SpeechPulse{
  constructor(){this.floor=.0016;this.clear()}
  clear(){this.peak=this.sounding=0;this.since=this.last=-Infinity}
  push(rms,seconds,now){
    this.peak=Math.max(rms,this.peak*Math.pow(.76,seconds/.04));
    const gate=Math.max(.004,this.floor*2.7,this.peak*.095);
    if(rms>gate){
      this.sounding+=seconds;
      if(this.sounding>=.068){
        const start=now-this.sounding*1000;
        if(start-this.last>245)this.since=start;
        this.last=now;
      }
    }else this.sounding=0;
    this.floor+=(Math.min(rms,.025)-this.floor)*(rms<gate?.07:.004);
  }
}
export function createVoice({mobile=false,assetUrl=(_,fallback)=>fallback,mandarinOnly=false,onStatus=()=>{},onResult=()=>{},onLevel=()=>{},onAdapt=()=>{}}={}) {
  let session=null,label='',mode='hand',language=mobile||mandarinOnly?'zh':'auto',hint='';
  const custom=new Set();
  function finish(s,error) {
    if(!s || s!==session)return;
    session=null;custom.clear();s.early=[];s.earlySize=0;
    if(s.training)onAdapt({stage:'cancel',label});
    s.cancel();
    s.worker?.terminate();
    s.source?.disconnect();
    s.mute?.disconnect();
    if(s.capture){
      if(s.capture.port)s.capture.port.close();
      else s.capture.onaudioprocess=null;
      s.capture.disconnect();
    }
    s.stream?.getTracks().forEach(track=>track.stop());
    if(s.context && s.context.state!=='closed')s.context.close().catch(()=>{});
    if(s.workerUrl)URL.revokeObjectURL(s.workerUrl);
    if(s.captureUrl)URL.revokeObjectURL(s.captureUrl);
    clearTimeout(s.timer);
    onLevel(0);
    onStatus(error?'error':'off',error?errorText(error):'麦克风已关闭');
  }
  function setUpWorker(s) {
    const pack=globalThis.__ARCANA_VOICE__;
    if(!pack && location.protocol==='file:')
      throw Error('请打开完整版单文件，或通过本地启动器使用语音。');
    if(pack)s.workerUrl=scriptBlob(pack.worker);
    const fallback=globalThis.__ARCANA_TOY__?undefined:'/arcana/assets/voice/keyword-worker.js';
    const worker=s.worker=new Worker(s.workerUrl||assetUrl('voice/worker',fallback));
    return new Promise((resolve,reject)=>{
      function fail(error){
        if(s.live)finish(s,error);
        else reject(error);
      }
      s.timer=setTimeout(()=>fail(Error('离线语音模型载入超时，请重试。')),30000);
      worker.onerror=e=>fail(Error(e.message||'离线识别器载入失败'));
      worker.onmessage=({data})=>{
        if(s!==session)return;
        if(data.type==='asset'&&pack){
          // Leave unused standalone model strings in their inert HTML carriers.
          worker.postMessage({type:'asset',key:data.key,encoded:pack[data.key]});
          return;
        }
        if(data.type==='ready'||data.type==='configured'){
          s.lanes=data.lanes;s.language=data.language;
        }
        if(data.type==='ready'){
          clearTimeout(s.timer);
          resolve(true);
        } else if(data.type==='error')fail(Error(data.message));
        else if(data.type==='adapt'&&s.live){
          s.training=['first','second','retry','different'].includes(data.stage);
          if(data.stage==='saved')custom.add(data.label);
          onAdapt(data);
        }
        else if(data.type==='hit'&&s.live&&!s.training&&data.generation===s.generation){
          // Sherpa reports checked tokens and timing, not a numeric posterior.
          onResult(data.text,null,data);
        }
      };
      worker.postMessage({type:'init',sampleRate:s.context.sampleRate,vocabulary,mobile,
        wasmUrl:assetUrl('voice/wasm'),modelUrl:assetUrl('voice/model'),mandarinOnly,
        englishUrl:assetUrl('voice/english'),japaneseUrl:assetUrl('voice/japanese'),
        wasm:pack?.wasm,embedded:!!pack,multilingual:!pack||'english' in pack,mode,language});
    });
  }
  // A second round of broadband noise suppression tends to erase quiet
  // consonants during rapid wand chants. Keep acoustic echo cancellation
  // for the game speakers and preserve the other modes' microphone setup.
  const captureOptions=()=>({channelCount:1,noiseSuppression:mode!=='wand',echoCancellation:true,autoGainControl:mode!=='wand'});
  function refreshDevice(s){
    const track=s?.stream?.getAudioTracks()[0];
    if(!track?.applyConstraints)return;
    track.applyConstraints(captureOptions()).catch(()=>{});
  }
  async function setUpCapture(s){
    const ctx=s.context;
    const send=pcm=>{
      if(session!==s||((mobile||!s.live)&&document.hidden))return;
      if(!s.live){
        // The device can start several hundred ms before the offline
        // recognizer. Preserve the start of the user's first phrase without
        // retaining audio across a mode, menu, visibility or focus change.
        s.early.push(pcm);s.earlySize+=pcm.length;
        while(s.earlySize>s.context.sampleRate*1.8)s.earlySize-=s.early.shift().length;
        return;
      }
      let energy=0;
      for(let i=0;i<pcm.length;i++)energy+=pcm[i]*pcm[i];
      const rms=Math.sqrt(energy/pcm.length);
      // Timing only. A little sustained energy keeps a completed, ambiguous
      // gesture open for the decoder. It cannot choose a spell by itself.
      if(mode==='body')s.pulse.push(rms,pcm.length/ctx.sampleRate,performance.now());
      const v=Math.min(1,Math.max(0,(20*Math.log10(rms+1e-7)+63)/54));
      s.level=Math.max(v,s.level*.79);
      onLevel(s.level);
      if(session===s)s.worker.postMessage(pcm,[pcm.buffer]);
    };
    if(ctx.audioWorklet&&typeof AudioWorkletNode!=='undefined'){
      try{
        s.captureUrl=location.protocol==='file:'
          ? 'data:text/javascript;charset=utf-8,'+encodeURIComponent(captureSource)
          : scriptBlob(captureSource);
        await ctx.audioWorklet.addModule(s.captureUrl);
        if(s!==session)return;
        s.capture=new AudioWorkletNode(ctx,'arcana-capture',{channelCount:1,processorOptions:{chunkSec:mobile?.08:.04},
          channelCountMode:'explicit',numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1]});
        s.capture.port.onmessage=({data})=>send(data);
      }catch{
        // Some file:// implementations block Worklet modules but still
        // support local microphone capture with a ScriptProcessor.
      }finally{
        if(s.captureUrl)URL.revokeObjectURL(s.captureUrl);
        s.captureUrl=null;
      }
    }
    if(s!==session)return;
    if(!s.capture){
      if(!ctx.createScriptProcessor)throw Error('此浏览器没有可用的录音接口，请使用 Chrome 或 Edge。');
      s.capture=ctx.createScriptProcessor(1024,1,1);
      s.capture.onaudioprocess=e=>send(e.inputBuffer.getChannelData(0).slice());
    }
    s.source=ctx.createMediaStreamSource(s.stream);
    s.mute=ctx.createGain();
    s.mute.gain.value=0;
    s.source.connect(s.capture);
    s.capture.connect(s.mute);
    s.mute.connect(ctx.destination);
  }
  async function open(s) {
    try {
      if(!navigator.mediaDevices?.getUserMedia||!globalThis.AudioContext)
        throw Error('当前环境无法访问麦克风，请使用本机 Chrome 或 Edge 打开。');
      try{s.context=new AudioContext({sampleRate:16000,latencyHint:mobile?'playback':'interactive'});}
      catch{s.context=mobile?new AudioContext({latencyHint:'playback'}):new AudioContext();}
      const audioReady=s.context.resume();
      const requestedMode=mode;
      const permission=navigator.mediaDevices.getUserMedia({
        video:false,audio:captureOptions()
      }).then(stream=>{
        if(s!==session){stream.getTracks().forEach(t=>t.stop());return;}
        s.stream=stream;
        if(requestedMode!==mode)refreshDevice(s);
        stream.getAudioTracks()[0].addEventListener('ended',()=>finish(s,Error('麦克风已断开，请重新连接。')),{once:true});
      });
      // The acoustic models load locally while browser permission is
      // pending. No samples are collected until the user allows the device.
      const init=setUpWorker(s);
      const capture=Promise.all([permission,audioReady]).then(async()=>{
        if(s!==session)return;
        onStatus('opening','正在载入离线咒语库…');
        if(s===session)await setUpCapture(s);
      });
      await Promise.race([Promise.all([capture,init]),s.cancelled]);
      if(s!==session)return false;
      s.live=true;s.worker.postMessage({type:'configure',mode,language});s.worker.postMessage({type:'sync',label});
      if(!mobile||!document.hidden)for(const pcm of s.early)s.worker.postMessage(pcm,[pcm.buffer]);
      s.early=[];s.earlySize=0;
      onStatus('listening',mandarinOnly?'中文离线语音已就绪':'离线语音已就绪　·　可在设置中选择语言');
      return true;
    } catch(e) {
      finish(s,e);
      return false;
    }
  }
  function start() {
    if(session)return session.starting;
    const s=session={live:false,level:0,pulse:new SpeechPulse(),generation:0,early:[],earlySize:0};
    s.cancelled=new Promise(resolve=>{s.cancel=resolve});
    onStatus('opening','正在请求麦克风权限…');
    if(s!==session)return Promise.resolve(false);
    s.starting=open(s);
    return s.starting;
  }
  return {start,stop:()=>finish(session),
    configure(next,lang=mobile?'zh':'auto'){
      if(mandarinOnly)lang='zh';
      if(mode===next&&language===lang)return;
      const adjust=(mode==='wand')!==(next==='wand');
      mode=next;language=lang;hint='';
      if(adjust)refreshDevice(session);
      if(session){session.early=[];session.earlySize=0;session.pulse.clear()}
      if(session?.live)session.worker.postMessage({type:'configure',mode,language});
    },
    hint(next){
      if(!session?.live||hint===next)return;
      hint=next;session.worker.postMessage({type:'hint',label:hint});
    },
    sync(next){
      if(label===next)return;
      label=next;
      if(session?.live)session.worker.postMessage({type:'sync',label});
    },
    discard(){
      hint='';if(session){session.early=[];session.earlySize=0;session.pulse.clear()}
      if(!session?.live)return;
      if(session.training)session.worker.postMessage({type:'cancelLearn'});
      // A previous recognition may already be queued on the main thread.
      // It belongs to the old selection even if its event arrives afterwards.
      session.worker.postMessage({type:'discard',generation:++session.generation});
    },
    learn(text){
      const s=session;
      if(!s?.live||!voicePhrases.includes(text))return false;
      label=text;
      if(s.training)s.worker.postMessage({type:'cancelLearn'});
      else{s.training=true;s.worker.postMessage({type:'learn',label})}
      return true;
    },
    hasCustom(text){return custom.has(text)},
    get lastSpeechAt(){return session?.pulse.last??-Infinity},
    get speechStartAt(){return session?.pulse.since??-Infinity},
    get training(){return !!session?.training},
    get lanes(){return session?.lanes??0},
    get language(){return session?.language??language},
    get active(){return !!session?.live},
    get opening(){return !!session&&!session.live}
  };
}
