// A small, closed-vocabulary acoustic decoder for Japanese calls. It consumes
// the unmodified 25-dimensional, 16-mixture monophone data from Julius
// grammar-kit. Scores are compared with a free-phone background and the best
// distinct competing command. No transcript, speaker model or network service.
const jpBanks=24,jpDim=25;
const jpFilter=Array.from({length:256},(_,i)=>{
 const f=Math.log(1+i*16000/512/700)/Math.log(1+8000/700)*(jpBanks+1);
 return [Math.floor(f)-1,f-Math.floor(f)];
});
const jpDct=Array.from({length:12},(_,j)=>Float32Array.from({length:jpBanks},(_,k)=>
 Math.sqrt(2/jpBanks)*(1+11*Math.sin(Math.PI*(j+1)/22))*Math.cos(Math.PI*(k+.5)*(j+1)/jpBanks)));

function japaneseModel(bytes){
 if(bytes.length!==464396||bytes[0]!==74||bytes[117]!==9||bytes[118]!==198)throw Error('日语声学模型不完整');
 const data=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 let off=124;
 const u=()=>{const n=data.getUint32(off);off+=4;return n};
 const sh=()=>{const n=data.getUint16(off);off+=2;return n};
 const f=()=>{const n=data.getFloat32(off);off+=4;return n};
 const str=()=>{let s='';while(bytes[off]&&off<bytes.length)s+=String.fromCharCode(bytes[off++]);off++;return s};
 const take=(n,read)=>Array.from({length:n},read);
 const trans=take(u(),()=>{str();const n=sh();return take(n*n,f)});
 const variances=take(u(),()=>{str();return take(sh(),f)});
 const densities=take(u(),()=>{str();const m=take(sh(),f);return {m,v:variances[u()],g:f()}});
 const states=take(u(),()=>{
   str();const n=sh(),ids=take(n,u),weights=take(n,f);
   const values=new Float32Array(n*(jpDim*2+1));
   let p=0;
   for(let i=0;i<n;i++){
     const {g,m,v}=densities[ids[i]];
     values[p++]=weights[i]-.5*g;
     for(let j=0;j<jpDim;j++){values[p++]=m[j];values[p++]=-.5/v[j]}
   }
   return values;
 });
 const phones={};
 for(let i=0,n=u();i<n;i++){
   const name=str(),len=sh(),ids=take(len,u),matrix=trans[u()];
   phones[name]=ids.slice(1,-1).map((k,i)=>({k,
     stay:matrix[(i+1)*len+i+1]*Math.LN10,go:matrix[(i+1)*len+i+2]*Math.LN10}));
 }
 if(off!==bytes.length||!phones.a||states.length!==129)throw Error('无法读取日语音素');
 return {phones,states};
}
function jpFeatures(pcm){
 const re=new Float32Array(512),im=new Float32Array(512),v=new Float32Array(jpBanks);
 const seq=[],mean=new Float32Array(12),energy=[];
 let highest=0;
 for(let n=0;n+400<=pcm.length;n+=160){
   let e=0;for(let j=0;j<400;j++){const x=pcm[n+j];e+=x*x}
   energy.push(e);highest=Math.max(e,highest);
 }
 if(!energy.length||highest<.0018)return [];
 let begin=energy.findIndex(x=>x>highest*.0024),end=energy.findLastIndex(x=>x>highest*.0024);
 begin=Math.max(0,begin-4);end=Math.min(energy.length-1,end+5);
 if(end-begin<19||end-begin>420)return [];
 for(let i=begin;i<=end;i++){
   const origin=i*160;let e=0;im.fill(0);re.fill(0);
   for(let j=0;j<400;j++){
     const x=32768*(pcm[origin+j]-.97*pcm[origin+Math.max(0,j-1)])*fitWindow[j];
     re[j]=x;e+=x*x;
   }
   fitFFT(re,im);v.fill(0);
   for(let k=1;k<256;k++){
     const [j,t]=jpFilter[k],amp=Math.sqrt(re[k]);
     if(j>=0&&j<jpBanks)v[j]+=amp*(1-t);
     if(j+1<jpBanks)v[j+1]+=amp*t;
   }
   for(let j=0;j<jpBanks;j++)v[j]=Math.log(Math.max(1,v[j]));
   const row=new Float32Array(13);
   for(let j=0;j<12;j++){
     let sum=0;for(let k=0;k<jpBanks;k++)sum+=v[k]*jpDct[j][k];
     mean[j]+=sum;row[j]=sum;
   }
   row[12]=Math.log(e+1);
   seq.push(row);
 }
 const length=seq.length;
 return seq.map((row,i)=>{
   const v=new Float32Array(jpDim);
   const a=seq[Math.max(0,i-2)],b=seq[Math.max(0,i-1)],c=seq[Math.min(length-1,i+1)],d=seq[Math.min(length-1,i+2)];
   for(let j=0;j<12;j++)v[j]=row[j]-mean[j]/length;
   for(let j=0;j<13;j++)v[12+j]=(2*(d[j]-a[j])+c[j]-b[j])*.1;
   return v;
 });
}
function jpScoreFrame(x,states){
 const scores=new Float32Array(states.length);let best=-Infinity;
 for(let i=0;i<states.length;i++){
   const state=states[i];
   let high=-Infinity,sum=0;
   for(let p=0;p<state.length;){
     let y=state[p++];
     for(let j=0;j<jpDim;j++){
       const d=x[j]-state[p++];y+=d*d*state[p++];
     }
     if(y>high){sum=1+sum*Math.exp(high-y);high=y}
     else if(y>high-12)sum+=Math.exp(y-high);
   }
   scores[i]=high+Math.log(sum);best=Math.max(best,scores[i]);
 }
 for(let i=0;i<scores.length;i++)scores[i]=Math.max(-33,scores[i]-best);
 return scores;
}

// Constrained Viterbi. Every emitting state is visited. Silence is optional
// at the boundaries, cannot substitute for a word, and cannot stretch a
// single syllable to cover an arbitrarily long utterance.
function jpAlign(seq,path,sil){
 const n=path.length;
 if(!n||n>seq.length||seq.length>n*7.6)return -Infinity;
 const v=new Float64Array(n+1);v.fill(-1e8);v[0]=0;
 const low=seq.length-1;
 let tail=-1e9;
 for(let t=0;t<seq.length;t++){
   const x=seq[t],quiet=Math.max(...sil.map(i=>x[i]))-.54;
   tail+=quiet;
   for(let j=Math.min(t+1,n);j>=Math.max(1,n-seq.length+t+1);j--){
     const a=path[j-1];
     const from=v[j-1]+(j===1?0:path[j-2].go);
     v[j]=Math.max(from,v[j]+a.stay)+x[a.k];
   }
   if(t>low-17)tail=Math.max(tail,v[n]+path[n-1].go);
   v[0]=t<16?v[0]+quiet:-1e8;
 }
 return tail/seq.length;
}
export class CallDecoder{
 constructor(bytes){
   const model=japaneseModel(bytes);this.model=model;
   this.sil=['silB','silE','sp'].flatMap(n=>model.phones[n]).map(s=>s.k);
   this.rules=phoneBook.map(([mode,label,...pronunciations])=>({mode,label,paths:pronunciations.map(s=>{
     const states=s.split(' ').flatMap(p=>model.phones[p]);
     if(states.some(x=>!x))throw Error('无效音素 '+s);
     return states;
   })}));
 }
 rank(samples,mode){
   const feat=jpFeatures(samples);
   if(feat.length<21)return null;
   const seq=feat.map(x=>jpScoreFrame(x,this.model.states));
   const list=[];
   for(const rule of this.rules){
     if(mode!==rule.mode)continue;
     let score=-Infinity,n=0;
     for(const p of rule.paths){
       const cost=jpAlign(seq,p,this.sil);
       if(cost>score){score=cost;n=p.length/3}
     }
     if(Number.isFinite(score))list.push({label:rule.label,score,n});
   }
   list.sort((a,b)=>b.score-a.score);
   return {frames:feat.length,list,margin:!list.length?0:list[0].score-(list[1]?.score??-20)};
 }
}
// One utterance at a time. The buffer has a bounded lifetime and is always
// cleared on input switches, training, pause, or loss of microphone access.
class AcousticCalls{
 constructor(bytes,rate,deliver){
   this.decoder=new CallDecoder(bytes);this.rate=rate;this.deliver=deliver;
   this.floor=.00145;this.reset();
 }
 reset(){this.pre=[];this.frames=[];this.duration=0;this.hush=0;this.peak=0}
 push(pcm,energy,mode,language,hint,manual){
   const dt=pcm.length/this.rate,rms=Math.sqrt(energy/Math.max(1,pcm.length));
   const active=this.duration>0;
   const threshold=Math.max(.00285,this.floor*(active?1.57:2.48));
   const block=this.rate===16000?pcm.slice():Float32Array.from({length:Math.round(16000*dt)},(_,i)=>pcm[Math.floor(i*this.rate/16000)]||0);
   if(!active&&rms<threshold){
     this.floor=Math.max(.00036,this.floor*.94+.06*rms);
     this.pre.push(block);if(this.pre.length>4)this.pre.shift();return;
   }
   if(!active)this.frames=this.pre;
   this.frames.push(block);
   this.duration+=dt;this.peak=Math.max(rms,this.peak);
   this.hush=rms<Math.max(threshold,this.peak*.064)?this.hush+dt:0;
   if(this.hush<.193&&this.duration<4.39)return;
   const parts=this.frames,ok=this.duration-this.hush>=.18&&this.duration<4.39&&this.peak>=.004;
   this.reset();
   if(!ok)return;
   const samples=new Float32Array(parts.reduce((a,b)=>a+b.length,0));
   let at=0;for(const part of parts){samples.set(part,at);at+=part.length}
   const r=this.decoder.rank(samples,mode);
   if(!r?.list.length)return;
   const best=r.list[0];
   // A shared motion gives no evidence about a number or a beam colour.
   // Never use the default card, previous form or pose hint to outvote a
   // better acoustic match within the same family.
   const group=label=>/^(超级赛亚人[一二三四蓝]|自在极意功|界王拳)$/.test(label)?1:
     label==='龟派气功波'||label==='伽力克炮'?2:0;
   const family=mode==='body'?group(best.label):0;
   const candidate=name=>family&&group(name)===family?best:r.list.find(x=>x.label===name);
   const prompted=candidate(hint);
   const selected=candidate(manual);
   // An independent, sustained pose can break a phonetic tie. It cannot
   // create an audio event from silence, and is never used for hand chants.
   // A short unrelated remark must not become a command merely because
   // the player lifted their arms. Allow extra tolerance only as a call
   // is sustained, keeping short syllable sequences conservative.
   const support=n=>Math.min(.8,Math.max(0,Math.min((r.frames-72)*.08,(r.frames/n-10.5)*.53)));
   const bodyLimit=n=>n<=5?2.42:2.94+support(n);
   if(mode==='body'&&prompted&&r.frames>=prompted.n*4&&r.frames<=prompted.n*22){
     const tolerance=support(prompted.n);
     const behind=best.score-prompted.score;
     // Browser noise suppression can clip the sustained vowel of a yell.
     // Let a pose decide between two plausible readings. An isolated weak
     // winner (often room speech) must still meet the ordinary threshold.
     const closeCall=prompted.n>=6&&r.frames>=62&&r.frames>=prompted.n*8.5&&
       behind>0&&behind<=.95&&prompted.score>=-3.54&&best.score>=-3.13;
     if(closeCall||(prompted.score>=-bodyLimit(prompted.n)&&behind<=.54+tolerance*.55)){
       this.deliver(prompted.label);return;
     }
   }
   if(selected&&selected.score>=best.score-.18&&selected.score>-(mode==='wand'?3.62:mode==='body'?Math.min(3.19,bodyLimit(selected.n)):3.19)&&
      selected.n>=6&&r.frames>=selected.n*3.7){
     this.deliver(selected.label);return;
   }
   const manualLanguage=language!=='auto';
   const floor=(mode==='wand'?3.19:mode==='body'?2.94:2.86)+(manualLanguage?.23:0);
   const limit=best.n<=5?2.23:best.n<=7?floor-.29:floor;
   if(best.score< -limit||r.margin<(best.n<=6?.76:.39)||r.frames<best.n*3.4||r.frames>best.n*22)return;
   this.deliver(best.label);
 }
}
