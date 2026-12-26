import {spells,byId,schools,signs,iconStyle,practiceHint,formatSigns} from './grimoire.js';
import {icon,stamp} from './insignia.js';
import {pageNumber,pageLabel} from './loadouts.js';
import {posture} from './postures.js';
import {bodyFraming} from './body-motion.js';
import {pairShape} from './vision-signs.js';
import {bodyHint} from './body-index.js';
import {sayHint} from './incantations.js';
import {v3,project,clamp,damp,mix,PI,sin,cos,TAU} from './utils.js';
const el=id=>document.getElementById(id);
const txt=(o,t)=>{if(o.textContent!==t)o.textContent=t};
const show=(e,v)=>{if(e.hidden===!!v)e.hidden=!v};
const singleSigns=new Set(['fist','palm','victory','point','thumb','horns','ok']);
const signLead=key=>(singleSigns.has(key)?'单手':'')+signs[key];
const showSteps=(seq,done=false)=>(done?'✓ ':'')+signLead(seq[0])+'　→　'+signs[seq[1]];
const brief={palm:'掌',fist:'拳',victory:'剪刀手',point:'食指',thumb:'拇指',ok:'捏合',horns:'角印'};
function pairLabel(f,ritual){
  // Report the actual hand states on the mirrored preview during a
  // persistent mismatch. Do not replace the recipe or flash on transitions.
  if(ritual.partialSince==null||f.time-ritual.partialSince<145||!f.hands.length)return '';
  const [a,b]=f.hands;
  if(!Number.isFinite(a.x)||!pairShape[ritual.pairGoal])return '';
  const l=b?(a.x<b.x?a:b):a.x<.5?a:null;
  const r=b?(a.x<b.x?b:a):a.x>=.5?a:null;
  const shape=h=>h?brief[h.sign]||'?':'—';
  return '左 '+shape(l)+'　右 '+shape(r);
}
const direction=['北','东北','东','东南','南','西南','西','西北'];
const rgb=['#87fcfe','#fae896','#a9f8da'];
export class Hud {
  constructor(g){
    this.g=g;this.rt=g.ritual;this.bearing=el('bearings');this.ctx=el('effects').getContext('2d');
    this.dom={};this.labelPoint=v3();
    for(const id of [
      'district','warpName','realmShortcut','trialHud','north','chest','formBadge','flightTip','flightKeys',
      'motionGauge','signals','learnVoice','heard','castState','castNote','verse','flash','hp','health','place',
      'peek','owlHud','omen','owlBearing','float','owlPhase','owlClock','owlHealth','owlPlate','owlDetails',
      'nextPose','motionName','motionPct','motionNext','motionTrack'
    ])this.dom[id]=el(id);
    this.ctxScale=1;this.clearDraw=false;
    this.messageUntil=0;this.lastArea='';this.figures=[];this.signatures=new Map();
    this.notice=el('notice');this.prose=el('instruction');this.aim=el('aim');
    this.minimized=false;this.heardUntil=0;this.level=0;this.blink=0;this.lastHP=-1;this.cool=null;
    this.headings=[];this.lastSlot=-1;
    for(let i=-9;i<=9;i++){
      const tick=document.createElement('span');
      this.bearing.append(tick);this.headings.push(tick);
    }
    this.meter=[];
    for(let i=0;i<7;i++){let line=document.createElement('i');el('meter').append(line);this.meter.push(line)}
    this.bar();stamp();
    this.mute();this.perspective();this.use(g.spell);
    el('bar').addEventListener('pointerover',e=>{
      if(e.pointerType==='touch')return;
      const b=e.target.closest('button');if(!b)return;
      const s=byId[b.dataset.id],card=this.dom.peek;
      card.innerHTML=`<div><b>${s.name}</b><small>${s.category} · ${s.effect}</small></div><p>${s.about}</p><span>${practiceHint(s)}</span>`;
      if(g.vision.active&&(g.bodyCast.status?.id||g.ritual.origin||g.ritual.swipe))return;
      card.hidden=false;this.peekUntil=performance.now()+2500;
      const r=b.getBoundingClientRect();card.style.left=clamp(r.left+r.width*.5,142,innerWidth-142)+'px';
    });
    el('bar').addEventListener('pointerleave',()=>this.dom.peek.hidden=true);
    el('bar').addEventListener('pointerdown',()=>this.dom.peek.hidden=true);
  }
  resize(){
    const c=this.ctx.canvas;this.ctxScale=Math.min(devicePixelRatio||1,1.5);
    c.width=Math.round(innerWidth*this.ctxScale);c.height=Math.round(innerHeight*this.ctxScale);
    this.ctx.setTransform(this.ctxScale,0,0,this.ctxScale,0,0);
  }
  bar(){
    const g=this.g;el('bar').innerHTML=g.bar.map((x,i)=>{
      const s=byId[x];
      return `<button data-act="select" data-id="${x}" style="${iconStyle(s)}" aria-label="${i+1}　${s.name}" class="quick ${s.id===g.spell.id?'selected':''}"><i class="art"></i><div class="cool"><svg aria-hidden="true" viewBox="0 0 100 100"><circle cx="50" cy="50" r="25" pathLength="100" fill="none" stroke="#061125bb" stroke-width="50" stroke-dasharray="100 100"/></svg></div><kbd>${i+1}</kbd></button>`;
    }).join('');
    this.slots=[...el('bar').children];
    const label=g.names[g.deck^1],shelf=el('shelf');
    shelf.querySelector('b').firstChild.nodeValue=pageNumber(g.deck);
    txt(shelf.querySelector('span'),g.names[g.deck]);
    shelf.title='快捷栏 '+pageLabel(g,g.deck)+'　·　U 整理　·　[ ] 翻页';
    shelf.setAttribute('aria-label',shelf.title);
    txt(el('deck').querySelector('span'),label);
    el('deck').title='切换到 '+pageLabel(g,g.deck^1)+' · J';
    el('deck').setAttribute('aria-pressed',String(!!(g.deck%2)));this.dom.peek.hidden=true;
    for(const b of el('inputModes').children)b.setAttribute('aria-pressed',String(b.dataset.mode===g.mode));
    if(document.body.dataset.mode!==g.mode){
      this.verifiedPose=null;
      const cue={hand:'请举手',wand:'请举杖，露出杖尖',body:'请露出头肩'}[g.mode];
      txt(el('sign'),cue);txt(el('miniCam'),cue+'　▴');
      el('cameraBox').classList.remove('locked');
    }
    document.body.dataset.mode=g.mode;
    el('calibrate').hidden=g.mode!=='wand';
    this.dom.motionGauge.hidden=true;
  }
  pagerHint(){
    const {mode,settings,focused}=this.g;
    el('palmPaging').hidden=mode!=='hand'||!settings.palmPaging||focused;
  }
  use(s){
    this.pagerHint();
    txt(el('spellName'),s.name);
    const focus=el('artType');
    const byHand=this.g.mode==='hand'&&(s.sequence||s.school==='seal');
    txt(focus,this.g.focused?'已锁定 · K':byHand?'同栏自由':schools.find(c=>c.id===s.school).short);
    focus.setAttribute('aria-pressed',String(this.g.focused));
    focus.title=this.g.focused?'恢复自由施法 · K':
      byHand?'同一页可直接结印 · 按 K 只认当前法术':'按 K 锁定当前招式';
    el('spellLead').style.setProperty('--a',s.light);el('aim').style.setProperty('--a',s.light);
    this.slots.forEach(b=>{b.classList.toggle('selected',b.dataset.id===s.id);b.setAttribute('aria-pressed',String(b.dataset.id===s.id))});
  }
  perspective(){
    const button=el('perspective'),third=this.g.settings.perspective==='third';
    const name=third?'第三人称':'第一人称',other=third?'第一人称':'第三人称';
    button.setAttribute('aria-pressed',String(third));button.setAttribute('aria-label','切换到'+other);
    button.title='切换到'+other+' · O'+(third?'　按 I 环绕观察':'');
    button.querySelector('span').textContent=name;
    button.querySelector('i').innerHTML=icon(third?'hero':'eye');
  }
  mute(){el('speaker').innerHTML=icon(this.g.settings.muted?'mute':'sound')}
  clearNotice(){
    this.messageUntil=0;this.notice.classList.remove('up');this.notice.textContent='';
  }
  toast(msg,ms=2450){
    if(!msg||this.g.arena?.boss&&ms<4000)return;
    this.messageUntil=performance.now()+ms;
    this.notice.textContent=msg;this.notice.classList.add('up');
  }
  flash(color='#fff4b7'){this.blink=1;this.dom.flash.style.background='radial-gradient(ellipse at 50% 53%, '+color+', transparent 85%)'}
  status(key,type,message){
    const active=type==='active'||type==='listening',wait=type==='opening',o=el(key);
    o.classList.toggle('enabled',active);o.classList.toggle('pending',wait);
    o.setAttribute('aria-pressed',String(active));
    const title=key==='camera'?'摄像头':'麦克风';
    o.setAttribute('aria-label',(wait?'取消':active?'关闭':'开启')+title);
    if(key==='camera'){
      this.verifiedPose=null;
      this.minimized=false;el('feed').hidden=!active;el('miniCam').hidden=true;
      document.body.classList.toggle('hasCam',active);
    }else{
      el('speech').hidden=!active;document.body.classList.toggle('hasMic',active);
      if(!active){this.level=0;this.heardUntil=0}
    }
    this.toast(message||(type==='off'?title+'已关闭':''),type==='error'?4900:2380);
  }
  hideFeed(yes){
    if(!this.g.vision.active)return;
    this.minimized=yes;
    el('feed').hidden=yes;el('miniCam').hidden=!yes;
    document.body.classList.toggle('compactCam',yes);
  }
  sweepHint(t){
    const panel=el('palmPaging');
    if(panel.hidden||this.minimized)return;
    const {command:c,status:s}=this.g.ritual.pager.motion;
    const fresh=s&&t-s.t<248;
    const recent=c&&t-c.time<315;
    const direction=recent?(c.axis==='slot'?c.step>0?'left':'right':c.step>0?'up':'down'):'';
    const state=recent?'chosen':!fresh?'idle':!c?'ready':c.unlocked?'again':'return';
    const cue=recent?(c.axis==='slot'?'已换招':'已翻页'):
      state==='idle'?'单手张掌划动':state==='ready'?'张掌就绪 · 划动换招':
      state==='again'?'已停稳 · 可以反划':'同向可连划 · 停稳反划';
    if(panel.dataset.state!==state)panel.dataset.state=state;
    if(panel.dataset.direction!==direction)panel.dataset.direction=direction;
    const fill=state==='return'?Math.round(s.rest*20)*5:state==='idle'?0:100;
    if(fill!==this.sweepFill){
      panel.style.setProperty('--rest',fill+'%');this.sweepFill=fill;
    }
    txt(el('sweepCue'),cue);
  }
  frame(f){
    const {ritual:r,voice:v}=this.g;
    if(f.mode==='hand')this.sweepHint(f.time);
    const offer=v.active&&r.hintMudra(f.time)?.mudra===f.sign;
    const motion=this.g.bodyCast.status;
    const coach=f.mode!=='body'?'':!f.pose?'请露出头肩':this.g.bodyCast.pending?(this.g.bodyCast.pending.strict?'等待喊招':'动作完成'):
      motion?.tracked&&motion.id?(motion.buffered?'已接招':motion.progress>=1&&!motion.shared?motion.advice:'正在蓄力'):
      this.g.active&&!this.g.ready()?'收势中':motion?.advice&&this.g.bodyCast.motion.waitLower?motion.advice:
      motion?.id&&!motion.tracked?'手腕暂时出画':
      bodyFraming(f.pose,f.aspect||4/3,this.g.spell.id);
    if(f.verifiedPair&&r.origin===f.verifiedPair)this.verifiedPose={key:f.verifiedPair,until:f.time+310};
    const verified=this.verifiedPose;
    if(verified&&(verified.key!==r.origin||f.time>verified.until))this.verifiedPose=null;
    const partial=f.mode==='hand'?pairLabel(f,r):'';
    const label=f.mode==='body'?coach:this.verifiedPose?'✓ '+signs[this.verifiedPose.key]:partial?partial:
      f.wand?(f.wand.predicted?'短暂跟随':'杖尖已锁定'):f.calibrating?'校准中，请握稳':f.mode==='wand'&&r.hasWand(f.time)?'短暂跟随':f.seeking?'轻晃木棍确认':
      f.mode==='wand'?'请举杖，露出杖尖':offer?signs[f.sign]+' · 可念'+r.mudra.name:signs[f.sign]||'请举手';
    txt(el('sign'),label);txt(el('miniCam'),label+'　▴');
    el('cameraBox').classList.toggle('locked',!!f.wand);
    txt(el('calibrate').querySelector('span'),f.calibrating?'正在校准':f.calibrated?'重新校准':'校准木棍');
  }
  hear(text,lang){
    const label=({ja:'日语',en:'英语',custom:'跟读'})[lang];
    txt(this.dom.heard,(label?label+' · ':'')+'「'+text+'」');this.heardUntil=performance.now()+2600;
  }
  adapt({stage,label,take}){
    const box=el('listenHelp');
    const prompt={first:'跟读 1 / 2　·　正常念出',second:'跟读 2 / 2　·　再念一遍',different:'两次差异较大　·　请重读第 '+take+' 遍',retry:'没听清　·　请重读第 '+take+' 遍'}[stage];
    box.hidden=!prompt;
    if(prompt){txt(box.querySelector('span'),prompt);txt(box.querySelector('strong'),'「'+label+'」')}
    else if(stage==='saved')this.toast('已适配「'+label+'」 · '+(this.g.mode==='body'?'换招后也能喊':'本次开麦有效'),2900);
    else if(stage==='timeout')this.toast('跟读超时。按 Y 可以重试。');
  }
  number(actor,dmg,s){
    if(!dmg)return;
    const recent=this.figures.find(f=>f.actor===actor&&f.time<.175);
    if(recent){
      recent.amount+=dmg;recent.n.textContent=recent.amount>=999?'终结':String(recent.amount);
      recent.n.classList.toggle('large',recent.amount>=100);
      return;
    }
    const n=document.createElement('b');n.className='number'+(dmg>=100?' large':'');
    n.style.color=s.light;n.textContent=dmg===999?'终结':String(dmg);
    this.dom.float.append(n);
    const p=actor.root.position.clone();p.y+=actor.height*.77;
    this.figures.push({n,p,time:0,actor,amount:dmg,dx:Math.random()*2-1});
  }
  clear(){
    for(const f of this.figures)f.n.remove();this.figures=[];
    for(const n of this.signatures.values())n.remove();this.signatures.clear();
  }
  float(dt){
    const {arena,director}=this.g;
    const camera=director?.visible?director.camera:this.g.camera;
    const occupied=[];
    for(let i=this.figures.length-1;i>=0;i--){
      const f=this.figures[i],n=f.n;f.time+=dt;
      if(f.time>=1.12){n.remove();this.figures.splice(i,1);continue}
      const q=f.time/1.12,p=project(f.p,camera);
      if(!p.visible){n.hidden=true;continue}
      n.hidden=false;n.style.opacity=clamp((1-q)*3.7);
      let x=innerWidth*p.x-12+f.dx*49*q,y=innerHeight*p.y-7-58*Math.pow(q,.63);
      const width=innerWidth<720?35:52,height=innerWidth<720?21:27;
      for(let j=0;j<5&&occupied.some(([a,b])=>Math.abs(a-x)<width&&Math.abs(b-y)<height);j++){
        x+=width*.33*(f.actor.index%2?1:-1);y-=height*.97;
      }
      occupied.push([x,y]);
      n.style.transform=`translate3d(${x}px,${y}px,0) scale(${1+.38*Math.exp(-q*6)})`;
    }
    if(!arena.combat&&!this.signatures.size&&!arena.actors.some(a=>a.inTrial||a.glint>0||a.status))return;
    for(const a of arena.actors){
      if(a.boss)continue;
      let node=this.signatures.get(a);
      if(!a.root.visible||a.vanished||(!a.inTrial&&a.glint<=0&&!a.status)){
        if(node){node.remove();this.signatures.delete(a)}
        continue;
      }
      const point=this.labelPoint.copy(a.root.position);
      point.y+=a.height+.27;
      const p=project(point,camera,point);
      if(!node){
        node=document.createElement('div');node.className='enemy';node.innerHTML='<span></span><div><i></i></div>';
        this.dom.float.append(node);this.signatures.set(a,node);
      }
      show(node,p.visible);if(!p.visible)continue;
      txt(node.firstChild,a.status||a.name);node.lastChild.firstChild.style.transform='scaleX('+clamp(a.hp/a.maxHP)+')';
      node.style.transform='translate3d('+p.x*innerWidth+'px,'+p.y*innerHeight+'px,0) translate(-50%,-100%)';
    }
  }
  compass(heading){
    const base=Math.round(heading/7.5),delta=base-heading/7.5;
    for(let j=0;j<this.headings.length;j++){
      const i=j-9,x=i+base,node=this.headings[j];
      const major=x%6===0;
      if(node._mark!==x){
        node._mark=x;txt(node,major?direction[((x/6)%8+8)%8]:'');node.className=major?'major':x%3===0?'medium':'';
      }
    }
    this.bearing.style.transform='translateX('+delta*18+'px)';
  }
  updateBoss(f){
    const arena=this.g.arena;
    const hud=this.dom.owlHud,omen=this.dom.omen;
    show(hud,!!f);show(omen,false);show(this.dom.owlBearing,false);
    if(!f)return;
    if(hud.dataset.phase!==String(f.phase)){
      hud.dataset.phase=f.phase;
      txt(this.dom.owlPhase,f.phase===1?'壹　·　初升':'贰　·　日蚀');
    }
    const left=Math.max(0,Math.ceil(120-arena.trialTime));
    txt(this.dom.owlClock,Math.floor(left/60)+':'+String(left%60).padStart(2,'0'));
    const hp=clamp(f.actor.hp/f.actor.maxHP),armor=clamp(f.plate/f.maxPlate);
    this.dom.owlHealth.style.transform='scaleX('+hp+')';
    this.dom.owlPlate.style.transform='scaleX('+armor+')';
    txt(this.dom.owlDetails,(f.plate>0?'护甲 '+f.plate:f.down?'星核暴露':'护甲已破')+'　 ·　 '+f.actor.hp+' / '+f.actor.maxHP);
  }
  tracer(draw,t,dt){
    const c=this.ctx;
    if(!draw&&!this.clearDraw)return;
    c.clearRect(0,0,innerWidth,innerHeight);
    this.clearDraw=!!draw;
    if(!draw)return;
    const a=draw.from,b=draw.to,x0=a.x*innerWidth,y0=a.y*innerHeight,x1=b.x*innerWidth,y1=b.y*innerHeight;
    c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
    c.shadowBlur=15;c.shadowColor='#ff9400';
    for(const [w,color] of [[11,'#ff882c47'],[4,'#ffb515dc'],[1.6,'#fffad8']]){
      c.beginPath();c.lineWidth=w;c.strokeStyle=color;c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();
    }
    c.shadowBlur=4;c.fillStyle='#fff8bb';
    for(let i=0;i<33;i++){
      const k=(i*.79+t*.35)%1;
      c.globalAlpha=sin(k*PI)*.9;c.beginPath();c.arc(mix(x0,x1,k)+sin(i*.7+t*5)*4,mix(y0,y1,k)+cos(i*4.3+t*4.7)*11,1.4+.7*cos(i*8),0,TAU);c.fill();
    }
    c.restore();
  }
  update(t,dt,now){
    const g=this.g,{arena:a,nav,vision,voice,spell:s,ritual:r,active}=g;
    if(this.blink>0){this.blink=clamp(this.blink-1.92*dt);this.dom.flash.style.opacity=this.blink*(g.settings.calm?.26:.81)}
    if(g.clean)return;
    if(this.messageUntil&&now>this.messageUntil)this.clearNotice();
    const loc=nav.area;
    if(loc.id!==this.lastArea){this.lastArea=loc.id;txt(this.dom.place,loc.name)}
    txt(this.dom.district,a.boss?'风行原野　 /　 星环决战':a.combat?'风行原野　 /　 守卫试炼':g.world.name+'　 /　 自由探索');
    const other=g.world.rift?'风行原野':'裂谷熔城';
    txt(this.dom.warpName,other);show(this.dom.realmShortcut,!a.combat&&!g.demo);
    if(!g.touch)this.compass(nav.headingDegrees);
    show(this.dom.trialHud,a.combat&&!a.boss);show(this.dom.north,!a.combat);
    this.updateBoss(a.boss);
    if(a.combat&&!a.boss){
      const secs=Math.max(0,Math.ceil(120-a.trialTime));
      const label='第 '+a.wave+' / 3 波　　'+Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0')+'　　'+a.score+' 分';
      txt(this.dom.trialHud,label);
    }
    if(this.lastHP!==a.health){
      this.lastHP=a.health;txt(this.dom.hp,String(a.health));
      this.dom.health.style.transform='scaleX('+a.health/100+')';this.dom.health.classList.toggle('low',a.health<=30);
    }
    const near=a.nearbyChest;
    const gate=loc.id==='gate'&&!near;
    show(this.dom.chest,(!!near||gate)&&!g.demo&&!a.combat);
    if(near||gate)txt(this.dom.chest,near?'E　开启'+near.name:'E　挑战曜蚀天枭');
    const zone=a.rites.zone;
    const form=a.form,badge=this.dom.formBadge;
    show(badge,!!form&&!g.demo);
    if(form){
      const data=byId[form.id];
      if(badge.dataset.id!==form.id){
        badge.dataset.id=form.id;badge.querySelector('i').style.cssText=iconStyle(data);
        txt(badge.querySelector('strong'),data.name);
        badge.style.setProperty('--a',data.light);
      }
      txt(badge.querySelector('small'),'伤害 +'+Math.round((form.damage-1)*100)+'%　'+Math.ceil(form.life)+' 秒');
      badge.querySelector('b').style.transform='scaleX('+clamp(form.life/form.duration)+')';
      const nav=g.nav,p=nav.position,fly=nav.flying&&nav.canFly;
      show(this.dom.flightTip,nav.canFly);
      show(this.dom.flightKeys,fly);
      if(nav.canFly){
        const height=Math.max(0,Math.round(p.y-nav.floorAt(p.x,p.z,p.y)));
        const state=p.y>=nav.flightCeiling-.05?'已达限高':nav.velocity.y>1?'上升':nav.velocity.y< -1?'下降':nav.cruise>.1?'飞行':'悬停';
        const button=g.touch?'跳跃':'空格';
        txt(this.dom.flightTip,fly?state+'　·　离地 '+height+' 米':'双击'+button+'起飞');
        txt(this.dom.flightKeys,g.touch?'按住跳跃上升　双击跳跃落地':'空格升　Shift 降　双击空格落地');
      }
    }
    const motion=g.bodyCast.status,ms=byId[motion?.id],gauge=this.dom.motionGauge;
    if(!this.dom.peek.hidden&&(now>this.peekUntil||ms||r.origin||r.swipe))this.dom.peek.hidden=true;
    const guiding=ms&&g.mode==='body'&&!g.demo&&!g.clean&&vision.active;
    show(gauge,!!guiding);
    if(guiding){
      const key=ms.id+':'+(motion.shared?'shared':motion.step)+':'+!!motion.announced;
      if(gauge.dataset.key!==key){
        gauge.dataset.key=key;gauge.style.setProperty('--a',ms.light);
        this.dom.nextPose.innerHTML=posture(ms.id,motion.shared?1:motion.step);txt(this.dom.motionName,motion.shared?'变身 / 圣剑':(motion.announced?'已听到 · ':'')+ms.name);
      }
      // For the shared high pose, keep one stable gauge as the sword
      // charges. Display the earlier transformation cue as a separate line.
      const rate=motion.shared?Math.min(1,(motion.held||0)/(motion.swordTime||2200)):motion.progress;
      const duration=motion.shared?motion.swordTime:motion.full;
      const finished=rate>=1&&!motion.waiting&&!motion.buffered;
      gauge.classList.toggle('primed',finished);
      txt(this.dom.motionPct,motion.waiting||motion.buffered?'已完成':finished?'已蓄满':duration>=1100?'还需 '+(Math.ceil((duration-(motion.held||0))/100)/10).toFixed(1)+' 秒':Math.floor(100*rate)+'%');
      txt(this.dom.motionNext,!motion.tracked?'让手腕回到画面内':motion.shared&&motion.step===2?'下拉变身，继续高举蓄剑':motion.advice);
      this.dom.motionTrack.firstElementChild.style.transform='scaleX('+rate+')';
    }
    const flags=[[zone?.s.name,zone?.life],['苍赫合流',a.rites.fusion],['护盾',a.shield],['时停',a.stopped],['照明',a.lamp]].filter(([k,v])=>v>.03).map(([k,v])=>k+' '+Math.ceil(v)+'s').join('　·　');
    txt(this.dom.signals,flags);
    if(voice.active){
      const training=voice.training,custom=voice.hasCustom(s.name);
      txt(this.dom.learnVoice,training?'取消':custom?'重录':'跟读');
      if(now>this.heardUntil||training)txt(this.dom.heard,training?'正在跟读':custom?'已适配':'正在聆听');
      for(let i=0;i<this.meter.length;i++){
        this.meter[i].style.transform='scaleY('+(.18+Math.min(1,this.level*1.64)*(.45+.43*Math.abs(cos(t*14.5-i*.63))))+')';
      }
    }
    const isTouch=g.touch;
    const aim=vision.active&&g.frame?.wand&&now-g.frame.time<255?g.frame.wand:r.handPoint&&now-r.handPointAt<850?r.handPoint:null;
    if(aim){this.aim.style.left=aim.x*100+'%';this.aim.style.top=aim.y*100+'%'}
    else if(this.aim.style.left){this.aim.style.left='';this.aim.style.top=''}
    this.aim.classList.toggle('tracking',!!aim);
    this.aim.style.visibility=g.director?.shot||g.director?.chase.inspecting?'hidden':'';
    const draw=g.stroke||r.swipe;
    this.tracer(draw,t,dt);
    this.aim.hidden=!!draw||!!g.demo;
    const duration=active?.recovery??active?.s.cooldown;
    const cd=active?clamp(1-active.age/duration):0;
    const target=this.slots.find(o=>o.dataset.id===active?.s.id);
    if(this.cool&&(!cd||target!==this.cool)){this.cool.classList.remove('recovering');this.cool=null}
    if(cd&&target){
      this.cool=target;target.classList.add('recovering');target.querySelector('.cool circle').style.strokeDashoffset=((1-cd)*100).toFixed(1);
    }
    let message='',note='';
    const first=r.nextSeal(s.id);
    const v=this.dom.verse;
    show(v,!!r.prefix);
    if(r.prefix&&v.dataset.stage!==String(r.prefix)){
      v.dataset.stage=r.prefix;
      v.querySelectorAll('span').forEach((o,j)=>{
        o.className=j<r.prefix?'complete':j===r.prefix?'next':'';
      });
    }
    if(draw)message='水平划过目标后松开';
    else if(g.demo)message=g.demo.chain?g.demo.chain.name+'　·　第 '+(g.demo.index+1)+' 步':g.demo.loop?'连续演示 · '+(g.demo.index+1)+' / '+g.demo.queue.length:'法术演示　·　'+s.effect;
    else if(s.school==='body'){
      message=bodyHint((ms||s).id,g.settings.tempo);
      if(!vision.active)note='按 C 开启体感　·　按 L 看演示';
      else if(g.settings.bodyVoice==='strict'&&!voice.active)note='按 V 开启喊招联动';
      else if(g.bodyCast.pending)note=g.bodyCast.pending.strict?(g.focused?'念「'+sayHint(ms||s)+'」':'动作完成　·　念出对应招名'):
        '未听到招名时释放「'+(ms||s).name+'」';
      else if(motion?.buffered)note='已接招，收势结束时释放';
      else if(g.bodyCast.motion.waitLower&&motion?.advice)note=motion.advice;
      else if(!ms&&g.bodyCast.tip)note=g.bodyCast.tip.message;
    }
    else if(r.waiting)message='已听到「'+byId[r.waiting.id].name+'」 · 等待杖尖';
    else if(r.prefix)message=r.prefix===1?'下一句　「听从我的召唤」':'最后一句　「爆裂魔法」';
    else if(s.school!=='wand'&&!g.focused&&vision.active&&now-r.wandAt<335)message=voice.active?'已持杖　·　可念「除你武器」等杖咒':'按 V 开启语音，持杖念咒';
    else if(first&&vision.active&&r.shelf&&r.finishes().length){
      const options=r.finishes();
      const main=options[0];
      const route=p=>signs[p.b]+' · '+byId[p.id].name;
      message=showSteps([r.origin,main.b],true)+(main.id===s.id?'':'　·　'+byId[main.id].name);
      if(options.length>1)note='或 '+options.slice(1).map(route).join('　/　');
      else if(main.id!==s.id)note='同栏手势 · 完成即施放';
      else if(s.sequence&&voice.active)note='或念「'+sayHint(s)+'」';
      if(main.id!==s.id&&s.sequence&&r.partialSince!=null&&now-r.partialSince>140)
        note='另一只手也入镜，可接「'+s.name+'」';
      if(r.handGuide&&r.handGuide.startsWith('已认出'))note=r.handGuide;
    }
    else if(s.mudra)message=voice.active&&vision.active?
      (!g.ready()?'施法恢复中　·　'+Math.max(0,(duration||0)-(active?.age||0)).toFixed(1)+' 秒':
      r.mudra===s?'秘印就绪　·　念「'+s.name+'」':practiceHint(s)):'开启手势和语音　·　'+signs[s.mudra];
    else if(s.sequence){
      message=showSteps(s.sequence,!!first);
      note=voice.active?'或念「'+sayHint(s)+'」':!vision.active?'按 C 识别手势　·　按 V 念咒':'也可按 V 念「'+s.name+'」';
      if(s.id==='domain'&&zone?.s===s)note='接「无量空处」等领域名，延长 3 秒';
      else if(a.rites.fusion>0&&s.id!=='purple')note='苍赫合流　·　可接「虚式茈」';
      if(vision.active&&r.handGuide)note=r.handGuide;
    }
    else if(first)message=showSteps([r.origin,first.next],true)+(first.id===s.id?'':'　·　'+byId[first.id].name);
    else if(s.school==='seal')message=s.id==='cut'?vision.active?'捏住 → 横划 → 松开':isTouch?'按住目标横划，松开切割':'右键横划切割　·　左键拖动转向':
      vision.active?showSteps(s.seals.at(-1))+'　或　'+formatSigns(s.seals[0]):(isTouch?'点按目标施法':'单击施法')+'　·　'+showSteps(s.seals.at(-1));
    else if(s.school==='chant')message=(voice.active?'':'开启语音　·　')+'念「'+sayHint(s)+'」';
    else message=(vision.active&&voice.active?(now-r.wandAt<335?'杖尖已锁定':'握杖轻晃'):'开启摄像头和语音')+'　·　'+sayHint(s);
    const recovering=!g.demo&&vision.active&&active&&cd&&['body','curse','seal'].includes(s.school)&&!g.ready(s.id);
    const state=this.dom.castState,queued=r.queued||motion?.buffered;
    const canStart=recovering&&g.recoveryMs(s.id)<=(s.school==='body'?g.bodyCast.windupWindow:r.windupWindow||720);
    show(state,!!recovering);
    if(recovering){
      state.classList.toggle('next',!!canStart);
      txt(state,(queued?'已接招':canStart?'可起手':'收势')+' '+(Math.ceil((duration-active.age)*10)/10).toFixed(1)+' 秒');
    }
    if(!g.demo&&s.school==='seal'&&vision.active){
      if(r.handGuide&&(!first||!r.finishes().length))note=r.handGuide;
      else if(r.guidedSeal&&!g.focused&&!first&&!queued&&!recovering)note='同栏可直接结印　·　按 K 锁定当前招式';
    }
    if(r.queued)note='已接招　·　收势结束时释放「'+byId[r.queued.id].name+'」';
    const line=this.dom.castNote;
    show(line,!!note);txt(line,note);
    this.prose.classList.toggle('taken',!!first&&!g.demo);
    txt(this.prose,message);
    this.float(dt);
  }
}
