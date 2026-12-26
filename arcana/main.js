import * as T from 'three';
import {assetUrl} from './lib/assets.js';
import {createWorld} from './lib/world.js';
import {createRift,riftLocations} from './lib/rift.js';
import {loadModels,setModelDetail} from './lib/loader.js';
import {Display} from './lib/display.js';
import {prime} from './lib/warmup.js';
import {Hands} from './lib/hands.js';
import {Arena} from './lib/actors.js';
import {Theatre} from './lib/theatre.js';
import {Soundstage} from './lib/sound.js';
import {createVision} from './lib/vision.js';
import {HandPacing} from './lib/hand-pacing.js';
import {createVoice} from './lib/voice.js';
import {Ritual} from './lib/ritual.js';
import {BodyControl} from './lib/body-control.js';
import {Director} from './lib/body-camera.js';
import {advancedBody,bodyCharge} from './lib/body-index.js';
import {Navigator} from './lib/navigation.js';
import {Hud} from './lib/hud.js';
import {Panels} from './lib/panels.js';
import {bindInput} from './lib/input.js';
import {modes,schoolMode,barDefaults,deckKeys,loadBars,rememberBars,findPage,pageMode,pageLabel,offsetPage} from './lib/loadouts.js';
import {byId,spells,sealRecovery} from './lib/grimoire.js';
import {chainById} from './lib/resonance.js';
import {Invocation} from './lib/invocation.js';
import {Reel} from './lib/reel.js';
import {readSetting,saveSetting,v3,clamp,project,flatDist,damp} from './lib/utils.js';

const el=id=>document.getElementById(id);
const middle={x:.5,y:.5};
const moment=()=>new Promise(resolve=>requestAnimationFrame(resolve));
const boot=(message,k)=>{el('progress').textContent=message;el('progressTrack').firstChild.style.transform='scaleX('+k+')'};
const scripted=typeof window.__ARCANA_TEST__==='function';
const options=scripted?window.__ARCANA_TEST_OPTIONS__||{}:{};
const progress=(text,k)=>{boot(text,k);return moment()};
const basicSettings=mobile=>({
  volume:.86,music:.37,muted:false,punch:'cinema',quality:mobile?'low':'high',frameCap:'auto',perfHud:false,
  calm:matchMedia('(prefers-reduced-motion: reduce)').matches,day:'day',aimAssist:true,palmPaging:!mobile,sensitivity:1,
  bodyVoice:'assist',tempo:'1',language:mobile?'zh':'auto',cinema:'demo',rebuild:'auto',
  perspective:'first',shoulder:'right',chaseDistance:'4.85',
});
class Game{
  constructor(){
    this.t=0;this.active=null;this.frame=null;this.demo=null;this.clean=false;this.focused=false;
    this.touch=matchMedia('(pointer:coarse)').matches;
    if(window.__ARCANA_TOY__&&window.__ARCANA_MOBILE__)this.touch=true;
    this.mobile=this.touch||!!window.__ARCANA_MOBILE__;
    this.settings={...basicSettings(this.mobile),...readSetting('settings',{}),...options.settings};
    if(this.mobile&&!this.settings._mobileV2&&!(scripted&&options.settings)){
      if(this.settings.language==='auto')this.settings.language='zh';
      if(this.settings.palmPaging===true)this.settings.palmPaging=false;
      this.settings._mobileV2=true;
      saveSetting('settings',this.settings);
    }
    this.mandarinOnly=!!globalThis.__ARCANA_ASSETS__?.mandarinOnly;
    if(this.mandarinOnly)this.settings.language='zh';
    this.savedPerfHud=this.settings.perfHud;
    if(new URLSearchParams(location.search).get('perf')==='1')this.settings.perfHud=true;
    Object.assign(this,loadBars());
    this.mode='hand';this.deck=this.lastDeck.hand;
    this.mastered=new Set(readSetting('mastered',[]).filter(id=>byId[id]));
    this.recipes=new Set(readSetting('chains',[]).filter(id=>chainById[id]));
    this.record=Number(readSetting('best',0))||0;
    this.owlRecord=Number(readSetting('owlBest',0))||0;
    this.owlCleared=!!readSetting('owlClear',false);
    this.spell=byId[options.spell]||byId[this.savedSlots[this.deck]]||byId.spiral;
    this.mode=schoolMode(this.spell);
    if(options.spell)this.deck=this.lastDeck[this.mode]=this.deckFor(this.spell.id);
    this.transition=null;
    document.body.classList.toggle('touch',this.touch);
    this.scene=new T.Scene();this.camera=new T.PerspectiveCamera(54,innerWidth/innerHeight,.055,435);
    this.sound=new Soundstage({context:options.audio,mobile:this.mobile});this.sound.configure(this.settings);
    this.display=new Display(el('game'),this.settings.quality,{mobile:this.mobile});
    this.handPacing=new HandPacing();
    this.perf={sum:0,frames:0};this.charge=0;this.lastTime=this.lastRenderTime=0;
    this.setPerfHud();
    this.playing=true;this.tick=now=>this.loop(now);
  }
  async init(){
    await progress('装配机关与魔杖',.13);
    const models=await loadModels(k=>boot('装配机关与魔杖',.13+.27*k),{lite:this.mobile&&this.settings.quality==='low'});
    await progress('展开风行原野',.46);
    const profile={mobile:this.mobile,quality:this.settings.quality};
    this.world=createWorld(this.scene,profile);this.world.setTimeOfDay(this.settings.day);
    this.fx=new Theatre(this.scene,this.camera,this.world,profile);
    this.invocation=new Invocation(this.scene);
    this.hands=new Hands(models,profile);
    await progress('布置城门与训练场',.64);
    this.models=models;
    this.arena=new Arena(this.world.root,this.world,models,this.callbacks());
    this.realms={plains:{world:this.world,arena:this.arena,fog:this.scene.fog,background:this.scene.background}};
    await this.arena.ruins.prepare(k=>progress('铺设砖石与屋瓦',.64+.17*k));
    this.nav=new Navigator(this.world,this.arena,this.camera,this.sound);
    this.director=new Director(this);
    this.bodyCast=new BodyControl(this);
    this.ritual=new Ritual({mode:()=>this.mode,body:this.bodyCast,
      cast:(...args)=>this.cast(...args),select:id=>this.select(id,true),show:(...args)=>this.ui.toast(...args),focused:()=>this.focused,
      reset:()=>this.reset(),aspect:()=>this.camera.aspect,beep:id=>this.sound.cue(id),ready:id=>this.ready(id),
      recovery:id=>this.recoveryMs(id),selected:()=>this.spell.id,equipped:()=>this.bar,
      canNavigate:()=>this.settings.palmPaging&&!this.press&&!this.loadingRealm&&!this.transition&&
        !this.demo&&!this.panels.view&&!this.voice.training&&!document.hidden,
      navigate:({axis,step})=>{
        const arrow=axis==='page'?(step>0?'↑':'↓'):(step>0?'←':'→');
        if(axis==='page')this.swapBar(step);else this.stepSpell(step);
        this.ui.toast(arrow+'　'+pageLabel(this,this.deck)+'　·　'+(this.bar.indexOf(this.spell.id)+1)+' 格　'+this.spell.name,1250);
      },
      canGesture:()=>!this.loadingRealm&&this.vision.active&&!document.hidden&&!this.panels.view&&!this.demo&&!this.voice.training,
    });
    this.vision=createVision({
      mobile:this.mobile,
      canPage:()=>!this.focused&&this.ritual.canNavigate(),
      wantWand:()=>!!this.ritual.waiting,
      pairGoal:()=>!this.panels.view&&!this.demo&&!this.voice.training?this.ritual.pairGoal:'',
      needPointing:()=>!this.panels.view&&!this.demo&&!this.bodyCast.pending&&!this.bodyCast.buffer&&
        (this.bodyCast.intent?.id||this.spell.id)==='beamCannon'&&
        (this.bodyCast.motion.waitLower||this.bodyCast.status?.id==='beamCannon'),
      video:el('video'),overlay:el('skeleton'),onStatus:(type,msg)=>{
        if(type!=='active'){this.frame=null;this.handPacing.reset();this.ritual.clear('hands')}
        this.ui.status('camera',type,msg);
        const active=type==='active';
        if(this.mobile&&active!==this.display.tracking){
          this.display.tracking=active;
          requestAnimationFrame(()=>this.resize());
        }
      },
      onFrame:f=>{
        this.frame=f;
        if(this.panels.view||this.demo||this.voice.training||document.hidden){this.ui.frame(f);return}
        if(f.mode==='hand')this.handPacing.sample(f.time,performance.now());
        this.ritual.hand(f);this.ui.frame(f);
        if(this.onTracking)this.onTracking(f);
      }
    });
    this.voice=createVoice({
      mobile:this.mobile,assetUrl,mandarinOnly:this.mandarinOnly,
      onStatus:(type,msg)=>{if(type!=='listening')this.ritual.clear('voice');this.ui.status('mic',type,msg)},
      onLevel:v=>{this.ui.level=v},
      onAdapt:msg=>{this.ritual.clear();this.ui.adapt(msg);this.sound.calibration(this.voice.training)},
      onResult:(text,_confidence,match)=>{
        if(document.hidden||this.panels.view||this.demo)return;
        this.ui.hear(text,match?.lang);
        if(text==='解开封印'&&this.mode==='hand'&&!this.arena.combat&&this.nav.area.id==='gate'&&!this.focused&&this.ready()){
          this.onSpeech?.(text);this.startBoss();return;
        }
        this.ritual.speech(text,performance.now(),this.vision.active);
        this.onSpeech?.(text);
      },
    });
    this.voice.sync(this.spell.name);this.vision.setMode(this.mode);this.voice.configure?.(this.mode,this.settings.language);
    this.panels=new Panels(this);this.ui=new Hud(this);
    this.reel=new Reel(el('game'),this.sound,(...args)=>this.ui.toast(...args));
    this.clearInput=bindInput(this);
    this.bindLifecycle();
    await progress('点亮魔法阵',.84);
    this.resize();
    this.fx.warm(this.display);
    for(let i=0;i<14;i++)this.step(1/60,false);
    await prime(this,k=>progress('点亮法术与碎片',.84+k*.145));
    this.step(1/60,true);
    const link=location.hash.match(/^#(plains|rift)(?:\/([a-z]+))?$/);
    const dest=link?{realm:link[1],loc:link[2]}:window.__ARCANA_TOY__?null:readSetting('destination',null);
    if(dest?.realm==='rift'){
      await this.visit('rift',riftLocations.find(l=>l.id===dest.loc)?.id||'meridian',true);
    }else if(dest?.realm==='plains'&&this.world.locations.some(l=>l.id===dest.loc)){
      this.go(dest.loc,true);this.step(1/60,true);
    }
    if(link){
      // Consume a direct-entry link once, then respect the player's next trip.
      try{history.replaceState(null,'',location.href.split('#')[0])}catch{}
      saveSetting('destination',{realm:this.world.id,loc:this.nav.area.id});
    }
    await progress(this.world.name+'已就绪',1);
    await moment();
    el('load').classList.add('done');
    setTimeout(()=>{el('load').hidden=true},550);
    window.addEventListener('resize',()=>this.resize());
    document.addEventListener('fullscreenchange',()=>{this.resize();if(this.panels.view==='options')this.panels.options()});
    el('game').addEventListener('webglcontextlost',e=>{e.preventDefault();failure(new Error('图形设备已断开，请重新加载'))});
    el('game').addEventListener('webglcontextrestored',()=>location.reload());
    if(!window.__ARCANA_TOY__&&location.protocol.startsWith('http')&&location.hostname==='127.0.0.1'&&!window.__ARCANA_ART__)
      setInterval(()=>fetch('/alive',{cache:'no-store'}).catch(()=>{}),45000);
    if(scripted)window.__ARCANA_TEST__(this);
    if(!options.manual)requestAnimationFrame(this.tick);
  }
  bindLifecycle(){
    const stopCapture=()=>{
      for(const device of [this.vision,this.voice])if(device.active||device.opening)device.stop();
    };
    // Only return to a context already unlocked by the player. The page may
    // be cached and restored without another gesture or visibility event.
    let resumeAudio=false;
    const audio=async hidden=>{
      const {ctx,_offline,stopped}=this.sound;
      if(!ctx||_offline||stopped||ctx.state==='closed')return;
      try{
        if(hidden){
          if(ctx.state==='running'||ctx.state==='interrupted')resumeAudio=true;
          if(ctx.state!=='suspended')await ctx.suspend();
        }else if(resumeAudio){
          resumeAudio=false;
          await ctx.resume();
        }
      }catch{} // The input handlers can retry on the next gesture.
    };
    const background=()=>{
      this.clearInput();stopCapture();audio(true);
    };
    window.addEventListener('pagehide',e=>{
      background();this.reel.finish(true);if(!e.persisted)this.sound.stop();
    });
    window.addEventListener('pageshow',e=>{if(e.persisted&&!document.hidden)audio(false)});
    if(this.mobile)window.addEventListener('blur',()=>{if(document.hidden)background()});
    document.addEventListener('visibilitychange',()=>{
      this.lastTime=this.lastRenderTime=0;this.clearInput();this.ritual.clear('session');
      this.resetSample();
      if(document.hidden&&(this.mobile||window.__ARCANA_TOY__))stopCapture();
      else this.voice.discard();
      audio(document.hidden);
    });
  }
  callbacks(){
    const local=(s,p,k=1)=>{
      const dist=p.distanceTo(this.camera.position);
      if(dist>37)return;
      this.sound.cue(s,{pan:clamp((project(p,this.camera).x-.5)*1.5,-1,1),level:k*clamp(1.37-dist/27,.1,1)});
    };
    return {
      knock:(kind,speed,where)=>local(kind==='part'?'crate':kind,where,clamp(speed/9,.17,.84)),
      number:(a,n,s)=>this.ui.number(a,n,s),
      reaction:e=>{
        this.fx.react(e);this.sound.cue(e.id);
        this.ui.toast('连携　·　'+e.info.name,2190);
        if(e.source!=='demo'&&!this.recipes.has(e.id)){
          this.recipes.add(e.id);saveSetting('chains',[...this.recipes]);
        }
        this.onReaction?.(e);
      },
      wave:n=>{this.ui.toast('守卫试炼　·　第 '+n+' 波',2100);this.sound.cue('wave')},
      bossCue:id=>this.sound.cue(id),
      bossFlash:(point,a,b,k)=>this.fx.pop(point,a,b,k),
      bossMove:k=>this.onBossMove?.(k),
      finish:r=>{
        if(r.boss){
          if(r.score>this.owlRecord){this.owlRecord=r.score;saveSetting('owlBest',r.score)}
          if(r.victory){this.owlCleared=true;saveSetting('owlClear',true)}
          this.world.setTimeOfDay(this.settings.day);
        }else if(r.score>this.record){this.record=r.score;saveSetting('best',r.score)}
        this.cancelFx();this.nav.go(r.boss?'gate':'court');this.sound.cue(r.victory?'victory':'defeat');this.panels.result(r);this.needFrame=true;
      },
      chest:(c,count)=>{
        this.sound.cue('chest');this.fx.pop(c.where.clone().add(v3(0,.9,0)),'#fff0a6','#ff8f1b',1.11);
        this.ui.toast(count===7?'七枚星印已集齐　·　'+this.world.name+'寻宝完成':c.name+'　·　找到星印 '+count+' / 7',3500);
      },
      collapse:point=>point?local('collapse',point,1.32):this.sound.cue('collapse',{level:1.12}),
      domainPulse:(z,vent)=>{
        if(z.count>1&&(vent||z.s.id==='shrineRite')&&z.targets.length)this.sound.cue(vent?'collapse':'hit',{level:vent?.81:.55});
      },
      destroy:(a,p)=>{local('destroy',p);this.fx.pop(p,a.big?'#7affef':'#ffdb84',a.big?'#3381ff':'#ff7331',a.big?1.32:.72)},
      gate:()=>{
        if(this.arena.combat){this.ui.toast('试炼中无法传送');return}
        const places=this.world.locations;
        this.transition={remaining:.93,id:places[(places.indexOf(this.nav.area)+1)%places.length].id};
      },
      fire:p=>local('enemy',p),
      defend:p=>{this.sound.cue('defend');this.fx.pop(p,'#93faff','#4269ff',.53)},
      dodge:p=>{this.sound.cue('defend');this.fx.pop(p,'#fcffff','#8f9aff',.87);this.ui.toast('自在闪避',810)},
      blink:e=>{
        const delta=this.nav.blink(e.dir);
        this.ui.flash('#a7f7ff');
        if(delta<.3)this.ui.toast('前方有障碍，转向空地再试');
      },
      hurt:()=>{this.world.invalidateVisibility?.();this.display.damage=1;this.sound.cue('hurt')},
      rebuild:()=>this.sound.cue('rebuild',{level:.7}),
    };
  }
  applySettings(key){
    const s=this.settings;
    // Keep ?perf=1 local to the session until the switch is changed.
    if(key==='perfHud'){this.savedPerfHud=s.perfHud;this.setPerfHud()}
    saveSetting('settings',{...s,perfHud:this.savedPerfHud});this.sound.configure(s);this.ui.mute();
    if(['bodyVoice','tempo','language'].includes(key)){
      this.ritual.clear('session');this.voice.discard();this.voice.configure?.(this.mode,s.language);
    }
    if(['perspective','shoulder','chaseDistance'].includes(key)){
      this.director.switchView();this.ui.perspective();
    }
    if(key==='palmPaging'){this.ritual.pager.reset();this.ui.pagerHint()}
    if(key==='day')this.world.setTimeOfDay(s.day);
    if(key==='rebuild')this.world.manualRebuild=s.rebuild==='manual';
    if(key==='frameCap')this.lastRenderTime=this.perf.sum=this.perf.frames=0;
    if(key==='quality'){
      if(this.mobile){
        const lite=s.quality==='low';
        for(const root of Object.values(this.models))setModelDetail(root,lite);
        for(const {arena} of Object.values(this.realms))arena.setLite(lite);
        if(this.hands.wand)setModelDetail(this.hands.wand,lite);
      }
      this.world.quality=s.quality;this.fx.setQuality(s.quality);this.hands.setQuality(s.quality);
      this.display.factor=1;this.resize();
      this.scene.traverse(o=>{if(o.isDirectionalLight&&o.name==='谷地日光')o.castShadow=s.quality!=='low'});
    }
    this.needFrame=true;
  }
  switchView(next){
    const third=this.settings.perspective==='third';
    this.settings.perspective=next||(third?'first':'third');
    this.press=this.stroke=null;this.applySettings('perspective');
    this.ui.toast(this.settings.perspective==='third'?'第三人称　·　按 I 环视，按住中键拖动查看':'第一人称　·　按 O 切换视角',1950);
  }
  resize(){
    this.camera.aspect=innerWidth/innerHeight;this.camera.updateProjectionMatrix();
    this.display.resize(innerWidth,innerHeight,this.settings.quality);
    this.ui.resize();this.needFrame=true;
  }
  async fullscreen(){
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    }catch{this.ui.toast('当前浏览器未允许全屏，可按 F11')}
  }
  select(id,silent=false){
    if(!byId[id])return;
    if(!silent){
      const next=schoolMode(byId[id]);
      // A guided hand spell may be outside all nine current slots. Keep the
      // chosen hand page for free casting. The book and shelf pass an
      // explicit page when the player opts into a different loadout.
      if(next!==this.mode||next!=='hand'&&!this.bar.includes(id)){
        this.changeMode(next,id,next==='hand'?this.lastDeck.hand:undefined);
      }
      this.ritual.choose(performance.now(),id);this.voice.discard();
      if(next==='body')this.bodyCast.choose(id);
    }
    if(this.spell.id!==id&&!silent)this.sound.cue('select');
    this.spell=byId[id];this.ui.use(this.spell);
    if(!silent&&this.bar.includes(id)&&this.savedSlots[this.deck]!==id){
      this.savedSlots[this.deck]=id;rememberBars(this);
    }
    this.voice.sync(this.spell.name);
    if(id!=='nova')this.ritual.prefix=0;
    if(this.press&&this.press.spell!==id){
      this.press.clickable=false;
      if(this.press.swipe){this.press=null;this.stroke=null}
    }
  }
  get bar(){return this.decks[this.deck]}
  stepSpell(step){
    const i=this.bar.indexOf(this.spell.id),n=this.bar.length;
    this.select(this.bar[i<0?0:(i+step+n)%n]);
  }
  deckFor(id){return findPage(this,id)}
  storeDeck(index=this.deck,slot=0){
    this.panels.shelf.backup=null;
    const bar=this.decks[index];
    if(!bar.includes(this.savedSlots[index]))this.savedSlots[index]=bar[slot];
    if(this.deck===index&&!bar.includes(this.spell.id)){
      this.select(this.savedSlots[index],true);this.ritual.clear();this.voice.discard();
      if(this.mode==='body')this.bodyCast.choose(this.focused||advancedBody.includes(this.spell.id)?this.spell.id:'');
    }
    saveSetting(deckKeys[index],bar);rememberBars(this);
    this.ui.bar();
  }
  replaceBars(next){
    if(!rememberBars(next))return false;
    Object.assign(this,next);
    // Keep compatibility keys for people who also launch an older build.
    this.decks.forEach((bar,i)=>saveSetting(deckKeys[i],bar));
    this.deck=this.lastDeck[this.mode];
    this.clearInput();this.frame=null;this.ritual.clear('session');this.voice.discard();
    this.ui.bar();this.select(this.savedSlots[this.deck],true);
    if(this.mode==='body')this.bodyCast.choose(this.focused||advancedBody.includes(this.spell.id)?this.spell.id:'');
    this.needFrame=true;return true;
  }
  rememberSlot(){
    if(this.bar.includes(this.spell.id))this.savedSlots[this.deck]=this.spell.id;
  }
  changeMode(next,id='',targetPage){
    if(!modes.includes(next)||this.demo)return;
    this.rememberSlot();
    this.mode=next;this.deck=pageMode(targetPage)===next?targetPage:id?this.deckFor(id):this.lastDeck[next];
    this.lastDeck[next]=this.deck;rememberBars(this);
    this.frame=null;this.ritual.clear();this.voice.discard();this.clearInput?.();
    this.vision.setMode(next);this.voice.configure?.(next,this.settings.language);
    this.ui.bar();
    if(id)return;
    const target=this.savedSlots[this.deck];
    const safe=x=>byId[x]&&schoolMode(byId[x])===next;
    const chosen=this.bar.includes(target)&&safe(target)?target:this.bar.find(safe)||barDefaults[this.deck][0];
    this.select(chosen,true);
    if(next==='body'&&(advancedBody.includes(chosen)||this.focused))this.bodyCast.choose(chosen);
    this.sound.cue('select');
    const guide=next==='body'?'体感奥义　·　头肩和双腕入镜，按 U 查看六页招式':
      next==='wand'?'法杖魔法　·　握住木棍轻晃，杖尖亮起后念咒':'手势魔法　·　结印、吟唱和咒术';
    this.ui.toast(guide+(this.vision.active?'':'　·　按 C 开启摄像头'),3100);
  }
  usePage(page){
    const mode=pageMode(page);
    if(!mode||this.demo||this.panels.view)return;
    if(mode!==this.mode)this.changeMode(mode,'',page);
    else{
      this.rememberSlot();
      this.deck=this.lastDeck[mode]=page;
      const id=this.savedSlots[page];
      // Keep the same vision worker and microphone. Retire the outgoing
      // gesture and any buffered release before making the new row active.
      this.ritual.clear();this.frame=null;this.voice.discard();
      this.ui.bar();this.select(this.bar.includes(id)?id:this.bar[0]);
      if(mode==='body'&&!advancedBody.includes(this.spell.id)&&!this.focused)this.bodyCast.choose('');
      rememberBars(this);
    }
    const tip=mode==='body'?(advancedBody.includes(this.spell.id)?'先选招或喊出招名':'自由起手，按 K 锁定'):
      mode==='wand'?'举杖并念咒':'数字键选招，按 U 整理';
    this.ui.toast('快捷栏 '+pageLabel(this,page)+'　·　'+tip,1850);
  }
  swapBar(step=0){this.usePage(step?offsetPage(this.deck,step):this.deck^1)}
  toggleFocus(){
    this.voice.discard();
    this.focused=!this.focused;this.ritual.choose(performance.now());
    if(this.mode==='body')this.bodyCast.choose(this.focused||advancedBody.includes(this.spell.id)?this.spell.id:'');
    if(!this.focused)this.ritual.guidedUntil=-Infinity;
    this.ui.use(this.spell);
    this.ui.toast(this.focused?'已锁定「'+this.spell.name+'」　·　只响应这一招':'已切回自由施法，手印与咒语可自动选招',2300);
  }
  learnVoice(){
    if(this.voice.training){this.voice.learn(this.spell.name);return}
    if(this.arena.combat||!this.ready()){this.ui.toast('请在自由探索、收势后跟读');return}
    if(this.spell.school==='seal'){this.ui.toast('按 B 选一道需要念咒的法术，再按 Y 跟读。',3400);return}
    if(!this.voice.active){this.ui.toast('按 V 开启语音，再按 Y 跟读');return}
    this.ritual.clear();this.voice.learn(this.spell.name);
  }
  recoveryMs(id){
    if(this.loadingRealm||this.panels.view||this.demo||this.transition||this.voice.training||this.arena.boss?.state==='ending')return Infinity;
    const follow=this.active?.s.id==='domain'&&id!=='domain'&&byId[id]?.domain;
    return !this.active||follow?0:Math.max(0,1000*((this.active.recovery??this.active.s.cooldown)-this.active.age));
  }
  ready(id){return this.recoveryMs(id)===0}
  cast(id,where=middle,source='practice',extra={}){
    const s=byId[id];if(!s||this.panels.view)return false;
    if(source==='demo'){
      if(this.arena.combat||!this.demo)return false;
    }else{
      if(!this.ready(id))return false;
      if(s.school!=='seal'&&s.school!==source&&!(s.sequence&&source==='practice'))return false;
      if(source==='body'&&(this.mode!=='body'||!extra.motion||!this.vision.active))return false;
      if(s.mudra&&extra.mudra!==s.mudra)return false;
      if(s.school==='seal'&&!['seal','practice'].includes(source))return false;
      if(s.id==='gate'&&this.arena.combat){this.ui.toast('试炼中无法传送');return false}
    }
    const changed=id!==this.spell.id;
    this.select(id,true);
    const aim=this.director.aim();
    const hit=this.arena.choose(aim,where,s,{assist:source==='wand'&&this.settings.aimAssist,
      eye:aim===this.camera?null:this.camera.position});
    let origin={...this.hands.origin};
    // The tracked point determines the target. Light leaves the visible
    // model tip, even if aim assist redirects the shot to a nearby dummy.
    if(changed&&(source==='chant'||source==='secret'||source==='curse'))origin={x:.75,y:.53};
    const e={s,...hit,origin,muzzle:this.director.origin(),age:0,landed:false,source,boost:0,...extra};
    // In free gesture practice a long projectile can keep dissipating while
    // the player starts a new pair of seals. Trials retain their full recovery.
    if(!this.arena.combat&&source==='curse'&&extra.gesture)e.recovery=sealRecovery(s);
    this.arena.rites.prepare(e,this.active);
    this.director.cancel();this.director.plan(e);
    this.active=e;
    this.fx.launch(e);
    const proj=project(e.at,aim);
    this.sound.cast(s,{pan:clamp((proj.x-.5)*1.65,-1,1),boost:e.boost});
    if(['seal','wand','chant','secret','curse','body'].includes(source)){
      if(!this.mastered.has(id)){this.mastered.add(id);saveSetting('mastered',[...this.mastered])}
      this.ui.toast(s.name+(source==='body'&&extra.spoken?'　·　语音确认':e.enhanced?s.domain?'　·　领域延长':'　·　苍赫合流':e.boost?'　·　'+(e.boost+1)+' 重吟唱':''),1150);
    }
    this.onCast?.(e);return true;
  }
  cancelFx(){
    this.director.cancel();
    this.arena.rites.reset();
    this.sound.clearCast();
    this.voice.discard();
    this.active=null;this.fx.clear();this.invocation.reset();this.ui.clear();this.transition=null;this.ritual.clear('session');this.clearInput();this.charge=0;
  }
  go(id,noFlash=false){
    const l=this.nav.go(id);
    this.director.chase.reset();
    if(!l)return;
    if(!noFlash){this.ui.flash('#a4efff');this.sound.cue('portal');this.ui.toast('抵达　·　'+l.name,2000)}
    this.needFrame=true;
  }
  mountRealm(realm){
    const target=this.realms[realm];
    if(!target||target.world===this.world)return;
    this.arena.reset();
    this.scene.remove(this.world.root);
    this.world=target.world;this.arena=target.arena;
    this.world.quality=this.settings.quality;this.world.manualRebuild=this.settings.rebuild==='manual';
    this.scene.fog=target.fog;this.scene.background=target.background;
    this.scene.add(this.world.root);
    this.world.root.traverse(o=>{if(o.name==='谷地日光')o.castShadow=this.settings.quality!=='low'});
    this.fx.env=this.world;this.world.setTimeOfDay(this.settings.day);
    this.nav.setRealm(this.world,this.arena);this.director.chase.setRealm();
    this.world.root.updateMatrixWorld(true);
    this.frame=null;this.ritual.clear('session');this.voice.discard();
    this.ui.lastArea='';this.needFrame=true;
  }
  async visit(realm,id,booting=false){
    if(this.arena.combat||this.loadingRealm||!['plains','rift'].includes(realm))return false;
    this.cancelFx();this.loadingRealm=true;
    const source=this.world.id;
    const advance=async(text,k)=>{
      if(booting)return progress(text,.984+k*.015);
      el('trip').hidden=false;el('tripLabel').textContent=text;
      el('tripFill').style.transform='scaleX('+k+')';await moment();
    };
    try{
      if(!this.realms[realm]){
        const world=await createRift(this.scene,this.settings.quality,advance,{mobile:this.mobile});
        const arena=new Arena(world.root,world,this.models,this.callbacks());
        await arena.ruins.prepare(k=>advance('准备碎块与训练机关',.79+k*.13));
        this.realms[realm]={world,arena,fog:this.scene.fog,background:this.scene.background};
        await advance('校准地面与落点',.96);
      }
      this.mountRealm(realm);
      const loc=this.world.locations.find(l=>l.id===id)||this.world.locations[0];
      this.go(loc.id,booting);
      this.step(1/60,true);
      if(!booting&&!el('trip').hidden)await advance('抵达'+loc.name,1);
      saveSetting('destination',{realm,loc:loc.id});
      return true;
    }catch(err){
      console.error(err);this.mountRealm(source);
      const b=this.realms[source];this.scene.fog=b.fog;this.scene.background=b.background;
      this.world.setTimeOfDay(this.settings.day);
      this.ui.toast('传送未完成，已留在'+this.world.name+'。请重试。',4000);
      return false;
    }finally{
      this.lastTime=0;this.loadingRealm=false;el('trip').hidden=true;
      this.clearInput();this.frame=null;this.voice.discard();this.ritual.clear('session');
    }
  }
  travel(id){
    if(this.arena.combat)return;
    this.cancelFx();this.go(id);
    saveSetting('destination',{realm:this.world.id,loc:this.nav.area.id});
  }
  reset(area=this.world.spawn){
    if(this.arena.boss)this.world.setTimeOfDay(this.settings.day);
    this.demo=null;el('demo').hidden=true;this.cancelFx();this.arena.reset();this.go(area,true);this.ui.flash();
    this.sound.cue('rebuild');this.ui.toast(this.nav.area.name+'　·　场景已复原');this.needFrame=true;
  }
  startTrial(){
    this.stopDemo();this.cancelFx();this.mountRealm('plains');this.go('court',true);this.arena.startTrial();
    this.ui.flash('#ffc86c');
  }
  startBoss(){
    if(this.arena.combat)return;
    this.stopDemo();this.cancelFx();this.mountRealm('plains');this.go('gate',true);
    const n=this.nav;n.position.set(8,this.world.ground(8,-43.63),-43.63);
    n.smoothY=n.position.y;n.pitch=.147;n.updateCamera(this.t,0,{},true);
    this.world.setTimeOfDay('night');
    this.arena.startBoss();
    this.ui.clearNotice();this.ui.flash('#96dcff');
    this.needFrame=true;
  }
  demoSpell(id,loop=false,here=false){
    if(!byId[id]||this.arena.combat)return;
    this.cancelFx();
    const first=['spiral','eclipse','cut','nova','disarm','verdant','jian','dragon','kirin','equinox','rift','frost','guardian','thunderCage','meteor'];
    const queue=loop?[...first,...spells.map(x=>x.id).filter(x=>!first.includes(x))]:[id];
    const saved={area:this.nav.area.id,selected:this.spell.id,position:this.nav.position.clone(),heading:this.nav.heading,pitch:this.nav.pitch,
      form:this.arena.form?{...this.arena.form}:null,shield:this.arena.shield,flying:this.nav.flying};
    const lead=byId[id].school==='body'?Math.max(.8,bodyCharge(id)/1000+.29):.44;
    this.demo={loop,queue,index:0,delay:lead,lead,launched:false,saved,here};
    // Local previews are real impacts in the city. Manual restoration also
    // keeps previous damage when trying spells from the book.
    this.arena.reset(true,here||this.world.manualRebuild);
    if(!here)this.go(this.world.spawn,true);
    else if(!this.nav.safeAfterRebuild(saved.position))this.go(saved.area,true);
    else{
      this.nav.release();
      if(saved.flying&&saved.form){
        this.arena.form={...saved.form};
        this.nav.velocity.set(0,0,0);
      }
    }
    this.select(id,true);el('demo').hidden=false;
  }
  demoPair(id){
    const chain=chainById[id];if(!chain||this.arena.combat)return;
    this.demoSpell(chain.pair[0]);this.demo.chain=chain;this.demo.queue=chain.pair.slice();
  }
  runDemo(dt){
    const d=this.demo;if(!d)return;
    d.delay-=dt;if(d.delay>0)return;
    if(!d.launched){
      const id=d.queue[d.index];
      let uv=d.here?middle:{x:.5,y:.565};
      if(d.chain&&d.index===1){
        const target=this.arena.actors[1];
        if(!target.vanished)uv=project(target.root.position.clone().add(v3(0,1.3,0)),this.director.aimCamera);
      }
      this.cast(id,uv,'demo',id==='nova'?{boost:2}:id==='cut'?{plane:{dir:1,height:2.35,slope:.22}}:{});
      d.delay=this.spell.domain?this.spell.hit+Math.min(this.spell.domain,5.75):
        Math.max(3.17,this.spell.hit+(['nova','meteor','gravity','eclipse','time','cyclone','lift'].includes(id)?3.66:2.4));
      if(d.chain&&d.index===0)d.delay=this.spell.cooldown+.032;
      d.launched=true;
    }else if(d.index+1<d.queue.length){
      d.index++;d.delay=.48;d.launched=false;
      const next=byId[d.queue[d.index]];
      if(next.school==='body')d.lead=d.delay=Math.max(.8,bodyCharge(next.id)/1000+.29);
      if(!d.chain){this.cancelFx();this.arena.reset(true,this.world.manualRebuild);this.go(this.world.spawn,true)}
      else d.delay=.19;
      this.select(d.queue[d.index],true);
    }else this.stopDemo();
  }
  stopDemo(){
    if(!this.demo)return;
    const d=this.demo;
    // Free exploration can keep a transformation tried with L. Previewing
    // another spell never removes a form already earned by a movement.
    const keepForm=d.here&&!d.loop&&!d.chain&&this.arena.form?.id===this.spell.id;
    const form=keepForm?this.arena.form:d.saved.form,shield=keepForm?this.arena.shield:d.saved.shield;
    this.demo=null;el('demo').hidden=true;this.cancelFx();this.arena.reset(true,d.here||this.world.manualRebuild);this.go(d.saved.area,true);
    this.arena.form=form;this.arena.shield=shield;
    if(this.nav.safeAfterRebuild(d.saved.position)){
      this.nav.position.copy(d.saved.position);this.nav.smoothY=this.nav.position.y;
      this.nav.flying=!!(d.saved.flying&&this.nav.canFly);
      this.nav.grounded=!this.nav.flying&&this.nav.position.y<=this.nav.floorAt(this.nav.position.x,this.nav.position.z,this.nav.position.y)+.025;
      this.nav.heading=d.saved.heading;this.nav.pitch=d.saved.pitch;
      this.nav.updateCamera(this.t,0,{},true);
    }
    if(d.loop||d.chain||schoolMode(this.spell)!==this.mode)this.select(d.saved.selected,true);
  }
  cleanView(flag){
    if(flag&&!this.clean)this.clearInput();
    this.clean=flag;el('hud').hidden=flag;el('effects').hidden=flag;el('shade').hidden=flag;
  }
  step(dt,render=true,now=performance.now()){
    this.t+=dt;const t=this.t;
    const calm=this.settings.calm;
    this.ritual.tick(now);this.bodyCast.tick(now);this.runDemo(dt);
    if(this.transition&&(this.transition.remaining-=dt)<=0){
      const id=this.transition.id;this.transition=null;this.go(id);
    }
    const lostFlight=this.nav.flying&&!this.nav.canFly;
    if(lostFlight&&!this.demo)this.ui.toast('变身结束　·　自动降落',1500);
    if(this.nav.move(dt)==='shore'){
      this.director.chase.reset();
      this.ui.toast('落入裂谷　·　已回到岸边',1900);
      if(!calm)this.ui.flash('#93ebff');
    }
    this.nav.updateCamera(t,dt,this.fx.post,calm);
    const e=this.active;
    if(e){
      e.age+=dt;
      if(e.s.id==='thunderCage'&&!e.enclosed&&e.age>.57){
        e.enclosed=true;
        for(const target of e.locked){
          if(target.boss||target.vanished)continue;
          target.stun=Math.max(target.stun,e.s.hit-e.age+.2);
          target.status='禁锢';target.vel.multiplyScalar(.12);
        }
      }
      if(!e.landed&&e.age>=e.s.hit){
        e.landed=true;e.hits=this.arena.impact(e);
        if(e.hits)this.sound.cue('hit',{level:.72});
        if(e.s.id==='disarm'&&e.hits)this.sound.cue('disarm');
        this.onImpact?.(e);
      }
      if(e.age>Math.max(e.s.cooldown,e.s.hit+1.24))this.active=null;
    }
    this.arena.update(dt,this.camera.position,this.nav.position);
    const frame=!this.demo&&this.vision.active&&this.frame&&now-this.frame.time<440?this.frame:null;
    const rehearsing=this.demo&&!this.demo.launched&&this.spell.school==='body';
    const chargingClick=this.press?.clickable&&!this.press.look&&!this.press.swipe&&(this.spell.school==='seal'||this.spell.sequence);
    const target=rehearsing?clamp(1-this.demo.delay/this.demo.lead):this.bodyCast.status?.progress||(
      chargingClick?clamp((t-this.press.at)*1.85):this.ritual.nextSeal(this.spell.id) ? .64 : this.ritual.prefix ? .5 : 0);
    this.charge=damp(this.charge,target,9,dt);
    const casting=this.active,showCast=casting&&casting.age<casting.s.hit+.26;
    const held=showCast?casting.s:byId[this.bodyCast.status?.id]||this.spell;
    this.hands.update(t,dt,{s:held,aspect:this.camera.aspect,frame,draw:this.stroke||this.ritual.swipe,
      cast:casting&&casting.s===held&&(showCast||!this.bodyCast.status?.id&&!this.ritual.origin)?casting:null,
      tracking:this.vision.active&&!this.demo,
      charge:this.charge,bob:this.nav.bob*.19,calm,pre:this.ritual.prefix,hidden:!!this.hideHands,
      mudra:this.voice.active?this.ritual.hintMudra(now):null,level:this.ui.level||0,body:this.bodyCast.status,form:this.arena.form});
    const worldDT=this.arena.fullStop>0?0:dt;
    this.worldClock=(this.worldClock||0)+worldDT;
    if(this.director.last&&this.director.last!==this.active)this.director.last.age+=dt;
    const stage=this.director.update(dt);
    this.world.update(this.worldClock,worldDT,stage||this.camera);
    this.fx.update(t,dt,this.hands,this.arena,{calm,charge:this.charge});
    const energy=this.invocation.update(t,dt,this.ritual.prefix,this.camera,this.ritual.pointAt(now),this.arena,this.ui.level);
    if(energy>.01)this.fx.post.focus=Math.max(this.fx.post.focus,energy);
    else if(!this.fx.focus)this.fx.post.focus=0;
    this.sound.update(t,dt,{area:this.nav.area.id,night:this.settings.day==='night'||!!this.arena.boss,water:this.nav.water,moving:this.nav.moving,
      flight:this.nav.flying?this.nav.cruise:0,
      combat:this.arena.combat,listening:this.voice.active,owl:this.arena.boss?.phase||0});
    this.ui.update(t,dt,now);
    if(render)this.draw(dt);
  }
  draw(dt){
    const d=this.director,cinema=d.shot;
    let post=cinema?d.post:this.fx.post;
    if(d.following&&this.active){
      const pos=project(this.active.at,d.camera);
      if(pos.visible)post=Object.assign(d.post,this.fx.post,{x:pos.x,y:pos.y});
    }
    this.display.draw(this.scene,d.viewCamera,this.hideHands||d.visible?null:this.hands,post,dt,
      {calm:this.settings.calm,stopped:this.arena.paused,glow:true,bloomScale:cinema?.62:this.active?.s.school==='body'?.73:1});
    this.needFrame=false;
  }
  get frameRate(){
    const cap=this.settings.frameCap;
    return cap==='auto'?(this.mobile?30:0):Number(cap);
  }
  setPerfHud(){
    this.perfHud?.remove();
    this.perfHud=null;
    if(!this.settings.perfHud)return;
    const hud=this.perfHud=document.createElement('div');
    hud.id='perfHud';document.body.append(hud);
    this.resetSample();
  }
  resetSample(){
    if(this.perfHud)this.sample={since:0,frames:0,step:0,draw:0};
  }
  reportFrame(now,start,drawStart){
    const p=this.sample;
    if(!p.since){p.since=now;return}
    p.frames++;p.step+=drawStart-start;p.draw+=performance.now()-drawStart;
    const span=now-p.since;
    if(span<500)return;
    const {renderer,lastMode}=this.display,{calls,triangles}=renderer.info.render;
    const {width,height}=renderer.domElement;
    this.perfHud.textContent=`${(1000*p.frames/span).toFixed(1)} FPS  step ${(p.step/p.frames).toFixed(1)} ms  draw ${(p.draw/p.frames).toFixed(1)} ms\n`+
      `${calls} calls  ${triangles} tris  ${width}×${height}\n`+
      `${lastMode}  cam ${this.vision.active?`${this.vision.delegate} ${this.vision.fps}Hz`:'off'}  `+
      `mic ${this.voice.active?`${this.voice.lanes}L ${this.voice.language}`:'off'}`;
    p.since=now;p.frames=p.step=p.draw=0;
  }
  loop(now){
    if(!this.playing){this.lastTime=this.lastRenderTime=0;return}
    requestAnimationFrame(this.tick);
    if(document.hidden||this.loadingRealm||this.panels.view){
      this.lastTime=this.lastRenderTime=0;
      if(this.perfHud&&this.sample.since)this.resetSample();
      if(document.hidden||this.loadingRealm||!this.needFrame)return;
    }
    if(this.panels.view){this.draw(1/60);return}
    const fps=this.frameRate,interval=fps>0?1000/fps:0;
    if(interval){
      if(now-this.lastRenderTime>interval*2.5)this.lastRenderTime=0;
      if(this.lastRenderTime&&now-this.lastRenderTime<interval-2.2)return;
    }
    if(this.mode==='hand'&&this.vision.active&&!this.demo&&this.handPacing.skip(now,this.lastTime))return;
    const elapsed=this.lastTime?(now-this.lastTime)*.001:1/60;
    this.lastTime=now;
    this.lastRenderTime=interval&&this.lastRenderTime?Math.max(now-interval*.5,this.lastRenderTime+interval):now;
    const dt=clamp(elapsed,0,.087),start=this.perfHud?performance.now():0;
    this.step(dt,false,now);
    const drawStart=this.perfHud?performance.now():0;
    this.draw(dt);
    if(this.perfHud)this.reportFrame(now,start,drawStart);
    if(!scripted&&this.t>2&&elapsed<.16){
      const p=this.perf;p.sum+=elapsed;p.frames++;
      if(p.sum>3.2){
        const rate=p.frames/p.sum,old=this.display.factor;
        const down=fps===30?24:33,up=fps===30?29:fps===45?43:57;
        if(rate<down&&old>.65)this.display.factor=Math.max(.65,old-.13);
        else if(rate>=up&&old<1)this.display.factor=Math.min(1,old+.055);
        if(old!==this.display.factor)this.resize();
        p.sum=p.frames=0;
      }
    }
  }
}
function failure(e){
  console.error(e);el('load').hidden=false;el('load').classList.remove('done');
  el('progress').textContent=/webgl/i.test(e.message)?'请用启用硬件加速的新版 Chrome 或 Edge 运行':e.message||'未能载入原野';
  el('retry').hidden=false;el('retry').onclick=()=>location.reload();
}
try{const game=new Game();await game.init()}catch(err){failure(err)}
