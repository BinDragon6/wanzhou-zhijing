import {PoseEvidence,band,joinWindow,extendWindow} from './body-voice.js';
import {BodyMotion,measureBody} from './body-motion.js';
import {byId} from './grimoire.js';
import {formIds,advancedBody,bodyCharge,windupWindow} from './body-index.js';

const numbered=formIds.slice(0,4);
const form=id=>formIds.includes(id);
const retryText={
  beamCannon:'再贴额蓄力，向前指时稍停一下',kiDisc:'再举高手，蓄满后向前甩',
  spiritBomb:'再举过头顶，蓄满后双手一起快压',excalibur:'双手举过头蓄满，再一起挥下',
  galick:'在腰侧捧球蓄满，再把双掌一起推出',kame:'双掌同时推，别留一只手在腰侧',
  shura:'一手留在腰侧，另一手斜向上拔',finalFlash:'平伸双臂蓄满，再向胸前合掌',
  blink:'手先贴额，再快速放下',hakai:'手掌保持在肩膀附近，手肘稍抬',
};
function otherOpening(b,id,bar=advancedBody){
  if(!b)return '';
  const next=(pose,target)=>{
    const key=bar.indexOf(target)+1;
    return pose+'　·　'+(key?'按 '+key+' 切到':'按 B 选择')+byId[target].name;
  };
  if(b.both&&b.gap<.94&&Math.abs(b.x)>.3&&b.high>-.16&&b.low<1.05&&id!=='galick')
    return next('腰侧捧球','galick');
  if(b.both&&b.split>2.23&&b.low<.37&&b.high>-.49&&id!=='finalFlash')
    return next('双臂平展','finalFlash');
  if(b.both&&b.split>1.4&&b.low<-.76&&!form(id)&&id!=='spiritBomb')
    return next('双臂高举','spiritBomb');
  const w=[b.a,b.b].find((w,i)=>w.ok&&(!(i?b.a:b.b).ok||(i?b.a:b.b).y>.3));
  if(w&&w.y<-.81&&id!=='kiDisc')return next('单手高举','kiDisc');
  if(w&&w.y<-.26&&Math.hypot(w.x-b.face.x,w.y-b.face.y)<.51&&!['blink','beamCannon'].includes(id))
    return next('单手贴额','beamCannon');
  return '';
}
export class BodyControl{
  constructor(game){this.g=game;this.motion=new BodyMotion();this.proofs=new PoseEvidence();this.clear()}
  clear(keepChoice=false){
    this.g.voice?.hint?.('');this.tailUntil=-Infinity;
    this.motion.reset();this.proofs.clear();this.intent=null;this.pending=null;this.buffer=null;this.status=null;
    if(!keepChoice)this.selectId='';
    this.lastRelease=-Infinity;this.lastStatus=-Infinity;this.tip=this.cue=null;
  }
  choose(id){
    this.clear();this.selectId=id;
  }
  get automatic(){
    const a=this.g.arena.form;
    if(!a||!numbered.includes(a.id))return 'super1';
    return [...numbered,'instinct'][numbered.indexOf(a.id)+1];
  }
  get windupWindow(){
    return windupWindow(this.intent?.id||this.selectId||this.g.spell.id,this.g.settings.tempo);
  }
  coach(e,b,t,chosen){
    // Suggest the matching slot without silently changing the selected
    // technique. Never let an off-page suggestion override a voice or lock.
    if(e.id||this.motion.waitLower||!this.g.ready()){
      this.cue=this.tip=null;return;
    }
    const last=this.status;
    if(last?.id&&!last.release&&!last.shared&&last.progress>.36&&t-this.lastStatus<300){
      const action=retryText[last.id]||(form(last.id)?'双拳高举稍停，再向两侧快速下拉':'');
      if(action)this.tip={message:(last.progress>=1?'收招未识别':'蓄力中断')+'　·　'+action,until:t+1750};
    }
    const advice=advancedBody.includes(chosen)&&!this.g.focused&&!this.intent?otherOpening(b,chosen,this.g.bar):'';
    if(!advice){if(this.cue&&t-this.cue.last>160)this.cue=null;return}
    if(this.cue?.text!==advice||t-this.cue.last>215)this.cue={text:advice,start:t};
    this.cue.last=t;
    if(t-this.cue.start>=305)this.tip={message:advice,until:t+1550};
  }
  shortCharge(now){
    // Both pushes look the same. When a player explicitly named the longer
    // one, an early thrust must not fall back to the shorter blue beam.
    this.intent=this.pending=this.status=null;this.proofs.clear();
    this.motion.finish(now,'galick');this.g.voice.hint?.('');
    this.g.ui.toast('伽力克炮蓄力不足　·　腰侧捧球蓄满再推',2050);
    return false;
  }
  say(id,now){
    const g=this.g;
    if(g.mode!=='body'||byId[id]?.school!=='body'||!g.voice.active||g.settings.bodyVoice==='motion')return false;
    if(g.focused&&g.spell.id!==id){
      g.ui.toast('已锁定「'+g.spell.name+'」　·　按 K 解锁');return false;
    }
    if(!g.vision.active){g.ui.toast('按 C 开启体感，再完成动作');return false}
    if(g.voice.training||g.panels.view||g.demo||this.buffer||!g.ready(id)&&!(g.recoveryMs?.(id)<=windupWindow(id,g.settings.tempo))||now-this.lastRelease<1030)return false;
    // A specific call can arrive before, during or just after the finish.
    // A pinned card always wins. An ordinary page or slot is only a fallback.
    if(this.pending){
      extendWindow(this.pending,g.voice,now);
      if(now>this.pending.until){this.tick(now);return false}
      const {event:e,at}=this.pending;
      if(e.id===id||form(e.id)&&form(id))return this.release({...e,id},now,true);
      const matched=this.proofs.event(id,now,now-at+155);
      if(matched&&band(e.id)===band(id))return this.release(matched,now,true);
      if(e.id==='kame'&&id==='galick')return this.shortCharge(now);
      // Time stop can mature during the longer, open-arm Spirit Bomb.
      // Wait for the downward stroke. Do not convert a hold into a throw.
      if(e.id!=='worldStop'||id!=='spiritBomb'||!this.proofs.charging(id,now))return false;
      this.motion.reset();this.pending=null;
    }
    const pose=this.status;
    if(pose?.id&&!pose.shared&&pose.progress>=.58&&now-this.lastStatus<380&&
       band(pose.id)!==band(id)&&!this.proofs.charging(id,now))return false;
    const late=this.proofs.event(id,now,g.settings.bodyVoice==='strict'?2100:
      now-g.voice.lastSpeechAt<980?1960:690);
    if(late)return this.release(late,now,true);
    this.intent={id,until:now+5600};
    if(g.spell.id!==id)g.select(id,true);
    g.ui.toast('已听到「'+byId[id].name+'」　·　完成动作释放',1700);
    return true;
  }
  feed(frame){
    const g=this.g,t=frame.time;
    if(g.mode!=='body'||frame.mode!=='body'||!Number.isFinite(t))return;
    if(this.buffer)return;
    if(!g.ready()&&!(g.recoveryMs?.()<=this.windupWindow)){
      if(this.motion.waitLower)this.motion.feed(frame,{lock:true,intent:'rest'});
      return;
    }
    if(this.intent&&t>this.intent.until)this.intent=null;
    const strict=g.settings.bodyVoice==='strict';
    const listen=g.voice.active&&g.settings.bodyVoice!=='motion'&&!g.voice.training;
    const measured=measureBody(frame.pose,frame.aspect);
    if(listen&&!g.focused&&(this.pending||!this.motion.waitLower&&t>=this.motion.lockUntil)){
      this.proofs.update(frame,measured,g.settings.tempo);
    }
    if(this.pending){
      const p=this.pending;
      // If the open posture continues, a Spirit Bomb can still be winding
      // up. Allow its name to start with the throw, even at low camera rates.
      if(!p.strict&&p.event.id==='worldStop'&&t<=p.until+75&&this.proofs.charging('spiritBomb',t)){
        p.until=Math.max(p.until,Math.min(p.at+1130,t+260));
      }
      return;
    }
    const manual=this.selectId||(!this.intent&&advancedBody.includes(g.spell.id)?g.spell.id:'');
    const chosen=g.focused?g.spell.id:this.intent?.id||manual||'';
    // An explicit draw often starts with both hands raised for style.
    // Let the selected wind-up finish without triggering a time stop.
    // A spoken command can still override an ordinary number-key choice.
    const lock=!!(g.focused||this.intent||manual&&(advancedBody.includes(manual)||manual==='shura'||manual==='kame'));
    const base=this.motion.feed(frame,{measured,intent:chosen,preferred:g.spell.id,lock,tempo:g.settings.tempo,nextForm:this.automatic});
    const called=this.intent?.id;
    // When the announced move was not on the active page, its validator
    // still saw the complete wind-up, including frames before the call.
    const lane=called&&listen&&!g.focused?this.proofs.route(called)?.display:null;
    const e=lane?.id?{...lane,id:called}:base;
    if(called==='galick'&&listen&&!g.focused&&!e.release&&this.proofs.route('kame').display?.release){
      this.shortCharge(t);return;
    }
    this.coach(e,measured,t,chosen);
    this.status=called&&e.id?{...e,announced:e.id===called}:e;this.lastStatus=t;
    if(t>=this.tailUntil)g.voice.hint?.(e.id&&e.progress>.24&&!e.shared?byId[e.id].name:'');
    if(!e.release||g.focused&&e.id!==g.spell.id||called&&e.id!==called)return;
    if(strict&&!listen){g.ui.toast('联动施法需要麦克风　·　按 V 开启',2300);this.status=null;return}
    const wait=listen&&!called&&(strict||!g.focused)?joinWindow(e,g.voice,strict,t):0;
    if(wait){
      this.pending={event:e,at:t,until:t+wait,strict};
      this.status={...e,release:false,waiting:true,advice:strict?'动作完成，念出招名':'喊招优先 · 不喊自动释放'};
      return;
    }
    this.release(e,t,called===e.id);
  }
  tick(now){
    if(this.tip&&now>this.tip.until)this.tip=null;
    if(this.buffer){
      const {event,spoken,until}=this.buffer;
      if(now>until||!this.g.vision.active||this.g.mode!=='body'||this.g.panels.view||this.g.demo||this.g.voice.training){
        this.clear(true);return;
      }
      if(this.g.ready(event.id)){
        this.buffer=null;this.release(event,now,spoken);
      }
      return;
    }
    if(this.pending)extendWindow(this.pending,this.g.voice,now);
    if(this.pending&&now>this.pending.until){
      const {event,strict}=this.pending;this.pending=null;
      if(strict){this.clear(true);this.g.ui.toast('这次没听清招名　·　重新起手即可');return}
      this.release(event,now,false);
    }
    if(this.tailUntil!==-Infinity&&now>=this.tailUntil){
      this.tailUntil=-Infinity;
      if(!this.status?.id)this.g.voice.hint?.('');
    }
    if(!this.pending&&this.status&&now-this.lastStatus>370)this.status=null;
    if(this.intent&&now>this.intent.until)this.intent=null;
  }
  release(e,now,spoken){
    const g=this.g;
    if(g.focused&&e.id!==g.spell.id)return false;
    if(!g.vision.active||g.mode!=='body'||g.voice.training||g.demo||g.panels.view)return false;
    if(e.id==='excalibur'&&!(e.held>=bodyCharge(e.id)*.92))return false;
    if(!g.ready(e.id)){
      // Winding up during recovery is legal. Never skip the previous hit,
      // shorten its cooldown, or keep a finished gesture for a later fight.
      this.pending=null;this.intent=null;this.proofs.clear();
      if(!(g.recoveryMs?.(e.id)<=310)){
        this.status=null;g.ui.toast('上一招还没收完　·　再起手一次',1050);return false;
      }
      this.buffer={event:e,spoken,until:now+405};
      this.status={...e,release:false,buffered:true,advice:'收势结束时自动释放'};
      return true;
    }
    const extra={motion:true,spoken:!!spoken,held:e.held||0,motionDir:e.dir||1};
    if(e.id==='shura')extra.plane={dir:e.dir||1,height:2.19,slope:e.slope||.39};
    if(e.id==='kiDisc')extra.plane={dir:e.dir||1,height:1.76,slope:.035};
    // Close every candidate for this one gesture before the game switches
    // cards. A second decoder pass cannot reuse the same finishing frame.
    this.proofs.clear();
    if(!this.motion.waitLower)this.motion.finish(now,e.id);
    const result=g.cast(e.id,{x:.5,y:.5},'body',extra);
    this.intent=null;this.pending=null;this.status=null;this.lastRelease=now;this.tip=this.cue=null;
    // A long final vowel can reach the audio decoder after the hands have
    // already come down. Keep this pose through the trailing utterance.
    this.tailUntil=now+1480;g.voice.hint?.(byId[e.id].name);
    // Repeating a manually selected draw must not revert to a beam on the
    // second attempt. Free openings and automatic form progression remain free.
    if(!g.focused&&(e.id!==this.selectId||!advancedBody.includes(e.id)&&!['kame','shura'].includes(e.id)))this.selectId='';
    return result;
  }
}
