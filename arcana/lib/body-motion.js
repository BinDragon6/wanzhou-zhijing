import {bodyTime,bodyStep,bodySteps,formIds,advancedBody} from './body-index.js';
const limit=(n,a=0,b=1)=>Math.max(a,Math.min(n,b));
const valid=p=>p&&Number.isFinite(p.x+p.y)&&(p.visibility??1)>.30&&p.x>-.13&&p.x<1.13&&p.y>-.12&&p.y<1.13;
const canRead=p=>valid(p)&&(p.visibility??1)>.45;

// Work in shoulder widths, in the sensor's true aspect ratio. Neither the
// user's distance from the camera nor a mirrored preview defines a move.
export function measureBody(p,aspect=4/3){
  // A seated player's unused elbow often falls below the camera. Only the
  // face and shoulders define the coordinate system, so keep the active arm.
  if(!p||!(aspect>0)||![0,11,12].every(i=>canRead(p[i])))return null;
  const x=(p[11].x+p[12].x)*.5,y=(p[11].y+p[12].y)*.5;
  const width=Math.hypot((p[11].x-p[12].x)*aspect,p[11].y-p[12].y);
  if(width<.078||width>.87||Math.abs(p[11].y-p[12].y)>width*.65)return null;
  const norm=i=>Number.isFinite(p[i]?.x+p[i]?.y)?{x:(p[i].x-x)*aspect/width,y:(p[i].y-y)/width,ok:canRead(p[i])}:
    {x:0,y:0,ok:false};
  const a=norm(15),b=norm(16),face=norm(0),arms=[norm(13),norm(14)];
  // Fast downward finishes sometimes leave the bottom of a close webcam
  // between two samples. Keep these separate from visible wrists. They
  // cannot start a pose, build charge or stand in for a missing landmark.
  for(const [i,w] of [a,b].entries()){
    const raw=p[15+i],elbow=p[13+i];
    const tips=[p[17+i],p[19+i]].filter(pt=>canRead(pt)&&raw&&
      Math.hypot((pt.x-raw.x)*aspect,pt.y-raw.y)<width*.57);
    if(tips.length===2)w.pitch=((tips[0].y+tips[1].y)*.5-raw.y)/width;
    w.partial=!!valid(raw);
    w.exit=!!(raw?.visibility>.55&&raw.x>.01&&raw.x<.99&&raw.y>=1.13&&raw.y<1.43&&
      elbow?.visibility>.55&&elbow.y>.77&&elbow.y<1.22&&Math.abs(raw.x-elbow.x)<width*.72);
  }
  if(!a.ok&&!b.ok&&!a.exit&&!b.exit)return null;
  // Wrist-to-shoulder depth is only supporting evidence. A fast crossing
  // can flip MediaPipe's depth for a frame, so never trigger on z alone.
  const reach=[15,16].map(i=>Number.isFinite(p[i]?.z-p[i-4]?.z)?(p[i-4].z-p[i].z)*aspect/width:0);
  return {a,b,face,arms,reach,width,center:{x,y},both:a.ok&&b.ok,
    x:(a.x+b.x)/2,y:(a.y+b.y)/2,gap:Math.hypot(a.x-b.x,a.y-b.y),
    high:Math.min(a.y,b.y),low:Math.max(a.y,b.y),split:Math.abs(a.x-b.x)};
}
// Guidance is deliberately independent of the release rules. This helps a
// seated player fix the camera angle without rewarding a clipped movement.
export function bodyFraming(p,aspect,id){
  const visible=i=>canRead(p?.[i])&&p[i].x>.004&&p[i].x<.996&&p[i].y>.008&&p[i].y<.992;
  if(!visible(11)||!visible(12))return '请露出双肩';
  const b=measureBody(p,aspect);
  const overhead=!!(formIds.includes(id)||['excalibur','worldStop','spiritBomb'].includes(id));
  const one=['blink','kiDisc','beamCannon','hakai'].includes(id);
  if(overhead&&(!visible(0)||p[0].y<.12||p[11].y<.27))return '让头顶多留些空间';
  if(b?.width>.61)return '后退一点，手臂留出空间';
  const l=visible(15),r=visible(16);
  if(!l&&!r)return one?'请抬起施法的手':'请抬起双手';
  if((!l||!r)&&!one)return '另一只手也要入镜';
  if(!b)return '面向镜头，保持肩膀水平';
  return l&&r?'双腕已入镜':'单手已入镜';
}
const idle=(tracked=false,msg='')=>({tracked,id:'',step:0,progress:0,advice:msg,release:false});
const output=(id,step,progress,extra={})=>({tracked:true,id,step,progress:limit(progress),advice:bodySteps[id]?.[step]||'',release:false,...extra});
const forms=new Set(formIds);
function fingerAt(frame,b,i){
  const wrist=frame.pose?.[15+i];
  if(!wrist||!frame.pointing?.length)return null;
  let best=.57*b.width,found=null;
  for(const hand of frame.pointing){
    const dx=(hand.x-wrist.x)*(frame.aspect||4/3),dy=hand.y-wrist.y;
    const d=Math.hypot(dx,dy);
    if(d<best){best=d;found=hand}
  }
  return found;
}
const heldAdvice={
  kiDisc:'把举高的手快速甩到肩下',beamCannon:'伸出食指，手腕也往前送',
  galick:'两手一起离开腰侧，朝镜头推',kame:'把捧球的两只手一起推出',
  shura:'一手留在腰侧，另一手斜上拔',
  spiritBomb:'两只手掌一起翻下，压到脸前',excalibur:'保持双手合握，快速挥到胸前',
  finalFlash:'双手向胸前靠拢，再推出去',blink:'贴额的手快速落到胸口以下',
};
export class BodyMotion{
  constructor(){this.reset()}
  reset(){
    this.last=-Infinity;this.seen=-Infinity;this.lockUntil=-Infinity;
    this.waitLower=false;this.rest='';this.restIndex=-1;this.restSince=this.lowerAt=null;this.state=null;this.history=[];
    this.display=idle();
  }
  finish(now,id,extra={}){
    // Only a static pose can fire twice without a fresh movement. A cast
    // ending in a throw, draw or downswing has already left its opening.
    this.restIndex=this.state?.index??-1;this.restSince=this.lowerAt=null;
    this.state=null;this.history=[];this.rest=id;
    this.waitLower=id==='worldStop'||id==='hakai'||!!extra.pointed;this.lockUntil=now+420;
    return output(id,2,1,{release:true,advice:'已释放',...extra});
  }
  feed(frame,opts={}){
    const {time:t,pose,aspect}=frame;
    if(!Number.isFinite(t)||t<=this.last)return idle();
    const gap=t-this.last;
    if(gap>430){this.state=null;this.history=[];this.display=idle()}
    this.last=t;
    const b=opts.measured===undefined?measureBody(pose,aspect):opts.measured;
    if(this.waitLower){
      // If the player sits close to the camera, lowered hands leave the
      // frame. Only a visible relaxing arm can rearm a static hold. A
      // camera dropout or a different hand entering the frame cannot.
      const hanging=i=>{
        const shoulder=pose?.[11+i],elbow=pose?.[13+i],wrist=pose?.[15+i];
        return canRead(shoulder)&&elbow?.visibility>.46&&elbow.y>shoulder.y+.095&&
          elbow.y>.66&&wrist?.visibility>.18&&wrist.y>1.01&&wrist.y>elbow.y+.07;
      };
      const down=this.rest==='hakai'&&this.restIndex>=0?hanging(this.restIndex):hanging(0)&&hanging(1);
      if(!down||gap>230)this.restSince=null;
      if(down){
        this.restSince??=t;
        if(t-this.restSince>=(this.rest==='hakai'?155:100))this.waitLower=false;
      }
    }
    const charged=this.state,armed=this.display.id;
    if(b&&charged&&this.display.progress>=1&&t-charged.last<=225&&t-this.seen<=210){
      if(charged.kind==='kiDisc'||charged.kind==='blink'){
        const i=charged.index,w=i?b.b:b.a,peak=i?charged.peak.b:charged.peak.a;
        if(w.exit&&w.y-peak.y>1.08&&b.arms[i].y-charged.peak.arms[i].y>.22)
          return this.display=this.finish(t,charged.kind,{held:charged.held});
      }else if(charged.kind==='closed'&&forms.has(armed)&&!this.display.shared&&
        (b.a.exit&&b.b.ok||b.b.exit&&b.a.ok)&&b.high>.18&&b.split>1.42&&b.a.x*b.b.x<0){
        return this.display=this.finish(t,armed,{form:true,held:charged.held});
      }
    }
    if(!b||!b.a.ok&&!b.b.ok){
      this.lowerAt=null;
      if(t-this.seen>255){this.state=null;this.history=[];this.display=idle(false,'让头、肩和双腕进入画面')}
      return this.display=this.display.release?idle():{...this.display,release:false,tracked:false};
    }
    this.seen=t;
    // A slow relaxation is not a thrust. Retain a short, time-based history
    // so an intermediate blur or a different camera frame rate is harmless.
    this.history=this.history.filter(x=>t-x.t<=356);
    const recent=this.history;
    if(b.both)recent.push({t,b});
    if(this.waitLower){
      const hands=[b.a,b.b].filter(p=>p.ok);
      const used=[b.a,b.b][this.restIndex];
      const resetFinger=this.rest==='beamCannon';
      const prepare=resetFinger&&fingerAt(frame,b,this.restIndex)?.preparing;
      const lowered=resetFinger?used?.ok&&(used.y>.35||
        Math.hypot(used.x-b.face.x,used.y-b.face.y)>1.01||prepare):
        this.rest==='hakai'?(used?used.ok&&used.y>.54:hands.every(p=>p.y>.54)):
        (b.both&&b.high>-.22||hands.length===1&&hands[0].y>.43);
      if(!lowered||gap>225)this.lowerAt=null;
      if(lowered){
        this.lowerAt??=t;
        // One vertical depth glitch in an outstretched palm must not
        // arm another disintegration while the player is still holding.
        if(prepare||this.rest==='worldStop'||t-this.lowerAt>=(resetFinger?145:155)||
          resetFinger&&used?.y>.86&&b.arms[this.restIndex]?.y>.38)
          this.waitLower=false;
      }
      if(this.waitLower||t<this.lockUntil)return this.display=idle(true,this.rest==='hakai'?'把手放到胸口下方，再伸出':
        this.rest==='beamCannon'?'张开手贴回额角，再次蓄力':'手放到肩膀下方，再次高举');
    }
    if(t<this.lockUntil)return this.display=idle(true);
    // Only the main gestures compete. A secondary move is explicitly armed
    // so two commands sharing an opening can never complete on the same frame.
    const id=opts.intent||'';
    const force=opts.lock||advancedBody.includes(id);
    const timeFor=x=>bodyTime(x,opts.tempo);
    const can=x=>{
      if(!id||id===x)return true;
      if(force)return false;
      // A deliberate slot selection disambiguates shared starting poses,
      // without preventing a completely different family in free practice.
      if(id==='excalibur'&&forms.has(x)||forms.has(id)&&x==='excalibur')return false;
      if(id==='shura'&&x==='kame'||id==='kame'&&x==='shura')return false;
      return true;
    };
    const {a,b:c,low,high,split,both}=b;
    const top=limit(b.face.y-.14,-.98,-.62);
    const overhead=both&&low<top&&Math.abs(b.x)<.63;
    const selectedClosed=forms.has(id)||id==='excalibur';
    const selectedOpen=id==='spiritBomb'||id==='worldStop';
    // Once a family is selected the gap can vary a little without
    // changing the meaning of a raised pair of wrists.
    const closeLimit=forms.has(id)?1.71:selectedClosed?1.43:1.12;
    const highTogether=overhead&&split<closeLimit&&b.gap<closeLimit+.12;
    const highOpen=overhead&&split>(selectedOpen?1.1:1.24)&&a.x*c.x<0;
    const tucked=this.state?.kind==='side'&&Math.sign(this.state.deep.x)===Math.sign(b.x);
    const closeHip=(id==='kame'||id==='galick'||!id&&opts.preferred==='kame')&&
      b.gap<.56&&b.y>.19&&b.y<.9&&Math.abs(b.x)>.18;
    // A short wrist overlap may maintain a cradle which was already seen
    // with both hands. Both wrists must be visible again before firing.
    const overlap=tucked&&a.partial&&c.partial&&t-this.state.visible<225&&
      b.gap<.63&&Math.abs(b.y-this.state.deep.y)<.32;
    const hipEdge=tucked&&b.y>.2&&b.gap<1?.12:tucked?.19:.32;
    // In a tight cradle a hidden wrist can be reassigned to the other
    // side of the torso. Keep the original side, but never use a centred
    // pose to start a charge or to decide a throw on its own.
    const sideState=this.state?.kind==='side'?this.state:null;
    const compact=sideState&&both&&(id==='kame'||id==='galick')&&
      Math.abs(sideState.deep.x)>.18&&Math.abs(sideState.deep.x)<.54&&sideState.deep.gap<.84&&
      b.y>.21&&b.y<.88&&Math.abs(b.y-sideState.deep.y)<.24&&Math.abs(b.x)<.2&&
      high>.1&&b.gap<.82&&t-(sideState.sideAt??sideState.since)<360;
    const side=compact||(both||overlap)&&(closeHip||Math.abs(b.x)>hipEdge)&&b.gap<(tucked?1.13:1.02)&&high>-.39&&low<1.2&&b.y>-.18;
    const aux=force&&advancedBody.includes(id)&&!forms.has(id)&&!['galick','spiritBomb'].includes(id);
    let s=this.state;
    // A close, seated cradle can hide the rear wrist for many frames.
    // Freeze an earned charge only while the other hand stays at the
    // same hip. A missing arm may neither extend the timer nor fire.
    if(sideState&&!both&&['kame','galick','shura'].includes(id)&&s.held>=timeFor(id)&&
       s.cradle&&t-s.visible<=1350&&t-(s.braceAt??s.last)<=195){
      const i=a.ok?0:1,w=i?c:a,v=s.cradle.b;
      if((s.braceHand==null||s.braceHand===i)&&w.x*Math.sign(s.deep.x)>.12&&w.y>.14&&
         Math.abs(w.y-v.y)<.26&&Math.hypot(w.x-v.x,w.y-v.y)<.43){
        s.braceAt=t;s.braceHand=i;
        return this.display={...this.display,release:false,advice:'蓄力已保留　·　让两只手都露出来'};
      }
    }
    // The visible wrist can start moving out of the cradle one camera
    // sample before its partner returns. Do not prolong the grace period.
    if(sideState&&!both&&s.braceAt!=null&&t-s.braceAt<=165&&t-s.visible<=1500)
      return this.display={...this.display,release:false};
    const braced=!!(sideState&&both&&s.braceAt!=null&&t-s.braceAt<=235&&t-s.visible<=1500);
    if(s&&!braced&&t-s.last>870)s=this.state=null;
    const start=kind=>this.state=s={kind,since:t,last:t,held:0,samples:0,start:b,deep:b,peak:b};
    const hold=()=>{
      // Crossed wrists can briefly hide each other while the hands are
      // still at the same hip. Freeze an earned charge through that gap.
      // No time is awarded for the hidden part of the motion.
      const stable=s.kind==='side'&&s.held>=timeFor(id==='galick'?id:'kame')&&
        Math.sign(s.deep.x)===Math.sign(b.x)&&Math.abs(s.deep.y-b.y)<.52;
      const pointing=s.kind==='beamCannon'&&s.held>=timeFor('beamCannon');
      if(!braced&&t-s.last>(stable?460:pointing?565:272)){s.since=t;s.held=s.samples=0;s.start=s.deep=s.peak=b}
      if(!braced&&t-s.last<=235)s.held+=Math.min(t-s.last,205);
      s.samples++;s.last=t;
    };
    const done=(x,extra)=>this.display=this.finish(t,x,extra);
    const show=(spell,step,progress,extra)=>{
      const full=timeFor(spell);
      const coach=step===2&&s?.held>full+1150&&heldAdvice[spell];
      return this.display=output(spell,step,progress,{held:s?.held,full,advice:coach||bodyStep(spell,step,opts.tempo),...extra});
    };
    if(aux){
      const hands=[a,c],raised=hands.findIndex((p,i)=>p.ok&&(!hands[1-i].ok||hands[1-i].y>.18)&&p.y<(id==='hakai'?.35:.18));
      const active=s?.kind===id,i=active?s.index:raised,w=hands[i],elbow=b.arms[i];
      const distance=w?.ok?Math.hypot(w.x-b.face.x,w.y-b.face.y):Infinity;
      // A tilted palm can place the wrist just outside the usual radius
      // while its fingers still touch the temple. Check the raised elbow.
      const highElbow=id==='beamCannon'&&elbow?.ok&&elbow.y<.59&&w?.y<-.26;
      const temple=w?.ok&&distance<(active?.65:highElbow?.635:.57)&&w.y<-.17;
      const armsOut=both&&split>2.29&&low<.3&&high>-.52&&Math.abs(b.x)<.48;
      const single=w?.ok&&(!hands[1-i].ok||hands[1-i].y>(active?.04:.18));
      const reach=b.reach?.[i]||0;
      // Do not repeatedly restart the hold on the edge of the volume.
      // The screen-space arm appears wider as the palm approaches the lens.
      const foreshortened=active&&reach>2.38&&elbow?.ok&&elbow.y<.45&&
        Math.abs(w.x-elbow.x)<.5&&w.y>-.24&&w.y<.71;
      const extended=single&&Math.abs(w.x)<(active?1.46:1.12)&&distance>.38&&elbow?.ok&&
        (Math.abs(w.y)<(active?.42:.33)&&elbow.y<(active?.74:.62)||foreshortened);
      const charging=id==='finalFlash'?armsOut:id==='kiDisc'?single&&w.y<(active?top+.035:reach>2.3?top:Math.min(-.78,top)):
        id==='hakai'?extended:single&&temple;
      if(id==='beamCannon'&&active&&w?.ok&&frame.pointing){
        const finger=fingerAt(frame,b,i);
        if(temple&&finger?.preparing){
          s.primed=(t-s.lastPrep<=325?s.primed:0)+1;s.lastPrep=t;s.aiming=null;
          const v=s.forehead;
          s.forehead=s.primed===1||!v?{x:w.x,y:w.y}:{x:.72*v.x+.28*w.x,y:.72*v.y+.28*w.y};
        }else if(finger?.pointing&&s.primed>=2&&t-s.lastPrep<920&&
                 s.held>=timeFor(id)&&t-s.last<490&&w.y<.38){
          // Either two fresh pointing samples or one change of hand shape
          // corroborated by continued movement of that same wrist.
          if(!s.aiming||t-s.aiming.t>340)s.aiming={t,x:w.x,y:w.y,moving:0};
          else if(t-s.aiming.t>=60)return done(id,{held:s.held,pointed:true});
        }
      }
      if(id==='beamCannon'&&s?.aiming&&s.primed>=3&&single&&elbow?.ok){
        const q=s.aiming,v=s.forehead;
        if(t-q.t>340)s.aiming=null;
        else if(t-q.t>=50&&w.y<.27&&Math.hypot(w.x-v.x,w.y-v.y)>.095&&
          Math.hypot(w.x-q.x,w.y-q.y)>.065&&++q.moving>=2)
          return done(id,{held:s.held,pointed:true});
      }
      if(charging){
        if(!s||s.kind!==id){start(id);s.index=i}
        s.point=null;hold();
        if(w?.ok&&w.y<s.peak[i?'b':'a'].y)s.peak=b;
        const progress=s.held/timeFor(id);
        if(id==='hakai'&&progress>=1)return done(id,{held:s.held});
        return show(id,progress>=1?2:1,progress);
      }
      if(s&&s.kind===id&&s.held>=timeFor(id)&&t-s.last<(id==='beamCannon'?770:570)){
        const origin=s.peak[i?'b':'a'],drop=w?.ok?w.y-origin.y:0;
        const aim=w?.ok&&elbow?.ok&&elbow.y<.62&&Math.abs(w.x)<1.08&&Math.abs(w.y)<.34;
        const reaching=w?.ok&&elbow?.ok&&reach>2.15&&elbow.y<.78&&
          Math.abs(w.x)<1.93&&w.y>-.42&&w.y<.61&&distance>.53;
        const end=id==='finalFlash'?both&&split<.85&&Math.abs(b.y)<.5:
          w?.ok&&(id==='kiDisc'?w.y>-.18&&w.y<1.18&&drop>.55:
            id==='blink'?w.y>.4:id==='beamCannon'&&(aim||reaching)&&(drop>.23||Math.abs(w.x-origin.x)>.37));
        const flick=id==='kiDisc'&&w?.ok&&drop>.46&&w.y>-.6&&w.y<=-.18&&
          Math.abs(w.x-origin.x)>.18&&t-s.last<355;
        if(id==='beamCannon'||flick){
          // A hand dropping from the temple briefly crosses shoulder level
          // on its way to a teleport. Require the pointing hand to settle.
          if(!(end||flick)||s.point&&Math.abs(w.y-s.point.y)>.15)s.point=null;
          if((end||flick)&&!s.point)s.point={t,y:w.y};
          if(s.point&&t-s.point.t>=62)return done(id,{held:s.held});
        }else if(end)return done(id,{held:s.held});
        return show(id,2,1);
      }
      if(s&&t-s.last>235)this.state=null;
      else if(s)return this.display={...this.display,release:false};
      return this.display=idle(true,bodySteps[id][0]);
    }
    if(s?.kind==='closed'||s?.kind==='open'){
      const closed=s.kind==='closed';
      const matching=closed?highTogether||overhead&&split<(selectedClosed?1.55:1.31)&&b.gap<1.62:
        highOpen||overhead&&split>1.07&&a.x*c.x<0&&!selectedClosed;
      // Do not charge through a downward sweep, even when the detector drops
      // a wrist and estimates the previous position for several frames.
      if(matching){
        hold();
        if(b.y<s.peak.y)s.peak=b;
        const selected=forms.has(id)?id:opts.nextForm||'super1';
        const spell=closed?(can('excalibur')&&(s.held>710||id==='excalibur')?'excalibur':selected)
          :id==='spiritBomb'?'spiritBomb':'worldStop';
        const ratio=s.held/timeFor(spell);
        if(spell==='worldStop'&&ratio>=1&&s.samples>=6&&can(spell))return done(spell,{held:s.held});
        const shared=closed&&!force&&!forms.has(id)&&id!=='excalibur'&&spell!=='excalibur';
        return show(spell,ratio>=1?2:1,ratio,{held:s.held,shared,full:timeFor(spell),swordTime:timeFor('excalibur')});
      }
      // A transformation deliberately opens into a wide V. Do not cancel
      // the full charge at the first frame of that sweep.
      if(overhead&&!selectedClosed&&!selectedOpen&&(closed?highOpen:highTogether)&&t-s.last>=175){s=this.state=null}
      else if(s){
        const elapsed=t-s.last;
        const form=forms.has(id)?id:opts.nextForm||'super1';
        const drop=b.y-s.peak.y;
        if(both&&s.samples>=3&&elapsed<590){
          // A seated player may press only to face height. Require both
          // wrists to descend quickly and brake there. Simply lowering the
          // arms slowly through that band must not count as a throw.
          if(!closed&&id==='spiritBomb'&&s.held>=timeFor(id)){
            // On a small seated throw most motion is in the palms. Require
            // a coordinated wrist descent, both sets of fingertips turning
            // down, and a brief stop. Finger movement alone never fires.
            const short=b.y>-.69&&Math.abs(b.x)<.72&&high>-.81&&
              recent.some(({t:at,b:v})=>at>=s.since&&t-at<=310&&
                a.y-v.a.y>.13&&c.y-v.b.y>.13&&(
                  b.y-v.y>.4&&a.y-v.a.y>.24&&c.y-v.b.y>.24||
                  b.y-v.y>.205&&v.a.pitch<-.15&&v.b.pitch<-.15&&
                  a.pitch-v.a.pitch>.04&&c.pitch-v.b.pitch>.04&&
                  a.pitch+c.pitch-v.a.pitch-v.b.pitch>.13));
            if(short&&!s.press)s.press={t,start:t,y:b.y,a:a.y,b:c.y};
            if(s.press){
              const pause=t-s.press.t;
              // Follow the braking point, not the very first moving frame.
              // A camera can skip over a third of the stroke at 10 Hz.
              const drift=b.y-s.press.y;
              // At a low capture rate the sample after a fast press may
              // already show the rebound. Both wrists must reverse after
              // a large, synchronised drop. A slow return is insufficient.
              if(pause>=58&&pause<=160&&drift<-.16&&drift>-.43&&
                 s.press.a-a.y>.11&&s.press.b-c.y>.11&&s.press.y>-.38&&s.press.y<.31&&
                 s.press.y-s.peak.y>.72&&Math.abs(b.x)<.7&&b.y>-.61)
                return done(id,{held:s.held});
              if(pause>=58&&pause<=215&&Math.abs(drift)<Math.min(.165,.03+pause*.00145)&&
                 Math.abs(a.y-s.press.a)<.24&&Math.abs(c.y-s.press.b)<.24&&
                 b.y>-.69&&b.y<.36&&(drop>.43||drop>.235&&Math.abs(a.y-s.press.a)<.14&&Math.abs(c.y-s.press.b)<.14))
                return done(id,{held:s.held});
              if(t-s.press.start>385||drift<-.23)s.press=null;
              else if(drift>.105)s.press={t,start:s.press.start,y:b.y,a:a.y,b:c.y};
            }
          }
          if(closed&&can(form)&&s.held>=timeFor(form)&&(forms.has(id)||s.held<1110)&&
             split>1.24&&b.y>-.04&&high>-.36&&drop>.82&&a.x*c.x<0&&
             recent.some(p=>p.t>=s.since&&t-p.t<=310&&b.y-p.b.y>.55&&
                a.y-p.b.a.y>.3&&c.y-p.b.b.y>.3&&split-p.b.split>.24))
            return done(form,{form:true,held:s.held});
        }
        const swept=both&&recent.some(p=>p.t>=s.since&&b.y-p.b.y>.74&&
          a.y-p.b.a.y>.38&&c.y-p.b.b.y>.38);
        if(swept&&elapsed<565&&s.samples>=3&&b.y-s.peak.y>1.03&&high>-.2){
          if(closed&&s.held>=timeFor('excalibur')&&can('excalibur')&&b.gap<1.12&&Math.abs(b.x)<.91){
            return done('excalibur',{held:s.held});
          }
          if(!closed&&id==='spiritBomb'&&s.held>=timeFor(id)){
            // Lowering the arms slowly after time stop is not a throw.
            // Accept a converging press or a fast parallel downswing.
            const outstretched=split<1.83&&Math.min(...b.reach)>2.32;
            const slam=recent.some(p=>(t-p.t<=235&&b.y-p.b.y>1.04||
              outstretched&&t-p.t<=310&&b.y-p.b.y>.9)&&
              a.y-p.b.a.y>.57&&c.y-p.b.b.y>.57);
            if((split<1.23||slam)&&Math.abs(b.x)<.83)return done(id,{held:s.held});
          }
          if(closed&&can(form)&&s.held>=timeFor(form)&&(forms.has(id)||s.held<1110)&&split>1.24&&b.y>.19&&a.x*c.x<0)
            return done(form,{form:true,held:s.held});
        }
        if(elapsed>570)s=this.state=null;
        else return this.display={...this.display,release:false};
      }
    }
    if(highTogether&&!selectedOpen&&(can('excalibur')||forms.has(id)||!force)){
      start('closed');hold();
      const selected=can('excalibur')&&id==='excalibur'?'excalibur':forms.has(id)?id:opts.nextForm||'super1';
      return show(selected,1,0,{shared:!force&&!forms.has(id)&&id!=='excalibur'});
    }
    if(highOpen&&!selectedClosed&&(can('worldStop')||id==='spiritBomb')){
      start('open');hold();return show(id==='spiritBomb'?id:'worldStop',1,0);
    }
    if(s?.kind==='side'){
      const d=s.deep,sign=Math.sign(d.x),x=sign*b.x,age=t-(braced?s.braceAt:s.last);
      const onLeft=a.x*sign>c.x*sign;
      const anchor=onLeft?a:c,blade=onLeft?c:a;
      const spell=id==='galick'?id:'kame';
      const recentLift=recent.filter(p=>p.t>=s.since&&p.t<t&&p.b.x*sign>.16&&p.b.gap<1.26);
      if(s.cradle&&s.cradle.t<t&&(t-s.cradle.t<=490||braced))recentLift.push(s.cradle);
      const travelled=recentLift.some(p=>p.b.x*sign-x>.29);
      const depth=b.reach&&Math.min(...b.reach);
      const forward=depth>2.64&&recentLift.some(p=>p.b.reach&&
        (b.reach[0]+b.reach[1]-p.b.reach[0]-p.b.reach[1])>1.12);
      const bothOut=(depth>3.18||depth>2.38&&b.reach[0]+b.reach[1]>6.34)&&blade.y<-.17&&b.y<.39;
      // If one hand stays at the hip, the other can cross the centre for a
      // frame before extending into a draw. An inverted depth estimate during
      // that crossing must never turn it into a beam.
      const anchored=anchor.x*sign>.33&&anchor.y>.23&&!forward&&!bothOut;
      const draw=both&&s.samples>=2&&s.held>=timeFor('shura')&&age<410&&
        blade.x*sign<-.21&&anchor.x*sign>.37&&blade.y<anchor.y-.27&&split>1.27&&
        blade.y<d.y-.23&&recent.some(p=>p.t>=s.since&&Math.abs((onLeft?p.b.b:p.b.a).x-blade.x)>.51);
      if(draw&&can('shura')&&(id==='shura'||!forward&&!bothOut&&anchor.y>.12&&(Math.abs(d.x)>.37||depth<1.7)&&
         (depth<2.25||Math.abs(anchor.x-d.x)<.27&&Math.abs(anchor.y-d.y)<.28)))
        return done('shura',{dir:-sign,held:s.held,slope:limit((anchor.y-blade.y)/Math.max(1,split),.17,.86)*-sign});
      const across=Math.abs(d.x)-x;
      const central=travelled&&Math.abs(b.x)<.42&&across>.31&&b.gap<1.29&&b.y<.39&&
        (d.y-b.y>.13||across>.53)&&low<.64&&high>-.98;
      // In a close seated shot the two hands fan out in perspective, often
      // past the opposite shoulder. Compare their trajectory to the cradle,
      // instead of requiring both to occupy one small box at the reticle.
      const through=travelled&&across>.45&&b.y<.38&&low<.77&&high>-1.44&&b.gap<2.89&&
        (x<-.12&&anchor.x*sign<.28||forward&&anchor.y<.39&&high<-.14)&&
        (d.y-b.y>.17||forward||across>.76);
      const straight=forward&&b.gap<1.19&&low<.38&&high>-.82&&
        recentLift.some(p=>(t-p.t<=340||braced&&p===s.cradle)&&p.b.y-b.y>.33&&p.b.a.y-a.y>.16&&p.b.b.y-c.y>.16);
      const inverted=depth<-.16;
      const diagonal=(forward||bothOut)&&travelled&&across>.33&&b.y<.38&&low<.94&&
        high> -1.44&&high<-.14&&b.gap<3.12&&Math.abs(b.x)<1.15&&d.y-b.y>.17;
      const fire=both&&s.samples>=3&&s.held>=timeFor(spell)&&age<510&&
        (Math.abs(d.x)>.36||Math.abs(d.x)>.18&&d.gap<.65&&diagonal)&&
        !inverted&&(central||through||straight||diagonal);
      if(fire&&can(spell)&&(!anchored||b.gap<.67&&across>.51)&&
         (diagonal||!(can('shura')&&draw)&&!(can('shura')&&anchor.x*sign>.34&&blade.y<anchor.y-.14)))
        return done(spell,{dir:sign,held:s.held});
      if(!side||!compact&&sign*b.x<0){
        if(age>515||side&&sign*b.x<-.32&&s.held<timeFor(spell))s=this.state=null;
        else return this.display={...this.display,release:false};
      }
    }
    if(side&&(can('kame')||can('shura')||id==='galick')){
      if(!s||s.kind!=='side'){
        start('side');
        // A compact low cradle may start near the centre of the torso.
        // Credit only continuous nearby samples leading into the same hip.
        for(let i=recent.length-2;i>=0;i--){
          const p=recent[i],v=p.b;
          if(t-p.t>155||s.since-p.t>112||v.y<.19||v.y>1.08||v.gap>1||
             v.x*Math.sign(b.x)<.13||Math.abs(v.y-b.y)>.32)break;
          s.since=p.t;s.held=t-p.t;s.samples++;
        }
      }
      hold();
      if(both){
        s.visible=t;s.braceAt=s.braceHand=null;
        if(b.gap<1.05&&b.x*Math.sign(s.deep.x)>.16&&b.y>.14)s.cradle={t,b};
      }
      if(!compact){
        s.sideAt=t;
        if(Math.abs(b.x)>Math.abs(s.deep.x))s.deep=b;
      }
      const spell=id==='galick'?id:id==='shura'||(!id&&opts.preferred==='shura')?'shura':'kame';
      const ratio=s.held/timeFor(spell);
      return show(spell,ratio>=1?2:1,ratio,{dir:Math.sign(s.deep.x),held:s.held});
    }
    return this.display=idle(true,both?'':'请让双腕都进入画面');
  }
}
