import {spells,byId,byName,prefixes,aliases,signs} from './grimoire.js';
import {spokenId} from './incantations.js';
import {matchesPair,pairShape} from './vision-signs.js';
import {PalmSweep} from './palm-sweep.js';
import {GestureLatch,cutFromStroke} from '../../src/gesture.js';
const recipes=new Map();
for(const s of spells)for(const seq of s.seals)if(seq[1]!=='swipe')recipes.set(seq.join('/'),s.id);
const firsts=new Set([...recipes.keys()].map(s=>s.split('/')[0]));
const paired=new Map(spells.filter(s=>s.mudra).map(s=>[s.mudra,s]));
// Keep ordered pairs intact. In particular, two fists start several
// spells, and a pair of V signs must never be split into two solo casts.
const paths=spells.flatMap(s=>(s.sequence?[s.sequence]:s.seals)
  .filter(([,b])=>b!=='swipe').map(([a,b])=>({id:s.id,a,b})));
const doubleSigns=new Set(['fists','palms','victories','points','thumbs','pinches','horns_pair','point_palm','fist_palm']);
const singleHint=sign=>signs[sign].replace(/^双手/,'');
const clamp=n=>Math.min(.985,Math.max(.015,n));
function point(h){
  const i=h?.landmarks?.[8];
  return i?{x:clamp(i.x),y:clamp(i.y)}:{x:.5,y:.5};
}
const center={x:.5,y:.5};
export class Ritual {
  constructor({cast,show,select,reset,aspect,beep,ready=()=>true,recovery=()=>Infinity,canGesture=()=>true,selected=()=>'',equipped=null,focused=()=>false,mode=()=>'',body=null,navigate=null,canNavigate=()=>true}){
    Object.assign(this,{cast,show,select,reset,aspect,beep,ready,recovery,canGesture,selected,equipped,focused,mode,body});
    this.pinch=new GestureLatch();
    this.pager=new PalmSweep();this.navigate=navigate;this.canNavigate=canNavigate;
    this.clear();
  }
  clear(which='all'){
    // Reopening the microphone or camera invalidates the pending action but
    // keeps an explicit number-key choice for the next complete movement.
    this.body?.clear(which!=='all');this.pager.reset();
    if(which==='all')this.chosenSeal='';
    if(which!=='voice'){
      this.pinch.reset();this.swipe=null;this.origin='';this.originAt=-Infinity;
      this.candidate='';this.candidateHand=null;this.since=0;this.lastSign='none';this.lastFrame=-Infinity;
      this.handPoint=null;this.handPointAt=-Infinity;this.wandPoint=null;this.wandAt=-Infinity;
      this.pair='';this.pairSince=0;this.pairAt=-Infinity;this.mudra=null;
      this.firstHand=null;this.lastPairSeen=-Infinity;this.lastSeen=-Infinity;this.rodPoseUntil=0;
      this.guidedUntil=-Infinity;this.wandOwner=null;this.lastRaw='none';
      this.queued=null;this.handGuide='';this.guideUntil=-Infinity;this.partialSince=null;
      this.earliest=-Infinity;
    }
    if(which!=='hands'){
      this.prefix=0;this.prefixAt=-Infinity;this.lastPhrase='';this.phraseAt=-Infinity;
    }
    this.waiting=null;
  }
  pointAt(now){
    return this.handPoint&&now-this.handPointAt<850?this.handPoint:center;
  }
  get pinned(){return this.focused()?this.selected():''}
  get windupWindow(){
    // Let a long paired technique accept the next opening while its
    // previous effect dissipates. The next hit still has to wait.
    const s=byId[this.selected()];
    return s?.sequence?Math.max(820,Math.min(1470,500*s.cooldown)):820;
  }
  get guidedSeal(){return this.chosenSeal&&this.chosenSeal===this.selected()}
  // A click chooses the demonstration and the default finish. Only K
  // narrows the recognizer to a single spell. Read the live bar so edits,
  // imports, page changes and silent post-cast selections take effect.
  get shelf(){
    if(!this.equipped||this.mode()!=='hand'||this.pinned)return null;
    const bar=this.equipped(),id=this.selected();
    if(!bar?.length)return null;
    const key=id+'|'+bar.join('|');
    if(this.book?.key!==key){
      const rank=v=>v===id?-1:bar.indexOf(v);
      const choices=paths.filter(p=>p.id===id||bar.includes(p.id)).sort((a,b)=>rank(a.id)-rank(b.id));
      this.book={key,choices,cut:bar.includes('cut')};
    }
    return this.book;
  }
  finishes(){
    if(!this.origin)return [];
    return this.shelf?.choices.filter(p=>p.a===this.origin)||[];
  }
  handSpell(sign,hands,selected){
    const book=this.shelf;
    if(!book)return selected;
    const valid=book.choices;
    // Match a complete recipe before considering a new opening. Never
    // borrow the other hand to finish a solo sign.
    const owner=this.firstHand;
    const full=valid.find(p=>p.a===this.origin&&p.b===sign);
    if(full&&(owner==null||hands.some(h=>h.id===owner&&h.sign===sign)))return byId[full.id];
    if(owner!=null&&hands.length===2){
      const own=hands.find(h=>h.id===owner);
      const finishing=valid.find(p=>p.a===this.origin&&p.b===own?.sign);
      if(finishing&&!doubleSigns.has(sign))return byId[finishing.id];
    }
    const beginning=valid.find(p=>p.a===sign);
    if(beginning)return byId[beginning.id];
    // A partly recognised transition must not discard a known opening.
    const pending=valid.find(p=>p.a===this.origin);
    return pending?byId[pending.id]:selected;
  }
  get pairGoal(){
    if(this.queued)return '';
    const s=byId[this.selected()];
    const candidates=this.finishes();
    const next=candidates.find(p=>pairShape[p.b]===this.lastRaw)||candidates.find(p=>pairShape[p.b]);
    const goal=next?.b||s?.sequence?.[this.origin===s?.sequence?.[0]?1:0];
    return pairShape[goal]&&(this.ready(s.id)||this.recovery(s.id)<=this.windupWindow)?goal:'';
  }
  allows(id){return !this.pinned||this.pinned===id}
  hintMudra(now){
    const m=this.mudra,s=byId[this.selected()];
    if(!m||this.waiting||this.prefix||!this.ready()||!this.allows(m.id))return null;
    // Two-step techniques intentionally share the first pose with several
    // spoken seals. Keep their guide and the thread between the hands in sync.
    if(s?.sequence||this.guidedSeal||s!==m&&(s?.mudra||this.guidedUntil>now))return null;
    return m;
  }
  choose(now,id){
    // A manual switch while holding the finishing pose must not use it
    // as the first half of some other equipped recipe. A sign explicitly
    // requested by the newly chosen spell can still start immediately.
    const target=byId[id||this.selected()];
    const requested=target?.sequence?.[0]===this.lastSign||target?.seals.some(p=>p[0]===this.lastSign);
    const held=!requested&&now-this.lastFrame<380&&this.lastRaw===this.lastSign;
    this.pager.reset();this.disarm();if(!held)this.lastSign='none';
    this.prefix=0;this.waiting=null;
    this.chosenSeal=byId[id]?.school==='seal'?id:'';
    this.guidedUntil=now+4300;this.earliest=now;
    this.lastPhrase='';this.phraseAt=-Infinity;
  }
  disarm(){
    this.pinch.reset();this.swipe=null;this.origin='';this.candidate='';this.firstHand=null;
    this.candidateHand=null;this.queued=null;this.handGuide='';this.partialSince=null;
  }
  hasWand(now){
    return !!this.wandPoint&&now>=this.wandAt-20&&now-this.wandAt<675;
  }
  tick(now){
    if(now>this.guideUntil)this.handGuide='';
    if(this.queued){
      const q=this.queued;
      if(now>q.until||now-this.lastFrame>365||!this.canGesture()||this.selected()!==q.slot||
         this.mode()&&this.mode()!=='hand'||!this.allows(q.id)||
         !this.ready(q.id)&&!(this.recovery(q.id)<=275))this.disarm();
      else if(now>=q.at&&this.ready(q.id)){
        this.queued=null;this.accept(q.id,q.where,q.source,q.extra);
      }
    }
    if(now-this.pairAt>560){this.pair='';this.mudra=null}
    if(now-this.lastFrame>380){
      this.disarm();this.lastSign='none';
    }
    if(this.origin&&now-this.originAt>4100){this.origin='';this.firstHand=null;this.lastSign='none'}
    if(this.prefix&&now-this.prefixAt>13000){
      this.prefix=0;this.show('前咒已消散，重新吟唱即可蓄力');
    }
    if(this.waiting&&now>this.waiting.until){
      this.waiting=null;this.show('未检测到魔杖。握住木棍轻晃，等杖尖亮起再念咒。',3300);
    }
  }
  accept(id,where,source,extra={}){
    if(!this.ready(id)||!this.allows(id))return false;
    this.waiting=null;this.disarm();this.guidedUntil=-Infinity;
    this.prefix=0;this.handPointAt=-Infinity;
    return this.cast(id,where,source,extra)!==false;
  }
  completeSign(id,now,source,extra={}){
    if(!this.allows(id))return false;
    const where=this.pointAt(now);
    if(this.ready(id))return this.accept(id,where,source,extra);
    const left=this.recovery(id);
    if(left>255){
      // Keep checking the *currently visible* final sign. An early flash
      // of it cannot be replayed by the timer on its own.
      this.lastSign=this.origin;
      this.handGuide='已认出手势　·　保持到收势结束';this.guideUntil=now+155;
      return false;
    }
    if(left>=0&&this.canGesture()){
      this.disarm();
      this.queued={id,where,source,extra,at:now,until:now+335,slot:this.selected()};
      return true;
    }
    return false;
  }
  speech(text,now,camActive=true){
    if(!text||typeof text!=='string')return false;
    const cleaned=text.replace(/[.、；!?，。！？「」·\s]/g,'');
    const suffix=cleaned.startsWith('领域展开')?cleaned.slice(4):'';
    const native=spokenId(text);
    const phrase=native?byId[native].name:byName[suffix]?.domain?suffix:aliases[cleaned]||cleaned;
    if(now<this.earliest)return false;
    if(phrase===this.lastPhrase&&now-this.phraseAt<700)return false;
    const spell=byName[phrase];
    const mode=this.mode();
    if(spell?.school==='body')return mode==='body'&&this.body?.say(spell.id,now)||false;
    if(mode==='body')return false;
    if(mode==='wand'&&spell?.school!=='wand')return false;
    if(mode==='hand'&&spell?.school==='wand'){
      this.show('点「法杖魔法」，握住木棍后再念咒',2200);return false;
    }
    if(this.pinned&&!this.allows(spell?.id)&&!(prefixes.includes(phrase)&&this.pinned==='nova')){
      this.show('已锁定「'+byId[this.pinned].name+'」 · 按 K 恢复自由施法',1800);return false;
    }
    if(!this.ready(spell?.id)){this.show('上一招正在收势，稍后再念',1050);return false}
    this.waiting=null;
    this.lastPhrase=phrase;this.phraseAt=now;
    this.tick(now);
    if(phrase==='解开封印'){this.beep('seal');this.show('前往星环遗迹，念「解开封印」可唤醒天枭');return true}
    if(phrase===prefixes[0]){
      this.disarm();
      this.select('nova');this.prefix=1;this.prefixAt=now;this.beep('verse');
      this.show('星火已醒 · 继续念「听从我的召唤」',3600);return true;
    }
    if(phrase===prefixes[1]){
      if(this.prefix<1){this.show('先念「沉睡的星火」');return false}
      this.prefix=2;this.prefixAt=now;this.beep('ascend');
      this.show('三重焰阵就绪 · 念「爆裂魔法」',3700);return true;
    }
    const s=byName[phrase];
    if(!s)return false;
    if(s.sequence)return this.accept(s.id,this.pointAt(now),'curse');
    if(s.school==='seal'){
      // A spoken seal only selects a guide. Repeating the current name
      // during a swipe or a half-finished seal must not erase that input.
      // Keep the return guard even when the audio arrives a second late.
      if(mode==='hand'&&s.id===this.selected()&&!this.prefix&&
         (this.origin||this.queued||this.swipe||this.pager.motion.command)){
        this.chosenSeal=s.id;
        return true;
      }
      this.choose(now,s.id);
      this.select(s.id);
      const seq=s.seals.at(-1);
      this.show('已选中 '+s.name+' · '+seq.map(x=>signs[x]).join(' → '));
      return true;
    }
    if(s.mudra){
      this.disarm();this.waiting=null;
      if(!camActive){this.show('秘印术还需要摄像头。开启手势，'+signs[s.mudra]+'后念咒',3300);return false}
      if(this.mudra!==s){this.show('请先'+signs[s.mudra]+'，保持手型再念「'+s.name+'」',3400);return false}
      return this.accept(s.id,this.pointAt(now),'secret',{mudra:s.mudra});
    }
    if(s.school==='wand'){
      this.disarm();
      if(!camActive){this.show('魔杖术还需开启摄像头，识别手里的木棍',3100);return false}
      if(this.hasWand(now))return this.accept(s.id,this.wandPoint,'wand');
      this.waiting={until:now+900,id:s.id,since:now};
      this.show('听到「'+phrase+'」 · 等待杖尖锁定',1200);return false;
    }
    return this.accept(s.id,this.pointAt(now),'chant',{boost:s.id==='nova'?this.prefix:0});
  }
  hand(frame){
    const {time:now,hands=[],wand}=frame;
    let sign=frame.sign;
    if(this.mode()&&frame.mode&&this.mode()!==frame.mode)return;
    if(this.mode()==='body'){this.body?.feed(frame);return}
    if(now<this.earliest||now<this.lastFrame)return;
    this.tick(now);
    this.lastFrame=now;
    this.lastRaw=frame.rawSign??sign;
    if(this.navigate&&this.mode()==='hand'){
      const free=!this.pinned&&!this.queued&&!this.swipe&&!this.prefix&&!this.waiting&&!wand&&
        (!this.origin||this.origin==='palm')&&this.canNavigate();
      if(!free)this.pager.reset();
      else{
        const command=this.pager.feed(frame);
        if(command){
          const guard=this.pager.motion.command;
          this.clear('hands');
          this.navigate(command);
          // Selection clears old seals too, so apply the guard afterwards.
          this.pager.resume(now,command,guard);
          return;
        }
        if(this.pager.motion.overlap||now<this.pager.until-230&&hands.length===1&&hands[0].sign==='palm')return;
      }
    }
    if(this.queued)return;
    if(this.mode()==='wand'&&!wand){
      this.disarm();
      const held=hands.some(h=>h.canGrip&&h.id===this.wandOwner);
      const dropped=hands.some(h=>h.sign==='palm'&&(h.id===this.wandOwner||!held));
      // Speech arrives later than the camera. Keep the actual last hit only
      // while the same grip remains visible. An open grip cancels it now.
      if(dropped||now-this.wandAt>(held?550:340)){
        this.wandPoint=null;this.wandAt=-Infinity;this.wandOwner=null;
      }
      return;
    }
    const observed=frame.rawSign===sign?Math.min(frame.observedMs||0,340):0;
    if(hands.length>1)this.lastPairSeen=now;
    if(hands.length)this.lastSeen=now;
    else if(now-this.lastSeen>270){this.disarm();this.lastSign='none'}
    // A short grace period absorbs differing speech/camera latencies. A new
    // stable posture, a rod, or switching off the camera invalidates the old one.
    const key=!wand&&hands.length===2&&paired.has(sign)?sign:'';
    if(key){
      if(key!==this.pair||now-this.pairAt>310){
        this.pair=key;this.pairSince=now-Math.min(165,observed);this.mudra=null;
      }
      this.pairAt=now;
      if(!this.mudra&&now-this.pairSince>=210){
        this.mudra=paired.get(key);
        if(this.selected()===this.mudra.id)this.beep('verse');
      }
    }else if(wand||sign&&sign!=='none'){
      this.pair='';this.mudra=null;
    }
    if(wand){
      this.rodPoseUntil=now+305;
      if(!wand.predicted){
        this.wandAt=wand.observedAt??now;this.wandOwner=wand.handId;
        this.wandPoint={x:clamp(wand.x),y:clamp(wand.y)};
        if(this.waiting&&this.waiting.until>=now&&this.ready()&&now>=this.waiting.since-110)this.accept(this.waiting.id,this.wandPoint,'wand');
      }
      this.disarm();this.lastSign='wand';
      return;
    }
    let h=hands[0];
    const released=hands.length&&['point','palm','victory','palms','points','ok'].includes(sign)&&this.lastRaw===sign;
    if(released&&now-this.wandAt>80||!hands.length&&now-this.lastSeen>290){
      this.wandAt=-Infinity;this.wandPoint=null;this.rodPoseUntil=0;
    }
    if(now<this.rodPoseUntil||this.prefix||this.waiting||frame.seeking){
      this.disarm();return;
    }
    if(hands.length===1 && (sign==='point'||h?.point)){
      this.handPoint=point(h);this.handPointAt=now;
    }
    const selected=byId[this.selected()];
    const intended=this.handSpell(sign,hands,selected);
    const technique=intended?.sequence;
    const shelfCut=this.shelf?.cut;
    const alternate=intended!==selected;
    const ready=this.ready(technique?intended.id:undefined);
    const winding=!ready&&(!!technique||intended?.school==='seal'&&intended.id!=='cut')&&
      this.recovery(intended.id)<=this.windupWindow;
    if(!ready&&!winding||!technique&&!shelfCut&&(this.pinned||now<this.guidedUntil)&&intended?.school!=='seal'){
      this.disarm();return;
    }
    if(hands.length>1){
      this.pinch.reset();this.swipe=null;
    }else if(ready&&(shelfCut||!technique&&(this.pinned==='cut'||!this.pinned&&
       (now>=this.guidedUntil&&!this.guidedSeal||intended?.id==='cut')))){
      const event=this.pinch.feed(h,now);
      if(event?.type==='start'){
        this.swipe={from:event.from,to:event.to};this.beep('pinch');
      }
      if(event?.type==='move'&&this.swipe)this.swipe.to=event.to;
      if(event?.type==='cancel')this.swipe=null;
      if(event?.type==='release'&&this.swipe){
        const {from,to}=this.swipe;
        const plane=cutFromStroke(from,to,this.aspect());
        this.swipe=null;
        if(plane){
          this.lastSign=sign;this.candidate='';
          return this.accept('cut',{x:(from.x+to.x)*.5,y:(from.y+to.y)*.5},'seal',{plane,from,to});
        }
      }
    }
    const guided=(alternate||this.pinned||this.guidedSeal||now<this.guidedUntil||selected?.sequence)&&intended?.school==='seal';
    const pairMove=technique&&doubleSigns.has(technique[0]);
    const nextStep=technique?.[this.origin===technique[0]?1:0];
    // When a single-hand technique is selected, follow the hand that
    // started it. A second hand resting on the desk need not disappear.
    let individual=false;
    const solo=technique&&!pairMove?technique:guided&&intended.id!=='cut'?intended.seals.at(-1):null;
    if(solo&&hands.length>1){
      // A matched pair takes precedence over the single-hand adaptation.
      // Once a single hand starts the seal, follow its ID even if a resting
      // hand makes the combined detector report a different pair.
      const pair=guided&&intended.seals[0],owner=this.firstHand??this.candidateHand;
      // Don't split a two-hand ending into the opening of a one-hand
      // alternative (e.g. two pointing fingers before Chidori). Once a
      // single owner has started, a matching resting hand is still fine.
      // If the second fist joins a held first one, promote the opening
      // to a pair. It can now lead to either of the two-handed endings.
      const pairedStart=pairShape[sign]===this.origin&&this.shelf?.choices.some(q=>q.a===sign);
      const usingPair=pairedStart||pair&&this.firstHand==null&&(this.origin===pair[0]||pair.includes(sign));
      if(!usingPair){
        h=hands.find(v=>owner!=null&&v.id===owner&&solo.includes(v.sign))||
          hands.find(v=>v.sign===solo[0])||hands.find(v=>solo.includes(v.sign));
        if(h){individual=true;sign=h.sign}
      }
    }
    if(pairMove&&hands.length===2&&sign!==nextStep&&matchesPair(hands,nextStep)){
      individual=true;sign=nextStep;
    }
    if(!individual&&frame.rawSign!==undefined&&frame.rawSign!==sign){this.candidate='';return}
    if(!technique&&hands.length===1&&now-this.lastPairSeen<270&&
       !(guided&&this.firstHand!=null&&this.firstHand===h.id)){this.candidate='';return}
    if(pairMove&&hands.length&&(!doubleSigns.has(sign)||hands.length===1)){
      this.partialSince??=now;
      if(now-this.partialSince>=145){
        const needed=nextStep,goal=singleHint(needed);
        const edge=hands.find(v=>v.x<.105||v.x>.895||v.landmarks?.some(p=>p.x<.018||p.x>.982));
        const hint=edge?(edge.x<.5?'左侧':'右侧')+'的手往中间收一点':
          hands.length===1?(now-this.partialSince>460?'另一只手往中间收一点':'另一只手也要入镜'):
          hands.some(v=>v.sign===pairShape[needed])?'两手同高，别互相遮挡':'先摆好两只手';
        this.handGuide=hint+'　·　双手同时'+(goal==='剪刀手'?'比':'')+goal;
        this.guideUntil=now+440;
      }
      this.candidate='';return;
    }
    // Do not lose the "other hand" cue when the first fist can also
    // begin a different, single-hand recipe on this page.
    const pairedStart=selected?.sequence?.[0];
    if(alternate&&hands.length===1&&pairShape[pairedStart]&&h.sign===pairShape[pairedStart])
      this.partialSince??=now;
    else this.partialSince=null;
    if(!sign||sign==='none'||sign==='wand'||sign==='ok'){
      this.candidate='';
      if(!h&&now-this.originAt>350)this.lastSign='none';
      return;
    }
    const single=!doubleSigns.has(sign);
    if(!single&&hands.length!==2||single&&!h){this.candidate='';return}
    if(single&&hands.length>1&&!individual)h=hands.find(v=>v.sign===sign)||h;
    const trusted=!individual&&frame.rawSign===sign&&(frame.samples??0)>=3;
    // When repeating a paired technique the fingers can briefly look
    // fully extended on the way to a V sign. During recovery that flicker
    // must not become a new opening or queue a different spell. Requiring
    // a little more evidence here leaves ordinary alternate finishes fast.
    const changingPair=alternate&&!ready&&doubleSigns.has(this.origin)&&!single&&
      this.origin===selected?.sequence?.[0]&&sign!==selected.sequence[1]&&sign!==this.origin;
    // Curled fingers between repetitions can also look like the opening
    // of a spell that ends on the selected spell's first sign.
    const ambiguous=alternate&&!ready&&!this.origin&&this.shelf?.choices.some(p=>
      p.id===intended.id&&p.a===sign&&this.book.choices.some(q=>q.id===selected.id&&q.a===p.b));
    const dwell=technique&&nextStep===sign?100:this.origin?112:128;
    const confirmed=!ambiguous&&trusted&&observed>=dwell||pairMove&&sign===frame.verifiedPair&&
      sign===nextStep&&observed>=30&&frame.samples>=2&&matchesPair(hands,sign);
    if(this.candidate!==sign||single&&this.candidateHand!==h?.id||now-this.candidateAt>215){
      this.candidate=sign;this.since=now;this.candidateHand=h?.id;this.candidateCount=0;
      this.candidateAt=now;this.candidateCount++;
      if(!confirmed)return;
    }else if(now>this.candidateAt){this.candidateAt=now;this.candidateCount++}
    if(changingPair&&Math.max(observed,now-this.since)<235)return;
    if(!confirmed&&(now-this.since<(ambiguous?300:individual?130:155)||this.candidateCount<3))return;
    if(single&&this.firstHand!=null&&this.firstHand!==h?.id){
      this.origin='';this.firstHand=null;this.lastSign='none';
    }
    if(sign===this.lastSign){
      if(sign===this.origin){this.originAt=now;if(this.nextSeal(intended?.id))this.handGuide=''}
      // A different pose can pass briefly through the transition grace
      // period. If it stays, expire the old opening even though its sign
      // no longer changes. Otherwise a much later finish can fire it.
      else if(this.origin&&(technique||guided)&&now-this.originAt>(technique?580:420)){
        this.origin='';this.firstHand=null;this.handGuide='';
      }
      return;
    }
    this.handGuide='';this.lastSign=sign;
    if(technique){
      if(this.origin===technique[0]&&sign===technique[1]){
        return this.completeSign(intended.id,now,'curse',{gesture:true});
      }
      // Between two matching poses the fingers rarely change at the
      // same instant. A brief half-open pose should not erase step one.
      if(sign===technique[0]){
        this.origin=sign;this.originAt=now;this.firstHand=single?h?.id:null;
        this.beep('seal');
      }else if(!this.origin||now-this.originAt>580){
        this.origin='';this.firstHand=null;
        this.handGuide='第一步　·　'+signs[technique[0]];this.guideUntil=now+750;
      }
      return;
    }
    if(key&&intended?.mudra){this.origin='';return}
    const id=recipes.get(this.origin+'/'+sign);
    // If a player raises an open palm, then closes it to start the selected
    // spiral, don't let the exact reverse recipe steal the first pose.
    const reverse=intended?.seals.some(([a,b])=>a===sign&&b===this.origin);
    if(id&&!reverse&&(!guided||id===intended.id)){
      return this.completeSign(id,now,'seal');
    }else if(firsts.has(sign)&&(!guided||intended.seals.some(r=>r[0]===sign))){
      this.origin=sign;this.originAt=now;this.firstHand=single?h?.id:null;
      const inverse=intended?.seals.find(([a,b])=>b===sign&&recipes.has(b+'/'+a));
      if(inverse){
        // Keep this as a possible opening for unrelated free recipes (e.g.
        // palm → point), without showing charge for the reversed one.
        this.handGuide='先'+signs[inverse[0]]+'，再'+signs[sign];this.guideUntil=now+1000;
      }else this.beep('seal');
    }else if(guided){
      const next=intended.seals.find(([a,b])=>b===sign||a===this.origin);
      if(this.origin&&now-this.originAt<420)return;
      this.origin='';this.firstHand=null;
      if(next){
        this.handGuide='先'+signs[next[0]]+'，再'+signs[next[1]];this.guideUntil=now+1000;
      }
    }
  }
  nextSeal(preferred){
    if(!this.origin)return null;
    const s=byId[preferred],p=s?.seals.find(r=>r[0]===this.origin);
    const primary=this.finishes()[0];
    if(primary)return {id:primary.id,next:primary.b};
    if(s?.sequence)return s.sequence[0]===this.origin?{id:s.id,next:s.sequence[1]}:null;
    if(p)return {id:s.id,next:p[1]};
    if(s?.seals.some(([a,b])=>b===this.origin&&recipes.has(b+'/'+a)))return null;
    for(const [seq,id] of recipes)if(seq.startsWith(this.origin+'/'))return {id,next:seq.split('/')[1]};
    return null;
  }
}
