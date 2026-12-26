// The director uses a separate render camera. Projectiles, aiming, physics,
// microphone timing and navigation always stay in the player's frame.
import * as T from 'three';
import {v3,clamp,mix,ease,smooth,project,cos,sin} from './utils.js';
import {formIds} from './body-index.js';
import {Champion} from './champion.js';
import {ChaseCamera} from './chase.js';
import {byId} from './grimoire.js';

const up=v3(0,1,0);
const supported=s=>s?.school==='body'&&!['worldStop','blink'].includes(s.id);
export class Director{
 constructor(g){
   this.g=g;this.hero=new Champion(g.scene,g.hands.wand);this.camera=g.camera.clone();
   this.visible=this.following=this.shot=false;this.last=null;this.post={};
   this.chase=new ChaseCamera(g);this.gameplay=g.camera.clone();this.canFollow=false;
   this.idle={id:'rest',hit:.22,school:'seal',light:'#fffcc5',dark:'#17bfff'};
 }
 allowed(s,source){
   const g=this.g,policy=g.settings.cinema;
   return !g.demo?.overrideCamera&&supported(s)&&(source==='demo'&&policy!=='off'||source==='body'&&policy==='always');
 }
 plan(e){
   const shot=this.allowed(e.s,e.source);
   if(!shot&&(!this.canFollow||e.s.school!=='body'))return;
   const fwd=(e.path?.aim||e.dir).clone();fwd.y=0;
   if(fwd.lengthSq()<.0001)return;
   fwd.normalize();
   const foot=e.player.clone().addScaledVector(up,-this.g.nav.eye);
   const cannon=e.s.id==='beamCannon',sword=e.s.id==='excalibur';
   const socket=foot.clone().addScaledVector(fwd,sword?.91:1.067);
   socket.y+=sword?1.06:1.54;
   if(cannon)socket.addScaledVector(fwd.clone().cross(up),.145);
   const duration=formIds.includes(e.s.id)?2.55:Math.max(2.3,e.s.hit+1.81);
   e.directed={foot,fwd,socket,duration};
   if(shot)this.last=e;
 }
 cancel(){
   this.last=null;this.hero.root.visible=this.visible=this.shot=this.following=false;
 }
 get aimCamera(){return this.canFollow?this.gameplay:this.g.camera}
 get viewCamera(){return this.visible?this.camera:this.g.camera}
 switchView(){
   this.chase.reset();this.last=null;
   if(this.g.demo)this.g.demo.overrideCamera=true;
   this.bypass=this.g.active;
   this.update(0);
 }
 aim(){
   if(this.chase.inspecting){
     this.chase.cancel();this.chase.distance=1;
     this.canFollow=this.chase.update(this.gameplay,0);
   }
   return this.aimCamera;
 }
 origin(){
   if(!this.following||this.hero.charging)return null;
   return this.hero.root.localToWorld(this.hero.muzzle.clone());
 }
 follow(dt){
   const {g,hero}=this;
   this.shot=false;
   this.following=this.visible=hero.root.visible=this.canFollow;
   if(!this.canFollow)return null;
   this.camera.copy(this.gameplay);
   const root=hero.root,n=g.nav,form=g.arena.form;
   root.position.copy(n.position);root.rotation.y=n.heading;
   const e=g.active;
   const rehearsing=g.demo&&!g.demo.launched,preview=rehearsing&&g.spell.school==='body';
   const gauge=!g.demo&&g.bodyCast.status;
   const active=e?.s.school==='body'&&e.age<(formIds.includes(e.s.id)?1.35:1.96);
   const primed=gauge?.id&&gauge.progress>.012;
   const action=!!(active||preview||primed);
   const casting=active?e.s:primed?byId[gauge.id]:g.spell;
   const age=active?e.age:primed||preview?-1:e?.age??-1;
   const charge=primed?gauge.progress:preview?clamp(1-g.demo.delay/g.demo.lead):g.charge;
   const s=action?casting:Object.assign(this.idle,{hit:casting.hit,school:casting.school,light:casting.light,dark:casting.dark});
   const inverse=root.quaternion.clone().invert();
   const view=inverse.clone().multiply(this.camera.quaternion);
   const tracked=!g.demo&&g.mode==='wand'&&g.vision.active&&g.frame?.wand&&performance.now()-g.frame.time<280?g.frame.wand:null;
   const hit=e&&e.age<e.s.hit+.18&&casting.school==='wand'?e.at:null;
   const aim=hit||tracked&&v3(tracked.x*2-1,1-tracked.y*2,.5).unproject(this.camera)
     .sub(this.camera.position).normalize().multiplyScalar(17).add(this.camera.position);
   const wandRay=aim?aim.clone().sub(root.position).applyQuaternion(inverse):null;
   const height=Math.max(0,n.position.y-g.world.ground(n.position.x,n.position.z,n.position.y));
   hero.pose(g.t,s,age,charge,view,g.settings.calm,{nav:n,dt,form,action,moving:n.moving,
      wand:!action&&casting.school==='wand',tracked:!!tracked,wandRay,height,fluid:n.water});
   return this.camera;
 }
 // Select one unobstructed side for each cut before the camera moves.
 // Predict the full wind-up arc to avoid a mid-shot switch at a sign or
 // lamp post. Only rendering changes; the aiming camera never moves.
 frameCityShot(local,target,phase,s,owner,dt){
   const root=this.hero.root,p=root.position,id=s.id;
   const sternum=v3(p.x,p.y+1.33,p.z),eyes=v3(p.x,p.y+2.06,p.z);
   const global=q=>q.applyQuaternion(root.quaternion).add(p);
   const test=to=>Math.min(this.chase.limit(sternum,to),this.chase.limit(eyes,to));
   const transform=(q,pose)=>{q.x*=pose.sign;if(pose.turn)q.applyAxisAngle(up,pose.turn);return q};
   let pose=this.urbanShot;
   if(!pose||pose.phase!==phase||pose.owner!==owner||pose.id!==id){
     let end;
     if(phase===0)end=v3(.43,1.25,-4.26);
     else if(phase===1)end=id==='excalibur'?v3(4.09,1.22,-2.24):id==='shura'?v3(-1.62,1.23,-3.21):v3(1.37,1.2,-3.35);
     else end=v3(Math.sign(local.x)*7.06,2.35,3.05);
     let best=-Infinity;
     const candidate={};
     for(const turn of [0,-.42,.42,-.91,.91])for(const sign of [1,-1]){
       if(best>.998)break;
       Object.assign(candidate,{sign,turn});
       let score=1;
       for(const k of [0,1,.5,.25,.75]){
         const ray=local.clone().lerp(end,k);
         score=Math.min(score,test(global(transform(ray,candidate))));
         if(score<best)break;
       }
       score-=Math.abs(turn)*.084+(sign<0?.013:0);
       if(score>best){best=score;pose=this.urbanShot={owner,phase,sign,turn,id,ratio:1}}
     }
   }
   transform(local,pose);target.x*=pose.sign;
   const pos=global(local),focus=global(target);
   const free=test(pos);
   pose.ratio=free<pose.ratio?free:mix(pose.ratio,free,Math.min(1,dt*5));
   if(pose.ratio<.999){
     pos.lerp(sternum,1-pose.ratio);
     focus.lerp(sternum,1-pose.ratio);
   }
   return {pos,focus,usable:pos.distanceToSquared(sternum)>2.08};
 }
 update(dt=0){
   const g=this.g;
   this.canFollow=this.chase.update(this.gameplay,dt);
   const lead=g.demo&&!g.demo.launched&&this.allowed(g.spell,'demo');
   const live=g.active?.directed&&g.active!==this.bypass?g.active:null;
   const held=this.last;
   const e=lead?null:live||held;
   const active=!!(lead||e&&this.allowed(e.s,e.source)&&
      (e.source==='demo'?g.demo&&g.demo.launched:e===g.active&&e.age<e.directed.duration));
   if(!active){this.urbanShot=null;return this.follow(dt)}
   this.hero.root.visible=this.visible=this.shot=true;this.following=false;
   const s=e?.s||g.spell,id=s.id;
   const age=lead?-g.demo.delay:e.age;
   const charge=lead?clamp(1-g.demo.delay/g.demo.lead):1;
   const root=this.hero.root,pose=g.nav.position,face=e?.directed.fwd||g.camera.getWorldDirection(v3()).setY(0).normalize();
   root.position.copy(e?.directed.foot||pose);
   root.rotation.y=Math.atan2(-face.x,-face.z);
   const camera=this.camera;camera.aspect=g.camera.aspect;
   const narrow=clamp((1.4-camera.aspect)/.8),calm=g.settings.calm;
   const power=formIds.includes(id),sword=id==='excalibur',cut=id==='shura',spirit=id==='spiritBomb';
   const stab=id==='hakai'||id==='beamCannon'||id==='kiDisc';
   const k=lead?0:clamp(age/s.hit),blast=lead?0:ease((age-s.hit+.07)/.74);
   const move=calm?0:1;
   const local=v3(),target=v3();
   let fov=49;
   if(power){
     const orbit=1.28-.41*charge-.79*move*ease(age/2.33);
     const dist=3.88-.56*charge+.96*blast;
     local.set(Math.sin(orbit)*dist,1.39-.38*charge+.17*blast,-Math.cos(orbit)*dist);
     target.set(0,1.256+.097*charge+.08*blast,0);
     fov=45.3+8*blast;
   }else if(age<(sword?.24:cut?.092:.162)){
     // Close-up on the wind-up, then an edit on the forward motion.
     const q=smooth(charge);
     const dist=sword?5.11-.45*q:spirit?4.98:3.97-.39*q;
     const az=sword?.51+.56*q:cut?-1.08+.61*q:.09+.3*q;
     local.set(Math.sin(az)*dist,sword?.94+.28*q:spirit?1.08:1.62-.42*q,-Math.cos(az)*dist);
     target.set(cut?-.13:sword?0:.171,sword?1.56+.44*q:spirit?1.88:1.15,-.176);
     fov=sword?52.5:47.2;
   }else{
     const pan=move*smooth((age-.2)/2.38),fast=move*ease((age-.24)/1.43);
     const distance=4.39+1.37*fast+pan*1.34;
     const x=(cut?-1:1)*(sword?5.34+fast*1.42:distance);
     local.set(x,(spirit?2.2:1.32)+.51*fast+.51*pan,(sword?1.71:1.49)+fast*1.02+pan*.56);
     target.set(0,spirit?3.05:sword?1.88:1.48,-(2.5+2.11*fast+1.47*pan));
     fov=(sword?55.9:spirit?58:cut?54.2:52.3)+blast*1.76;
     if(stab)target.y+=.059;
   }
   if(narrow){
     local.multiplyScalar(1+.64*narrow);
     local.y=mix(local.y,target.y,narrow*.58);
     if(!power&&k>.24)local.z+=3.7*narrow;
   }
   const point=p=>p.applyQuaternion(root.quaternion).add(root.position);
   let at;
   if(g.world.rift){
     const phase=power?0:age<(sword?.24:cut?.092:.162)?1:2;
     const rig=this.frameCityShot(local,target,phase,s,g.demo||e,dt);
     if(!rig.usable)return this.follow(dt);
     at=rig.focus;camera.position.copy(rig.pos);
   }else{
     at=point(target);camera.position.copy(point(local));
   }
   // The free-roam demo can be triggered on a slope or at the waterline.
   camera.position.y=Math.max(camera.position.y,g.world.ground(camera.position.x,camera.position.z,g.nav.position.y)+.68);
   camera.fov=fov+5*narrow;camera.updateProjectionMatrix();
   camera.lookAt(at);
   const shake=calm?0:g.fx.post.shake;
   camera.rotateZ(.0028*shake*cos(g.t*53));camera.position.y+=.024*shake*sin(g.t*77);
   camera.updateMatrixWorld(true);
   const localView=root.quaternion.clone().invert().multiply(camera.quaternion);
   this.hero.pose(g.t,s,age,charge,localView,calm);
   const q=e&&!power?project(e.at,camera):{x:.5,y:.53,visible:true};
   Object.assign(this.post,g.fx.post,{x:q.visible?q.x:.5,y:q.visible?q.y:.5,
     power:g.fx.post.power*.43,shock:g.fx.post.shock*.69,focus:g.fx.post.focus*.55});
   return camera;
 }
}
