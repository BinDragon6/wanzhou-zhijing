// An in-session second opinion for a repeated wand command. A phrase can
// enter the reference set only through a full keyword hit. No game state,
// camera input or manual spell selection is used to predict the next word.
import {speechShape,speechDistance} from './voice-fit.js';

export class WandRepeats{
  constructor(rate){
    this.rate=rate;this.chunk=Math.round(rate*.02);
    this.buffer=new Float32Array(this.chunk);this.reset();
  }
  reset(){this.words=new Map();this.clear()}
  clear(){
    this.fill=0;this.tail=[];this.recent=[];this.awaiting=[];this.next=null;
    this.quiet=0;
  }
  observe(label,lang,now){
    // The recognizer may deliver its word just before the end of the
    // vowel, or after a stretch of silence at a decoder stride boundary.
    this.next=null;
    const end=this.recent.findLast(v=>now-v.end<.63&&!v.used);
    if(end)this.attach(end,label,lang);
    else this.awaiting.push({label,lang,time:now});
  }
  attach(clip,label,lang){
    clip.used=true;
    const key=lang+'/'+label;
    const keep=(this.words.get(key)||[]).filter(c=>clip.end-c.end<90);
    if(keep.some(c=>Math.abs(c.end-clip.end)<.72))return;
    keep.push({label,lang,shape:clip.shape,end:clip.end});
    this.words.set(key,keep.slice(-4));
  }
  match(clip){
    let best=1,runner=1,match=null;
    for(const items of this.words.values()){
      const bank=items.filter(c=>clip.end-c.end<90&&clip.end-c.end>1.03);
      if(bank.length<2)continue;
      const refs=bank.map(c=>speechDistance(c.shape,clip.shape)).sort((x,y)=>x-y);
      // Three independently decoded repetitions can tolerate slightly
      // more microphone distortion. Echo hits never enter this bank.
      const agree=refs.length>=3&&refs[0]<.35&&refs[1]<.37&&refs[2]<.46;
      if(!agree&&(refs[0]>.32||refs[1]>.391))continue;
      const score=.61*refs[0]+.39*refs[1]-(agree?.027:0);
      if(score<best){
        match={label:bank[0].label,lang:bank[0].lang,score};
        runner=best;best=score;
      }else runner=Math.min(runner,score);
    }
    return best<.32&&runner-best>.038?match:null;
  }
  segment(samples,now){
    let sum=0;
    for(let j=0;j<samples.length;j++)sum+=samples[j]*samples[j];
    const rms=Math.sqrt(sum/samples.length);
    const frame=samples.length===320?samples.slice():Float32Array.from({length:320},(_,j)=>samples[Math.floor(j*samples.length/320)]);
    const list=this.tail;
    list.push({rms,frame});if(list.length>102)list.shift();
    if(list.length<23)return;
    let peak=0;
    for(let i=Math.max(0,list.length-52);i<list.length;i++)peak=Math.max(peak,list[i].rms);
    const gate=Math.max(.003,peak*.193);
    this.quiet=rms<gate?this.quiet+1:0;
    if(this.quiet!==6||peak<.009)return;
    const stop=list.length-6;
    let start=stop,hush=0,spoken=0,loud=0;
    for(let i=stop-1;i>=0;i--){
      if(list[i].rms>=gate){start=i;hush=0;spoken++;loud=Math.max(loud,list[i].rms)}
      else if(++hush>=6)break;
    }
    if(stop-start<19||stop-start>95||spoken<14||loud<.009)return;
    const data=new Float32Array((stop-start)*320);
    for(let i=start;i<stop;i++)data.set(list[i].frame,320*(i-start));
    const shape=speechShape(data);if(!shape)return;
    const clip={end:now-.12,shape,used:false};
    this.recent.push(clip);
    const waiting=this.awaiting.findLast(c=>Math.abs(c.time-clip.end)<.45);
    if(waiting){this.attach(clip,waiting.label,waiting.lang);this.awaiting=[];return}
    const hit=this.match(clip);
    if(hit)this.next={...hit,at:now+.22};
  }
  push(pcm,now){
    this.recent=this.recent.filter(c=>now-c.end<.68);
    this.awaiting=this.awaiting.filter(c=>now-c.time<.6);
    for(const [k,v] of this.words)if(now-v.at(-1).end>=90)this.words.delete(k);
    for(let i=0;i<pcm.length;){
      const n=Math.min(pcm.length-i,this.chunk-this.fill);
      this.buffer.set(pcm.subarray(i,i+n),this.fill);i+=n;this.fill+=n;
      if(this.fill===this.chunk){
        this.segment(this.buffer,now-(pcm.length-i)/this.rate);this.fill=0;
      }
    }
    if(this.next&&now>=this.next.at){
      const hit=this.next;this.next=null;return hit;
    }
    return null;
  }
}
