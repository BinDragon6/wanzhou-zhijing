import {BodyMotion} from './body-motion.js';
import {mainBody,advancedBody,formIds} from './body-index.js';

const signature=id=>formIds.includes(id)?'super1':id;
const routes=[...new Set([...mainBody,...advancedBody].map(signature))];
export const sharedFinish=id=>formIds.includes(id)||id==='kame'||id==='galick';
export const band=id=>formIds.includes(id)||id==='excalibur'?'closed':
  ['worldStop','spiritBomb'].includes(id)?'open':
  ['kame','galick','shura'].includes(id)?'side':
  ['beamCannon','blink'].includes(id)?'temple':id;

// Each motion is checked against the same shoulder-normalized sample. No
// extra camera passes, stored frames or microphone recordings are involved.
// All forms have the same finish, but the two pushes have different charges.
// Only a route that actually reached its finish can authorize a late call.
export class PoseEvidence{
  constructor(){
    this.routes=routes.map(id=>({id,motion:new BodyMotion()}));
    this.clear();
  }
  clear(){
    this.last=-Infinity;
    for(const r of this.routes){r.motion.reset();r.event=null;r.display=null}
  }
  update(frame,measured,tempo){
    if(frame.time<=this.last)return;
    if(this.last!==-Infinity&&frame.time-this.last>430)this.clear();
    this.last=frame.time;
    for(const r of this.routes){
      r.display=r.motion.feed(frame,{measured,intent:r.id,tempo,lock:true});
      if(r.display.release)r.event={time:frame.time,value:r.display};
    }
  }
  route(id){return this.routes.find(r=>r.id===signature(id))}
  charging(id,t){
    const d=this.route(id)?.display;
    return !!(d?.tracked&&d.id&&!d.release&&d.progress>=.25&&t-this.last<400);
  }
  event(id,t,window=700){
    const e=this.route(id)?.event;
    return e&&t>=e.time-90&&t-e.time<=window?{...e.value,id}:null;
  }
}

// A quiet mic needs only a short grace period for a shared move. While an
// utterance is in flight, leave the local decoder time to finish its word.
// Background sound alone can neither select a move nor postpone it forever.
export function joinWindow(event,voice,strict,now){
  if(strict)return 2100;
  const open=event.id==='worldStop';
  if(!sharedFinish(event.id)&&!open)return 0;
  const signal=voice.lastSpeechAt;
  if(signal===undefined)return open?630:680;
  // An unbroken hum predating the gesture should not hold every cast.
  const ambient=Number.isFinite(voice.speechStartAt)&&now-voice.speechStartAt>2750;
  const trailing=ambient||!Number.isFinite(signal)?0:Math.min(560,signal+560-now);
  return Math.max(open?630:230,trailing);
}
export function extendWindow(pending,voice,now){
  const t=voice.lastSpeechAt,first=voice.speechStartAt;
  if(pending.strict||!Number.isFinite(t)||now-t>560||t<pending.at-555||t>pending.until+60)return;
  if(Number.isFinite(first)){
    // A second burst (game sound, another person) does not reopen the
    // previous push. A continuing overhead charge is the one exception.
    if(first<pending.at-2750)return;
    if(pending.event.id!=='worldStop'&&first>pending.at+235)return;
  }
  pending.until=Math.max(pending.until,Math.min(pending.at+2350,t+560));
}
