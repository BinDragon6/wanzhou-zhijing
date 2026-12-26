import * as T from 'three';
import {fracture} from './fracture.js';
import {RubbleContacts} from './rubble-contact.js';
import {clamp,v3,rng} from './utils.js';

const powerful=new Set(['nova','meteor','kirin','shuriken','repel','equinox','thunderCage','jian','stars','purple','red','shrineRite',
  'kame','shura','excalibur','spiritBomb','finalFlash','galick','kiDisc','beamCannon','hakai']);
const local=new Set(['spiral','fireball','dragon','lotus','ember','chidori','storm','volley','phoenix','cyclone','verdant','frost','rift','guardian','blue','blackFlash','dismantle']);
const tmp=v3(),near=v3(),shift=v3(),spin=new T.Quaternion(),up=v3(0,1,0);
const pi2=Math.PI*2;
export const strikesBuilding=id=>powerful.has(id)||local.has(id)||id==='cut';
const small=new Set(['lamp','torii','pillar','stall']);
const axes=v3();
function halfHeight(f){
  const {x,y,z,w}=f.r;
  axes.set(Math.abs(2*(x*y+z*w)),Math.abs(1-2*(x*x+z*z)),Math.abs(2*(y*z-x*w)));
  return Math.max(.026,axes.dot(f.extent)*f.scale*.92);
}
// Give landing slabs a restoring torque towards a broad face. The low
// mass axis is favoured, while nearly upright pillars can still balance.
const normal=v3(),align=new T.Quaternion();
function rollToRest(f,amount){
  const {x,y,z,w}=f.r,e=f.extent;
  const a=2*(x*y+z*w),b=1-2*(x*x+z*z),c=2*(y*z-x*w);
  const i=Math.abs(a)/(.15+e.x),j=Math.abs(b)/(.15+e.y),k=Math.abs(c)/(.15+e.z);
  if(i>=j&&i>=k)normal.set(Math.sign(a),0,0);
  else if(j>=k)normal.set(0,Math.sign(b),0);
  else normal.set(0,0,Math.sign(c));
  align.setFromUnitVectors(normal.applyQuaternion(f.r),up);
  spin.identity().slerp(align,amount);
  f.r.premultiply(spin).normalize();
}
// A vertical capsule around the walker deflects airborne bricks as well
// as slabs coming to rest. This also lets the player cross a collapsed
// workshop while keeping the first-person camera out of its masonry.
function separateWalker(f,foot,h,wake=false){
  const p=f.p,dx=p.x-foot.x,dz=p.z-foot.z,dy=p.y-foot.y;
  if(Math.abs(dx)>6||Math.abs(dz)>6||dy< -4||dy>8)return false;
  const sq=f.extent.lengthSq(),gap=Math.max(-dy,dy-2.21,0);
  if(gap*gap>sq+.1)return false;
  const reach=.59+Math.min(4.6,Math.sqrt(Math.max(0,sq-gap*gap)));
  const d2=dx*dx+dz*dz;
  if(d2>=reach*reach)return false;
  const d=Math.sqrt(d2),nx=d>.001?dx/d:1,nz=d>.001?dz/d:0;
  const overlap=reach-d;
  const v=f.v;
  if(wake){
    const k=Math.min(4.6,2.15/(.41+Math.sqrt(f.weight))+.73*overlap/reach);
    v.set(k*nx,k*.41,k*nz);f.spin.set(k*nz*1.9,k*.61,-k*nx*1.9);
    f.bounce=0;f.flying=0;f.sleep=false;
    return true;
  }
  const push=Math.min(12*h,overlap+.004),speed=v.x*nx+v.z*nz;
  const impulse=Math.max(0,Math.min(3.4,.52+overlap*4)-speed)+Math.max(0,-speed*.27);
  p.x+=nx*push;p.z+=nz*push;
  v.x+=nx*impulse;v.z+=nz*impulse;
  return overlap>push+.01;
}
// One persistent dynamic draw for particle bursts at broken joints and at
// individual ground contacts. No textures or translucent quads per brick.
class MortarDust{
  constructor(scene){
    const n=this.n=260;
    this.cursor=0;this.clock=0;this.until=0;
    const g=this.g=new T.BufferGeometry();
    for(const [key,k] of [['position',3],['velocity',3],['life',4]])g.setAttribute(key,new T.BufferAttribute(new Float32Array(n*k),k).setUsage(T.DynamicDrawUsage));
    const m=new T.ShaderMaterial({transparent:true,depthWrite:false,
      uniforms:{clock:{value:0},height:{value:800}},
      vertexShader:`uniform float clock,height;
        attribute vec3 velocity;attribute vec4 life;
        varying vec2 info;varying float opacity;
        void main(){
          float t=clock-life.x;
          float u=clamp(t/max(.01,life.y),0.,1.);
          vec3 p=position+velocity*(t/(1.+max(t,0.)*.75));
          vec4 mv=modelViewMatrix*vec4(p,1.);
          gl_Position=projectionMatrix*mv;
          gl_PointSize=clamp((.18+u*1.9)*height*life.z/max(1.,-mv.z),1.,290.);
          opacity=(1.-u)*(1.-u)*smoothstep(0.,.06,t)*life.w*smoothstep(.48,3.25,-mv.z);
          info=vec2(life.x*15.,u);
          if(opacity<.0001)gl_Position=vec4(2.,2.,2.,1.);
        }`,
      fragmentShader:`varying vec2 info;varying float opacity;
        float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005831))));}
        float noise(vec2 p){
          vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
          return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
        }
        void main(){
          vec2 p=gl_PointCoord-.5;
          float a=1.-smoothstep(.02,.25,dot(p,p));
          float f=noise(p*7.+info.x+info.y*.65)*.66+noise(p*17.-info.x)*.34;
          gl_FragColor=vec4(mix(vec3(.23,.156,.111),vec3(.82,.683,.478),f),opacity*a*(.39+f));
          #include <colorspace_fragment>
        }`});
    this.o=new T.Points(g,m);this.o.frustumCulled=false;this.o.visible=false;this.o.renderOrder=2;this.o.name='砖尘';
    this.o.onBeforeRender=r=>{m.uniforms.height.value=r.domElement.height};
    scene.add(this.o);
  }
  emit(p,v,size,k,delay=0){
    const i=this.cursor++%this.n,a=this.g.attributes,life=1.05+size*.48;
    a.position.setXYZ(i,p.x,p.y,p.z);a.velocity.setXYZ(i,v.x*.27,1.12+Math.abs(v.y)*.16,v.z*.27);
    a.life.setXYZW(i,this.clock+delay,life,size,k);this.dirty=true;
    this.until=Math.max(this.until,this.clock+life+delay);
  }
  update(dt){
    this.clock+=dt;
    this.o.visible=this.clock<this.until;
    if(this.dirty){
      for(const a of Object.values(this.g.attributes))a.needsUpdate=true;
      this.dirty=false;
    }
    this.o.material.uniforms.clock.value=this.clock;
  }
  clear(){this.clock+=8;this.until=0;this.o.visible=false}
}
export class Ruins{
  constructor(scene,env,castle,callbacks={}){
    this.scene=scene;this.env=env;this.calls=callbacks;this.rand=rng(83671);
    this.contacts=new RubbleContacts();this.collisionCount=0;
    this.lastFoot=v3(1e4,0,1e4);
    this.dust=new MortarDust(scene);this.time=0;this.lastClack=-10;
    this.blocks=[{kind:'castle',name:'晴风城堡',nodes:[castle.root],meshes:[castle.whole],solids:[]},...(env.structures||[])];
    this.castle=this.blocks[0];this.live=new Set();this.sliced=false;
    if(env.rift){this.blocks.shift();this.castle.ruined=false}
    for(const b of this.blocks){
      b.meshes??=b.nodes.filter(n=>n.isMesh);
      b.box=new T.Box3();b.hp=1;b.life=0;b.debris??=null;b.ruined=false;b.lost=0;
      for(const m of b.meshes){
        m.updateWorldMatrix(true,false);
        if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();
        b.box.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld));
      }
      b.center=b.box.getCenter(v3());
      if(b.debris?.driven)for(const c of b.solids)c.owner=b;
      if(b.kind==='mill')b.box.expandByScalar(1.1);
    }
  }
  async prepare(progress=()=>{}){
    let stamp=performance.now(),done=0;
    for(const b of this.blocks){
      b.debris??=fracture(this.scene,b);
      done++;
      if(performance.now()-stamp>31){
        await progress(done/this.blocks.length);stamp=performance.now();
      }
    }
  }
  // Intersect the actual triangle skin. A ray through an open torii reaches
  // the shrine door, while its overhead lintel remains a valid aiming point.
  pick(ray,maxDistance=61){
    ray.far=maxDistance;
    let best=null,d=maxDistance;
    for(const b of this.blocks){
      if(b.ruined||b===this.castle&&this.sliced||!ray.ray.intersectsBox(b.box))continue;
      const hits=ray.intersectObjects(b.meshes,false);
      for(const h of hits){
        if(h.distance>=d||h.distance<.32)continue;
        if(b.life>0&&(b.debris.hitIndex?b.debris.parts[b.debris.hitIndex(h)].active:!this.hasSurface(b,h.point)))continue;
        d=h.distance;best={block:b,point:h.point,distance:d};break;
      }
    }
    return best;
  }
  hasSurface(b,p){
    return b.debris.parts.some(f=>!f.active&&f.p.distanceToSquared(p)<Math.max(.29,f.extent.lengthSq()*f.scale*f.scale*1.22));
  }
  resetBlock(b){
    if(!b.life&&!this.live.has(b))return;
    this.env.invalidateVisibility?.();
    b.life=0;b.hp=1;b.lost=0;b.ruined=false;b.hits=0;b.settled=false;
    if(b.debris.driven){
      b.debris.home();b.debris.mesh.geometry.boundingSphere.radius=b.restRadius;
    }else b.debris.mesh.visible=false;
    for(const o of b.nodes)o.visible=true;
    for(const c of b.solids)c.disabled=false;
    this.live.delete(b);
  }
  reset(){for(const b of this.live)this.resetBlock(b);this.sliced=false;this.gravity=null;this.dust.clear();this.contacts.clear();this.collisionCount=0}
  impact(e){
    const {at,dir,s,boost=0}=e,id=s.id;
    if(id==='gravity'||id==='cyclone')this.gravity={at:at.clone(),time:id==='gravity'?2.3:3.15,radius:s.radius};
    if(!strikesBuilding(id))return 0;
    const major=powerful.has(id);
    if(id==='blue')this.gravity={at:at.clone(),time:3.7,radius:s.radius};
    const path=e.path,ray=path&&new T.Ray(e.player,path.aim);
    const bounds=path&&new T.Box3(),entry=path&&v3();
    let count=0;
    const width=id==='cut'?4.9:major?s.radius*(1+boost*.213):Math.max(1.4,s.radius*.41);
    for(const b of this.blocks){
      if(b===this.castle&&(this.sliced||id==='cut'))continue;
      let direct=b===e.block,contact=e;
      if(path&&ray.intersectBox(bounds.copy(b.box).expandByScalar(path.width*.79),entry)&&entry.distanceTo(e.player)<path.reach){
        direct=true;
        const along=clamp(shift.copy(b.center).sub(e.player).dot(path.aim),.1,path.reach);
        const point=ray.at(along,v3());b.box.clampPoint(point,point);
        contact={...e,at:point,arrival:clamp((along-path.d)/38,0,1.25)};
      }
      // Use horizontal blast propagation for large area spells and distinguish
      // the empty air below an arch from its pillars for point attacks.
      b.box.clampPoint(at,near);
      const d=Math.hypot(near.x-at.x,near.z-at.z,(near.y-at.y)*.55);
      if(!direct&&d>width){
        if(b.life&&d<width+44)this.kickLoose(b,at,width,Math.max(6,s.force));
        continue;
      }
      if(!direct&&!major&&id!=='cut'&&d>width*.85)continue;
      const falloff=direct?1:clamp(1-d/Math.max(1,width)*.74,.2,1);
      const force=(id==='cut'?16:Math.max(6,s.force))*(1+boost*.16);
      const broken=this.fracture(b,contact,force,falloff,major||id==='cut',direct||id==='shrineRite');
      if(broken)count+=broken;
    }
    return count;
  }
  kickLoose(b,at,radius,force){
    const r2=radius*radius;
    for(const f of b.debris.parts){
      if(!f.active||f.delay>0||f.p.distanceToSquared(at)>r2)continue;
      const dist=f.p.distanceTo(at),k=force*.65*(1-dist/radius);
      f.sleep=false;f.bounce=0;f.flying=0;b.settled=false;
      f.v.addScaledVector(shift.copy(f.p).sub(at).normalize(),k);f.v.y+=k*.67;
      f.spin.set(this.rand()-.5,this.rand()-.5,this.rand()-.5).multiplyScalar(13);
    }
  }
  fracture(b,e,force,falloff,major,direct){
    const {at,dir,s}=e,parts=b.debris.parts,random=this.rand,minor=small.has(b.kind);
    const radius=(major?Math.max(3.4,s.radius*.81):Math.max(1.25,s.radius*.4))*(.72+.28*falloff);
    const health=b.hp;
    if(!b.life)b.debris.home();
    b.hp-=major?(direct?2:1.83*falloff):minor?.84*falloff:clamp((s.damage||60)*.0046,.28,.64)*falloff;
    const collapse=b.ruined||b.hp<=0||minor&&(direct||major||falloff>.54)||major&&(direct||falloff>.45);
    let added=0;
    const focus=tmp.copy(at).lerp(b.center,collapse?.5:.14);
    for(const f of parts){
      const p=f.p;
      if(f.active){
        const dist=p.distanceTo(at);
        if(dist<radius*1.3&&f.delay<=0){
          const k=force*.52*(1-dist/(radius*1.4));
          f.sleep=false;f.bounce=0;f.flying=0;b.settled=false;f.v.addScaledVector(shift.copy(p).sub(at).normalize(),k);f.v.y+=k*.59;
          f.spin.set(random()-.5,random()-.5,random()-.5).multiplyScalar(9);
        }
        continue;
      }
      const dist=p.distanceTo(at),wave=dist/Math.max(radius,1);
      if(!collapse&&dist>radius*(.84+.4*random()))continue;
      const dx=p.x-focus.x,dz=p.z-focus.z,a=Math.atan2(dz,dx)+(random()-.5)*1.04;
      const gain=clamp(1.22-Math.sqrt(f.weight)*.56,.67,1.18);
      const strength=clamp(force*(.32+.44*falloff)*(.59+.55*random())*gain/(1+.085*wave),2.4,25);
      const rough=random(),fly=rough<.23?.25:rough<.71?.69:1.08;
      const outward=strength*fly;
      f.active=true;f.sleep=false;f.flying=0;b.settled=false;added++;b.lost+=f.weight;
      f.delay=(e.arrival||0)+clamp((dist-.19)/((major?34:24)+8*random()),0,.46)+random()*.095;
      f.v.set(Math.cos(a)*outward+dir.x*strength*.17,
        (.21+random()*.54)*strength*(.5+.68*fly)+Math.max(0,p.y-b.center.y)*.36,
        Math.sin(a)*outward+dir.z*strength*.17);
      const twist=6+Math.min(16,strength*.68);
      f.spin.set((random()-.5)*twist,(random()-.5)*twist,(random()-.5)*twist);
      f.bounce=0;f.lastGround=b.box.min.y;
      f.lastX=Infinity;f.lastZ=Infinity;
      f.rest=this.env.rift?.009+random()**4*.068:.02+random()**3*.22;
      if(random()<.22)this.dust.emit(p,f.v,(.65+random()*1.25)*(minor?.69:1),.63,f.delay);
    }
    if(!added){if(!b.life)b.hp=health;return 0}
    const first=!b.life;
    if(first){
      if(b.debris.driven){
        const sphere=b.debris.mesh.geometry.boundingSphere;
        b.restRadius=sphere.radius;sphere.radius+=32;
      }else for(const o of b.nodes)o.visible=false;
      b.debris.mesh.visible=true;this.live.add(b);
    }
    b.life=this.env.rift?(minor?24:39):minor?10.4:13.2;b.hits=(b.hits||0)+1;
    this.env.invalidateVisibility?.();
    const was=b.ruined;
    if(collapse||b.lost>b.debris.mass*.72){
      b.ruined=true;
      for(const c of b.solids)c.disabled=true;
    }else if(b.debris.driven){
      // A local breach should let the player through before the rest of
      // the building falls. Only remove a segment hit at player height.
      for(const c of b.solids){
        if(c.part!=null){c.disabled=b.debris.parts[c.part].active;continue}
        const dx=Math.abs(c.x-at.x),dz=Math.abs(c.z-at.z);
        if(Math.hypot(dx,dz)<radius*.91&&at.y-c.y<2.6&&at.y+radius>c.y+.53)c.disabled=true;
      }
    }
    b.debris.tex.needsUpdate=true;
    if(!was&&b.ruined&&!minor)this.calls.collapse?.(b.center);
    else if(first)this.calls.knock?.('stone',7,b.center);
    return added;
  }
  update(dt,player){
    if(!dt)return;
    this.time+=dt;this.dust.update(dt);
    if(this.gravity&&(this.gravity.time-=dt)<0)this.gravity=null;
    if(!this.live.size)return;
    this.contacts.clear();
    const walked=this.env.rift&&this.lastFoot.distanceToSquared(player)>.049;
    if(walked)this.lastFoot.copy(player);
    const steps=Math.max(1,Math.ceil(dt/.021)),h=dt/steps;
    for(const b of this.live){
      if(!(this.env.rift&&this.env.manualRebuild)&&(b.life-=dt)<=0){
        b.box.clampPoint(player,near);
        if(Math.hypot(player.x-near.x,player.z-near.z)<1.28){b.life=.64;continue}
        this.resetBlock(b);continue;
      }
      // Sleeping rubble stays out of the solver. Check a settled pile only
      // when a footstep enters its bounds.
      if(b.settled&&!this.gravity&&(!walked||b.pile&&!b.pile.containsPoint(player)))continue;
      let moving=false,knock=0,location=null;
      const {parts,write,tex}=b.debris;
      for(const f of parts){
        if(!f.active)continue;
        const field=this.gravity;
        const pull=field&&f.p.distanceToSquared(field.at)<field.radius*field.radius;
        if(pull){f.sleep=false;f.bounce=0}
        if(walked&&f.sleep&&!pull)separateWalker(f,player,h,true);
        if(f.sleep)continue;
        if(f.delay>0&&(f.delay-=dt)>0)continue;
        const p=f.p,vel=f.v,w=f.spin;
        moving=true;f.flying+=dt;
        for(let j=0;j<steps;j++){
          if(pull){
            const delta=shift.copy(field.at).sub(p),angle=field.time*3+f.index*2.4;
            delta.x+=Math.cos(angle)*1.73;delta.z+=Math.sin(angle)*1.73;
            delta.y+=1.1+.88*Math.sin(angle+f.index);
            vel.lerp(delta.multiplyScalar(5).clampLength(0,20),Math.min(1,h*8.75));vel.y+=20.1*h;
          }
          vel.y-=20.1*h;
          vel.multiplyScalar(1-.225*h);
          p.addScaledVector(vel,h);
          const a=w.length();
          if(a>.03){
            spin.setFromAxisAngle(shift.copy(w).multiplyScalar(1/a),a*h);
            f.r.premultiply(spin).normalize();
          }
          const separating=this.env.rift&&!pull&&separateWalker(f,player,h);
          if(Math.abs(p.x-f.lastX)+Math.abs(p.z-f.lastZ)>.36){
            f.lastX=p.x;f.lastZ=p.z;
            f.lastGround=this.env.ground(p.x,p.z,p.y);
          }
          if(this.env.solidAt&&f.bounce<3){
            // Nearby intact walls deflect outward-flying masonry. The break
            // that produced this fragment is excluded from the contact test.
            const hit=this.env.solidAt(p.x,p.y-.39,p.z,.15,.52);
            if(hit&&hit.owner!==b&&p.y>hit.y-.08){
              const dx=p.x-hit.x,dz=p.z-hit.z;
              const axis=Math.abs(dx)-hit.w>Math.abs(dz)-hit.d?'x':'z';
              if((p[axis]-hit[axis])*vel[axis]<0){
                p[axis]-=vel[axis]*h;vel[axis]*=-.47;w.multiplyScalar(.84);
              }
            }
          }
          if(p.y>f.lastGround+Math.max(1.72,f.extent.length()+.3))continue;
          const ground=f.lastGround+halfHeight(f)+f.rest;
          if(p.y>ground||vel.y>=0)continue;
          const speed=-vel.y;
          if(this.env.rift){
            rollToRest(f,speed<1.03||f.bounce>=4?.77:f.bounce?.33:.12);
            p.y=f.lastGround+halfHeight(f)+f.rest;
          }else p.y=ground;
          if(!f.bounce&&speed>6.8){
            if(f.index%5===0)this.dust.emit(p,vel,.41+Math.min(.77,speed*.045),.48);
            if(speed>knock){knock=speed;location=p}
          }
          vel.y=speed*(f.bounce?.23:.34);
          vel.x*=.66;vel.z*=.66;w.multiplyScalar(.54);f.bounce++;
          if((speed<1.03||f.bounce>4)&&!separating){f.sleep=true;vel.set(0,0,0);break}
        }
        this.contacts.insert(f,b);write(f);
      }
      if(knock&&this.time-this.lastClack>.124){
        this.calls.knock?.('stone',Math.min(7,knock*.4),location);this.lastClack=this.time;
      }
      const wasSettled=b.settled;
      b.settled=!moving&&!parts.some(f=>f.active&&!f.sleep);
      if(this.env.rift&&b.settled&&!wasSettled){
        b.pile??=new T.Box3();b.pile.makeEmpty();
        for(const f of parts)if(f.active)b.pile.expandByPoint(f.p);
        b.pile.expandByScalar(5.5);
      }
      if(moving)tex.needsUpdate=true;
    }
    this.collisionCount+=this.contacts.step();
  }
}
