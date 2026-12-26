// Keep input responsive on high-refresh displays when landmark inference
// competes with a busy renderer. Use camera capture times, not game time.
// Never throttle camera callbacks, change resolution or save a preference.
export class HandPacing{
  constructor(){this.reset()}
  reset(){
    this.last=this.fastSince=-Infinity;
    this.cost=0;this.count=0;this.pressure=0;this.busy=false;
  }
  sample(captured,now){
    const lag=now-captured;
    if(!Number.isFinite(lag)||lag<0||lag>360||captured<=this.last)return;
    if(captured-this.last>460)this.reset();
    this.last=captured;
    // Ignore the first expensive frame while loading the model.
    if(++this.count===1)return;
    this.cost=this.count===2?Math.min(100,lag):this.cost*.78+Math.min(145,lag)*.22;
    this.pressure=Math.max(0,Math.min(5,this.pressure+(lag>65?1:-1)));
    if(this.count>=6&&this.cost>69&&this.pressure>=3)this.busy=true;
    if(!this.busy||this.cost>52)this.fastSince=-Infinity;
    else if(this.fastSince===-Infinity)this.fastSince=captured;
    else if(captured-this.fastSince>1800)this.busy=false;
  }
  skip(now,previousDraw){
    // A normal 60 / 90 / 100 Hz screen never waits. A busy 120 / 144 /
    // 165 Hz display draws on every second refresh without queuing work.
    return this.busy&&now-this.last<460&&now>previousDraw&&now-previousDraw<9.45;
  }
}
