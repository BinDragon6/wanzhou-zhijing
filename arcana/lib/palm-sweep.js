import {PalmMotion} from './palm-motion.js';
// Camera coordinates in readHand are already mirrored, just like the preview.
// The row follows the palm, so the adjacent item comes in from the other side.
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const largeEnough=h=>Number.isFinite(h.x+h.y+h.screenSize)&&h.screenSize>=.041;
// Scale travel to a remote player's apparent hand size. Always use the
// larger endpoint so a single tiny false positive cannot lower the gate.
const rangeScale=size=>clamp(size/.105,.58,1);
export class PalmSweep{
  constructor(){this.motion=new PalmMotion();this.reset()}
  reset(until=-Infinity){
    this.motion.reset();this.wristAt=-Infinity;this.clearHand(until);
  }
  clearHand(until){
    this.track=[];this.trail=[];this.pending=null;this.last=-Infinity;this.until=until;
  }
  // The selection itself clears gesture state, including through a page
  // change. Restore only the direction guard, never a partially cast spell.
  resume(t,event,guard){
    this.reset(t+510);
    this.motion.resume(t,event,guard?.side,guard?.edge);
    if(guard?.side!=null)this.wristAt=t;
  }
  feed(frame){
    const t=frame.time;
    if(t<this.motion.last)this.reset();
    let move;
    if(frame.palmSteps&&frame.hands?.length<2){
      for(const step of frame.palmSteps){
        if(step.time<=this.motion.last||step.time>=t)continue;
        if(step.palmPose?.arms?.length)this.wristAt=step.time;
        move=this.motion.feed(step);
        if(move)break;
      }
    }
    if(frame.palmPose?.arms?.length)this.wristAt=t;
    const assisted=t-this.wristAt<1000;
    move??=this.motion.feed(frame,assisted);
    if(assisted){
      if(this.track.length||this.pending||this.trail.length)this.clearHand(this.until);
      if(move){this.clearHand(t+510);return move}
      return null;
    }
    // The close-up path still works when the shoulders are outside the
    // frame, a machine cannot load the pose model or the arm is occluded.
    const command=this.handOnly(frame);
    if(command){
      const end=frame.hands?.[0]||frame.pagePalm;
      this.motion.resume(t,command,null,command.axis==='slot'?end?.x:end?.y);
    }
    return command;
  }
  handOnly({time:t,hands=[],pagePalm,palmTrail,palmEcho,palmMotion}){
    if(t<this.last)this.reset();
    if(t<=this.last||t<this.until)return null;
    this.last=t;
    const list=this.track;
    while(list.length&&t-list[0].t>835)list.shift();
    if(this.pending&&t-this.pending.t>154)this.pending=null;
    // During an established close-up stroke, tiny detections on a face
    // are poor replacements for the departing palm.
    const minSize=list.some(q=>t-q.t<615&&q.size>=.105)?.069:.041;
    const near=hands.filter(h=>largeEnough(h)&&h.screenSize>=minSize).sort((a,b)=>b.screenSize-a.screenSize);
    // Ignore tiny, intermittent false detections on the face. A genuine
    // second hand always has priority for two-handed seals.
    if(near.length>1&&near[1].screenSize>=near[0].screenSize*.55){
      // The two-hand detector can briefly split a distant palm into
      // overlapping boxes. Do not count this as an arrival or a new swipe.
      if(this.pending&&near[0].screenSize<.1&&distance(...near)<.11)return null;
      this.reset();return null;
    }
    const h=near[0]||(!hands.length&&pagePalm&&largeEnough(pagePalm)?pagePalm:null);
    // A narrow palm seen edge-on can disappear before a horizontal
    // swipe. Keep that optical evidence separate from measured positions:
    // it cannot start from an empty frame, finish, or turn a page.
    if(!hands.length&&palmTrail&&largeEnough(palmTrail)){
      const tail=this.trail,prior=tail.at(-1)||list.findLast(q=>q.observed);
      if(prior&&prior.id===palmTrail.id&&t-prior.t<171&&distance(prior,palmTrail)<.155){
        if(!tail.length){
          const held=this.still(list,list.indexOf(prior));
          const paired=list.some(q=>q.observed&&q.id===prior.id&&prior!==q&&prior.t-q.t<198&&distance(prior,q)<.138);
          const raised=list.some(q=>q.observed&&q.id===prior.id&&prior!==q&&prior.t-q.t<325&&distance(prior,q)<.24);
          if(held||paired||raised||prior.size<.087)tail.push({...prior,held,paired,raised});
        }
        if(tail.length&&t-tail[0].t<=1120)tail.push({...palmTrail,t});
      }
    }
    const commit=this.pending;
    if(!h&&commit?.axis==='slot'&&!commit.end.observed&&palmEcho===commit.t&&
       t-commit.t>=21&&!hands.length){
      this.clearHand(t+510);
      return {axis:commit.axis,step:commit.step};
    }
    if(!h)return null;
    if(h.sign!=='palm'){
      // A curled fingertip in the blurred middle of a stroke often gives a
      // single OK frame. It cannot start, finish or extend a sweep.
      if(h.sign!=='none'&&(h.sign!=='ok'||t-list.at(-1)?.t>170))this.reset();
      return null;
    }
    const sample={t,x:h.x,y:h.y,size:h.screenSize,side:h.handedness,id:h.id,observed:h!==pagePalm};
    const last=list.at(-1),tail=this.trail;
    if(last&&t-last.t>660){list.length=0;this.pending=null}
    if(tail.length>3&&!this.pending){
      const start=tail[0],tip=tail.at(-1),far=start.size<.087;
      // For a small hand require a stable optical patch followed by motion
      // along the stroke if only one full hand observation was possible.
      // A static patch on the wall must not stand in for a hand.
      const hold=far&&tail.find(p=>p.t-start.t>=100);
      const anchor=(far
        ?tail.findLast(p=>tip.t-p.t>=115&&tip.t-p.t<=360&&distance(p,start)<.065)
        :tail.findLast(p=>tip.t-p.t>=100&&tip.t-p.t<=220&&distance(p,tip)<.095))||tip;
      const dx=h.x-anchor.x,dy=h.y-anchor.y;
      const factor=rangeScale(Math.max(start.size,h.screenSize));
      const moved=hold&&distance(hold,start)<.045&&
        tail.some(p=>p.t>=hold.t&&Math.sign(dx)*(tip.x-p.x)>.029);
      // With dropped frames the last two observations may precede the
      // pause. Accept the pause on the same patch only after both of
      // those measurements and a long, mostly horizontal stroke.
      const rest=start.paired&&t-tip.t<555&&Math.abs(dx)>.365*factor&&tail.length>=5&&
        tail.some(p=>tip.t-p.t>=118&&tip.t-p.t<=244&&distance(tip,p)<.062);
      const across=start.raised&&palmMotion===-Math.sign(dx)&&Math.abs(dx)>.37*factor&&tail.length>=5;
      if((start.held||moved||rest||across)&&(sample.observed||Math.abs(dx)>.365*factor&&Math.abs(dy)<.158*factor)&&
         t-start.t>=305&&t-tip.t<555&&t-anchor.t>=55&&
         Math.abs(dx)>=Math.max(.32*factor,1.86*start.size)&&Math.abs(dy)*2.15<Math.abs(dx)&&
         Math.sign(dx)*(h.x-start.x)>.258*factor&&h.screenSize>=start.size*.53&&h.screenSize<=start.size*1.94&&
         (t-tip.t<345||across||!start.side||start.side===h.handedness))
        if(this.motion.reverseReady('slot',dx<0?1:-1,anchor))
          this.pending={axis:'slot',step:dx<0?1:-1,t,end:sample};
    }
    if(sample.observed)this.trail=[];
    // Require two independent observations on arrival. This rejects an
    // isolated jump to a hand-like background object, including after blur.
    if(this.pending){
      const q=this.pending;
      if(t-q.t>=21&&distance(sample,q.end)<.184){
        this.clearHand(t+510);
        return {axis:q.axis,step:q.step};
      }
      if(distance(sample,q.end)>.21)this.pending=null;
    }
    list.push(sample);
    if(list.length>42)list.shift();
    for(let i=list.length-2;i>0;i--){
      const a=list[i],dt=t-a.t;
      if(dt<68)continue;
      if(dt>645)break;
      if(!a.observed&&h===pagePalm&&!list.some(q=>q.observed&&Math.abs(q.t-a.t)<200)&&
         !(tail.length>=5&&Math.abs(a.x-tail.at(-1).x)<.15&&Math.abs(a.y-tail.at(-1).y)<.25))continue;
      if(a.x<.065||a.x>.935||a.y<.092||a.y>.889)continue;
      const dx=h.x-a.x,dy=h.y-a.y,ax=Math.abs(dx),ay=Math.abs(dy),vertical=ay>ax;
      const travel=Math.max(ax,ay),cross=Math.min(ax,ay);
      const factor=rangeScale(Math.max(a.size,h.screenSize));
      const threshold=vertical?clamp(a.size*2.2,.31*factor,.43):clamp(a.size*1.86,.254*factor,.36);
      if(travel<threshold||cross*1.82>travel||travel<.00065*dt*factor)continue;
      if(h.screenSize<a.size*.53||h.screenSize>a.size*1.93)continue;
      // A short stop before the stroke prevents the hand entering the
      // camera from the bottom from being mistaken for an upward swipe.
      if(!this.still(list,i)){
        // A quick return stroke after a confirmed selection can fit just
        // two stationary frames at the turnaround. Require a longer move
        // on one tracked open palm. Never apply this to an initial reach.
        const prev=list[i-1];
        const repeat=t-this.until<850&&vertical&&dt<=255&&a.observed&&sample.observed&&
          a.id===sample.id&&a.id===prev.id&&prev.observed&&a.t-prev.t>=25&&
          distance(a,prev)<.022&&a.y>.13&&a.y<.86&&travel>.402*factor&&cross<.115*factor;
        if(!repeat)continue;
      }
      const dir=vertical?'y':'x',step=h[dir]<a[dir]?1:-1;
      let back=0,gap=0;
      for(let j=i+1;j<list.length;j++){
        back+=Math.max(0,step*(list[j][dir]-list[j-1][dir]));
        gap=Math.max(gap,list[j].t-list[j-1].t);
      }
      if(back>travel*.27)continue;
      // Fast movement can disappear for several frames. A jump over that
      // gap needs a longer stroke and, for long gaps, the same hand.
      if(gap>215&&(travel<(vertical?.405:.32)*factor||
         gap>345&&h.id!==a.id&&h.handedness&&a.side&&a.side!==h.handedness))continue;
      const axis=vertical?'page':'slot';
      if(!this.motion.reverseReady(axis,step,a))continue;
      this.pending??={axis,step,t,end:sample};
      break;
    }
    return null;
  }
  still(list,i){
    const a=list[i];
    for(let j=i-1;j>=0&&a.t-list[j].t<=205;j--){
      if(distance(a,list[j])>.076*rangeScale(a.size))break;
      if(a.t-list[j].t>=61)return true;
    }
    return false;
  }
}
