import {flightForms} from './body-index.js';
import {Raycaster} from 'three';
import {damp,clamp,v3,flatDist,mix,cos,sin,PI,hypot} from './utils.js';
export class Navigator {
  constructor(world,arena,camera,sound){
    this.world=world;this.arena=arena;this.camera=camera;this.sound=sound;
    this.eye=2.15;this.heading=0;this.pitch=.016;
    this.position=v3();this.velocity=v3();
    this.down=new Raycaster(v3(),v3(0,-1,0));
    this.keys=new Set();this.stride=0;this.grounded=true;this.stick={x:0,y:0};this.bob=0;this.moving=false;
    this.setRealm(world,arena);
  }
  setRealm(world,arena){
    this.world=world;this.arena=arena;
    this.bins=new Map();
    for(const c of world.colliders){
      if(c.height<.55)continue;
      const n=c.r+.77;
      for(let x=Math.floor((c.x-n)/5);x<=Math.floor((c.x+n)/5);x++)
        for(let z=Math.floor((c.z-n)/5);z<=Math.floor((c.z+n)/5);z++){
          const k=x+z*1000;let bin=this.bins.get(k);
          if(!bin)this.bins.set(k,bin=[]);bin.push(c);
        }
    }
    this.go(this.world.spawn||'court');
  }
  go(id){
    const l=this.world.locations.find(p=>p.id===id);
    if(!l)return;
    this.world.invalidateVisibility?.();
    const p=this.position;this.release();
    this.flying=this.gliding=false;this.takeoff=this.flightBlend=this.cruise=0;
    p.set(l.x,this.world.ground(l.x,l.z,l.high?Infinity:undefined),l.z);
    this.velocity.set(0,0,0);this.stride=this.bob=0;this.grounded=true;
    this.shore=p.clone();this.lastDry=p.clone();this.submerged=0;this.water=false;
    this.heading=Math.atan2(l.x-l.lookX,l.z-l.lookZ);
    this.pitch=l.pitch||{court:.0158,falls:.113,mill:.088,grove:.067,shrine:.08,gate:.083,ridge:.087}[id]||0;
    this.smoothY=p.y;this.updateCamera(0,0,{},true);return l;
  }
  release(){
    this.keys.clear();this.stick={x:0,y:0};
    this.tapAt=-Infinity;this.tapForm=null;this.spaceHeld=0;this.takeoff=0;this.pressAt=-Infinity;
  }
  get canFly(){
    const form=this.arena.form;
    return !!form&&form.life>0&&flightForms.includes(form.id);
  }
  get flightCeiling(){return this.world.rift?72:52}
  // Require a physical release between presses. Browser key repeats do
  // not count and a tap cannot cross a teleport, menu or form change.
  pressSpace(now){
    if(this.keys.has('Space'))return;
    this.keys.add('Space');this.spaceHeld=0;this.pressAt=now;
    const interval=now-this.tapAt;
    if(this.canFly&&this.tapForm===this.arena.form&&interval>=0&&interval<=350){
      this.tapForm=null;this.tapAt=-Infinity;
      if(this.flying){this.descend();return 'land'}
      this.grounded=this.gliding=false;this.flying=true;
      this.takeoff=.33;this.velocity.y=8.4;this.sound.cue('takeoff');
      return 'rise';
    }
    this.tapAt=now;this.tapForm=this.canFly?this.arena.form:null;
    if(!this.flying)this.jump();
  }
  releaseSpace(now){
    if(!this.keys.delete('Space'))return;
    // A sustained climb and a later tap are two different controls.
    if(this.spaceHeld>.23||now-this.pressAt>230){this.tapAt=-Infinity;this.tapForm=null}
    this.spaceHeld=0;this.pressAt=-Infinity;
  }
  descend(){
    this.gliding=!this.grounded;this.flying=false;this.takeoff=0;
    this.tapForm=null;this.tapAt=-Infinity;
    this.velocity.y=Math.min(this.velocity.y,-2.4);
  }
  // Town landmarks are much smaller than the city. Sample the actual
  // roof only inside a nearby building's footprint, and cache the result
  // while hovering. The city already has baked height and contact layers.
  roof(x,z){
    let top=-Infinity;
    if(this.world.rift)return top;
    for(const b of this.arena.ruins?.blocks||[]){
      const box=b.box;
      if(!box||b.ruined||b===this.arena.ruins.castle&&(this.arena.broken||this.arena.ruins.sliced)||
         x<box.min.x||x>box.max.x||z<box.min.z||z>box.max.z)continue;
      if(b.sampleX!==x||b.sampleZ!==z||b.sampleLost!==b.lost){
        this.down.ray.origin.set(x,box.max.y+.45,z);
        this.down.far=box.max.y-box.min.y+.9;
        const hits=this.down.intersectObjects(b.meshes,false);
        const hit=b.life?hits.find(q=>this.arena.ruins.hasSurface(b,q.point)):hits[0];
        b.sampleTop=hit?hit.point.y:-Infinity;b.sampleLost=b.lost;b.sampleX=x;b.sampleZ=z;
      }
      top=Math.max(top,b.sampleTop);
    }
    return top;
  }
  floorAt(x,z,from){
    const base=this.world.ground(x,z,from);
    if(this.world.rift||from<base+.55)return base;
    const top=this.roof(x,z);
    return top>base&&top<=from+.44?top:base;
  }
  blink(dir){
    this.world.invalidateVisibility?.();
    const start=this.position.clone(),p=this.position,step=dir.clone();
    step.y=0;step.normalize().multiplyScalar(.19);
    for(let i=0;i<46;i++){
      const prev=p.clone();
      this.stepAxis('x',step.x);this.stepAxis('z',step.z);
      if(Math.abs(p.x-prev.x-step.x)>.001||Math.abs(p.z-prev.z-step.z)>.001){p.copy(prev);break}
      const y=this.flying?p.y:this.floorAt(p.x,p.z,p.y);
      if(y<p.y-1.55){p.copy(prev);break}
      p.y=y;
    }
    this.grounded=!this.flying;this.smoothY=p.y;this.velocity.set(0,0,0);
    return start.distanceTo(p);
  }
  turn(dx,dy){
    this.heading-=dx;this.pitch=clamp(this.pitch-dy,-1.37,1.32);
    if(this.heading>PI)this.heading-=2*PI;
    if(this.heading< -PI)this.heading+=2*PI;
  }
  jump(){
    if(this.grounded){this.velocity.y=7.5;this.grounded=false;this.sound.cue('jump')}
  }
  get area(){return this.world.nearestLocation(this.position.x,this.position.z)}
  get headingDegrees(){return ((-this.heading*180/PI)%360+360)%360}
  safeAfterRebuild(p){
    // A saved position may be inside a wall that was missing when the
    // preview started. A reconstructed castle blocks both axes at once.
    if(this.world.solidAt?.(p.x,p.y,p.z))return false;
    if(!this.world.rift&&Math.abs(p.x)<5.02&&p.z> -13.78&&p.z< -6.66&&p.y<Math.max(.35,this.roof(p.x,p.z)-.36))return false;
    const bin=this.bins.get(Math.floor(p.x/5)+Math.floor(p.z/5)*1000);
    return !bin?.some(c=>!c.disabled&&c.y+c.height>=p.y+.42&&c.y<=p.y+2.4&&
      (p.x-c.x)**2+(p.z-c.z)**2<(c.r+.38)**2);
  }
  stepAxis(k,d){
    if(!d)return;
    const p=this.position,origin=p[k];p[k]+=d;
    const {x,z}=p,r=.38;
    const g=this.world.ground(x,z,p.y);
    let blocked=Math.max(Math.abs(x),Math.abs(z))>this.world.bounds||g-p.y>.61||this.arena.blocked(p,r);
    if(!blocked&&this.world.solidAt){
      const c=this.world.solidAt(x,p.y,z,r);
      if(c&&Math.abs(p[k]-c[k])<=Math.abs(origin-c[k]))blocked=true;
    }
    if(!blocked){
      if(this.arena.boss){
        if(Math.hypot(x-8,z+45)>10.25||z< -51.5)blocked=true;
      }else if(this.arena.combat&&Math.hypot(x,z-4)>22.2)blocked=true;
      if(!this.world.rift){
        if(!this.arena.broken&&Math.abs(x)<4.64+r&&z>-13.4-r&&z<-7.04+r&&p.y<g+.65)blocked=true;
        if(p.y>g+.55&&this.roof(x,z)>p.y+.44)blocked=true;
      }
    }
    const bin=this.bins.get(Math.floor(x/5)+Math.floor(z/5)*1000);
    if(!blocked&&bin)for(const c of bin){
      if(c.disabled||c.y+c.height<p.y+.42||c.y>p.y+2.4)continue;
      const D=(x-c.x)**2+(z-c.z)**2;
      if(D<(c.r+r)**2&&D<=(k==='x'?(origin-c.x)**2+(z-c.z)**2:(x-c.x)**2+(origin-c.z)**2)){blocked=true;break}
    }
    if(!blocked)for(const a of this.arena.actors){
      if(!a.root.visible||a.vanished||a.root.position.y>p.y+1.8||a.root.position.y+a.height<p.y+.2)continue;
      const q=a.root.position,distance=(x-q.x)**2+(z-q.z)**2;
      if(distance<(a.radius*.78+r)**2&&distance<=(k==='x'?(origin-q.x)**2+(z-q.z)**2:(x-q.x)**2+(origin-q.z)**2)){blocked=true;break}
    }
    if(blocked)p[k]=origin;
  }
  move(dt){
    const key=code=>Number(this.keys.has(code)),p=this.position,v=this.velocity;
    this.turn((key('ArrowRight')-key('ArrowLeft'))*dt*1.97,(key('ArrowDown')-key('ArrowUp'))*dt*1.46);
    const x=key('KeyD')-key('KeyA')+this.stick.x,z=key('KeyW')-key('KeyS')-this.stick.y;
    const stickMag=hypot(this.stick.x,this.stick.y);
    const kb=key('KeyD')||key('KeyA')||key('KeyW')||key('KeyS');
    const analog=!kb&&stickMag>0;
    const run=analog?stickMag>.85:key('ShiftLeft')||key('ShiftRight');
    let norm=Math.max(1,hypot(x,z)),target=run?9.7:5.31;
    if(analog&&!this.flying){
      norm=stickMag;
      const t=clamp((stickMag-.72)/.28);
      target=stickMag<=.72?5.6*stickMag/.72:mix(5.6,9.7,t*t*(3-2*t));
    }
    if(this.flying&&!this.canFly)this.descend();
    const water=this.world.isWater(p.x,p.z)&&p.y<=this.world.waterLevel+.32&&!this.flying;
    this.water=water;
    const speed=(this.flying?18.4:target)*(water?.68:1)/norm;
    const a=this.heading;
    const response=this.flying?(x||z?8.8:13.4):17;
    v.x=damp(v.x,(cos(a)*x-sin(a)*z)*speed,response,dt);
    v.z=damp(v.z,(-sin(a)*x-cos(a)*z)*speed,response,dt);
    const ox=p.x,oz=p.z;
    const n=Math.max(1,Math.ceil(dt*hypot(v.x,v.z)/.155));
    for(let i=0;i<n;i++){this.stepAxis('x',v.x*dt/n);this.stepAxis('z',v.z*dt/n)}
    const foot=this.floorAt(p.x,p.z,p.y);
    this.spaceHeld=key('Space')?this.spaceHeld+dt:0;
    const lower=key('ShiftLeft')||key('ShiftRight');
    if(this.flying){
      this.takeoff=Math.max(0,this.takeoff-dt);
      const upward=this.spaceHeld>.118;
      const vertical=lower?-10.8:upward?11.5:this.takeoff>0?8.4:0;
      v.y=damp(v.y,vertical,vertical?11.6:15.8,dt);
      if(!vertical&&Math.abs(v.y)<.022)v.y=0;
    }else{
      v.y-=dt*19.4;
      if(this.gliding)v.y=Math.max(-14.7,v.y);
    }
    const ceiling=v.y>0&&this.world.ceilingAt?this.world.ceilingAt(p.x,p.y,p.z)-2.195:Infinity;
    const limit=this.flying?Math.min(ceiling,this.flightCeiling):ceiling;
    p.y+=v.y*dt;
    if(p.y>limit){p.y=limit;v.y=0;this.takeoff=0}
    if(p.y<=foot||(this.grounded&&p.y-foot<.25)){
      if(!this.grounded&&v.y< -4.6)this.sound.cue('land');
      p.y=foot;v.y=0;
      if(this.flying&&(lower||limit<=foot+.015))this.flying=false;
      this.grounded=!this.flying;this.gliding=false;
    }else this.grounded=false;
    const moved=hypot(p.x-ox,p.z-oz);
    this.flightBlend=damp(this.flightBlend,this.flying?1:0,8.5,dt);
    this.cruise=damp(this.cruise,this.flying&&dt?clamp(moved/(dt*18.4)):0,7.5,dt);
    this.moving=this.grounded&&moved>.0035;
    this.stride+=moved*1.89;
    this.bob=damp(this.bob,this.moving?sin(this.stride)*(run?1.17:.86):0,14,dt);
    this.smoothY=damp(this.smoothY,p.y,this.grounded?18:33,dt);
    // Keep the eye below a ceiling even while braking on the way down.
    if(this.flying&&this.smoothY>p.y)this.smoothY=Math.min(p.y+.16,this.smoothY);
    if(this.world.rift){
      // The river runs along a sheer ravine. Keep the second most recent
      // dry footing so that a fall cannot send us back onto the lip.
      if(this.grounded&&p.y>this.world.waterLevel+4.6&&p.distanceToSquared(this.lastDry)>1.96&&this.safeAfterRebuild(p)){
        this.shore.copy(this.lastDry);this.lastDry.copy(p);
      }
      if(p.y<this.world.waterLevel+1.22)this.submerged+=dt;
      else this.submerged=0;
      if(this.submerged>.72){
        this.release();
        if(this.safeAfterRebuild(this.shore)){
          p.copy(this.shore);this.lastDry.copy(p);
          this.velocity.set(0,0,0);this.smoothY=p.y;this.grounded=true;
          this.water=false;this.bob=this.stride=this.submerged=0;
        }else this.go(this.area.id);
        return 'shore';
      }
    }
  }
  updateCamera(t,dt,post,calm){
    const c=this.camera,p=this.position;
    const shake=calm?0:post.shake||0;
    c.position.set(p.x,this.smoothY+this.eye+(calm?0:.041*this.bob),p.z);
    c.position.x+=shake*.039*sin(t*75.146);c.position.y+=shake*.045*sin(t*124.2);
    c.rotation.set(this.pitch+.011*shake*sin(t*95),this.heading+.009*shake*sin(t*73.2),.007*shake*sin(t*42.3),'YXZ');
    const fov=54+(c.aspect<1?Math.min(15,(1-c.aspect)*25):0)-(post.zoom||0)+(calm?0:this.cruise*6);
    if(Math.abs(c.fov-fov)>.002){c.fov=fov;c.updateProjectionMatrix()}
    c.updateMatrixWorld();
  }
}
