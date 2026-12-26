import {Event,gain,studio,random} from './sound-palette.js';
import {scoreSpell} from './sound-spells.js';
import {feedback,biome,musicBeat,eclipseBeat} from './sound-world.js';

const bound=(v,a=0,b=1)=>Math.min(b,Math.max(a,Number.isFinite(v)?v:a));
const gaps={step:.265,hit:.062,stone:.103,crate:.11,sword:.104,enemy:.13,
  defend:.078,hurt:.119,destroy:.142,collapse:.75,seal:.14,pinch:.165,select:.065,
  ready:.28,rebuild:.4,victory:.82,defeat:.82,portal:.61,chest:.41,wave:.56};
const place={
  court:[.010,.001,497],ridge:[.023,.001,546],mill:[.014,.001,353],
  shrine:[.013,.001,613],gate:[.015,.006,270],grove:[.013,.002,791],falls:[.015,.032,629]
};
const clampPan=v=>bound(v,-1,1);
const target=(param,value,t,fade=.026)=>param.setTargetAtTime(value,t,fade);

export class Soundstage {
  constructor({context,mobile=false}={}){
    this.mobile=mobile;
    this.ctx=context||null;
    this._own=!context;
    this._offline=!!context?.startRendering;
    this._clock=null;this.stopped=false;
    this.settings={volume:.85,music:0,muted:false,punch:'cinema'};
    this.spellBus=null;
    this.environment={night:false,area:'court',moving:false,water:false,combat:false,listening:false};
    this.rand=random(872391);
    this.last=new Map();
    this.variation=new Map();
    this._nextBeat=null;this._beat=0;
    this._nextBird=0;this._nextStep=0;
    this._bedKey='';this._ambient=false;
    this.loops=[];
    if(context)this._build();
  }
  get clock(){return this._clock??this.ctx?.currentTime??0;}
  set clock(t){this.setClock(t);}
  setClock(time){
    this._clock=Number.isFinite(time)?Math.max(0,time):null;
    return this;
  }
  get _at(){return Math.max(this.clock,this.ctx?.currentTime||0)+(this._offline?0:.004);}
  unlock(){
    if(this.stopped)return Promise.resolve(false);
    try{
      if(!this.ctx){
        const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
        if(!Audio)return Promise.resolve(false);
        this.ctx=new Audio({latencyHint:this.mobile?'playback':'interactive'});
        this._build();
      }
      if(this._offline||this.ctx.state==='running')return Promise.resolve(true);
      return this.ctx.resume().then(()=>true,()=>false);
    }catch(e){
      console.warn('声音未能启动',e);
      return Promise.resolve(false);
    }
  }
  configure({volume,music,muted,punch}={}){
    if(volume!==undefined)this.settings.volume=bound(volume);
    if(music!==undefined)this.settings.music=bound(music);
    if(muted!==undefined)this.settings.muted=!!muted;
    if(['cinema','flat','quiet'].includes(punch))this.settings.punch=punch;
    if(!this.master||this.stopped)return;
    const t=this._at;
    const v=this.settings.muted?0:this.settings.volume;
    if(this.mobile&&this.settings.muted&&this._ambient){
      for(const {source,g} of this.loops){source.stop();source.disconnect();g.disconnect()}
      this.loops.length=0;this._ambient=false;this._bedKey='';
    }
    this.mixProfile(t);
    if(this._offline&&t===0){
      this.master.gain.setValueAtTime(v,t);
      this.score.gain.setValueAtTime(.527*this.settings.music,t);
    }else{
      target(this.master.gain,v,t,.012);
      target(this.score.gain,.527*this.settings.music,t,.16);
    }
  }
  _build(){
    const ctx=this.ctx;
    this.palette=studio(ctx,this.mobile);
    this.master=gain(ctx,this.settings.muted?0:this.settings.volume,ctx.destination);
    this.listen=gain(ctx,1,this.master);
    // A clean knee and a bounded transfer curve leave headroom under combos
    // even when ash, debris and several game collision cues land together.
    const limiter=ctx.createWaveShaper();
    const curve=new Float32Array(32769);
    for(let i=0;i<curve.length;i++){
      const x=2*i/(curve.length-1)-1,a=Math.abs(x);
      curve[i]=Math.sign(x)*(a<.53?a:.53+.361*Math.tanh((a-.53)/.361));
    }
    limiter.curve=curve;
    limiter.oversample=this.mobile?'none':'2x';
    if(this.mobile)limiter.connect(this.listen);
    else{
      // The oversampling filter can ring after a full-scale transient.
      // Catch those residual overs without any extra lookahead.
      const ceiling=ctx.createWaveShaper(),guard=new Float32Array(4097);
      for(let i=0;i<guard.length;i++){
        const x=i/2048-1,a=Math.abs(x);
        guard[i]=Math.sign(x)*(a<.764?a:.764+.106*Math.tanh((a-.764)/.106));
      }
      ceiling.curve=guard;
      limiter.connect(ceiling).connect(this.listen);
    }
    const compressor=ctx.createDynamicsCompressor();
    compressor.threshold.value=-8.1;compressor.ratio.value=3.15;
    compressor.knee.value=6;compressor.attack.value=.011;compressor.release.value=.124;
    compressor.connect(limiter);
    const high=ctx.createBiquadFilter();
    high.type='highpass';high.frequency.value=27;high.Q.value=.622;
    high.connect(compressor);
    if(this.mobile)this.mix=gain(ctx,1.09,high);
    else{
      const masterTone=ctx.createBiquadFilter();
      masterTone.type='highshelf';masterTone.frequency.value=5650;masterTone.gain.value=-1.45;
      masterTone.connect(high);
      this.mix=gain(ctx,1.09,masterTone);
    }
    // Equalise only the existing effects stem. Put the attack and the weight
    // of the strike on either side of the congested low midrange.
    this.fx=gain(ctx,1);
    let node=this.fx;
    this.contour=[];
    if(!this.mobile)for(const [type,hz,q,amount] of [['lowshelf',84,.7,2.4],['peaking',152,.91,2.25],['peaking',415,.75,-2.25],['peaking',2480,.9,2.1],['highshelf',7300,.7,.72]]){
      const filter=ctx.createBiquadFilter();
      filter.type=type;filter.frequency.value=hz;filter.Q.value=q;filter.gain.value=0;
      node.connect(filter);node=filter;this.contour.push([filter.gain,amount]);
    }
    node.connect(this.mix);
    this.foley=gain(ctx,.818,this.mix);
    this.background=gain(ctx,1,this.mix);
    this.bed=gain(ctx,1,this.background);
    this.score=gain(ctx,.527*this.settings.music);
    this.musicDuck=gain(ctx,1,this.background);this.score.connect(this.musicDuck);
    this._space();
    this.mixProfile(this._at);
  }
  mixProfile(t){
    const mode=this.settings.punch;
    const put=(param,x)=>this._offline&&t===0?param.setValueAtTime(x,0):target(param,x,t,.022);
    put(this.fx.gain,mode==='cinema'?1.13:mode==='quiet'?.62:1);
    put(this.foley.gain,mode==='cinema'?.99:mode==='quiet'?.60:.818);
    for(const [param,amount] of this.contour)put(param,amount*(mode==='cinema'?1:mode==='quiet'?-.4:0));
  }
  clearCast(now=this._at){
    if(!this.spellBus)return;
    const {bus}=this.spellBus,g=bus.gain;
    if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(now);
    else g.cancelScheduledValues(now);
    g.setTargetAtTime(0,now,.016);
    this.spellBus=null;
    const duck=this.musicDuck.gain;duck.cancelScheduledValues(now);target(duck,1,now,.16);
  }
  calibration(active){
    if(this.listen&&!this.stopped)target(this.listen.gain,active?.12:1,this._at,.032);
  }
  _space(){
    if(this.mobile)return;
    const c=this.ctx;
    const wet=c.createConvolver();
    wet.normalize=false;
    wet.buffer=this.palette.room;
    const cut=c.createBiquadFilter();cut.type='highpass';cut.frequency.value=202;cut.Q.value=.61;
    cut.connect(wet);
    wet.connect(gain(c,.226,this.mix));
    const echoCut=c.createBiquadFilter();
    echoCut.type='highpass';echoCut.frequency.value=417;echoCut.Q.value=.36;
    for(const [bus,send,delay] of [[this.fx,.50,.071],[this.foley,.42,.036],[this.background,.72,.088]]){
      bus.connect(gain(c,send,cut));
      bus.connect(gain(c,delay,echoCut));
    }
    // Two cross-fed, damped returns keep the center distinct. No dry delay.
    const routes=[];
    for(const [s,d] of [[-.82,.167],[.81,.251]]){
      const node=c.createDelay(.42);node.delayTime.value=d;
      const dark=c.createBiquadFilter();dark.type='lowpass';dark.frequency.value=3468;dark.Q.value=.61;
      const pan=c.createStereoPanner();pan.pan.value=s;
      echoCut.connect(node).connect(dark).connect(pan).connect(this.mix);
      routes.push([node,dark]);
    }
    routes[0][1].connect(gain(c,.178,routes[1][0]));
    routes[1][1].connect(gain(c,.144,routes[0][0]));
  }
  cast(s,{pan=0,boost=0}={}){
    if(!this.fx||this.stopped||this.settings.muted||!s?.id||!Number.isFinite(s.hit))return false;
    const now=this._at, p=clampPan(pan)*.62;
    const cinema=this.settings.punch==='cinema',h=now+s.hit;
    const heavy=!!s.mudra||s.force>=13||s.damage>=120;
    const prior=this.spellBus;
    if(prior&&now>=prior.hit+.08){
      // Keep short echoes without allowing a previous tail to mask the next spell.
      const release=prior.bus.gain;
      if(release.cancelAndHoldAtTime)release.cancelAndHoldAtTime(now);
      else release.cancelScheduledValues(now);
      target(release,0,now,.122);
    }
    const bus=gain(this.ctx,1,this.fx);
    this.spellBus={bus,hit:h};
    if(cinema&&(heavy||s.damage>0)){
      // Deliberate pre-impact space and fast attack, before the shared limiter.
      const out=bus.gain;
      out.setValueAtTime(heavy?.84:.95,now);
      out.setValueAtTime(heavy?.88:.98,Math.max(now,h-(heavy?.16:.09)));
      out.exponentialRampToValueAtTime(heavy?.19:.45,h-.034);
      out.setValueAtTime(heavy?.19:.45,h-.010);
      out.linearRampToValueAtTime(heavy?1.62:1.33,h+.002);
      out.exponentialRampToValueAtTime(1.12,h+.081);
      out.exponentialRampToValueAtTime(heavy?.78:.9,h+.204);
      out.exponentialRampToValueAtTime(.97,h+.46);
    }
    const e=new Event(this,now,p,1,'fx',.973+this.rand()*.054);
    e.out=bus;
    // Reuse the existing game's recorded timing palettes. Only the target
    // contact time and the mix envelope change for the second quickbar.
    const library={blue:'gravity',red:'repel',purple:'nova',blackFlash:'chidori',dismantle:'cut',
      domain:'shield',void:'time',shrineRite:'jian',caldera:'meteor',
      kame:'dragon',shura:'cut',worldStop:'time',excalibur:'jian',
      super1:'repel',super2:'kirin',super3:'meteor',super4:'phoenix',instinct:'shield',
      spiritBomb:'nova',finalFlash:'equinox',galick:'rift',kiDisc:'shuriken',
      beamCannon:'chidori',hakai:'gravity',blink:'gate',superBlue:'storm',kaioken:'repel'};
    scoreSpell(e,library[s.id]?{...s,id:library[s.id]}:s,bound(boost,0,2));
    if(this.settings.music>0){
      const duck=this.musicDuck.gain;
      duck.cancelScheduledValues(now);
      target(duck,cinema&&heavy?.26:.43,now,.019);
      target(duck,1,now+s.hit+.32,.343);
    }
    return true;
  }
  cue(id,{pan=0,level=1}={}){
    if(!this.foley||this.stopped||this.settings.muted||level<=0)return false;
    const t=this._at;
    if(t-(this.last.get(id)??-Infinity)<(gaps[id]??.035))return false;
    const alt=!this.variation.get(id);
    const scale=['step','crate','stone','hit'].includes(id) ? .136 : .023;
    const e=new Event(this,t,clampPan(pan)*.82,bound(level,0,1.85),'foley',1+scale*(this.rand()*2-1));
    if(!feedback(e,id,this.environment.water,alt))return false;
    this.variation.set(id,alt);this.last.set(id,t);
    return true;
  }
  _startBed(t){
    const c=this.ctx;
    this._ambient=true;
    const layers=this.mobile?[
      ['wind','ash',-.24,.723,529,.67],['stream','air',.24,.834,2184,.793]
    ]:[
      ['wind','ash',-.71,.723,529,.67],['wind','ash',.714,.597,393,.689],
      ['stream','air',-.523,.834,2184,.793],['stream','ash',.618,.963,743,.733]
    ];
    for(const [bus,kind,pan,speed,hz,q] of layers){
      const source=c.createBufferSource(),filter=c.createBiquadFilter(),p=c.createStereoPanner();
      source.buffer=this.palette.noise[kind];source.loop=true;source.playbackRate.value=speed;
      filter.type='bandpass';filter.Q.value=q;filter.frequency.value=hz;
      p.pan.value=pan;
      const g=gain(c,0,this.bed);
      source.connect(filter).connect(p).connect(g);
      source.start(t,this.rand()*source.buffer.duration);
      this.loops.push({source,filter,g,bus,hz});
    }
  }
  update(t,dt,state={}){
    Object.assign(this.environment,state);
    if(!this.ctx||!this.master||this.stopped||this.mobile&&this.settings.muted)return;
    const at=this._at;
    if(!this._ambient)this._startBed(at);
    const {area,night,moving,combat,water,listening,owl}=this.environment;
    const flight=Math.round((this.environment.flight||0)*4)/4;
    const key=[area,!!night,!!water,!!listening,!!combat,flight].join('/');
    if(key!==this._bedKey){
      this._bedKey=key;
      const [wind,stream,filter]=place[area]||place.court;
      target(this.background.gain,listening ? .58 : 1,at,listening ? .041 : .171);
      for(const layer of this.loops){
        const v=layer.bus==='wind'?wind*(night ? .78 : 1)+.037*flight:Math.max(stream,water ? .032 : 0);
        target(layer.g.gain,v*(combat ? .6 : 1),at,.49);
        if(layer.bus==='wind')target(layer.filter.frequency,(filter+730*flight)*(layer.hz/473)*(night ? .73 : 1),at,flight?.17:.63);
      }
    }
    if(this.settings.muted)return;
    if(at>=this._nextBird&&!combat){
      const e=new Event(this,at+.052,0,1,'bed',.907+this.rand()*.186);
      biome(e,this.environment);
      this._nextBird=at+(night?1.96:2.72)+this.rand()*4.374;
    }
    if(moving&&at>=this._nextStep){
      this.cue('step',{level:water ? .946 : .868});
      this._nextStep=at+(water ? .414 : .353)+this.rand()*.043;
    }
    if(this.settings.music>0){
      if(this._nextBeat===null||at-this._nextBeat>.474)this._nextBeat=at+.037;
      if(!!owl!==!!this._duel){this._beat=0;this._nextBeat=at+.036;this._duel=!!owl}
      const eighth=60/(owl===2?107:owl?92:combat?88:night?62:70)/3;
      while(this._nextBeat<at+.22){
        const e=new Event(this,Math.max(at,this._nextBeat),0,1,'score',1);
        if(owl)eclipseBeat(e,this._beat++,eighth,owl);
        else musicBeat(e,this._beat++,eighth,night,combat);
        this._nextBeat+=eighth;
      }
    }else this._nextBeat=null;
  }
  stop(){
    if(this.stopped)return;
    this.stopped=true;
    if(!this.ctx)return;
    const at=this._at;
    this.master.gain.cancelScheduledValues(at);
    target(this.master.gain,0,at,.009);
    for(const {source} of this.loops)source.stop(at+.065);
    if(this._own&&this.ctx.state!=='closed'){
      const c=this.ctx;
      setTimeout(()=>c.close().catch(()=>{}),88);
    }
  }
}
