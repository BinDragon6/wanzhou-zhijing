import * as T from 'three';
import {v3,flatDist,clamp,PI,TAU,sin,cos,ease,damp,mix,smooth} from './utils.js';
import {OwlStage} from './owl-stage.js';

export const owlTitle='曜蚀天枭';
const names={
  arrive:['星环苏醒','攻击金色护甲，击破后伤害提高'],
  wait:['展翼','瞄准胸口的星核'],
  feathers:['追星飞羽','侧移躲避，或用神罗天征反弹'],
  strike:['赤星坠落','离开红圈，或打开护盾'],
  wave:['掠地环刃','光圈靠近时跳起，或升起土流壁'],
  focus:['日蚀蓄能','用除你武器打断，或连续击中星核'],
  break:['护甲击破','星核暴露，伤害提升 50%'],
  stagger:['蓄能中断','趁它失衡，继续攻击'],
  flare:['日蚀降临','第二阶段，金色护甲已重铸'],
  ending:['星环归寂','遗迹的封印已解除'],
};
const patterns=[['feathers','strike','wave','feathers','focus'],['focus','wave','feathers','strike','wave','focus','strike','feathers']];
const lengths={arrive:2.52,wait:1.22,feathers:2.68,strike:2.48,wave:3.23,focus:3.4,break:4.16,stagger:2.22,flare:2.46,ending:3.04};
const aggressive=new Set(['feathers','strike','wave','focus']);
const hardControl=new Set(['stun','lift','frost','stone','disarm']);
const unit=v3(0,1,0);

export class OwlFight {
  constructor(arena,model){
    this.arena=arena;
    this.root=new T.Group();arena.scene.add(this.root);
    this.state='arrive';this.phase=1;this.elapsed=0;this.clock=0;this.index=0;this.hits=0;
    this.origin=v3(8,4.1,-55);this.aim=v3();this.ripple=0;this.pulse=0;this.strike=0;
    this.counter=0;this.reflects=0;this.breaks=0;this.barrier=0;this.forceDown=0;this.stunLock=0;
    this.wingPower=0;this.harsh=0;this.hurt=0;this.remnant=0;this.fallen=false;
    this.lens=0;this.warning='';this.gold=arena.found.size;
    this.plate=this.maxPlate=228;
    this.stage=new OwlStage(arena,this.root,model);
    this.actor={root:this.stage.root,limbs:this.stage.bones,home:this.origin.clone(),height:5.36,radius:1.89,name:owlTitle,big:true,boss:true,
      inTrial:true,vanished:false,index:arena.actors.length,maxHP:1620,hp:1620,disarmed:false,wet:0,stun:0,freeze:0,burn:0,scorch:0,
      stone:0,link:null,vel:v3(),glint:0,status:'',generation:1,ice:{visible:false}};
    this.actor.root.position.copy(this.origin);
    this.arena.actors.push(this.actor);
    this.begin('arrive');
    this.move(0,v3(8,5.1,-43));
    this.stage.pose(this);
  }
  get fraction(){return clamp(this.elapsed/this.duration)}
  get remaining(){return Math.max(0,this.duration-this.elapsed)}
  get label(){return names[this.state][0]}
  get hint(){
    if(this.warning)return this.warning;
    if(this.state==='strike'&&this.player){
      if(flatDist(this.player,this.aim)>this.zone)return '已走出落星范围，保持距离';
      return '向左或向右移动，避开落点';
    }
    if(this.state==='wave'&&this.fired&&!this.rippleHit&&this.player){
      const near=flatDist(this.player,this.origin)-this.ripple;
      return near<6?'现在跳起　·　空格':'环刃逼近，准备跳跃';
    }
    if(this.state==='focus'&&this.counter)return '继续攻击　·　打断进度 '+Math.min(100,Math.round(100*this.counter/165))+'%';
    return names[this.state][1];
  }
  get dangerous(){return aggressive.has(this.state)}
  get down(){return this.state==='break'||this.state==='stagger'}
  get center(){return this.actor.root.position.clone().addScaledVector(unit,3.05)}
  cue(name){this.arena.callbacks.bossCue?.(name)}
  pop(pos,a,b,scale){this.arena.callbacks.bossFlash?.(pos,a,b,scale)}
  clearBolts(){
    for(const shot of this.arena.shots)shot.o.removeFromParent();
    this.arena.shots.length=0;
  }
  begin(id){
    this.state=id;this.elapsed=0;this.duration=lengths[id];this.warning='';this.fired=0;this.counter=0;
    const a=this.arena;
    this.ripple=0;this.rippleHit=false;this.strike=0;
    if(id==='wait'&&this.phase===2)this.duration=.86;
    if(id==='arrive')this.cue('owlRise');
    if(id==='strike'||id==='wave'||id==='focus'){
      this.aim.copy(this.player||v3(8,3,-45));
      this.aim.y=a.env.ground(this.aim.x,this.aim.z)+.06;
      this.zone=this.phase===1?2.52:3.06;
      this.cue(id==='focus'?'owlFocus':'owlTell');
    }
    if(id==='feathers')this.cue('owlWings');
    if(id==='stagger'||id==='break'){
      this.cue(id==='break'?'owlBreak':'crystal');
      this.pop(this.center,'#fff6bd','#ff862b',1.83);
      this.clearBolts();if(id==='break')this.breaks++;
    }
    if(id==='flare'){
      this.cue('owlFlare');this.clearBolts();a.wave=2;
      this.maxPlate=this.plate=292;
      this.pop(this.center,'#ffd986','#ff3051',2.49);
      this.actor.burn=0;this.actor.stone=0;this.actor.link=null;this.actor.freeze=0;
      this.actor.wet=0;this.actor.stun=0;
    }
    if(id==='ending'){
      this.cue('owlFall');this.clearBolts();
      this.actor.vanished=true;this.actor.burn=0;a.score+=1300+Math.max(0,Math.round((120-a.trialTime)*9));
      a.stopped=0;a.incoming.length=0;
      this.pop(this.center,'#ffeec4','#30e9ec',2.4);
    }
    a.callbacks.bossMove?.({id,phase:this.phase,time:a.trialTime});
  }
  hurtBy(amount,spell,critical=false){
    const a=this.actor;if(a.vanished||amount<=0)return;
    const id=spell.id,arena=this.arena;
    const interrupt=id==='disarm'||id==='reflect';
    let n=id==='verdant'?183:amount;
    if(critical&&id!=='verdant')n+=53;
    if(id==='reflect'){n=104;this.reflects++}
    if(hardControl.has(id)){
      this.forceDown=Math.max(this.forceDown,id==='disarm'?1.15:.67);
      // The titan resists immobilisation. Keep the elemental marks long
      // enough to finish the next hand seal or spoken spell after recovery.
      a.freeze=Math.min(a.freeze,3.65);a.stone=Math.min(a.stone,3.65);
      a.stun=Math.min(a.stun,1.2);
    }
    if(critical)a.stone=0;
    if(id==='disarm'&&this.state==='feathers'&&this.stunLock<=0){
      this.stunLock=4.2;this.begin('stagger');
    }
    if(this.state==='focus'){
      this.counter+=interrupt?200:n;
      if(this.counter>=165){
        this.begin('stagger');arena.score+=145;
      }
    }
    let dmg=Math.round(n*(this.down?1.5:1));
    const startHP=a.hp,startPlate=this.plate;
    if(this.plate>0){
      const bonus=1+this.gold*.035;
      this.plate=Math.max(0,this.plate-Math.max(1,Math.round(dmg*bonus)));
      dmg=Math.max(0,Math.round(dmg-startPlate/bonus));
      if(!this.plate){this.begin('break');arena.score+=225}
    }
    a.hp=Math.max(0,a.hp-dmg);
    this.hits++;this.hurt=.26;
    const applied=startHP-a.hp+startPlate-this.plate;
    arena.score+=Math.min(145,applied);
    arena.callbacks.number?.(a,applied,startPlate?{light:'#ffe395'}:spell);
    if(a.hp<=0){this.begin('ending');return}
    if(this.phase===1&&a.hp<=a.maxHP*.5){
      this.phase=2;this.index=0;this.begin('flare');
    }
  }
  move(dt,player){
    const a=this.actor,p=a.root.position,t=this.clock;
    const intro=this.state==='arrive'?1-smooth(this.fraction):0;
    const rising=this.state==='flare'?sin(this.fraction*PI):0;
    const dive=(this.state==='wave'?smooth((this.elapsed-.62)/.47)*(1-smooth((this.elapsed-1.16)/.62)):0);
    const down=this.down?Math.min(smooth(this.elapsed/.36),smooth(this.remaining/.48)):0;
    const end=this.state==='ending'?this.fraction:0;
    const vigor=this.phase===1?1:1.28;
    const dx=sin(t*.87)*1.52*vigor*(1-intro)*(1-down*.81);
    const tx=8+dx,ty=4.1+.25*sin(2.5*t)+.53*intro+.79*rising-1.12*dive-.71*down+1.2*end;
    const tz=-54.54-7.43*intro-.71*cos(t*1.08)+1.11*dive;
    if(dt===0)p.set(tx,ty,tz);
    else{p.x=damp(p.x,tx,5,dt);p.y=damp(p.y,ty,10,dt);p.z=damp(p.z,tz,7,dt)}
    a.root.rotation.y=Math.atan2(player.x-p.x,Math.max(2,player.z-p.z));
    const span=(1-intro*.85)*(1+.13*rising)*(1-.11*dive);
    a.root.scale.setScalar(Math.max(.001,span));
    this.lean=.09*sin(t*1.85)*(1-down)+.19*dive+.37*down;
    this.pitch=-.035+.31*dive+.29*down+.26*this.hurt;
    this.wingPower=clamp(rising+.77*dive+.74*intro+(this.state==='feathers'?.91:0));
  }
  blocked(player){
    const p=this.center;
    const v=player.clone();v.y-=.76;
    const d=p.distanceTo(v),step=.36/Math.max(.2,d);
    for(let k=0;k<1;k+=step){
      if(this.arena.blocked(v3().lerpVectors(p,v,k),.21))return true;
    }
    return false;
  }
  attack(amount,wall=true){
    const a=this.arena,p=this.player;
    if(a.shield>0||wall&&this.blocked(p)){
      a.callbacks.defend?.(p.clone().lerp(this.center,.23));a.score+=62;this.warning='防御成功';return;
    }
    if(a.dodge?.(p)){this.warning='自在闪避';return}
    a.health=Math.max(0,a.health-amount);
    a.callbacks.hurt?.(p);
    this.warning='受到 '+amount+' 点伤害';
  }
  throwBlade(i){
    const n=this.phase===1?3:5;
    const sign=i%2?1:-1;
    const origin=this.stage.launchPoint(sign);
    const target=this.player.clone();
    target.y-=.56;if(i>0)target.x+=sign*(i>2?1.26:.51);
    const v=target.sub(origin).normalize().multiplyScalar(7.64+this.phase*.85);
    const o=this.stage.bolt(this.phase);
    this.root.add(o);o.position.copy(origin);o.lookAt(origin.clone().add(v));
    this.arena.shots.push({o,age:0,v,from:this.actor,reflected:false,owl:true,damage:this.phase===1?9:11});
    this.arena.callbacks.fire?.(origin);
    if(i===n-1)this.warning='飞羽已射出，侧移或反弹';
  }
  playMove(dt){
    const p=this.player,e=this.elapsed,step=this.state;
    if(step==='feathers'){
      const n=this.phase===1?3:5;
      while(this.fired<n&&e>.95+this.fired*.225)this.throwBlade(this.fired++);
    }
    if(step==='strike'){
      this.strike=clamp((e-1.76)/.61);
      if(!this.fired&&e>=1.76){
        this.fired=1;this.cue('owlCrash');
        if(flatDist(this.aim,p)<this.zone)this.attack(this.phase===1?21:26,false);
        else{this.warning='已避开赤星';this.arena.score+=58}
        this.pop(this.aim.clone().add(v3(0,.39,0)),'#ffdba2','#ff354e',1.49);
        this.arena.physics.scatter(this.aim,14,.72,v3(0,.3,1));
      }
    }
    if(step==='wave'){
      if(!this.fired&&e>1.02){
        this.fired=1;this.origin.copy(this.actor.root.position);
        this.origin.y=this.arena.env.ground(this.origin.x,this.origin.z);
        this.cue('owlCrash');
        this.arena.physics.scatter(this.origin,22,.86,v3(0,0,1));
      }
      if(this.fired){
        this.ripple=(e-1.02)*(this.phase===1?8.9:10.32);
        const d=flatDist(p,this.origin);
        if(d<this.ripple+.29&&!this.rippleHit){
          this.rippleHit=true;
          if(p.y-this.arena.env.ground(p.x,p.z)>2.78){this.warning='跃过环刃';this.arena.score+=102}
          else this.attack(19);
        }
      }
    }
    if(step==='focus'&&!this.fired&&e>=2.85){
      this.fired=1;this.cue('owlCrash');this.attack(32);
    }
    if(e>=this.duration){
      if(step==='ending')return;
      if(step==='arrive'||step==='wait'||step==='flare'||this.down){
        const list=patterns[this.phase-1];
        this.begin(list[this.index++%list.length]);
      }else this.begin('wait');
    }
  }
  turn(dt,player){
    const a=this.actor;
    this.player=player;this.clock+=dt;this.elapsed+=dt;
    this.hurt=Math.max(0,this.hurt-dt);this.stunLock=Math.max(0,this.stunLock-dt);
    this.forceDown=Math.max(0,this.forceDown-dt);
    if(!a.vanished){
      for(const key of ['burn','stun','wet','stone','freeze'])a[key]=Math.max(0,a[key]-dt);
      if(a.burn>0&&(a.scorch-=dt)<=0){a.scorch=.71;this.hurtBy(a.burnSpell.id==='eclipse'?16:8,a.burnSpell)}
      if(a.link&&(a.link.age+=dt)>Math.min(4,a.link.duration))a.link=null;
    }
    this.move(dt,player);
    this.playMove(dt);
    if(this.state==='ending'&&!this.fallen&&this.elapsed>1.1){
      this.fallen=true;this.stage.shatter(this.actor);
      this.pop(this.center,'#fff1bf','#ff6822',3.33);
      this.arena.physics.scatter(this.actor.root.position,36,1.36,v3(0,.2,1));
    }
    this.stage.pose(this);
  }
  close(){
    this.clearBolts();this.stage.close();this.root.removeFromParent();
    const i=this.arena.actors.indexOf(this.actor);if(i>=0)this.arena.actors.splice(i,1);
  }
}
