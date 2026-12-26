import {v3,clamp,damp,smooth,ease,PI,TAU,sin,cos,random,unproject,tint} from './utils.js';
import {layer,aura,spark,disk,sigil,ribbon,shardCloud,form,needle,flowOrb,disposeFx} from './vfx-kit.js';
import {byId} from './grimoire.js';
// An invocation persists between acoustic keywords. This is independent of
// combat cooldowns; it never creates a damaging event by itself.
export class Invocation {
  constructor(scene){
    const root=layer(scene);
    const a=layer(root),b=layer(root),dial=layer(root);
    this.root=root;this.a=a;this.b=b;this.dial=dial;
    this.warm=0;this.charged=0;this.lastStage=0;
    root.visible=false;
    this.ring=sigil(a,'#ff8132',4.22,0,2.16,.9);
    this.inner=sigil(a,'#ffbc4b',3.37,3,1.65,.89);
    this.motes=shardCloud(a,142,389,'#ffcf69','#ff6c18',1.15);
    this.core=flowOrb(a,'#ffc445','#ff2c05',1);
    this.point=spark(a,'#fff3a2',2.45,2.67,.82);
    this.halo=aura(a,'#ff551c',8.94,1.74,.51);
    this.ritual=sigil(dial,'#ffd576',3.43,3,2.13,.82);this.ritual.rotation.x=0;
    this.halo2=sigil(dial,'#ff5727',4.05,0,2.72,.88);this.halo2.rotation.x=0;
    this.layers=[];this.orbit=[];
    for(let i=0;i<3;i++){
      const base=layer(b);
      sigil(base,i===0?'#ff5023':'#ff9925',2.51+i*.61,i%2===0?2:1,1.87,.68);
      disk(base,'#ffc862',2.31+i*.64,.007,2.5);
      this.layers.push(base);
    }
    for(let i=0;i<7;i++){
      const p=layer(b);
      const body=form(p,needle,'#ffc968',2.02,.83,true);
      body.scale.set(.088,.31,.088);
      const halo=aura(p,'#ff8636',1.04,1.66,.64);this.orbit.push(p);
    }
  }
  reset(){this.root.visible=false;this.warm=this.charged=0;this.lastStage=0}
  update(t,dt,stage,camera,where,arena,level=0){
    if(!stage&&!this.root.visible)return 0;
    if(stage&&!this.lastStage){
      const mark=arena.choose(camera,where,byId.nova).at;
      this.root.position.set(mark.x,arena.env.ground(mark.x,mark.z)+.137,mark.z);this.clock=t;
    }
    if(stage)this.root.visible=true;
    this.warm=damp(this.warm,stage?1:0,stage?5.2:8.4,dt);
    this.charged=damp(this.charged,stage===2?1:0,stage?4.39:7,dt);
    this.lastStage=stage;
    if(!stage&&this.warm<.018){this.reset();return 0}
    const f=this.warm,g=this.charged,sound=clamp(level),y=1.57+.31*sin(t*2.18)+g*1.4;
    this.a.scale.setScalar(f);this.b.scale.setScalar(Math.max(.0001,g));
    this.ring.rotation.z=t*.47;this.inner.rotation.z=-t*.77;
    this.core.scale.setScalar(.33+g*.46+sound*.08);
    this.core.position.y=y;this.core.material.uniforms.t.value=t;
    this.point.position.y=this.halo.position.y=y;
    this.point.material.rotation=t*.77;this.halo.material.opacity=.33+sound*.24;
    this.dial.quaternion.copy(camera.quaternion);this.dial.position.y=2.28+g*.54;
    this.ritual.rotation.z=-t*.62;this.halo2.rotation.z=t*.46;
    this.dial.scale.setScalar(.55*f+.58*g);this.ritual.material.opacity=.78*g+.18*f;
    this.halo2.material.opacity=.64*f;
    this.motes.step(t*.61,4.26,4.78+2.83*g,t*.46,'rise');
    for(let i=0;i<this.layers.length;i++){
      const p=this.layers[i];p.position.y=.56+2.11*i;
      p.rotation.set(.056*sin(t*1.16+i),i+(i%2===0?-1:1)*t*.66,.035*cos(t*.93+i));
    }
    for(let i=0;i<this.orbit.length;i++){
      const a=i*TAU/this.orbit.length+t*.64,p=this.orbit[i];
      p.position.set(cos(a)*3.58,1.33+.82*cos(i*3+t*2.1),sin(a)*3.58);p.rotation.z=a;
    }
    return f*.32+g*.35;
  }
}
