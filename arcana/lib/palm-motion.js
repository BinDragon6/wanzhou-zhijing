// Only for navigating the shelf. Body points never go into the seal matcher.
// These points use the preview's mirrored coordinates, just like readHand.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const settleMs=720;
// Return strokes often slow briefly before the palm swings back. Rearm
// only on a measured rest, never just because a cooldown ran out.
function stillTime(p,j,axis){
  const end=p[j],v=axis==='slot'?'x':'y',u=axis==='slot'?'y':'x';
  let first=end.t,seen=end.open>=1?1:0;
  for(let i=j-1;i>=0;i--){
    const q=p[i];
    if(first-q.t>184||Math.abs(q[v]-end[v])>(axis==='slot'?.078:.092)||
       Math.abs(q[u]-end[u])>.124)break;
    if(q.open>=1)seen++;
    first=q.t;
    if(end.t-first>settleMs+130)break;
  }
  return seen?end.t-first:0;
}
export function shelfArms(pose,aspect=4/3){
  if(!pose?.[20]||!pose[11]||!pose[12])return null;
  const span=Math.abs(pose[11].x-pose[12].x);
  if(span<.07||span>.85)return null;
  const arms=[];
  for(let side=0;side<2;side++){
    const w=pose[15+side],p=pose[19+side],q=pose[17+side];
    if(!w||!p||!q||!((w.visibility??1)>.22)||w.y>1.14)continue;
    const x=1-(w.x*.34+p.x*.5+q.x*.16),y=w.y*.34+p.y*.5+q.y*.16;
    if(!(x>-.04&&x<1.04&&y>-.08&&y<1.04))continue;
    arms.push({x,y,side,v:w.visibility??1});
  }
  return {arms,span,aspect};
}

function palm(h,full){
  if(!h||!Number.isFinite(h.x+h.y+h.screenSize)||h.screenSize<.036||h.screenSize>.5)return null;
  const extended=h.sign==='palm';
  if(!extended&&!(h.sign==='none'&&h.reach?.filter((r,i)=>r>1.45&&h.curls?.[i+1]<.51).length>=3))return null;
  const l=h.landmarks;
  let {x,y}=h,dx=0,dy=0;
  if(l?.[16]){
    const u=(l[8].x+l[12].x+l[16].x)/3,v=(l[8].y+l[12].y+l[16].y)/3;
    dx=u-l[0].x;dy=v-l[0].y;
    x+=clamp((u-x)*.36,-.082,.082);y+=clamp((v-y)*.28,-.064,.064);
  }
  return {x,y,dx,dy,open:full&&extended?2:1,size:h.screenSize};
}

// A sleeve immediately below a sideways hand can be mistaken for
// another palm, including as the hand crosses the centre of the image.
// Its "fingers" point up the sleeve, into the measured palm itself.
function sleeveEcho(a,b){
  const tip=b.landmarks?.[12],base=b.landmarks?.[0],hand=a.landmarks?.[12],wrist=a.landmarks?.[0];
  if(!base||!tip||!hand||!wrist||base.y<.895||b.y<a.y+.072||Math.abs(a.x-b.x)>.13)return false;
  const dx=tip.x-base.x,dy=tip.y-base.y,u=hand.x-wrist.x,v=hand.y-wrist.y;
  return Math.abs(u)>.115&&dist(tip,a)<.088&&dx*u+dy*v>.85*Math.hypot(dx,dy)*Math.hypot(u,v);
}

// The fastest part of a stroke is also the point where the fingers overlap.
// Keep the hand evidence and the path separately, so the same arm can bridge
// a detector dropout without fabricating an open hand or a second endpoint.
export class PalmMotion{
  constructor(){this.reset()}
  reset(){
    this.points=[];this.pose=null;this.side=null;this.command=null;
    this.until=this.last=this.armAt=this.openAt=this.knownAt=this.seen=-Infinity;
    this.crossAt=-Infinity;this.closedAt=this.pairAt=null;this.status=null;this.overlap=false;
  }
  pair(t){
    // Ignore a single ghost while crossing the face. Repeated evidence
    // for two hands cancels the path and belongs to the seal matcher.
    this.pairAt??=t;
    if(t-this.pairAt>=95)this.clearPath();
    return null;
  }
  clearPath(){
    this.points.length=0;this.crossAt=-Infinity;this.openAt=this.knownAt=this.armAt=-Infinity;
    this.side=null;this.status=null;
  }
  resume(time,command,side,edge){
    this.reset();this.command={...command,time,tracked:time,side,edge};this.until=time+82;
  }
  reverseReady(axis,step,start){
    const last=this.command;
    if(!last||axis!==last.axis||step===last.step)return true;
    if(last.side!=null&&this.side!=null&&last.side!==this.side)return true;
    return !!last.unlocked&&start.t>=last.unlocked-95&&start.t<=last.steady+170&&
      dist(start,last.anchor)<.136;
  }
  feed(f,decide=true){
    const {time:t,hands=[],palmPose}=f;
    this.overlap=false;
    if(t<this.last)this.reset();
    if(t<=this.last||t<this.until)return null;
    this.last=t;
    if(f.palmMotion){this.crossAt=t;this.crossStep=f.palmMotion}
    if(palmPose!==undefined){this.pose=palmPose;this.seen=t}
    // A lost frame or an overlapping second detection can invalidate a
    // trace, but neither counts as resting the hand before a reverse.
    if(this.command&&t-this.command.tracked>(this.command.side==null?490:960))this.command=null;
    const pose=t-this.seen<158?this.pose:null;
    const visible=pose?.arms||[];
    const measured=palmPose?.arms;
    const list=hands.filter(h=>h.screenSize>.035).sort((a,b)=>b.screenSize-a.screenSize);
    const h=list[0],other=list[1];
    if(f.verifiedPair||f.sign==='palms'&&hands.length===2&&visible.filter(a=>a.v>.65).length>1)return this.pair(t);
    // An edge-on palm occasionally generates a duplicate on the player's
    // sleeve. Require one measured arm and overlapping evidence.
    // Keep this exception local to paging, never synthesize a hand sign.
    this.overlap=!!(other&&visible.length===1&&visible[0].v>.49&&
      dist(h,visible[0])<.17&&h.sign==='palm'&&other.sign==='palm'&&!f.verifiedPair&&
      (visible[0].v>.68&&sleeveEcho(h,other)||
       Math.abs(h.x-.5)>.11&&(h.x-.5)*(other.x-.5)>0&&
       (dist(h,other)<.155||dist(h,other)<.215&&Math.abs(h.x-other.x)<.119&&
        visible[0].v>.68&&other.landmarks?.[0]?.y>.90)));
    if(!this.overlap&&other&&other.screenSize>.54*h.screenSize&&
       (dist(h,other)>Math.min(.165,1.49*h.screenSize)||!h.landmarks&&!other.landmarks)){
      return this.pair(t);
    }
    const located=f.pagePalm?.located&&visible.some(a=>a.v>.45&&dist(a,f.pagePalm)<.17);
    // A first, unstable outline can be checked against a second view of
    // the same frame. A held sign, a fist and a pinch always win.
    const transient=located&&list.length===1&&f.sign==='none'&&f.samples===1&&
      !['ok','fist','thumb'].includes(h.sign)&&dist(h,f.pagePalm)<.135;
    let open=palm(h,true)||(!list.length||transient?palm(f.pagePalm,located):null);
    if(!open&&!list.length&&f.palmTrail&&t-this.knownAt<290&&
        this.points.some(q=>q.open===2&&t-q.t<290&&dist(q,f.palmTrail)<.125)){
      const q=f.palmTrail;
      open={x:q.x,y:q.y,dx:0,dy:0,open:.5,size:q.screenSize};
    }
    const before=this.points.at(-1);
    if(open?.open===2&&before&&Math.abs(open.x-before.x)>.32&&
       (open.x<.16||open.x>.84)&&open.y>.81&&before.y>.79)this.clearPath();
    const nowClosed=h&&h.sign!=='none'&&h.sign!=='palm'&&!open;
    if(nowClosed){
      this.closedAt??=t;
      if(t-this.closedAt>=72){this.clearPath();return null}
    }else this.closedAt=null;
    if(t-(this.points.at(-1)?.t??t)>440){
      this.clearPath();
    }

    let arm=null;
    if(visible.length){
      const target=open||this.points.at(-1);
      const cost=p=>(target?dist(p,target):0)-p.v*.31-(p.side===this.side?.15:0);
      arm=visible.reduce((a,b)=>cost(a)<cost(b)?a:b);
      if(visible.length===2&&visible.every(p=>p.v>.62&&p.y<.94)&&dist(...visible)>.218){
        return this.pair(t);
      }
      if(arm.v<.38&&!open&&this.side!==arm.side)arm=null;
    }
    this.pairAt=null;
    if(arm&&this.side!=null&&arm.side!==this.side){
      if(t-this.armAt<215&&arm.v<.58)arm=null;
      else this.clearPath();
    }
    if(arm&&measured){this.armAt=t;this.side=arm.side}
    if(open?.open===2)this.knownAt=this.openAt=t;
    else if(t-this.knownAt<1300&&arm?.v>.34){
      const backup=open||f.palmTrail;
      if(backup&&dist(arm,backup)<.181)this.openAt=t;
    }
    if(arm&&measured&&((open?.open||0)<1||
        open.open<2&&arm.v>.46&&dist(open,arm)>.183))open=null;
    if(!open&&(!arm||!measured||nowClosed||arm.v<.33))return null;
    const a=arm&&measured?arm:null;
    let x=open?.x??a.x,y=open?.y??a.y;
    // Prefer the precise hand position on the way out. A reliable wrist
    // still contributes when compression has distorted the fingertips.
    if(open&&a&&dist(open,a)<.145){
      x=x*.81+a.x*.19;y=y*.81+a.y*.19;
    }
    if(open&&open.open<2&&a?.v>.68&&Math.abs(a.y-y)>.14)y=a.y;
    if(x<.018||x>.982||y<-.04||y>.994)return null;
    const sample={x,y,t,arm:a,side:this.side,open:open?.open||0,size:open?.size||0,
      dx:open?.dx||0,dy:open?.dy||0,span:pose?.span||.33,crossing:!!f.palmMotion};
    const p=this.points;
    p.push(sample);
    while(p.length&&(t-p[0].t>920||p.length>64))p.shift();
    if(this.command){
      const c=this.command,pos=c.axis==='slot'?x:y;
      c.tracked=t;
      if(c.edge==null||(pos-c.edge)*c.step<0)c.edge=pos;
      else if((pos-c.edge)*c.step>=.12&&t-c.time>100)c.returned=true;
    }
    // A palm turned sideways can vanish through an entire repeat. Require
    // a recent open hand and a continuously tracked wrist on that same arm.
    const following=this.command&&this.command.side===this.side&&t-this.knownAt<1160&&t-this.command.time<3400;
    if((!following&&t-this.openAt>685)||t-this.knownAt>1480)return null;
    const last=this.command;
    const still=last?stillTime(p,p.length-1,last.axis):0;
    if(last){
      if(still>=settleMs&&sample.open>=1||last.side!=null&&this.side!=null&&last.side!==this.side){
        last.unlocked??=t;last.steady=t;last.anchor={x,y};
      }else if(last.unlocked&&t-last.steady>525)last.unlocked=null;
    }
    this.status={t,rest:last&&!last.unlocked?Math.min(.95,still/settleMs):1};
    if(!decide||p.length<4)return null;
    return this.detect(sample,following);
  }
  detect(sample,following){
    const p=this.points,last=this.command,b=p.at(-2);
    const {x,y,t,arm:a}=sample;
    // A single flicker in the wrist or hand detector never finishes a move.
    if(t-b.t>168||t-b.t<17||Math.abs(b.x-x)>.146||Math.abs(b.y-y)>.185)return null;
    const end={x:.6*x+.4*b.x,y:.6*y+.4*b.y};
    let best=null;
    for(let j=p.length-3;j>=1;j--){
      const s=p[j],pre=p[j-1],dt=t-s.t;
      if(dt<63)continue;
      if(dt>545)break;
      if(s.t-pre.t>192||s.t-pre.t<15||Math.abs(s.x-pre.x)>.106||
         Math.abs(s.y-pre.y)>(pre.open===2&&s.arm&&s.t-pre.t<95?.177:.126))continue;
      const start={x:(s.x+pre.x)*.5,y:(s.y+pre.y)*.5};
      const dx=end.x-start.x,dy=end.y-start.y,ax=Math.abs(dx),ay=Math.abs(dy);
      const scale=clamp(s.span/.335,.65,1.18);
      const signal=Math.max(s.open,pre.open,sample.open,b.open)>=1;
      const stableArm=!!(s.arm&&a&&b.arm&&Math.min(s.arm.v,pre.arm?.v??s.arm.v,a.v,b.arm.v)>.64);
      // A hand seen from the side often disappears at the bottom of
      // a repeated page turn. Accept a shorter measured finish only
      // after a clean return above the centre and a fast final motion.
      const repeatPage=following&&last.axis==='page'&&last.returned&&stableArm&&
        Math.min(s.arm.v,a.v,b.arm.v)>.81&&dy*last.step<0&&ax<ay*.40&&
        (last.step<0?start.y<.47:start.y>.53)&&ay>.18&&
        p.some(q=>q.t>=t-165&&q.t>=s.t&&q.arm&&(q.y-end.y)*last.step>.097);
      let axis;
      if(ax>=Math.max(.19,.239*scale)&&ay<=ax*1.01)axis='slot';
      else if(repeatPage||ay>=Math.max(.22,(stableArm?.22:.285)*scale)&&ax<=ay*.66)axis='page';
      else continue;
      const vert=axis==='page',dir=vert?'y':'x',d=vert?dy:dx,step=d<0?1:-1;
      const amount=Math.abs(d);
      if(!repeatPage&&amount<dt*(vert?stableArm?.00047:.00074:.00071)*scale)continue;
      if(start.x<.036||start.x>.964||start.y<.04||start.y>(vert?.91:.95))continue;
      // A hand raised from below the crop is an entry, not a page turn.
      if(vert&&step>0&&(amount<.278||stillTime(p,j,'page')<69||
          !p.slice(0,j+1).some(q=>q.open>=1&&s.t-q.t<335)))continue;
      if(!vert&&dy<-.11&&start.y>.625&&ax<.45&&step*(end.x-.5)<-.235&&
         (stillTime(p,j,axis)<170||Math.abs(start.x-.5)<.12))continue;
      // A wrist already rising from below the picture when the palm
      // first appears is a return or an entrance. Look behind the
      // candidate start, so a mid-stroke re-detection cannot arm it.
      if(vert&&step>0){
        const poised=p.some(q=>q.open>=1&&q.t<=s.t-132&&s.t-q.t<280&&
          Math.abs(q.y-start.y)<.08&&Math.abs(q.x-start.x)<.125);
        if(!poised&&p.some(q=>q.t<=s.t&&s.t-q.t<285&&q.y-start.y>.125))continue;
      }
      // First rediscovering the fingers while lifting a wrist back from
      // the lower edge is a return, even if it arcs towards the centre.
      if(!vert&&start.y>.78&&dy<-.075&&!pre.open&&!s.open&&
        !p.some(q=>q.open>=1&&q.t<=s.t&&s.t-q.t<310))continue;
      // After a dropout a low hand often arcs up and out to its own
      // side. Require a steady opening before counting this as a new swipe.
      if(!vert&&start.y>.66&&dy<0&&step*(end.x-.5)<-.20&&
        (step===1?this.side===0:this.side===1)&&stillTime(p,j,axis)<380&&
        p.some(q=>q.open>=1&&q.y>.835&&q.t<=s.t&&s.t-q.t<470))continue;
      // In a repeated broad swing the palm can turn fully edge-on. Two
      // measured wrist endpoints plus a change on both sides of the image
      // can bridge that gap only in the established direction.
      const crossed=!vert&&this.crossStep===step&&t-this.crossAt<176&&t-this.knownAt<605&&
        ax>.375&&ay<ax*.94&&s.open&&pre.open&&a&&b.arm&&Math.min(a.v,b.arm.v)>.42&&
        p.some(q=>q.t<=s.t&&s.t-q.t<310&&q.open===2&&Math.abs(q.x-start.x)<.115);
      // When switching arms, a palm can turn edge-on over the torso.
      // Require two clear open shapes at the outer edge, a tracked path
      // inwards, then two nearby wrist measurements over the centre.
      const inward=!vert&&a&&b.arm&&ax>.305&&ay<ax*.55&&dt<425&&t-this.knownAt<465&&
        step*(start.x-.5)>.255&&Math.abs(end.x-.5)<.14&&Math.abs(b.x-x)<.086&&
        Math.min(a.v,b.arm.v)>.42&&s.side===this.side&&
        p.some(q=>q.arm&&q.t>s.t&&q.t<b.t&&(start.x-q.x)*step>ax*.32&&(q.x-end.x)*step>ax*.08)&&
        p.filter(q=>q.open===2&&q.t<=s.t+42&&Math.abs(q.t-s.t)<275&&Math.abs(q.x-start.x)<.084).length>=2;
      const broad=inward||crossed||!vert&&following&&axis===last.axis&&step===last.step&&
        (sample.crossing||b.crossing)&&ax>.416&&ay<.91*ax&&
        s.arm&&pre.arm&&a&&b.arm&&Math.min(s.arm.v,pre.arm.v,a.v,b.arm.v)>.414;
      if(!vert&&!broad&&(!sample.open&&!b.open||end.y>.83&&step*(end.x-.5)<-.17&&Math.max(-step*b.dx,-step*sample.dx)<.10))continue;
      if(!vert&&(!broad&&(!signal||Math.max(b.open,sample.open)<1)||Math.min(start.y,end.y)>.8))continue;
      if(!vert&&!broad&&Math.abs(dx)>.34&&Math.min(start.y,end.y)>.69&&Math.max(end.y,start.y)>.80&&
          Math.max(-step*b.dx,-step*sample.dx)<.08)continue;
      if(!vert&&(!s.open&&!pre.open)&&s.arm&&pre.arm&&Math.max(s.arm.v,pre.arm.v)<.35)continue;
      if(vert&&step>0&&a&&b.arm&&a.v>.7&&b.arm.v>.7&&
          (a.y+b.arm.y)*.5-end.y>.17)continue;
      if(vert&&end.y>.935&&!sample.open&&!b.open)continue;
      if(vert&&start.y>.71&&end.y>.445&&step>0)continue;
      const repeat=broad||repeatPage||following&&vert&&axis===last.axis&&step===last.step&&stableArm&&
        Math.min(s.arm.v,a.v,b.arm.v)>.73&&Math.abs(d)>.231&&ax<ay*.46;
      if(!repeat&&!signal&&(!a||t-this.openAt>510||!vert&&t-this.knownAt>310))continue;
      const strong=Math.max(s.open,pre.open,b.open,sample.open)===2;
      if(!repeat&&!strong&&t-this.openAt>530)continue;
      if(!s.open&&!pre.open&&!s.arm&&!pre.arm)continue;
      if(!sample.open&&!b.open&&(!a||!b.arm||a.v<.42||b.arm.v<.42))continue;
      if(vert&&step<0&&start.y>.55&&end.y>.80)continue; // lowering a resting hand
      const gap=last?t-last.time:Infinity;
      if(last&&gap<310)continue;
      if(!this.reverseReady(axis,step,s))continue;
      // A large sweep can still be moving after the first selection.
      // Do not count the remainder as a repeat without a return or rest.
      if(last&&last.axis===axis&&last.step===step&&!last.unlocked&&!last.returned)continue;
      if(last&&axis!==last.axis&&gap<1520&&(!b.open&&!sample.open||stillTime(p,j,axis)<125))continue;
      let back=0,largest=0,peak=0;
      for(let k=j+1;k<p.length;k++){
        const u=p[k],v=p[k-1],delta=(v[dir]-u[dir])*step;
        back+=Math.max(0,-delta-.024);
        largest=Math.max(largest,u.t-v.t);
        peak=Math.max(peak,delta/Math.max(20,u.t-v.t));
      }
      if(largest>(amount>.37&&(strong||broad)?375:284)||back>(vert?.45:.34)*amount||peak<(vert?stableArm?.00066:.00102:.001)*scale)continue;
      if(!vert&&Math.max(Math.abs(s.dx),Math.abs(pre.dx))>.16&&
         Math.max(-step*b.dx,-step*sample.dx)<.08&&amount<.43)continue;
      const cross=vert?ax:ay;
      if(!vert&&!broad&&ay>ax*.77&&(!signal||!strong||ax<.247*scale))continue;
      // A bent path can contain a short, fast perpendicular tail. Prefer
      // a measured palm at takeoff over the tail of a wrist-only arc.
      const score=(amount-.47*cross)/scale-.00024*dt+(Math.max(s.open,pre.open)===2?.09:0);
      if(!best||score>best.score)best={score,axis,step};
    }
    if(!best)return null;
    const {axis,step}=best;
    const edge=end[axis==='slot'?'x':'y'];
    this.resume(t,{axis,step},this.side,edge);
    return {axis,step};
  }
}
