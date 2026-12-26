import {cloneRigMaterial} from './loader.js';
import * as T from 'three';
import {v3,clamp,tint,color,sin,cos,PI,TAU,mix,smooth,ease} from './utils.js';
import {aura,spark,flame,sigil,disk,form,layer,rod,tube,needle,ico,ribbon,shardCloud,flashBeam,disposeFx} from './vfx-kit.js';

const sky='#7ef5ff',gold='#ffcb6a',amber='#ff8a35',ivory='#fff3c8',rose='#fa2e57';
const Y=v3(0,1,0);
function contour(group,arena,at,max,height,width,power,c){
  // Each point follows the real hills of the ruin. A flat warning ring would
  // clip through the sloping path between the stone gate and the windmill.
  const ring=ribbon(group,()=>v3(),c,power,.9,104);
  ring.position.copy(at);
  ring.snap=(pos,radius,h=height)=>{
    ring.position.copy(pos);
    ring.rebuild((k,edge)=>{
      const theta=TAU*k,r=radius+width*edge,x=cos(theta)*r,z=sin(theta)*r;
      return v3(x,arena.env.ground(pos.x+x,pos.z+z)-pos.y+h,z);
    });
  };
  return ring;
}
function arrow(parent,c,glow){
  const o=layer(parent);o.visible=false;
  const shaft=form(o,needle,c,1.92,.95,true);shaft.scale.set(.142,.157,.79);
  const core=form(o,ico,ivory,2.43,.98);core.scale.set(.078,.116,.71);
  for(const k of [-1,1]){
    const blade=ribbon(o,(f,j)=>v3(k*(.054+f*.47),.09*sin(f*3.14)*j,.27-f*.74-.26*sin(f*PI)),glow,1.9,.94,17);
    blade.rotation.x=-.38;
    const streak=ribbon(o,(f,j)=>v3(k*(.04+f*.29)+j*.056*sin(PI*f),0,-.32-f*1.57),c,1.89,.78,12);
  }
  aura(o,glow,1.77,1.3,.79);spark(o,ivory,.95,1.33,.54);
  return o;
}
function colorRig(model){
  const materials=new Map();
  model.traverse(o=>{
    if(!o.isMesh)return;
    if(!materials.has(o.material)){
      const m=cloneRigMaterial(o.material);
      m.userData.saved={emit:m.emissive.clone(),strength:m.emissiveIntensity,color:m.color.clone()};
      materials.set(o.material,m);
    }
    o.material=materials.get(o.material);
  });
  return [...materials.values()];
}
const turn=(o,x,y,z)=>{if(o)o.rotation.set(x,y,z,'ZXY')};
export class OwlStage{
  constructor(arena,scene,model){
    this.arena=arena;this.parent=scene;
    this.root=layer(scene);this.mount=layer(this.root,v3(0,3.05,0));
    const rig=this.model=model.clone(true);this.mount.add(rig);
    const bones=this.bones={};
    rig.traverse(o=>{if(!o.isMesh)bones[o.name]=o});
    this.materials=colorRig(rig);
    if(!bones.WingL||!bones.WingR)throw Error('天枭双翼缺少关节');
    const jewels=this.jewels=layer(this.mount);
    const cosmos=this.cosmos=layer(scene);
    const trinkets=this.trinkets=layer(jewels,v3(0,.23,-1.12));
    this.relic=sigil(trinkets,gold,2.63,1,1.54,.32);
    this.relic.rotation.x=0;
    this.arc=disk(trinkets,sky,2.35,.009,1.8);
    this.arc.rotation.x=0;
    this.shimmer=aura(trinkets,sky,7.9,1.32,.47);
    const orbit=this.orbit=layer(jewels);
    this.runes=[];
    for(let i=0;i<10;i++){
      const o=layer(orbit);
      const gem=form(o,needle,gold,1.41,.91,true);gem.scale.set(.13,.29,.09);
      const facet=form(o,needle,ivory,2.02,.87);facet.scale.set(.063,.19,.112);
      const gl=aura(o,gold,1.14,1.45,.69);
      this.runes.push(o);
    }
    this.crown=[];
    for(let i=0;i<3;i++){
      const k=i*TAU/3;
      const band=ribbon(orbit,(u,d)=>{
        const angle=k+u*1.56,x=cos(angle),y=sin(angle);
        const r=2.68+.041*d*Math.pow(sin(PI*u),.38);
        return v3(x*r,y*r*.81,.75+.95*sin(angle*2+k));
      },gold,1.95,.7,34);
      this.crown.push(band);
    }
    this.sparkle=shardCloud(cosmos,134,215,sky,gold,.73);
    this.mandala=sigil(cosmos,sky,4.46,3,1.84,.51);
    this.pool=aura(cosmos,sky,6.1,1.1,.38);
    this.pupil=layer(jewels,v3(0,.08,.92));
    this.star=spark(this.pupil,ivory,2.4,1.64,.82);
    this.glow=aura(this.pupil,sky,3.36,1.7,.54);
    this.lock=sigil(this.pupil,amber,2.96,0,1.98,.72);this.lock.rotation.x=0;
    this.light=new T.PointLight(0x79edff,18,16,1.81);this.light.position.set(0,1.47,3.48);this.mount.add(this.light);
    this.hitLight=new T.PointLight(0xff532f,0,12,1.63);cosmos.add(this.hitLight);
    this.bolts=[arrow(cosmos,sky,'#7b5dff'),arrow(cosmos,ivory,'#ff4241')];
    this.muzzles=[];
    for(const k of [-1,1]){
      const muzzle=layer(jewels,v3(k*2.68,-.35,.86));
      const rune=sigil(muzzle,rose,1.06,2,1.32,.92);rune.rotation.x=0;
      const star=spark(muzzle,ivory,1.73,1.8,.97);
      aura(muzzle,rose,2.24,1.6,.76);this.muzzles.push({muzzle,k,rune,star});
    }
    this.danger=layer(cosmos);
    this.skyLaser=flashBeam(this.danger,v3(0,12,0),v3(),ivory,rose,.17);
    this.redRing=contour(this.danger,arena,v3(),3,.168,.066,2.66,rose);
    this.yellowRing=contour(this.danger,arena,v3(),3,.17,.038,2.39,gold);
    this.warnings=[];
    for(let i=0;i<16;i++){
      const o=form(this.danger,needle,i%2?amber:rose,2.35,.84);
      this.warnings.push(o);
    }
    this.beam=flashBeam(cosmos,v3(8,6.7,-55),v3(8,4,-39),ivory,rose,.1);
    this.wave=layer(cosmos);
    this.rings=Array.from({length:3},(_,i)=>contour(this.wave,arena,v3(),20,.133+i*.13,i===0?.19:.041,2.37,[rose,gold,ivory][i]));
    this.roll=layer(cosmos);this.feathers=[];
    for(let j=0;j<27;j++){
      const a=j*TAU/27;
      const curve=ribbon(this.roll,(p,d)=>{
        const w=sin(PI*p),r=1.6+5.9*p+.065*w*d;
        const ang=a+p*.58+.013*w*d;
        return v3(cos(ang)*r,sin(ang)*r,.16+sin(p*PI)*.35);
      },j%2?gold:sky,1.96,.64,23);
      this.feathers.push(curve);
    }
  }
  launchPoint(side){
    this.mount.updateWorldMatrix(true,false);
    return this.mount.localToWorld(v3(2.62*side,-.21,.81));
  }
  bolt(phase){
    const o=this.bolts[phase-1].clone(true);o.visible=true;return o;
  }
  pose(f){
    const state=f.state,t=f.clock,q=f.fraction,p=f.actor.root.position;
    const end=state==='ending',down=f.down,phase=f.phase===2,ward=f.plate>0;
    const glow=state==='arrive'||state==='flare'||end;
    const u=state==='focus'?clamp(f.elapsed/2.85):state==='strike'?clamp(f.elapsed/1.76):0;
    const pulse=.5+.5*cos(t*5.26);
    const flick=glow?sin(q*PI):0;
    const wing=(down?.11:.29+.15*f.wingPower)*sin(t*3.55+.8*sin(2.27*t))+.11*f.wingPower+(down?-.48:0)+.34*flick;
    const b=this.bones;
    this.mount.rotation.set(f.pitch,.032*sin(1.66*t),f.lean,'YXZ');
    turn(b.WingL,-.12+wing*.27,.16+wing*.17,-wing);
    turn(b.WingR,-.12+wing*.27,-.16-wing*.17,wing);
    const fold=.17+.12*cos(t*3.55-.46)+.17*f.wingPower;
    turn(b.WingTipL,.04,.055,fold);turn(b.WingTipR,.04,-.055,-fold);
    turn(b.Body,.03*sin(2.1*t),0,0);
    turn(b.Head,.08*sin(2.6*t)-.035+(down?.28:0),.105*sin(1.58*t),-f.lean*.67);
    turn(b.Tail,.11+.14*sin(t*3.55-.61),.08*sin(t*2.6),.07*cos(1.29*t));
    if(b.Halo)b.Halo.rotation.z=t*(phase?-.46:.25);
    this.model.visible=!f.fallen;
    for(const m of this.materials){
      const base=m.userData.saved;
      m.color.copy(base.color);
      m.emissive.copy(base.emit);m.emissiveIntensity=base.strength;
      if(phase&&base.emit.g+base.emit.b>.06){m.emissive.setRGB(1,.11,.022);m.emissiveIntensity=1.04+u*.85+.31*pulse}
      if(f.actor.stone>0)m.color.lerp(color('#ac9f9e'),.79);
      if(f.actor.freeze>0){m.color.lerp(color('#97f3ff'),.66);m.emissive.setRGB(.11,.39,.63);m.emissiveIntensity=.46}
      if(f.hurt>0||end){
        m.emissive.setRGB(1,.37,.049);
        m.emissiveIntensity=(end?2.17*ease(q*2.7):Math.pow(f.hurt/.26,2)*.76);
      }
    }
    this.jewels.visible=!f.fallen;
    this.trinkets.rotation.z=t*.139;this.relic.rotation.z=t*(phase?-.336:.07);
    const primary=phase?rose:sky;
    this.arc.material.color.copy(tint(primary,1.82));
    this.shimmer.material.color.copy(tint(primary,1.17));this.shimmer.material.opacity=.26+.11*pulse+.34*flick;
    this.orbit.visible=ward;this.orbit.rotation.z=t*(phase?-.62:.46);
    this.orbit.rotation.y=.52*sin(t*1.21);
    this.orbit.rotation.x=.18*cos(t);
    const count=Math.ceil(10*f.plate/f.maxPlate);
    for(let i=0;i<this.runes.length;i++){
      const theta=TAU*i/10,r=2.67+.09*sin(t*3.17+i);
      const o=this.runes[i];o.visible=i<count;
      o.position.set(r*cos(theta),r*sin(theta)*.81,.62+.76*sin(theta*2));
      o.rotation.z=theta-PI*.5;
    }
    for(const band of this.crown)band.material.opacity=.17+.39*f.plate/f.maxPlate;
    const base=(down?.74:.36)+u*1.52+.14*pulse;
    this.pupil.scale.setScalar(base);
    this.lock.visible=u>0||down;
    this.lock.scale.setScalar(down?1.57:1.37);this.lock.rotation.z=-t*1.52;
    this.lock.material.color.copy(tint(down?sky:amber,1.85));
    this.star.material.rotation=t*1.17;this.star.material.opacity=.35+u*.42;
    this.glow.material.color.copy(tint(u>0?rose:primary,1.76));
    this.light.color.set(u>.1?'#ffa644':'#ffeaaf');this.light.intensity=14+u*29+flick*41;
    const ground=this.arena.env.ground(p.x,p.z);
    this.mandala.position.set(p.x,ground+.098,p.z);
    this.mandala.rotation.z=t*.46;this.mandala.material.opacity=.13+.41*flick+u*.14;
    this.mandala.material.color.copy(tint(primary,1.82));
    this.pool.position.set(p.x,ground+.28,p.z);this.pool.material.opacity=.29+.08*pulse+.48*flick;
    this.sparkle.position.copy(this.mandala.position);
    this.sparkle.step(t,3.67,3.45+flick*4,t,'rise');
    for(const m of this.muzzles){
      m.muzzle.visible=state==='feathers';
      m.rune.rotation.z=t*2.52*m.k;m.star.material.rotation=t*2.22*m.k;
      m.muzzle.scale.setScalar(clamp(1.55*sin(q*PI))*(.79+.18*sin(t*15.2*m.k)));
    }
    this.hitLight.intensity=0;
    this.danger.visible=state==='strike';
    if(this.danger.visible){
      this.redRing.snap(f.aim,f.zone,.23);
      this.yellowRing.snap(f.aim,Math.max(.11,f.zone*(1-u)),.27);
      const impact=f.elapsed>=1.76;
      this.skyLaser.update(f.aim.clone().add(v3(0,17,0)),f.aim,impact?.18*(1-f.strike)+.034:.018+u*.034,impact?1-f.strike:.53);
      this.hitLight.position.copy(f.aim).add(v3(0,1.43,0));this.hitLight.intensity=13+u*25+(impact?71*(1-f.strike):0);
      for(let i=0;i<this.warnings.length;i++){
        const k=i*TAU/this.warnings.length+t*.87,r=f.zone;
        const o=this.warnings[i],x=f.aim.x+cos(k)*r,z=f.aim.z+sin(k)*r;
        const h=.54+.28*sin(t*8.1+i)+u*.39;
        o.position.set(x,this.arena.env.ground(x,z)+h,z);o.scale.set(.061,h,.061);
        o.material.opacity=.69+u*.26;
      }
    }
    this.beam.visible=state==='focus'&&f.fired>0;
    if(this.beam.visible){
      const at=f.player.clone();at.y-=1.14;
      this.beam.update(f.center,at,.18*(1-ease((f.elapsed-2.85)/.61))+.01,clamp((3.4-f.elapsed)*3.4));
    }
    this.wave.visible=state==='wave'&&f.ripple>.04;
    if(this.wave.visible){
      this.rings.forEach((o,i)=>{
        o.snap(f.origin,Math.max(.02,f.ripple-.29*i),.19+.135*i);
        o.material.opacity=clamp(f.remaining*2.3)*(.98-.15*i);
      });
    }
    this.roll.visible=glow||state==='break'&&f.elapsed<1.16;
    if(this.roll.visible){
      const x=state==='break'?clamp(f.elapsed/1.16):q;
      this.roll.position.copy(f.center);this.roll.rotation.z=t*.64;
      this.roll.scale.setScalar(.36+1.03*ease(x));this.feathers.forEach(o=>o.material.opacity=sin(PI*x)*.71);
    }
  }
  shatter(actor){
    this.root.updateMatrixWorld(true);
    for(const [key,x,z] of [['WingL',-5,3.5],['WingR',5,3.5],['Tail',-1,2],['Body',0,4.3],['Head',2,4],['Halo',0,-3]]){
      const piece=this.bones[key];
      if(!piece||!piece.visible)continue;
      this.arena.physics.piecesFrom(piece,actor,v3(x,4.62+.45*Math.abs(x),z),false,'part');
    }
  }
  close(){
    this.model.removeFromParent();
    for(const m of this.materials)m.dispose();
    this.light.dispose?.();this.hitLight.dispose?.();
    disposeFx(this.parent);
  }
}
