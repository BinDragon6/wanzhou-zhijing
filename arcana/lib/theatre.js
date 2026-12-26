import * as T from 'three';
import {v3,project,unproject,color,tint,mix,ease,smooth,clamp,PI,TAU,sin,cos,damp} from './utils.js';
import {layer,disposeFx,sigil,spark,aura,shardCloud,flame,sphere,form,disk,fade} from './vfx-kit.js';
import {commonImpact,goldSlash,projectiles,beamMagic,beast} from './battle-fx.js';
import {blackFlame,chasm,monument,support,raise} from './field-fx.js';
import {eruption,gas} from './eruption.js';
import {volume} from './fire-volume.js';
import {reactionFx} from './resonance-fx.js';
import {secretFx} from './secret-fx.js';
import {curseFx} from './curse-fx.js';
import {ultimateFx} from './ultimate-fx.js';
class Timeline{
  constructor(scene,camera,env,event){
    this.scene=scene;this.camera=camera;this.env=env;
    this.e={...event,hit:event.s.hit??0};
    this.age=0;this.cues=[];
    this.start=event.muzzle?.clone()||unproject(event.origin||{x:.72,y:.54},2.42,camera);
  }
  add(start,duration,create){
    this.cues.push({start,duration,create,done:false,update:null,g:null});
  }
  advance(dt,t){
    this.age+=dt;
    let live=0;
    for(const c of this.cues){
      if(c.done)continue;
      const age=this.age-c.start;
      if(age<0){live++;continue}
      if(age>=c.duration){
        if(c.g)disposeFx(c.g);
        c.done=true;c.g=c.create=c.update=null;continue;
      }
      if(!c.update){
        c.g=layer(this.scene);
        c.update=c.create(c.g);
      }
      c.update(age/c.duration,age,t,this.camera);
      live++;
    }
    return live;
  }
  stop(){
    for(const c of this.cues)if(c.g)disposeFx(c.g);
    this.cues.length=0;
  }
}
const bursts=new Set(['nova','meteor','fireball']);
const auras=new Set(['light','heal','shield','time','gate','guardian']);
const rounds=new Set(['spiral','fireball','shuriken','stars','volley','echo']);
const arcs=new Set(['chidori','storm','disarm','verdant','stun','lift','stone','ember','fetch','tide']);
const fields=new Set(['gravity','rift','repel','cyclone']);
const structures=new Set(['wall','lotus','frost','stone']);
const critters=new Set(['kirin','dragon','guardian','phoenix']);
const persistent=new Set(['light','time','shield','wall','gate']);
export class Theatre {
  constructor(scene,camera,env,{mobile=false}={}){
    this.camera=camera;this.scene=scene;this.env=env;this.mobile=mobile;
    this.tracks=[];this.coronas=new Map();
    this.post={x:.5,y:.5,shock:0,power:0,radius:0,focus:0,warp:0,color:color('#ffffff'),shake:0,zoom:0};
    this.light=new T.PointLight(0xffffff,0,24,1.6);
    this.orb=new T.PointLight(0xffd878,0,16,1.57);
    this.fill=new T.PointLight(0x5ecaf0,0,7,1.7);
    scene.add(this.light);this.setQuality(env.quality);
  }
  setQuality(quality){
    const lite=this.mobile&&quality==='low';
    if(lite===this.lite)return;
    this.lite=lite;
    if(lite)this.scene.remove(this.orb,this.fill);
    else this.scene.add(this.orb,this.fill);
    this.light.intensity=0;
  }
  lamp(light,level){
    light.intensity=level>0?clamp(level)*27:0;
    if(light.intensity){
      light.color.copy(this.orb.color);
      light.position.copy(unproject({x:.26,y:.38},2.4,this.camera));
    }
  }
  warm(display){
    // Do texture uploads and link the most expensive shaders once behind the
    // loading screen. The 8x8 render target is never shown to the player.
    const r=display.renderer,prev=r.getRenderTarget();
    const rt=new T.WebGLRenderTarget(8,8,{type:display.world.texture.type});
    const stage=new T.Scene(),eye=new T.PerspectiveCamera(53,1,.1,80);
    eye.position.set(0,3,17);
    const cold='#bceeff',warm='#ff9131';
    for(let i=0;i<4;i++)sigil(stage,cold,1,i).rotation.x=0;
    flame(stage,warm,cold,true);shardCloud(stage,2,0,cold,warm);
    gas(stage,color(warm),0);volume(stage,1)(.7,eye);
    const inner=layer(stage);inner.position.set(0,0,16.8);
    inner.updateMatrixWorld(true);volume(inner,1)(.71,eye);
    this.shaderRefs=stage;
    try{
      r.setRenderTarget(rt);r.clear(true,true,true);r.render(stage,eye);
    }finally{r.setRenderTarget(prev);rt.dispose()}
  }
  launch(e){
    const tl=new Timeline(this.scene,this.camera,this.env,e);
    const {s}=e,id=s.id;
    if(s.domain||id==='red'||id==='blue'){
      for(const prior of this.tracks){
        const old=prior.e.s;
        if(s.domain&&old.domain||id==='red'&&old.id==='blue'&&prior.e.at.distanceTo(e.at)<12||id==='blue'&&old.id==='blue')prior.stop();
      }
    }
    if(persistent.has(id)){
      this.tracks=this.tracks.filter(x=>{
        if(x.e.s.id!==id)return true;x.stop();return false;
      });
    }
    if(id==='cut')goldSlash(tl);
    if(s.mudra)secretFx(tl);
    if(s.sequence)curseFx(tl);
    if(s.school==='body')ultimateFx(tl);
    if(rounds.has(id))projectiles(tl);
    if(arcs.has(id))beamMagic(tl);
    if(critters.has(id))beast(tl);
    if(auras.has(id))support(tl);
    if(fields.has(id))chasm(tl);
    if(structures.has(id))monument(tl);
    if(id==='eclipse')blackFlame(tl);
    if(id==='lift'||id==='fetch')raise(tl);
    if(bursts.has(id))eruption(tl);
    if(id==='tide'||id==='dragon'){
      for(const x of this.tracks){
        if(['eclipse','ember','fireball'].includes(x.e.s.id)&&x.e.at.distanceTo(e.at)<s.radius+3.1)x.stop();
      }
    }
    if(s.school!=='body'&&!s.domain&&id!=='blackFlash'&&id!=='dismantle'&&id!=='purple')commonImpact(tl);
    this.tracks.push(tl);
    this.focus=tl;
  }
  pop(at,light='#fff2b1',dark='#f19e31',size=1){
    const tl=new Timeline(this.scene,this.camera,this.env,{s:{id:'feedback'},at,origin:{x:.5,y:.5}});
    tl.add(0,1.2,g=>{
      g.position.copy(at);
      const dust=shardCloud(g,46,166,light,dark,.89*size);
      const shine=spark(g,light,2.1*size,2.4),halo=aura(g,dark,4*size,2);
      const rune=sigil(g,light,1.86*size,0,2.04,.73);
      return (q,b,t)=>{
        shine.material.rotation=b*2.71;shine.material.opacity=1-ease(q*2.4);
        halo.material.opacity=1-ease(q*1.46);rune.rotation.z=t;
        rune.material.opacity=clamp((1-q)*1.45)*.71;
        rune.scale.setScalar((.4+ease(q))*size);
        dust.step(q,2.21*size,3.2*size);
      };
    });
    this.tracks.push(tl);
  }
  react(e){
    const remove={shatter:['frost'],crystal:['stone'],implosion:['gravity','rift'],thunderfire:['eclipse'],firestorm:['eclipse','fireball','ember']}[e.id]||[];
    for(const track of this.tracks){
      if(remove.includes(track.e.s.id)&&track.e.at.distanceTo(e.at)<12)track.stop();
    }
    const tl=new Timeline(this.scene,this.camera,this.env,{...e,s:{id:'reaction'}});
    reactionFx(tl);this.tracks.push(tl);
  }
  clear(){
    this.env.ambience(null,this.camera.position);
    for(const t of this.tracks)t.stop();this.tracks.length=0;this.focus=null;
    for(const g of this.coronas.values())disposeFx(g);
    this.coronas.clear();this.light.intensity=0;this.orb.intensity=0;
    Object.assign(this.post,{power:0,shock:0,focus:0,warp:0,shake:0,zoom:0});
  }
  trackBurn(arena,t){
    for(const a of arena.actors){
      const active=a.burn>.001&&!a.vanished&&a.root.visible;
      let g=this.coronas.get(a);
      if(!active){
        if(g){disposeFx(g);this.coronas.delete(a)}
        continue;
      }
      if(!g){
        g=layer(this.scene);
        for(let i=0;i<5;i++){
          const m=flame(g,a.burnSpell.light,a.burnSpell.dark,a.burnSpell.id==='eclipse');
          m.position.set(.51*cos(i*TAU/5),.8+.41*sin(1.65*i),.53*sin(i*TAU/5));
          m.scale.set(1.02,1.34+.31*sin(i*7.73),1);
        }
        this.coronas.set(a,g);
      }
      g.position.copy(a.root.position);
      for(let i=0;i<g.children.length;i++){
        const o=g.children[i];o.quaternion.copy(this.camera.quaternion);
        o.material.uniforms.t.value=t+i*3.79;
        o.material.uniforms.fade.value=clamp(a.burn*2);
      }
    }
  }
  update(t,dt,hands,arena,{calm=false,charge=0}={}){
    const p=this.post;
    this.env.ambience(arena.rites.zone,this.camera.position);
    this.tracks=this.tracks.filter(tl=>{
      const keep=tl.advance(dt,t)>0;
      return keep||tl===this.focus&&tl.age<tl.e.hit+5.1;
    });
    this.trackBurn(arena,t);
    if(!this.lite)this.lamp(this.orb,arena.lamp);
    if(!this.lite&&hands?.held){
      this.fill.position.copy(unproject(hands.origin,1.5,this.camera));
      this.fill.color.set(hands.held.s.light);this.fill.intensity=.39+charge*1.54;
    }
    const tl=this.focus;
    if(!tl){
      if(this.lite)this.lamp(this.light,arena.lamp);
      return;
    }
    const {s,at,boost=0}=tl.e,id=s.id;
    const age=tl.age,b=age-s.hit,mag=clamp(s.force/20,.18,1.3);
    const epic=id==='nova'||id==='meteor'||!!s.mudra||id==='purple'||!!s.domain||s.school==='body'&&id!=='blink';
    const lead=clamp(age/s.hit);
    const dark=epic?.93:id==='cut'?.88:id==='eclipse'||id==='kirin'?.78:Math.max(.19,mag*.42);
    const peak=(epic?1.36:id==='cut'||id==='kirin'?1:.74)*(.7+boost*.14);
    const pos=s.domain||s.effect==='变身'||id==='instinct'||id==='worldStop'?{x:.5,y:.47,visible:true}:project(at,this.camera);
    p.x=pos.visible?pos.x:.5;p.y=pos.visible?pos.y:.5;
    p.color.set(s.light);
    const tail=b<0?0:Math.exp(-b*(epic?2.25:5.71));
    p.shock=clamp(peak*tail*2.1);p.radius=clamp(b/(epic?1.03:.69))*(epic?1.5:1.22);
    p.power=b<0?0:Math.min(s.school==='body'?.26:.64,peak*.68)*Math.exp(-b*(epic?6.8:11.7));
    p.focus=dark*ease(lead)*(1-ease(b/(epic?1.61:.61)));
    p.warp=(id==='rift'||id==='gravity'||id==='blue'||id==='purple'?1:.12)*(1-ease(b/(['gravity','blue'].includes(id)?3.82:1.4)));
    p.shake=clamp(mag*tail*1.18)*(calm?0:1);
    if(id==='blackFlash'){p.shake=calm?0:clamp(tail*1.56);p.focus=Math.max(p.focus,.86*tail);p.power*=.44}
    if(s.domain){p.focus*=.64;p.power*=.41;p.shake*=.38}
    if(s.school==='body'){
      p.power*=.64;
      if(id==='worldStop'){p.focus*=.79;p.shake*=.25;p.warp=clamp(1-Math.abs(b)*1.63)*1.64}
      if(id==='shura'){p.focus=clamp(p.focus*1.32);p.power*=.64;p.shake*=.77}
    }
    p.zoom=(calm?0:1)*(lead*(epic?4.1:1.8)*(1-ease((b+.09)/.32))-tail*(epic?4.2:1.97));
    this.light.color.set(s.light);this.light.position.copy(at);this.light.position.y+=1.15;
    this.light.intensity=(13*lead+tail*(epic?345:109)*mag)*clamp((s.hit+2.48-age)*1.26);
    if(s.school==='body')this.light.intensity*=tl.e.directed&&at.distanceTo(tl.e.player)<2.32?.021:.32;
    if(age>s.hit+5){
      this.focus=null;this.light.intensity=0;
      Object.assign(p,{power:0,shock:0,focus:0,warp:0,shake:0,zoom:0});
    }
    if(this.lite&&!this.light.intensity)this.lamp(this.light,arena.lamp);
  }
}
