import * as T from 'three';
import {bodySelf,formStats} from './body-index.js';
import {barrages,strikeTimes,divideDamage} from './barrage.js';
import {OwlFight} from './owl.js';
import {batchRigs} from './mobile-geometry.js';
import {cloneRigMaterial,setModelDetail} from './loader.js';
import {Dynamics} from './dynamics.js';
import {Ruins,strikesBuilding} from './ruins.js';
import {Techniques} from './techniques.js';
import {collect,resonate} from './resonance.js';
import {createCastle} from '../../src/castle.js';
import {clamp,mix,damp,v3,vec,flatDist,random,rng,sin,cos,hypot,PI,TAU,range,project,readSetting,saveSetting} from './utils.js';

const crystal=new T.MeshPhysicalMaterial({color:0x6ed6f4,metalness:.18,roughness:.21,transparent:true,opacity:.39,depthWrite:false,emissive:0x186eae,emissiveIntensity:.41,flatShading:true});
const iceGeo=new T.IcosahedronGeometry(1,0);
const orbGeo=new T.IcosahedronGeometry(.18,1);
const orbMat=new T.MeshBasicMaterial({color:new T.Color(4.3,.084,.027)});
const ringGeo=new T.TorusGeometry(.29,.018,5,22);
const ringMat=new T.MeshBasicMaterial({color:new T.Color(3.6,.76,.08)});
const timedActions={eclipse:'黑焰',fireball:'灼烧',ember:'灼烧',stun:'昏迷',stone:'石化',lift:'漂浮',frost:'冰封',disarm:'缴械',gravity:'引力',cyclone:'旋风',rift:'扭曲',time:'时停'};
const temp=v3(),tmp=v3();
const targetAt=(actor)=>actor.root.position.clone().add(v3(0,actor.height*.57,0));
const dummyAnchors=[
  ['dummy',-4.14,-1.53,.26],['dummy',.14,-3.39,-.045],['dummy',4.2,-1.24,-.24],
  ['sentinel',-7.44,-4.37,.48],['sentinel',7.72,-4.95,-.56],
  ['dummy',-13.3,-24.2,.32],['dummy',19.7,-18.45,1.02],['dummy',-46.2,26.5,-.47],
  ['sentinel',42.8,49.6,2.73],['dummy',50.8,52.7,3.41],['sentinel',8,-58.5,0],['dummy',4.2,-56.4,.5],
  ['sentinel',-54,-43,.37],['dummy',-47,-39,.19],['dummy',-6.5,17,2.93],
];
const chestAnchors=[
  [-8.6,1.46,.56],[ -18.35,-21.4,1.04],[26.78,-18.3,-.59],[-53.85,30.95,.87],
  [42.45,46.3,2.43],[12.8,-55.9,-.62],[-50.88,-35.6,.8],
];
const keyNames=['暖风','云沫','麦穗','紫晶','樱色','月蚀','岚歌'];
function safePose(x,z,env,extra=0){
  const hit=(X,Z)=>env.solidAt?.(X,env.ground(X,Z),Z,.8+extra)||env.colliders.some(c=>c.height>.6&&hypot(c.x-X,c.z-Z)<c.r+.86+extra)||env.isWater(X,Z);
  if(!hit(x,z))return [x,z];
  for(let i=1;i<90;i++){
    const angle=i*2.399,r=Math.sqrt(i)*.59;
    const a=x+cos(angle)*r,b=z+sin(angle)*r;
    if(!hit(a,b))return [a,b];
  }
  return [x,z];
}
function prepareRig(src,scene,type,index){
  const root=src.clone(true);
  const materials=new Map(),limbs={};
  root.traverse(m=>{
    if(!m.isMesh){
      limbs[m.name]=m;m.userData.restPos=m.position.clone();m.userData.restQuat=m.quaternion.clone();
      return;
    }
    if(!materials.has(m.material)){
      const m2=cloneRigMaterial(m.material);
      m2.userData.normal=m2.color.clone();
      m2.userData.baseEmit=m2.emissive.clone();m2.userData.intensity=m2.emissiveIntensity;
      materials.set(m.material,m2);
    }
    m.material=materials.get(m.material);
  });
  const fxIce=new T.Mesh(iceGeo,crystal);
  const big=type==='sentinel';
  fxIce.scale.set(1.25,1.53,1.14).multiplyScalar(big?1.55:1);fxIce.position.y=big?1.77:1.13;
  fxIce.visible=false;root.add(fxIce);scene.add(root);
  return {root,limbs,ice:fxIce,materials:[...materials.values()],index,type,big,
    name:big?'守门巨像':'练习木偶',height:big?3.52:2.37,radius:big?1.11:.68,home:v3(),vel:v3(),kick:0,spin:0};
}
function restore(a){
  a.generation=(a.generation||0)+1;
  a.root.position.copy(a.home);a.root.rotation.set(0,a.yaw,0);a.root.scale.setScalar(1);a.root.visible=true;
  for(const m of Object.values(a.limbs)){
    if(m===a.root)continue;
    m.position.copy(m.userData.restPos);m.quaternion.copy(m.userData.restQuat);m.visible=true;
  }
  for(const m of a.materials){
    m.color.copy(m.userData.normal);m.emissive.copy(m.userData.baseEmit);m.emissiveIntensity=m.userData.intensity;
  }
  if(a.batchParts&&a._tinted)for(const o of a.batchParts){
    o.userData.tintActive=false;
    if(o.material.isMeshLambertMaterial)o.layers.disable(0);
  }
  a._tinted=false;a.ice.visible=false;a.vel.set(0,0,0);
  a.wet=0;
  Object.assign(a,{hp:a.maxHP,dead:0,vanished:false,restore:0,disarmed:false,hitFlash:0,slide:0,spin:0,kick:0,jolt:0,burn:0,scorch:0,stun:0,stone:0,freeze:0,fly:0,bind:0,link:null,status:'',homeWait:0,pursue:0,fire:1.15+a.index*.33,glint:0});
}
export class Arena{
  constructor(scene,env,models,callbacks={}){
    this.scene=scene;this.env=env;this.models=models;
    this.castle=env.rift?{update(){},reset(){}}:createCastle(scene);this.broken=0;
    this.ruins=new Ruins(scene,env,this.castle,callbacks);
    this.rites=new Techniques(this);
    this.callbacks=callbacks;
    this.physics=new Dynamics(scene,env,callbacks.knock,{lite:env.mobile&&env.quality==='low'});
    this.shots=[];this.incoming=[];this.combat=false;this.walls=[];this.stopped=0;this.shield=0;this.lamp=0;this.form=null;this.fullStop=0;
    this.time=0;this.motion=0;this.wave=0;this.roundAge=0;this.trialTime=0;this.score=0;this.health=100;
    this.actors=[];this.chests=[];this.nextWave=0;
    this.treasureKey=env.saveKey||'treasures';
    this.found=new Set(readSetting(this.treasureKey,[]));
    const anchors=env.dummyAnchors||dummyAnchors,boxes=env.chestAnchors||chestAnchors;
    for(let i=0;i<anchors.length;i++){
      let [type,x,z,yaw]=anchors[i];
      if(!models[type])continue;
      [x,z]=safePose(x,z,env);
      const a=prepareRig(models[type],scene,type,i);
      a.home.set(x,env.ground(x,z),z);a.yaw=yaw;a.maxHP=a.big?230:125;
      restore(a);this.actors.push(a);
    }
    if(models.chest)for(let i=0;i<boxes.length;i++){
      let [x,z,angle]=boxes[i];
      [x,z]=safePose(x,z,env);
      const o=models.chest.clone(true);
      scene.add(o);o.position.set(x,env.ground(x,z),z);o.rotation.y=angle;
      const lid=o.getObjectByName('Lid');
      const opened=this.found.has(i);
      if(lid)lid.rotation.x=opened?-1.65:0;
      this.chests.push({i,o,lid,opened,where:o.position,name:(env.keys||keyNames)[i]+'宝箱'});
    }
    if(env.mobile&&env.quality==='low')this.setRigBatch(true);
  }
  setRigBatch(lite){
    if(lite&&!this.rigBatch)this.rigBatch=batchRigs(this);
    this.rigBatch?.(lite);
  }
  setLite(lite){
    this.physics.setLite(lite);
    const stage=this.boss?.stage;
    if(stage)setModelDetail(stage.model,lite,stage.materials);
    for(const a of this.actors)if(!a.boss)setModelDetail(a.root,lite,a.materials);
    for(const c of this.chests)setModelDetail(c.o,lite);
    this.setRigBatch(lite);
  }
  get active(){return this.actors.filter(a=>!a.vanished&&a.root.visible)}
  get paused(){return this.stopped>0}
  get nearbyChest(){return this.near}
  get trialActors(){return this.actors.filter(a=>a.inTrial&&!a.vanished)}
  get timeScale(){return this.stopped>0?0:1}
  reset(clearTrial=true,keepRuins=false){
    this.env.invalidateVisibility?.();
    if(this.boss){
      this.boss.close();this.boss=null;
      for(const c of this.chests)c.o.visible=true;
    }
    this.physics.reset();this.castle.reset();this.broken=0;this.rites.reset();
    if(keepRuins&&this.env.rift)this.ruins.gravity=null;
    else this.ruins.reset();
    this.stopped=this.shield=this.lamp=0;this.walls=[];this.near=null;this.form=null;this.fullStop=0;
    this.health=100;this.score=0;this.wave=0;this.trialTime=0;this.nextWave=0;
    this.shots.forEach(b=>b.o.removeFromParent());this.shots=[];
    this.incoming=[];
    if(clearTrial)this.combat=false;
    for(const a of this.actors){
      a.inTrial=false;a.maxHP=a.big?230:125;restore(a);
    }
  }
  startTrial(){
    this.reset();this.combat=true;this.wave=1;this.roundAge=0;this.trialTime=0;
    this.spawnWave();
  }
  startBoss(){
    this.reset();this.combat=true;this.wave=1;this.roundAge=0;
    for(const a of this.actors)a.root.visible=false;
    this.boss=new OwlFight(this,this.models['eclipse-owl']);
    for(const c of this.chests)c.o.visible=false;
  }
  spawnWave(){
    this.incoming.length=0;
    const layout=[[0,2,1],[0,2,3,1],[0,1,2,3,4]][this.wave-1];
    this.shots.forEach(b=>b.o.removeFromParent());this.shots=[];
    for(const a of this.actors){
      a.inTrial=layout.includes(a.index);
      if(!a.inTrial){
        if(a.index<5)a.root.visible=false;
        continue;
      }
      this.physics.clearOwner(a);a.maxHP=a.big?165+this.wave*22:65+this.wave*15;
      restore(a);
      a.fire=1.3+Math.abs(a.index-2)*.55;
    }
    this.roundAge=0;this.nextWave=0;
    this.callbacks.wave?.(this.wave);
  }
  endTrial(victory){
    const detail={victory,score:this.score,wave:this.wave,time:this.trialTime};
    if(this.boss)Object.assign(detail,{boss:true,breaks:this.boss.breaks,reflects:this.boss.reflects});
    this.reset();this.callbacks.finish?.(detail);
  }
  openChest(){
    const c=this.near;
    if(!c||c.opened)return false;
    c.opened=true;this.found.add(c.i);saveSetting(this.treasureKey,[...this.found]);
    this.callbacks.chest?.(c,this.found.size);
    this.near=null;return true;
  }
  choose(camera,uv,spell,{assist=false,eye=null}={}){
    const ray=new T.Raycaster();
    ray.setFromCamera(new T.Vector2(uv.x*2-1,1-uv.y*2),camera);
    const player=(eye||camera.position).clone(),dir=ray.ray.direction.clone(),sight=camera.position;
    const inset=eye?Math.max(0,player.clone().sub(sight).dot(dir)):0;
    if(eye)ray.near=Math.max(.1,inset-.28);
    let best=null,distance=Infinity,nearby=null,score=Infinity;
    const snap=spell.id==='verdant'||spell.id==='disarm'||spell.id==='stone'?.167:.102;
    for(const a of this.actors){
      if(!a.root.visible||a.vanished)continue;
      const center=targetAt(a);
      const to=center.clone().sub(player),d=to.dot(dir);
      if(d<.6||d>63)continue;
      if(this.combat&&!a.inTrial)continue;
      const projection=project(center,camera);
      if(!projection.visible)continue;
      const deviation=hypot((projection.x-uv.x)*camera.aspect,(projection.y-uv.y)*.8);
      const closest=ray.ray.distanceToPoint(center);
      if(assist&&projection.x>0&&projection.x<1&&projection.y>0&&projection.y<1){
        const cost=deviation+.013*center.distanceTo(player)+((a.disarmed||!a.limbs.Weapon)&&spell.id==='disarm'?.56:0);
        if(cost<score){score=cost;nearby=a}
      }
      const wings=a.boss&&closest<4.1&&Math.abs(player.y+dir.y*d-center.y)<1.35;
      if(deviation>snap&&closest>a.radius*1.3&&!wings)continue;
      const weight=deviation+.00063*d+((a.disarmed||a.big)&&spell.id==='disarm'?.065:0);
      if(weight<distance){distance=weight;best=a}
    }
    const surface=!this.boss&&strikesBuilding(spell.id)&&spell.id!=='repel'?this.ruins.pick(ray):null;
    let at,block=null;
    let keep=surface?.block===this.ruins.castle;
    if(surface&&best&&surface.distance<sight.distanceTo(targetAt(best))-.36)best=null;
    if(!best&&nearby&&(!surface||!strikesBuilding(spell.id))&&!['fetch','light','shield','gate'].includes(spell.id)){
      best=nearby;dir.copy(targetAt(best)).sub(player).normalize();
    }
    if(best)at=targetAt(best);
    else{
      let hit=false;
      for(let d=inset+1;d<=(surface?.distance??inset+52);d+=.45){
        const x=sight.x+dir.x*d,z=sight.z+dir.z*d;
        if(Math.abs(x)>this.env.bounds||Math.abs(z)>this.env.bounds)break;
        // The ray pick already knows which bridge section or roof it hit.
        // Only the lower terrain can occlude it, not its own foot collider.
        const g=surface&&this.env.terrain?this.env.terrain(x,z):this.env.ground(x,z,sight.y+dir.y*d);
        if(sight.y+dir.y*d<=g+.25){at=v3(x,g+.22,z);hit=true;break}
      }
      if(!hit&&surface){
        block=surface.block;at=surface.point.clone().addScaledVector(dir,-.12);
      }else if(!hit){
        at=sight.clone().addScaledVector(dir,inset+18);
        at.x=clamp(at.x,-this.env.bounds,this.env.bounds);
        at.z=clamp(at.z,-this.env.bounds,this.env.bounds);
        at.y=this.env.ground(at.x,at.z,at.y)+.57;
      }
    }
    if(eye&&!bodySelf.includes(spell.id)&&!spell.domain){
      const delta=at.clone().sub(player),length=delta.length();
      if(length>.04){
        dir.copy(delta).normalize();
        // Camera offset should never allow a bolt through a corner.
        if(strikesBuilding(spell.id)&&length>1&&!this.boss){
          const obstructed=this.ruins.pick(new T.Raycaster(player,dir,.16,length),length-.26);
          if(obstructed&&obstructed.block!==block){
            best=null;block=obstructed.block;keep=block===this.ruins.castle;at=obstructed.point.clone().addScaledVector(dir,-.12);
          }
        }
      }
    }
    if(spell.id==='wall'){
      at=player.clone().addScaledVector(dir,5.25);at.y=this.env.ground(at.x,at.z,player.y);
    }
    if(spell.domain||bodySelf.includes(spell.id)||['heal','shield','light','time','repel'].includes(spell.id)){
      at=player.clone();at.y=this.env.ground(at.x,at.z,player.y)+.35;
      if(spell.domain||bodySelf.includes(spell.id)){best=null;block=null}
    }
    if(spell.id==='gate'){
      at=player.clone().addScaledVector(dir,3.75);at.y=this.env.ground(at.x,at.z,player.y)+1.78;
    }
    const close=this.active.filter(a=>!a.vanished&&flatDist(at,a.root.position)<Math.max(3.5,spell.radius)+a.radius);
    close.sort((a,b)=>flatDist(a.root.position,at)-flatDist(b.root.position,at));
    const locked=close.slice(0,5),other=locked.map(a=>targetAt(a));
    return {at,player,dir,uv:{...uv},target:best,other,locked,keep,block,ground:this.env.ground(at.x,at.z,at.y)};
  }
  cutCastle(event){
    if(this.broken>0)return;
    this.ruins.resetBlock(this.ruins.castle);
    const {plane,dir}=event;
    const height=plane?.height??(event.s.id==='nova'?1.03:1.7);
    const m=plane?.slope??(event.s.id==='meteor'?.29:-.17);
    const sign=plane?.dir??(dir.x<0?-1:1);
    if(this.castle.cut(height,m,sign)){
      this.broken=9.8;this.ruins.sliced=true;
      this.physics.wall.collisionFilterMask=0;
      this.physics.scatter(v3(0,1,-6.8),17,1.6,dir);
      this.callbacks.collapse?.();
    }
  }
  breakApart(a,delta,force){
    if(a.vanished)return;
    a.root.updateWorldMatrix(true,true);
    for(const name of ['Base','Body','ArmL','ArmR','Head','Core','Weapon']){
      const part=a.limbs[name];
      if(!part||!part.visible)continue;
      const velocity=v3(delta.x*(force*.4)+range(-3,3),range(2.5,6.7),delta.z*(force*.4)+range(-3,3));
      this.physics.piecesFrom(part,a,velocity,true,name==='Weapon'?'sword':'part');
    }
    a.root.visible=false;a.vanished=true;a.dead=a.inTrial?Infinity:6.5;
    if(a.inTrial)this.score+=a.big?360:150;
    this.callbacks.destroy?.(a,targetAt(a));
  }
  damage(a,amount,dir,power,spell,immediate=false){
    if(a.vanished||amount<=0)return;
    this.env.invalidateVisibility?.();
    if(a.boss){this.boss?.hurtBy(amount,spell,immediate&&spell.id!=='verdant');return}
    const dmg=Math.round(amount);
    a.hp=Math.max(0,a.hp-dmg);
    if(a.inTrial)this.score+=Math.min(80,dmg);
    a.hitFlash=.22;a.kick=clamp(power*.041,.13,.7);a.glint=2.7;
    this.callbacks.number?.(a,dmg,spell);
    if(a.hp<=0||immediate){this.breakApart(a,dir,power);return}
    if(!a.freeze&&!a.stone&&!a.stun&&power>0){
      const f=power*(a.big?.49:.83);
      a.vel.addScaledVector(dir,f);
      a.vel.y=Math.min(11,Math.max(a.vel.y,spell.id==='lotus'?10:f*.41));
      a.spin+=range(-1,1)*f*.54;
    }
    a.homeWait=3.85;
  }
  dodge(p){
    const f=this.form;
    if(f?.id!=='instinct'||f.evade>0)return false;
    f.evade=1;this.score+=this.combat?40:0;
    this.callbacks.dodge?.(p);return true;
  }
  impact(event){
    const {s,at,player,dir,boost=0}=event,id=s.id,mult=1+boost*.23;
    if(id==='time')this.stopped=Math.max(this.stopped,this.boss?3.15:5.7);
    if(id==='worldStop'){
      this.stopped=this.boss?4.1:7.5;this.fullStop=this.stopped;
      event.fragments=0;return 0;
    }
    if(id==='blink'){this.callbacks.blink?.(event);event.fragments=0;return 0}
    const next=formStats[id];
    if(next){
      const [damage,push,duration]=next;
      this.form={id,s,damage,push,duration,life:duration,evade:0};
      if(id==='super4')this.health=Math.min(100,this.health+20);
      if(id==='superBlue')this.shield=Math.max(this.shield,6);
    }
    if(id==='heal'||id==='phoenix'||id==='equinox'){
      this.health=Math.min(100,this.health+(id==='heal'?58:id==='equinox'?32:22));
      if(id==='heal'&&!this.combat)for(const a of this.actors)if(flatDist(a.home,player)<18){this.physics.clearOwner(a);restore(a)}
    }
    if(id==='gate')this.callbacks.gate?.();
    if(id==='shield'||id==='guardian')this.shield=id==='shield'?8:5.3;
    if(id==='light')this.lamp=30;
    if(id==='wall'){
      const right=v3(-dir.z,0,dir.x).normalize();
      this.walls.push({at:at.clone(),right,life:6.5});
    }
    if(id==='repel'||id==='guardian'||id==='red'){
      for(const b of this.shots)if(!b.reflected&&flatDist(b.o.position,id==='red'?at:player)<(id==='red'?10:16)){
        if(b.owl&&this.boss)b.v.copy(this.boss.center).sub(b.o.position).normalize().multiplyScalar(19);
        else b.v.negate().multiplyScalar(2.1);
        b.reflected=true;
      }
    }
    if(!this.env.rift&&['cut','shura','kiDisc'].includes(id)&&flatDist(player,{x:0,z:-10})<47&&(event.keep||dir.z<-.32&&Math.abs(at.x)<8.8&&at.z<6))this.cutCastle(event);
    event.fragments=this.boss?0:this.ruins.impact(event);
    if(this.ruins.castle.ruined){
      this.broken=this.ruins.castle.life;this.physics.wall.collisionFilterMask=0;
    }
    const field=this.rites.contact(event);
    if(s.domain)return field;
    this.physics.effect(s,at,dir,player,mult);
    if(s.mudra||s.sequence||s.school==='body'||['nova','meteor','kirin','fireball','spiral','repel','dragon','wall','shuriken','lotus','phoenix'].includes(id))
      this.physics.scatter(at,id==='nova'?34:id==='meteor'?25:next?22:13,s.force*.08,dir,next?.33:1);
    const line=(event.path?.aim||dir).clone();line.y=0;line.normalize();
    let hits=0;
    for(const a of this.actors){
      if(a.vanished||!a.root.visible)continue;
      const p=a.root.position;
      const d=flatDist(at,p);
      const x=p.x-player.x,z=p.z-player.z,along=x*line.x+z*line.z,perp=Math.abs(x*line.z-z*line.x);
      const cut=id==='cut'&&along>0&&along<32&&perp<12.4;
      const through=event.path&&along>0&&along<event.path.reach&&perp<event.path.width+a.radius&&
        Math.abs(player.y+event.path.aim.y*along/Math.max(.13,Math.hypot(event.path.aim.x,event.path.aim.z))-p.y-a.height*.5)<event.path.width+a.height*.5;
      const pierce=through||['chidori','ember','phoenix','guardian','tide','dismantle'].includes(id)&&along>0&&along<Math.min(35,flatDist(player,at)+4.2)&&perp<(id==='chidori'?1.36:2.65);
      if(!cut&&!pierce&&d>s.radius*mult+a.radius)continue;
      if(['verdant','disarm','stun'].includes(id)&&event.target&&a!==event.target)continue;
      if(!s.damage||['fetch','light','time','shield','heal','gate'].includes(id))continue;
      collect(this,event,a);
      const radial=vec(p).sub(at);radial.y=0;radial.normalize();
      const delta=line.clone().lerp(radial,next||id==='repel'||id==='red'?1:id==='cut'||through?.06:.58).normalize();
      if(delta.length()<.2)delta.copy(line);
      const intensity=event.target===a||pierce||cut?1:clamp(1-.54*d/Math.max(1,s.radius*mult),.45,1);
      let broken=(a.stone>0&&id!=='stone')||id==='verdant'||id==='hakai'&&!a.boss&&d<2.6;
      if(id==='disarm'&&!a.disarmed&&a.limbs.Weapon){
        const w=a.limbs.Weapon;
        this.physics.piecesFrom(w,a,v3(-4*line.z+line.x,7.4,4*line.x+line.z),false,'sword');
        w.visible=false;a.disarmed=true;a.bind=11;
      }
      if(id==='stun')a.stun=4;
      if(id==='blackFlash')a.stun=a.boss?.66:1.95;
      if(id==='red'&&a.link?.id==='blue')a.link=null;
      if(id==='thunderCage')a.stun=a.boss?1.16:4.8;
      if(id==='stone')a.stone=4.9;
      if(id==='frost')a.freeze=4.75;
      if(id==='tide'||id==='dragon'){a.burn=0;a.scorch=0;a.wet=6.4}
      if(['eclipse','ember','fireball'].includes(id)){a.wet=0;a.burn=id==='eclipse'?4.7:3.75;a.scorch=.68;a.burnSpell=s}
      if(['gravity','lift','rift','cyclone','blue'].includes(id)){
        a.link={id,center:at.clone(),age:0,phase:Math.atan2(p.z-at.z,p.x-at.x),distance:clamp(d,.71,4.5),duration:{gravity:5.2,rift:2.2,cyclone:4.4,lift:4.4,blue:3.7}[id]};
      }
      a.status=timedActions[id]||(a.wet>0?'浸湿':'');
      if(id==='blue')a.status='收束';
      if(id==='blackFlash')a.status='震晕';
      const force=s.force*mult*intensity*(next?1:this.form?.push||1);
      const amount=s.damage*intensity*mult*(next?1:this.form?.damage||1);
      if(barrages[id]&&!broken&&event.locked?.includes(a)){
        const times=strikeTimes(id,event.locked.indexOf(a),event.locked.length);
        for(let i=0;i<times.length;i++){
          const dmg=divideDamage(amount,times.length,i);
          const push=force*(i===times.length-1?.7+.3/times.length:.3/times.length);
          if(times[i]<.001)this.damage(a,dmg,delta,push,s);
          else this.incoming.push({a,dmg,delta,push,s,delay:times[i],generation:a.generation});
        }
      }else this.damage(a,amount,delta,force,s,broken);
      hits++;
      if(id==='verdant'&&!event.target)break;
    }
    resonate(this,event);
    return hits;
  }
  blocked(p,r=.3){
    return this.walls.some(w=>{
      const dx=p.x-w.at.x,dz=p.z-w.at.z;
      return Math.abs(dx*w.right.x+dz*w.right.z)<3.75+r&&Math.abs(dx*w.right.z-dz*w.right.x)<.57+r&&p.y<w.at.y+3.35;
    });
  }
  slideRig(a,oldX,oldZ){
    const p=a.root.position,v=a.vel,r=a.radius*.72;
    if(this.blocked(p,r)){p.x=oldX;p.z=oldZ;v.x*=-.28;v.z*=-.28}
    if(this.env.solidAt?.(p.x,p.y,p.z,r,a.height)){
      p.x=oldX;p.z=oldZ;v.x*=-.28;v.z*=-.28;
    }
    if(!this.env.rift&&!this.broken&&p.y<6.5&&Math.abs(p.x)<4.43+r&&p.z>-13.56-r&&p.z<-7.35+r){
      if(oldZ>=-7.35+r||oldZ< -13.56-r){
        p.z=oldZ>=-7.35+r?-7.35+r:-13.56-r;v.z*=-.34;
      }else{
        p.x=Math.sign(oldX||1)*(4.43+r);v.x*=-.34;
      }
      a.kick=Math.max(a.kick,.24);
    }
    const limit=this.env.bounds-r;
    p.x=clamp(p.x,-limit,limit);p.z=clamp(p.z,-limit,limit);
  }
  shoot(a,player){
    const group=new T.Group();group.add(new T.Mesh(orbGeo,orbMat),new T.Mesh(ringGeo,ringMat));
    group.position.copy(targetAt(a));
    const velocity=player.clone().sub(group.position);velocity.y-=.45;
    const speed=5.25+this.wave*.93;
    group.lookAt(player);this.scene.add(group);
    this.shots.push({o:group,age:0,v:velocity.normalize().multiplyScalar(speed),from:a,reflected:false});
    this.callbacks.fire?.(group.position);
  }
  updateShots(dt,player){
    for(let i=this.shots.length-1;i>=0;i--){
      const b=this.shots[i],p=b.o.position;
      if(this.rites.frozen(p))continue;
      b.age+=dt;
      if(b.owl){
        if(b.reflected&&this.boss)b.v.lerp(this.boss.center.sub(p).normalize().multiplyScalar(19),clamp(dt*12));
        b.o.lookAt(p.clone().add(b.v));b.o.rotateZ(b.age*9);
      }else b.o.rotation.z+=dt*6;
      p.addScaledVector(b.v,dt);
      let gone=b.age>6||this.blocked(p,.14)||p.y<this.env.ground(p.x,p.z,p.y);
      if(!gone&&b.reflected){
        const target=this.trialActors.find(a=>targetAt(a).distanceTo(p)<a.radius+.45);
        if(target){this.damage(target,79,b.v.clone().normalize(),12,{id:'reflect',light:'#ffdb7a'});gone=true}
      }else if(!gone&&flatDist(p,player)<(this.shield>0||this.rites.ward(player)?1.88:.78)&&Math.abs(p.y-player.y+.62)<1.46){
        if(this.shield>0||this.rites.ward(player)){this.callbacks.defend?.(p.clone());this.score+=35}
        else if(this.dodge(p.clone())){gone=true}
        else{this.health=Math.max(0,this.health-(b.damage??(b.from.big?15:9)));this.callbacks.hurt?.(p.clone())}
        gone=true;
      }
      if(gone){b.o.removeFromParent();if(this.shots[i]===b)this.shots.splice(i,1)}
      if(!this.shots.length)break;
    }
  }
  advanceRig(a,dt,player){
    const {root,limbs,vel}=a;
    if(a.vanished){
      a.dead-=dt;
      if(a.dead<=0&&!a.inTrial){this.physics.clearOwner(a);restore(a);a.restore=.47}
      return;
    }
    if(!root.visible)return;
    const p=root.position;
    a.hitFlash=Math.max(0,a.hitFlash-dt);a.glint=Math.max(0,a.glint-dt);a.restore=Math.max(0,a.restore-dt);
    if(a.disarmed&&(a.bind-=dt)<=0&&!a.inTrial){
      a.disarmed=false;if(limbs.Weapon)limbs.Weapon.visible=true;this.physics.clearOwner(a);
    }
    if(a.burn>0){
      a.burn-=dt;a.scorch-=dt;
      if(a.scorch<0){a.scorch=.71;this.damage(a,a.burnSpell.id==='eclipse'?16:8,v3(),0,a.burnSpell);if(a.vanished)return}
    }
    a.wet=Math.max(0,a.wet-dt);
    a.freeze=Math.max(0,a.freeze-dt);a.stun=Math.max(0,a.stun-dt);a.stone=Math.max(0,a.stone-dt);
    const fixed=a.freeze>0||a.stone>0;
    a.ice.visible=a.freeze>0;
    const pale=clamp(a.stone*4),flash=clamp(a.hitFlash*5);
    const tinted=pale>0||flash>0||fixed||a.burn>0;
    if(tinted||a._tinted)for(const m of a.materials){
      m.color.copy(m.userData.normal);
      if(pale>0)m.color.lerp(tempStone,pale);
      m.emissive.copy(m.userData.baseEmit);m.emissiveIntensity=m.userData.intensity;
      if(flash>0||a.burn>0){m.emissive.setRGB(1,.22,.024);m.emissiveIntensity=.12+flash*.87}
      else if(fixed){m.emissive.setRGB(.08,.17,.23);m.emissiveIntensity=.43}
    }
    if(a.batchParts&&a._tinted!==tinted){
      for(const o of a.batchParts){
        o.userData.tintActive=tinted;
        if(tinted||this.env.quality!=='low')o.layers.enable(0);else o.layers.disable(0);
      }
    }
    a._tinted=tinted;
    if(fixed){vel.set(0,0,0);return}
    const g=this.env.ground(p.x,p.z,p.y);
    const distance=flatDist(player,p);
    const oldX=p.x,oldZ=p.z;
    a.homeWait=Math.max(0,a.homeWait-dt);
    if(a.link){
      const f=a.link;f.age+=dt;
      if(f.id==='blue'){
        const angle=f.phase+f.age*3.47,r=.86+.46*(a.index%2)+f.distance*Math.exp(-f.age*6.5);
        p.x=damp(p.x,f.center.x+cos(angle)*r,12,dt);p.z=damp(p.z,f.center.z+sin(angle)*r,12,dt);
        p.y=damp(p.y,Math.max(g+.59,f.center.y-.14)+.41*sin(2*angle),7,dt);root.rotation.y+=dt*2.2;
      }else if(f.id==='lift'){
        p.y=damp(p.y,g+3.05+sin(f.age*3)*.3,4,dt);root.rotation.y+=dt*.86;
      }else{
        const spin=f.id==='cyclone'?3.85:f.id==='rift'?5.4:1.66;
        const r=mix(f.distance,f.id==='cyclone'?2.4:.94,clamp(f.age*1.7));
        const angle=f.phase+f.age*spin;
        p.x=damp(p.x,f.center.x+cos(angle)*r,11,dt);
        p.z=damp(p.z,f.center.z+sin(angle)*r,11,dt);
        p.y=damp(p.y,g+(f.id==='gravity'?.9:1.2+Math.min(f.age*1.2,3.4))+.4*sin(angle),5,dt);
        root.rotation.y+=dt*spin;
      }
      vel.set(0,0,0);
      if(f.age>=f.duration){if(f.id==='rift')vel.set(range(-6,6),9,range(-5,5));a.link=null;a.homeWait=2.7}
    }else{
      vel.y-=18.5*dt;
      p.addScaledVector(vel,dt);
      const ground=this.env.ground(p.x,p.z,p.y);
      if(p.y<=ground){
        p.y=ground;
        if(vel.y< -6){a.kick+=.24;vel.y=-vel.y*.24}
        else vel.y=0;
        vel.x*=Math.exp(-dt*5);vel.z*=Math.exp(-dt*5);
      }else{vel.x*=Math.exp(-dt*1.03);vel.z*=Math.exp(-dt*1.03)}
      if(a.inTrial&&a.stun<=0&&p.y-ground<.12&&distance>.95){
        root.rotation.y=Math.atan2(player.x-p.x,player.z-p.z);
        const speed=(a.big?.91:.65)*dt*(a.disarmed?1.7:1);
        if(distance>(a.disarmed?1.6:5.2)){
          const target=p.clone().addScaledVector(temp.copy(player).sub(p).normalize(),speed);
          if(!this.blocked(target,.5))p.copy(target);
        }
        a.fire-=dt;
        if(a.fire<0){
          a.fire=(a.big?2.9:3.45)+random(a.index+this.time)*1.4;
          if(!a.disarmed||distance<2.3)this.shoot(a,player);
        }
      }else if(!a.inTrial&&!a.homeWait&&flatDist(p,a.home)>.03){
        p.x=damp(p.x,a.home.x,1.35,dt);p.z=damp(p.z,a.home.z,1.35,dt);p.y=Math.max(p.y,this.env.ground(p.x,p.z,p.y));
      }
      a.spin*=Math.exp(-dt*4);root.rotation.y+=a.spin*dt;
      if(!a.inTrial&&Math.abs(a.spin)<.2)root.rotation.y=damp(root.rotation.y,a.yaw,2.35,dt);
    }
    if(oldX!==p.x||oldZ!==p.z)this.slideRig(a,oldX,oldZ);
    a.kick*=Math.exp(-dt*4.7);
    const sway=Math.sin(this.motion*1.9+a.index*2);
    const body=limbs.Body;
    const k=a.kick*(.67+.35*Math.sin(this.motion*19));
    if(body){
      body.rotation.x=damp(body.rotation.x,a.stun>0?-1.37:-k+.026*sway,10,dt);
      body.rotation.z=.025*sway+.2*k;
      if(a.big)body.position.y=body.userData.restPos.y+.128*sway+.12;
    }
    if(limbs.Head)limbs.Head.rotation.y=.17*sin(this.motion*1.34+a.index*.7)+k*.55;
    if(limbs.ArmL)limbs.ArmL.rotation.x=.1*sway-k;
    if(limbs.ArmR)limbs.ArmR.rotation.x=-.092*sway-k-.14-(a.inTrial?clamp(.66-a.fire)*1.3:0);
    root.scale.setScalar(a.restore>0?clamp(1-a.restore/.5,.01,1):1);
    if(!a.link&&!a.freeze&&!a.stun&&!a.stone&&!a.burn)a.status=a.disarmed?'缴械':a.wet?'浸湿':'';
  }
  update(dt,player,feet=player){
    this.time+=dt;
    if(this.form){
      this.form.life-=dt;this.form.evade=Math.max(0,this.form.evade-dt);
      if(this.form.life<=0)this.form=null;
    }
    if(this.fullStop>0)this.fullStop=Math.max(0,this.fullStop-dt);
    this.rites.update(this.fullStop>0?0:dt);
    this.stopped=Math.max(0,this.stopped-dt);this.shield=Math.max(0,this.shield-dt);this.lamp=Math.max(0,this.lamp-dt);
    this.ruins.update(dt*this.timeScale,feet);
    if(this.broken>0&&!this.ruins.sliced){
      this.broken=this.ruins.castle.ruined?this.ruins.castle.life:0;
      if(!this.broken){this.physics.wall.collisionFilterMask=-1;this.callbacks.rebuild?.()}
    }
    if(this.ruins.sliced&&(this.broken-=dt*this.timeScale)<=0){
      if(Math.abs(player.x)<5.22&&player.z>-14.05&&player.z<-6.2)this.broken=.85;
      else{this.broken=0;this.ruins.sliced=false;this.castle.reset();this.physics.wall.collisionFilterMask=-1;this.callbacks.rebuild?.()}
    }
    this.walls=this.walls.filter(w=>(w.life-=dt)>0);
    this.near=null;
    const lite=this.env.mobile&&this.env.quality==='low';
    for(const c of this.chests){
      c.o.visible=!this.boss&&(!lite||flatDist(player,c.where)<=34);
      if(!c.opened&&flatDist(player,c.where)<3.3&&(!this.env.rift||Math.abs(feet.y-c.where.y)<2.9))this.near=c;
      if(c.lid&&c.opened)c.lid.rotation.x=damp(c.lid.rotation.x,-1.65,5.8,dt);
    }
    const run=dt*this.timeScale;
    this.motion+=run;this.castle.update(this.motion,run);this.physics.update(run);
    if(run){
      if(this.incoming.length)this.incoming=this.incoming.filter(h=>{
        if(h.a.vanished||h.a.generation!==h.generation)return false;
        if((h.delay-=run)>0)return true;
        this.damage(h.a,h.dmg,h.delta,h.push,h.s);
        return false;
      });
      const radius=lite?30:42;
      for(const a of this.actors){
        if(a.boss||this.boss)continue;
        if(!a.inTrial&&!a.vanished&&flatDist(player,a.home)>radius&&flatDist(player,a.root.position)>radius){a.root.visible=false;continue}
        if(!a.vanished&&!(this.combat&&a.index<5&&!a.inTrial))a.root.visible=true;
        if(!a.vanished&&this.rites.frozen(a.root.position)){
          a.status='无量空处';a.hitFlash=Math.max(0,a.hitFlash-run);continue;
        }
        if(a.status==='无量空处')a.status='';
        this.advanceRig(a,run,player);
      }
      if(this.boss)this.boss.turn(run*(this.boss.state!=='ending'&&this.rites.frozen(this.boss.actor.root.position)?.34:1),player);
      this.updateShots(run,player);
    }
    if(this.combat){
      this.trialTime+=dt;this.roundAge+=dt;
      if(this.boss){
        if(this.boss.state==='ending'){
          if(this.boss.remaining<=0)this.endTrial(true);
        }else if(this.health<=0||this.trialTime>120)this.endTrial(false);
        return;
      }
      if(this.health<=0||this.trialTime>120)return this.endTrial(false);
      if(!this.trialActors.length){
        if(!this.nextWave)this.nextWave=2.3;
        if((this.nextWave-=dt)<=0){
          if(this.wave>=3)return this.endTrial(true);
          this.wave++;this.spawnWave();
        }
      }
    }
  }
}
const tempStone=new T.Color('#9295a1');
