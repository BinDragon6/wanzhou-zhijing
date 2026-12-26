// A paired seal can be missed when one fist is facing the lens or close to
// the edge. Inspect the opposite side only after finding one definite hand.
// These observations never substitute for a hand that left the picture.
import {readHand,matchesPair,pairShape} from './vision-signs.js';

export function partnerRequest(hands,goal){
  const shape=pairShape[goal];
  if(!shape||!hands.length||hands.length>2||matchesPair(hands,goal))return null;
  const hand=hands.find(h=>h.sign===shape);
  if(!hand||hand.screenSize<.038||!Number.isFinite(hand.x+hand.y))return null;
  const other=hands.find(h=>h!==hand);
  if(other&&other.sign!=='none')return null;
  // With no second location, avoid searching behind a central raised hand.
  if(!other&&Math.abs(hand.x-.5)<.085)return null;
  return {hand,other,goal,shape};
}
export function partnerRegion(request,w,h){
  const {hand,other,prior}=request;
  const size=Math.min(h*((prior||other) ? .86 : .91),w*.91);
  // Image coordinates are unmirrored. The camera overlay is mirrored.
  const left=other?other.x>.5:hand.x<.5;
  const cx=prior?Math.max(.18,Math.min(.38,prior.x,1-prior.x)):other ? .245 : .20;
  const cy=prior?Math.max(.32,Math.min(.68,prior.y)):hand.y<.55 ? .38 : .62;
  const x=(left?cx:1-cx)*w-size*.5;
  // When the other hand has no track yet, keep the centre of the torso
  // and the near edge of the known hand out of the second detector.
  // Work in image coordinates even on a landscape or portrait camera.
  const cut=Math.min(1,Math.max(0,((left ? .43 : .57)*w-x)/size));
  return {x,y:cy*h-size*.5,w,h,size,left,cut};
}
// A recently visible second hand gives the crop a location, never a
// gesture. Only fresh landmarks can validate a second hand on this frame.
export class PartnerFocus{
  reset(){this.last=this.solo=null}
  request(frame,goal,aspect){
    const {hands,time}=frame,shape=pairShape[goal];
    if(!shape||!hands.length){this.reset();return null}
    const spot=({id,x,y,screenSize:size})=>({id,x,y,size});
    if(this.last&&(this.last.goal!==goal||time-this.last.time>380||time<this.last.time))this.reset();
    if(hands.length===2&&hands.every(h=>h.sign===shape)){
      // Main-camera detections deserve the same two-frame confirmation
      // as a crop. Require two distinct stable tracks in BOTH samples.
      const last=this.last;
      if(last?.direct&&time>last.time&&time-last.time<=165&&frame.rawSign===goal&&frame.sign===goal&&
         frame.observedMs>=56&&frame.samples>=2&&hands[0].id!==hands[1].id&&
         validPartner({hand:hands[0],shape},hands[1],aspect)&&hands.every(h=>{
           const p=last.spots.find(v=>v.id===h.id);
           return p&&Math.hypot((h.x-p.x)*aspect,h.y-p.y)<.13&&Math.abs(h.screenSize-p.size)<p.size*.38;
         }))frame.verifiedPair=goal;
      this.last={time,goal,direct:true,spots:hands.map(spot)};
      this.solo=null;
      return null;
    }
    const q=partnerRequest(hands,goal);
    if(!q){this.reset();return null}
    // During an occlusion the main tracker sometimes alternates sides.
    // This only recentres the search, never joins two non-simultaneous hands.
    const prev=this.solo;
    if(!this.last&&!q.other&&prev?.goal===goal&&time>prev.time&&time-prev.time<=190&&
       prev.hand.id!==q.hand.id&&(prev.hand.x-.5)*(q.hand.x-.5)<0)
      this.last={time:prev.time,goal,spots:[prev.hand,spot(q.hand)]};
    this.solo={time,goal,hand:spot(q.hand)};
    if(this.last)this.last.direct=false;
    if(!q.other&&this.last){
      const a=this.last.spots.find(h=>h.id===q.hand.id);
      const b=this.last.spots.find(h=>h.id!==q.hand.id);
      if(a&&b&&(b.x-.5)*(q.hand.x-.5)<0&&Math.hypot((a.x-q.hand.x)*aspect,a.y-q.hand.y)<.23)
        q.prior=b;
    }
    return q;
  }
}
export function readPartner(output,region,request){
  const {x,y,w,h,size}=region;
  for(const [i,list] of output.landmarks.entries()){
    if(list?.length!==21||!output.worldLandmarks?.[i])continue;
    const landmarks=list.map(p=>({x:(x+p.x*size)/w,y:(y+p.y*size)/h,z:p.z*size/w}));
    const label=output.handedness?.[i]?.[0];
    const h2=readHand(landmarks,output.worldLandmarks[i],w/h,label?.categoryName,label?.score||0);
    if(h2&&validPartner(request,h2,w/h))return h2;
  }
  return null;
}

export function validPartner({hand:a,other,shape,prior},b,aspect){
  if(!b||b.sign!==shape||!(b.screenSize>=.039)||b.screenSize<a.screenSize*.4||
     b.screenSize>a.screenSize*2.35||!(b.x>.025&&b.x<.975&&b.y>.03&&b.y<.97))return false;
  const gap=Math.abs(a.x-b.x)*aspect;
  if(gap<Math.max(.22,1.22*Math.max(a.screenSize,b.screenSize))||Math.abs(a.y-b.y)>.31)return false;
  if(other){
    // Refine only a weak observation in the same place. A conflicting hand
    // shape must never be reinterpreted as the selected move.
    if(other.sign!=='none'||Math.hypot((b.x-other.x)*aspect,b.y-other.y)>.24)return false;
  }else if((a.x-.5)*(b.x-.5)>=0)return false;
  if(prior&&Math.hypot((b.x-prior.x)*aspect,b.y-prior.y)>.3)return false;
  if(b.landmarks&&b.landmarks.filter(p=>p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1).length<17)return false;
  return true;
}

export class PartnerEvidence{
  reset(){this.seen=null}
  accept(frame,request,hand,aspect){
    if(!validPartner(request,hand,aspect))return false;
    const {hand:anchor,other,goal}=request,t=frame.time,last=this.seen;
    if(last&&t<=last.at)return false;
    const shift=last?Math.hypot((hand.x-last.x)*aspect,hand.y-last.y):Infinity;
    const continued=last&&last.goal===goal&&last.owner===anchor.id&&t-last.at<=198&&shift<.19;
    const start=continued?last.start:t,count=continued?last.count+1:1;
    this.seen={goal,owner:anchor.id,at:t,start,count,x:hand.x,y:hand.y,size:hand.screenSize};
    // Confirm two independent camera samples and a sustained matching
    // primary pose. Publish only on a frame where BOTH are visible.
    // A fist facing the lens may only clear the glare for two adjacent
    // camera frames. Use that shorter interval only for a stable crop and
    // a well established primary shape. Never use a predicted second hand.
    const steady=continued&&shift<.105&&Math.abs(hand.screenSize-last.size)<last.size*.3&&
      frame.observedMs>=130&&frame.samples>=4;
    if(count<2||t-start<(steady?30:64)||frame.observedMs<95||frame.samples<3||
       frame.rawSign!==request.shape)return false;
    hand.id=other?.id??-(anchor.id+1);
    frame.hands=other?frame.hands.map(h=>h===other?hand:h):[anchor,hand];
    frame.sign=frame.rawSign=frame.verifiedPair=goal;
    frame.observedMs=Math.min(frame.observedMs,t-start);
    frame.samples=count;
    frame.heldMs=0;
    return true;
  }
}
