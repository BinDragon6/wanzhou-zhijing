// Original synthesis palette. Time arguments are seconds relative to the
// owning event, pitch arguments are Hz. Everything runs on the audio timeline.
const TAU=2*Math.PI;
const clip=(x,a,b)=>Math.min(b,Math.max(a,x));
const zero=.00001;
export const hz=(midi)=>440*Math.pow(2,(midi-69)/12);
export function random(seed=59271) {
  return ()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
}
export function gain(ctx,value,output){
  const n=ctx.createGain();
  n.gain.value=value;
  if(output)n.connect(output);
  return n;
}

// A fresh offset into a shared noise table keeps successive bursts unrelated.
// 'gravel' has a dense, irregular train of short granular pops for rubble,
// sparks and wood splinters. The same texture slows down to a heavy roar.
export function studio(ctx,mobile=false) {
  const rng=random(74963), rate=ctx.sampleRate;
  const noise={};
  for(const kind of ['air','ash','gravel']) {
    const buf=ctx.createBuffer(1,Math.floor(rate*3.777),rate);
    const x=buf.getChannelData(0);
    let a=0,b=0,c=0,pop=0;
    for(let i=0;i<x.length;i++) {
      const w=rng()*2-1;
      a=.988*a+.12*w;
      b=.89*b+.36*w;
      c=.49*c+.71*w;
      if(rng()<178/rate)pop=.26+.74*rng();
      else pop*=.957;
      x[i]=kind==='air'?w:kind==='ash'?clip(.40*a+.31*b+.27*c+.18*w,-1,1):clip((w+.4*c)*pop*1.46,-1,1);
    }
    noise[kind]=buf;
  }
  // Earliest reflections are different in each channel. A dark, denser
  // diffuse tail follows them, kept out of the center and out of the bass.
  const room=mobile?null:ctx.createBuffer(2,Math.ceil(rate*2.12),rate);
  for(let c=0;room&&c<2;c++){
    const x=room.getChannelData(c);
    let brown=0,low=0;
    for(let i=0;i<x.length;i++){
      const t=i/rate;
      if(t<.021+c*.003)continue;
      const u=rng()*2-1;
      brown+= (.51/(1+t*3))*(u-brown);
      low+=.034*(brown-low);
      x[i]=(brown-low)*Math.exp(-3.12*t)*Math.min(1,(t-.02)*31)*.047;
    }
    for(const [i,d] of [.023,.038,.053,.073,.092,.132].entries()){
      x[Math.floor((d+.009*rng())*rate)]+=(i%2?-1:1)*(.53-i*.064);
    }
  }
  const waves={};
  for(const [name,harmonics] of Object.entries({
    velvet:[1,.31,.13,.086,.07,.031,.014,.006],
    bronze:[1,.045,.38,.07,.23,.041,.083,.012,.022],
    reed:[1,.16,.054,.022,.008],
    string:[1,.55,.37,.32,.19,.145,.112,.096,.075,.052,.025,.013,.008],
    felt:[1,.088,.024,.012]
  })){
    waves[name]=ctx.createPeriodicWave(new Float32Array(harmonics.length+1),Float32Array.of(0,...harmonics));
  }
  return {noise,room,waves};
}

export class Event {
  constructor(stage,at,pan=0,level=1,bus='fx',pitch=1) {
    this.stage=stage; this.ctx=stage.ctx; this.at=at;
    this.pan=clip(pan||0,-1,1); this.level=level; this.out=stage[bus];
    this.pitch=pitch;
    this.rand=stage.rand;
  }
  between(a,b){return a+(b-a)*this.rand();}
  side(width=1){return this.between(-width,width);}
  // Send a mono source through a transient-preserving envelope and a pan arc.
  voice(node,t,d,amp,pan=0,attack=.004,shape=.1,end=pan) {
    const g=this.ctx.createGain();
    const p=this.ctx.createStereoPanner();
    const v=Math.max(.00005,amp*this.level);
    const a=Math.max(.0006,Math.min(d*.965,attack));
    const k=g.gain;
    k.setValueAtTime(0,t);
    if(a>.045){
      k.linearRampToValueAtTime(v*.24,t+a*.48);
      k.linearRampToValueAtTime(v,t+a);
    }else k.linearRampToValueAtTime(v,t+a);
    const rest=d-a;
    if(shape>0){
      k.exponentialRampToValueAtTime(v*Math.max(.004,shape),t+a+rest*.5);
      k.exponentialRampToValueAtTime(zero,t+d);
    }else{
      k.linearRampToValueAtTime(v*.78,t+a+rest*.45);
      k.linearRampToValueAtTime(0,t+d);
    }
    const x=clip(this.pan+pan,-1,1),y=clip(this.pan+end,-1,1);
    p.pan.setValueAtTime(x,t);
    if(x!==y)p.pan.linearRampToValueAtTime(y,t+d);
    node.connect(g).connect(p).connect(this.out);
  }
  // 'bend' is time to target, as a fraction of the sounding duration.
  tone(delay,d,f,to,v,pan=0,wave='sine',a=.004,shape=.1,bend=.83,end=pan) {
    const t=this.at+delay,osc=this.ctx.createOscillator();
    const cap=this.ctx.sampleRate*.43;
    const start=clip(f*this.pitch,16,cap),finish=clip(to*this.pitch,16,cap);
    if(this.stage.palette.waves[wave])osc.setPeriodicWave(this.stage.palette.waves[wave]);
    else osc.type=wave;
    osc.frequency.setValueAtTime(start,t);
    if(start!==finish)osc.frequency.exponentialRampToValueAtTime(finish,t+d*bend);
    this.voice(osc,t,d,v,pan,a,shape,end);
    osc.start(t);osc.stop(t+d+.008);
  }
  // Varying-index FM for brushed alloy, glass and the raspy electric growl.
  fm(delay,d,f,to,ratio,index,v,p=0,attack=.006,hold=.11) {
    const t=this.at+delay;
    const m=this.ctx.createOscillator(),o=this.ctx.createOscillator(),depth=this.ctx.createGain();
    for(const [osc,r] of [[o,1],[m,ratio]]){
      osc.frequency.setValueAtTime(f*this.pitch*r,t);
      osc.frequency.exponentialRampToValueAtTime(to*this.pitch*r,t+d*.86);
      osc.start(t);osc.stop(t+d+.012);
    }
    depth.gain.setValueAtTime(index*f,t);
    depth.gain.exponentialRampToValueAtTime(.03*f,t+d*.74);
    m.connect(depth).connect(o.frequency);
    this.voice(o,t,d,v,p,attack,hold);
  }
  noise(delay,d,from,to,v,p=0,a=.004,kind='ash',q=.82,shape=.13,end=p,rate=1) {
    const ctx=this.ctx,t=this.at+delay;
    const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
    src.buffer=this.stage.palette.noise[kind];
    src.loop=true;
    src.playbackRate.value=rate;
    filter.type='bandpass';
    filter.Q.setValueAtTime(q,t);
    const max=ctx.sampleRate*.45;
    filter.frequency.setValueAtTime(clip(from*this.pitch,35,max),t);
    filter.frequency.exponentialRampToValueAtTime(clip(to*this.pitch,35,max),t+d*.89);
    src.connect(filter);
    this.voice(filter,t,d,v,p,a,shape,end);
    src.start(t,this.rand()*src.buffer.duration);src.stop(t+d+.006);
  }
  // A core pressure transient, a low harmonic for small speakers, and two
  // decelerating air layers. The low band stays fairly close to center.
  slam(t,w=1,key=48,d=.88,p=0) {
    const c=p*.26-this.pan*.66;
    // Each material has its own pressure envelope and leading edge. This
    // matters most when switching quickly between otherwise similar spells.
    if(this.material==='silk'){
      this.tone(t,d,key*1.79,key*.98,.427*w,c,'felt',.019,.282,.493);
      this.tone(t+.012,d*.72,key*3.018,key*2.016,.143*w,p,'reed',.017,.16,.373);
      this.noise(t,.284,3670,889,.371*w,p,.029,'air',1.32,.241,p-.357);
      this.noise(t+.007,d,473,172,.421*w,p,.056,'ash',.714,.227,p+.632,.72);
      return;
    }
    if(this.material==='alloy'){
      this.tone(t,.119,431,key*1.46,.416*w,c,'bronze',.001,.066,.324);
      this.tone(t+.018,d,key*1.68,key*.91,.503*w,c,'felt',.014,.233,.643);
      this.noise(t,.074,7739,2190,.782*w,p,.001,'air',1.169,.063);
      this.noise(t+.019,.301,1327,142,.729*w,p,.004,'gravel',.548,.101,p+.226,.998);
      this.fm(t+.007,.293,key*5.271,key*2.638,2.527,1.137,.123*w,p-.16,.002,.118);
      return;
    }
    if(this.material==='water'){
      this.tone(t+.013,d,key*2.19,key*.862,.528*w,c,'felt',.02,.253,.42);
      this.tone(t+.027,.229,117,341,.132*w,p,'reed',.01,.145,.47);
      this.noise(t,.254,1841,791,.697*w,p,.009,'air',.543,.199,p+.58);
      this.noise(t+.019,d*1.06,513,91,.913*w,p,.027,'ash',.459,.239,p-.59,.69);
      return;
    }
    if(this.material==='field'){
      this.tone(t,.233,key*3.42,key*.978,.479*w,c,'felt',.005,.119,.292);
      this.tone(t+.014,d,key*1.414,key*.827,.564*w,c,'reed',.015,.303,.651);
      this.fm(t+.011,d*.68,key*3.9,key*1.744,1.009,1.058,.223*w,c,.012,.233);
      this.noise(t,.271,913,138,.742*w,p,.007,'ash',.51,.181,p+.28,.754);
      this.noise(t+.033,d,493,59,.691*w,p,.034,'ash',.671,.257,p-.54,.624);
      return;
    }
    if(this.material==='wind'){
      this.tone(t,.151,214,key*1.05,.468*w,c,'velvet',.003,.112,.451);
      this.tone(t+.008,d,key*1.923,key*.855,.577*w,c,'sine',.017,.283,.496);
      this.noise(t,.198,3637,417,.802*w,p-.44,.007,'air',.671,.118,p+.45);
      this.noise(t+.009,d*.868,938,74,.894*w,p+.53,.017,'ash',.526,.188,p-.71,.756);
      return;
    }
    if(this.material==='thunder'){
      this.noise(t,.061,5477,647,.967*w,p,.0008,'air',.47,.103);
      this.noise(t+.014,.151,4910,330,1.03*w,p+.41,.002,'gravel',.51,.094,p-.36,.87);
      this.tone(t+.011,.164,223,key*1.23,.443*w,c,'bronze',.003,.076,.389);
      this.tone(t+.025,d,key*1.62,key*.682,.593*w,c,'velvet',.015,.357,.68);
      this.noise(t+.026,d*1.184,644,76,1.043*w,p,.027,'ash',.483,.245,p+.451,.416);
      return;
    }
    this.tone(t,.137,226,key*1.16,.52*w,c,'velvet',.0015,.103,.41);
    this.tone(t+.009,d,key*1.73,key*.74,.57*w,c,'felt',.009,.31,.53);
    this.tone(t+.012,d*.57,key*3.2,key*1.27,.28*w,c,'bronze',.002,.145,.67);
    this.noise(t,.104,5100,530,.76*w,p,.001,'air',.58,.055);
    this.noise(t+.004,.32,1570,119,.77*w,p,.002,'ash',.45,.15);
    this.noise(t+.019,d*1.25,392,74,.73*w,p,.019,'ash',.68,.18,p-.39,.58);
  }
  slash(t,d,w=1,side=1,edge=1){
    this.noise(t,d,450*edge,7800*edge,.81*w,-.81*side,d*.46,'air',1.6,.20,.85*side);
    this.noise(t+.026,d*1.12,1900,178,.73*w,-.53*side,d*.26,'ash',.79,.16,.74*side);
    this.tone(t+d*.26,d*.72,1080*edge,148*edge,.115*w,-.48*side,'velvet',.009,.106,.97,.66*side);
  }
  flare(t,d,w=1,f=410,p=0){
    this.noise(t,d,118,2570,.72*w,p-.33,d*.86,'ash',.66,0,p+.26);
    this.noise(t+.016,d,900,8700,.37*w,p+.61,d*.8,'air',1.78,0,p-.46);
    this.tone(t,d,f*.38,f,.148*w,p,'velvet',d*.83,0,.93);
    this.tone(t,d,f*.39,f*1.502,.069*w,p-.33,'felt',d*.84,0,.96,p+.29);
  }
  chime(t,f,d,w=1,p=0){
    this.fm(t,d,f,f*.997,2.753,.71,.108*w,p,.004,.149);
    this.tone(t+.007,d*.93,f*2.01,f*1.996,.047*w,p+.06,'sine',.006,.068);
    this.tone(t+.003,d*.54,f*3.942,f*3.893,.022*w,p-.09,'sine',.003,.063);
  }
  metal(t,f,w=1,p=0,d=.57){
    this.noise(t,.067,6760,2730,.326*w,p,.001,'air',.95,.048);
    this.fm(t,d,f,f*.936,1.417,2.31,.166*w,p,.0015,.147);
    this.tone(t+.004,.81*d,2.708*f,2.621*f,.055*w,p-.12,'sine',.002,.115);
    this.tone(t+.002,d*.57,4.13*f,4.016*f,.032*w,p+.12,'sine',.001,.091);
  }
  // A spreading scatter of different-sized impacts. No two grains share a
  // source offset, onset, center frequency, pan or decay time.
  scatter(t,d,count,w=1,kind='rock'){
    const watery=kind==='water', glass=kind==='ice', fire=kind==='fire', bolt=kind==='arc';
    for(let i=0;i<count;i++){
      const u=(i+this.rand())/count, when=t+d*u*u;
      const p=this.side(.3+.65*u), power=w*(1-.69*u)*this.between(.63,1.12);
      const f=this.between(.62,1.52);
      if(watery){
        this.tone(when,.082*f,422*f,1336*f,.097*power,p,'reed',.003,.097,.76);
        this.noise(when,.137,3570*f,981*f,.161*power,p,.003,'air',1.87);
      }else if(glass){
        this.fm(when,.318*f,1793*f,1734*f,2.83,.63,.075*power,p,.001,.117);
        this.noise(when,.087*f,6300,2580,.195*power,p,.001,'gravel',1.56,.123,p,.9);
      }else if(fire){
        this.noise(when,.118*f,2640*f,496*f,.54*power,p,.0007,'gravel',.62,.073,p,.94);
        if(i%2===0)this.tone(when,.065*f,540*f,128*f,.068*power,p,'velvet',.002,.067,.66);
      }else if(bolt){
        this.fm(when,.113*f,1327*f,87*f,1.618,2.56,.095*power,p,.001,.075);
        this.noise(when,.114,7495,840,.34*power,p,.001,'air',.72,.063);
      }else{
        this.noise(when,.176*f,1163*f,260*f,.51*power,p,.001,'gravel',.55,.17,p,.65);
        this.fm(when,.133*f,218*f,85*f,1.72,.88,.119*power,p,.002,.083);
      }
    }
  }
  smoke(t,d,w=1,hz=270) {
    for(const i of [-1,1]){
      const d0=d*this.between(.91,1.04);
      this.noise(t+this.rand()*.04,d0,hz*this.between(1.3,2.1),hz*.29,.64*w,i*.55,.033,'ash',.58,.265,i*.85,.51);
      this.noise(t+.048,d0*.92,2400,253,.54*w,i*.57,.027,'gravel',.7,.18,i*.27,.54);
    }
  }
  // Decelerating, repeated gusts, panned around the listener.
  spin(t,d,n,w=1,edge=1){
    for(let i=0;i<n;i++){
      const u=i/n, a=(i%2?1:-1), start=t+d*(.62*u+.38*u*u);
      const width=d/n*1.94;
      this.noise(start,width,(2360-1030*u)*edge,315*edge,.54*w*(1-.61*u),a*.74,width*.21,'ash',1.13,.20,-a*.81);
      this.tone(start,width*.8,(490-120*u)*edge,90*edge,.071*w*(1-.4*u),a*.54,'bronze',width*.14,.09,.73,-a*.39);
    }
  }
  bloom(t,midi,intervals,d,w=1,spread=.076){
    intervals.forEach((step,i)=>{
      const f=hz(midi+step),p=(i%2?-1:1)*(.18+i*.079),s=t+i*spread;
      this.tone(s,d,f*.985,f,.115*w,p,'reed',d*.154,.451,.16);
      this.tone(s+.011,d*1.02,f*1.013,f*1.004,.059*w,-p,'sine',d*.211,.32,.24);
      this.chime(s+.029,f*2.003,d*.69,.42*w,-p*.58);
    });
  }
}
