import {visionAssets} from './assets.js';
// The wrist and the hand run in parallel on the same camera. This optional
// worker sees no incantations, never requests a device and has no way to cast.
// Only two wrist points and their capture time survive an inference.
export class ShelfCamera{
  constructor(create,video){
    this.create=create;this.video=video;
    this.worker=null;this.enabled=true;this.direct=typeof VideoFrame==='function';
    this.reset();
  }
  reset(){
    this.samples=[];this.observed=-Infinity;this.sent=-Infinity;
    this.after=-Infinity;this.latest=null;this.target=null;this.ready=this.busy=false;
  }
  close(){
    this.worker?.terminate();this.worker=null;this.reset();
  }
  pause(t){
    this.after=t;this.latest=null;
    this.samples.length=0;this.observed=-Infinity;this.target=null;
  }
  get assisted(){return this.sent-this.observed<220}
  palmTarget(t){
    if(!this.target||t<this.observed||t-this.observed>158)return null;
    return this.target;
  }
  start(epoch){
    const fail=()=>{this.enabled=false;this.close()};
    try{
      const w=this.worker=this.create();
      w.onerror=()=>{if(this.worker===w)fail()};
      w.onmessage=({data:d})=>{
        if(w!==this.worker||epoch!==d.epoch)return;
        if(d.type==='ready'){this.ready=true;return}
        this.busy=false;
        if(d.type==='bitmapFallback'){this.direct=false;return}
        if(d.type!=='frame'){fail();return}
        const now=performance.now();
        if(document.hidden||d.time<=this.after||now-d.time>310)return;
        if(d.palmPose?.arms?.length){
          this.observed=d.time;
          const visible=d.palmPose.arms.filter(q=>q.v>.55&&q.y<.84);
          this.target=visible.length===1?visible[0]:null;
        }
        this.samples.push({time:d.time,palmPose:d.palmPose});
        if(this.samples.length>9)this.samples.shift();
        const fresh=this.latest;
        if(fresh&&now-fresh<=31&&this.video.readyState>=2)this.capture(fresh,epoch);
      };
      w.postMessage({type:'mode',mode:'shelf',epoch,assets:visionAssets()});
    }catch{fail()}
  }
  tick(t,epoch){
    if(!this.enabled)return;
    if(!this.worker)this.start(epoch);
    if(!this.ready||t<=this.sent)return;
    if(this.busy){this.latest=t;return}
    this.capture(t,epoch);
  }
  capture(t,epoch){
    this.sent=t;this.busy=true;this.latest=null;
    const w=this.worker;
    let frame;
    if(this.direct)try{frame=new VideoFrame(this.video)}catch{this.direct=false}
    (frame?Promise.resolve(frame):createImageBitmap(this.video)).then(image=>{
      if(w!==this.worker||t<=this.after){
        if(w===this.worker)this.busy=false;
        image.close();return;
      }
      try{w.postMessage({image,timestamp:t,epoch},[image])}
      catch(e){image.close();throw e}
    }).catch(()=>{
      if(w!==this.worker)return;
      this.busy=false;
      if(frame)this.direct=false;
      else{this.enabled=false;this.close()}
    });
  }
  // Join by camera timestamp, never the order the workers happened to
  // finish. Keep intermediate samples when hands arrive at half the rate.
  join(frame){
    const t=frame.time,steps=[];
    while(this.samples.length&&this.samples[0].time<=t){
      const q=this.samples.shift();
      if(t-q.time<=218&&q.time>this.after)steps.push(q);
    }
    if(steps.length&&t-steps.at(-1).time<=40)frame.palmPose=steps.pop().palmPose;
    if(steps.length)frame.palmSteps=steps;
    this.after=t;
  }
}
