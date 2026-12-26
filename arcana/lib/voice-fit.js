// On-device pronunciation adaptation for the selected incantation. Two
// examples, no upload, no audio storage. Only short spectral contours survive
// until the microphone worker is stopped. Not a speaker identity model.
const fitSize=512,fitBands=26,fitDim=13;
const fitWindow=Float32Array.from({length:400},(_,i)=>.54-.46*Math.cos(2*Math.PI*i/399));
const fitBins=Float32Array.from({length:fitBands+2},(_,i)=>
  700*(Math.exp(Math.log(1+95/700)+i*Math.log((700+6500)/(700+95))/(fitBands+1))-1)*fitSize/16000);
const fitCos=Float32Array.from({length:fitBands*fitDim},(_,i)=>Math.cos(Math.PI*(i%fitBands+.5)*(1+Math.floor(i/fitBands))/fitBands));
function fitFFT(re,im){
  for(let j=0,i=1;i<fitSize;i++){
    let k=fitSize>>1;
    while(j&k){j^=k;k>>=1}j|=k;
    if(i<j){const t=re[i];re[i]=re[j];re[j]=t}
  }
  for(let n=2;n<=fitSize;n*=2){
    const theta=-2*Math.PI/n,wr=Math.cos(theta),wi=Math.sin(theta);
    for(let i=0;i<fitSize;i+=n){
      let c=1,d=0;
      for(let j=i;j<i+n/2;j++){
        const b=j+n/2,m=c*re[b]-d*im[b],r=c*im[b]+d*re[b];
        re[b]=re[j]-m;im[b]=im[j]-r;re[j]+=m;im[j]+=r;
        const f=c*wr-d*wi;d=c*wi+d*wr;c=f;
      }
    }
  }
  for(let j=0;j<fitSize/2;j++)re[j]=re[j]*re[j]+im[j]*im[j];
}
export function speechShape(pcm){
  const bands=new Float32Array(fitBands),items=[],re=new Float32Array(fitSize),im=new Float32Array(fitSize);
  const levels=[];let maxLevel=0;
  for(let i=0;i+400<pcm.length;i+=240){
    let energy=0;
    for(let j=0;j<400;j++){const v=pcm[i+j];energy+=v*v}
    levels.push(energy);maxLevel=Math.max(maxLevel,energy);
  }
  if(!levels.length||maxLevel<.002)return null;
  const limit=maxLevel*.0024;
  let lo=0,hi=levels.length-1;
  while(levels[lo]<limit)lo++;
  while(levels[hi]<limit)hi--;
  if(hi-lo<13||hi-lo>229)return null;
  for(let n=lo;n<=hi;n++){
    const i=n*240;im.fill(0);re.fill(0);
    for(let j=0;j<400;j++)re[j]=fitWindow[j]*(pcm[i+j]-.961*(pcm[i+j-1]||0));
    fitFFT(re,im);
    for(let j=0;j<fitBands;j++){
      const left=fitBins[j],mid=fitBins[j+1],right=fitBins[j+2];let sum=0;
      for(let k=Math.ceil(left);k<right;k++)sum+=re[k]*(k<mid?(k-left)/(mid-left):(right-k)/(right-mid));
      bands[j]=Math.log(1e-9+sum/(right-left));
    }
    const row=new Float32Array(fitDim+1);
    for(let j=0;j<fitDim;j++){
      let x=0;
      for(let k=0;k<fitBands;k++)x+=bands[k]*fitCos[j*fitBands+k];
      row[j]=x*(1+.081*j);
    }
    row[fitDim]=Math.log(.001+levels[n]/maxLevel)*3.4;
    items.push(row);
  }
  const mean=new Float32Array(fitDim+1);
  for(const x of items)for(let j=0;j<=fitDim;j++)mean[j]+=x[j]/items.length;
  const feat=[];
  for(let i=0;i<items.length;i++){
    const v=new Float32Array((fitDim+1)*2);let sum=.0001;
    const row=t=>items[Math.max(0,Math.min(items.length-1,i+t))];
    for(let j=0;j<=fitDim;j++){
      const a=(row(-1)[j]+row(1)[j]+2*items[i][j])*.25-mean[j]*.84;
      const b=(row(2)[j]-row(-2)[j])*.32;
      v[j]=a;v[j+fitDim+1]=b;sum+=a*a+b*b;
    }
    const norm=1/Math.sqrt(sum);
    for(let j=0;j<v.length;j++)v[j]*=norm;
    feat.push(v);
  }
  return feat;
}
export function speechDistance(a,b){
  if(!a||!b||a.length>b.length*1.79||b.length>a.length*1.79)return 1;
  const n=a.length,m=b.length;
  let last=new Float32Array(m+1),next=new Float32Array(m+1);last.fill(999);last[0]=0;
  const band=Math.max(8,m*.216);
  for(let i=1;i<=n;i++){
    next.fill(999);
    const x=a[i-1];
    for(let j=Math.max(1,Math.floor(i*m/n-band));j<=Math.min(m,Math.ceil(i*m/n+band));j++){
      let dot=0;
      const y=b[j-1];
      for(let k=0;k<x.length;k++)dot+=x[k]*y[k];
      const cost=1-dot;
      next[j]=Math.min(last[j-1]+cost*2,Math.min(next[j-1],last[j])+.096+cost);
    }
    const temp=last;last=next;next=temp;
  }
  return last[m]/(n+m);
}
export class Pronunciation {
  constructor(rate,status){
    this.rate=rate;this.status=status;this.bank=new Map();this.label='';this.floor=.0018;
    this.training=null;this.ignore=0;this.scope=null;this.clear();
  }
  clear(){this.clip=[];this.pre=[];this.len=0;this.hush=0;this.started=false;this.peak=0}
  setScope(labels){
    // Body calls can name any move irrespective of the current hotbar.
    // Hand and wand incantations keep their single selected profile.
    this.scope=labels?new Set(labels):null;this.clear();
  }
  get matching(){
    if(!this.scope)return this.bank.has(this.label);
    for(const name of this.bank.keys())if(this.scope.has(name))return true;
    return false;
  }
  setLabel(label){
    if(label===this.label)return;
    this.label=label;
    if(this.training)this.cancel();
    this.clear();
  }
  begin(label){
    this.setLabel(label);this.clear();this.ignore=.28;
    this.training={label,example:null,seconds:0,misses:0};
    this.status({stage:'first',label});
  }
  cancel(){
    this.training=null;this.clear();this.status({stage:'cancel',label:this.label});
  }
  learn(shape,now){
    const t=this.training;
    if(!t)return null;
    const label=t.label;
    if(!shape||shape.length<19||shape.length>212){
      this.status({stage:'retry',take:t.example?2:1,label});this.ignore=.24;return null;
    }
    if(!t.example){
      t.example=shape;t.seconds=0;this.ignore=.27;this.status({stage:'second',label});return null;
    }
    const d=speechDistance(t.example,shape);
    if(d>.335){
      if(++t.misses>1){t.example=null;t.misses=0}
      t.seconds=0;this.ignore=.23;this.status({stage:'different',take:t.example?2:1,label});return null;
    }
    this.bank.set(label,{a:t.example,b:shape,max:Math.min(.30,Math.max(.20,d*1.16+.033))});
    this.training=null;this.ignore=.67;this.status({stage:'saved',label,at:now});return null;
  }
  identify(shape){
    if(!shape)return null;
    let best=1,runner=1,word=null;
    for(const [name,profile] of this.bank){
      if(this.scope?!this.scope.has(name):name!==this.label)continue;
      const x=speechDistance(profile.a,shape),y=speechDistance(profile.b,shape);
      const score=.59*Math.min(x,y)+.41*Math.max(x,y);
      if(score>=best){runner=Math.min(runner,score);continue}
      runner=best;best=score;
      word=score<profile.max&&Math.max(x,y)<profile.max+.064?name:null;
    }
    // Two lessons can have the same opening or even the same recording.
    // Defer ambiguous matches to the ordinary vocabulary and movement.
    return runner-best>.026?word:null;
  }
  match(shape){return !!this.identify(shape)}
  process(pcm,energy,now){
    if(!this.training&&!this.matching)return null;
    const duration=pcm.length/this.rate;
    if(this.training&&(this.training.seconds+=duration)>13){
      this.training=null;this.clear();this.status({stage:'timeout',label:this.label});return null;
    }
    if(this.ignore>0){this.ignore-=duration;return null}
    const rms=Math.sqrt(energy/Math.max(pcm.length,1));
    const min=Math.max(.0031,this.floor*(this.started?1.82:2.65));
    if(!this.started&&rms<min)this.floor=Math.max(.00032,this.floor*.956+.044*rms);
    const sample=this.rate===16000?pcm.slice():Float32Array.from({length:Math.round(duration*16000)},(_,i)=>pcm[Math.floor(i*this.rate/16000)]||0);
    if(!this.started){
      if(rms<min){
        this.pre.push(sample);if(this.pre.length>4)this.pre.shift();return null;
      }
      this.started=true;this.clip=this.pre;
    }
    this.clip.push(sample);this.len+=duration;this.peak=Math.max(this.peak,rms);
    this.hush=rms<Math.max(min,this.peak*.055)?this.hush+duration:0;
    if(this.hush<.215&&this.len<3.6)return null;
    const utterance=new Float32Array(this.clip.reduce((a,c)=>a+c.length,0));let at=0;
    for(const a of this.clip){utterance.set(a,at);at+=a.length}
    const good=this.len-this.hush>=.219&&this.len<3.6;
    this.clear();
    if(!good)return null;
    const seq=speechShape(utterance);
    if(this.training)return this.learn(seq,now);
    return this.identify(seq);
  }
}
