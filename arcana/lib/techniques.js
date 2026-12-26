import {v3,flatDist} from './utils.js';
import {bodyLine} from './body-index.js';

// Timers belong to the arena, independently of the short casting animation.
// The center is pinned to the ground at the instant the player starts a cast.
export class Techniques {
  constructor(arena){this.arena=arena;this.reset()}
  reset(){
    this.zone=null;this.polarity='';this.window=0;this.fusion=0;
  }
  prepare(e,prior){
    const {s,at,player,dir}=e;
    if(bodyLine.includes(s.id)){
      const aim=at.clone().sub(player),d=aim.length();
      if(d<.4)aim.copy(dir);else aim.normalize();
      const [width,reach]={kame:[2.34,41],shura:[4.8,31],excalibur:[4.2,48],
        finalFlash:[3.12,40],galick:[2.6,38],kiDisc:[2.93,35],beamCannon:[1.06,48]}[s.id];
      e.path={aim,d,width,reach:Math.max(reach,d+5)};
    }
    if(s.id==='purple'){
      e.enhanced=this.fusion>0;
      if(e.enhanced){e.boost=2;this.fusion=0}
      const aim=at.clone().sub(player),d=aim.length();
      if(d<.4)aim.copy(dir);else aim.normalize();
      e.path={aim,d,reach:Math.max(d+7,e.enhanced?52:38),width:e.enhanced?5.25:3.36};
    }
    if(!s.domain)return;
    const existing=this.zone;
    e.enhanced=s.id!=='domain'&&(
      (existing?.s.id==='domain'&&flatDist(existing.at,player)<existing.s.radius)||
      (prior?.s.id==='domain'&&!prior.landed));
    e.duration=s.domain+(e.enhanced?3:0);
    const total=s.id==='shrineRite'?8:s.id==='caldera'?e.duration:0;
    e.zone={s,at:at.clone(),duration:e.duration,life:e.duration,age:0,count:0,total,
      interval:total?e.duration/total:1,activated:false,targets:[]};
    if(existing)existing.life=Math.min(existing.life,s.hit);
  }
  contact(e){
    const id=e.s.id;
    if(id==='blue'||id==='red'){
      if(this.window>0&&this.polarity!==id){
        this.fusion=10;this.polarity='';this.window=0;
      }else{this.polarity=id;this.window=6}
      if(id==='red'){
        this.arena.physics.fields=this.arena.physics.fields.filter(f=>f.id!=='blue'||flatDist(f.at,e.at)>e.s.radius+4);
        this.arena.ruins.gravity=null;
      }
    }
    if(!e.s.domain)return;
    if(!e.zone)this.prepare(e);
    const z=this.zone=e.zone;z.activated=true;
    if(z.total)return this.pulse(z);
    return this.arena.active.filter(a=>this.contains(a.root.position)).length;
  }
  contains(p){const z=this.zone;return !!z&&flatDist(p,z.at)<=z.s.radius}
  ward(p){return this.zone?.s.id==='domain'&&this.contains(p)}
  frozen(p){return this.zone?.s.id==='void'&&this.contains(p)}
  pulse(z){
    const a=this.arena,s=z.s,hot=s.id==='caldera',vent=hot&&(z.count+1)%3===0;
    z.count++;z.targets.length=0;
    const impulse=v3();
    for(const actor of a.actors){
      if(actor.vanished||!actor.root.visible||!this.contains(actor.root.position)||a.combat&&!actor.inTrial)continue;
      const p=actor.root.position,q=p.clone();q.y+=actor.height*.55;
      z.targets.push(q);
      impulse.copy(p).sub(z.at);impulse.y=0;impulse.normalize();
      const push=vent?5.8:hot?0:z.count===z.total?s.force:.67;
      if(vent&&!actor.boss)actor.vel.y=Math.max(actor.vel.y,7.5);
      if(hot){actor.wet=0;actor.status='熔岩'}
      a.damage(actor,s.damage,impulse,push,s);
    }
    if(vent)a.physics.effect(s,z.at,v3(0,1,0),z.at,.86);
    a.callbacks.domainPulse?.(z,vent);
    return z.targets.length;
  }
  update(dt){
    this.window=Math.max(0,this.window-dt);
    this.fusion=Math.max(0,this.fusion-dt);
    const z=this.zone;if(!z)return;
    z.age+=dt;z.life=Math.max(0,z.life-dt);
    if(!z.life){this.zone=null;return}
    if(z.count<z.total&&z.age>=z.count*z.interval)this.pulse(z);
  }
}
