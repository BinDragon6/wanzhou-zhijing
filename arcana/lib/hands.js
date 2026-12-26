import * as T from 'three';
import {castingHands} from './vision-signs.js';
import {Armory} from './armory.js';
import {formIds} from './body-index.js';
import {createHand} from '../../src/hand.js';
import {v3,damp,mix,clamp,ease,PI,TAU,cos,sin,random,tint,range} from './utils.js';
import {layer,vortex,flowOrb,aura,spark,sigil,ribbon,shardCloud,electric,flame,disposeFx,form,needle,sphere,plane,disk} from './vfx-kit.js';
const opened=[.03,.03,.04,.09,.14],idle=[.28,.24,.37,.43,.49],pinch=[.4,.4,.11,.15,.19];
const fist=[.86,.94,.96,.96,.98],grip=[.8,.81,.84,.86,.88],point=[.59,.01,.84,.9,.94];
const palmUp=[.026,.11,.15,.23,.32];
function basis(){
  return {x:.782,y:.726,roll:-.08,curls:idle.slice(),visible:true,power:.64,pinch:0,sweep:0,aspect:1};
}
const lit=(scene)=>{
  scene.add(new T.HemisphereLight(0xfff5e8,0xc6d5ff,1.98));
  const sun=new T.DirectionalLight(0xfff4ce,2.2);sun.position.set(-5,5,7);scene.add(sun);
};
const defaultPoint={x:.67,y:.49};
const energies=new Set(['spiral','shuriken','fireball','meteor','nova','dragon','repel','rift','gravity','frost','lotus','stars','cyclone','phoenix','echo','heal','kirin','red','blue','purple']);
const joinedBlast=new Set(['kame','galick','finalFlash']);
for(const id of [...joinedBlast,'hakai','spiritBomb','kiDisc'])energies.add(id);
function arcBlade(parent,s,n){
  for(let i=0;i<n;i++){
    const p=layer(parent);
    p.rotation.z=i*TAU/n;
    ribbon(p,(u,j)=>{
      const a=.05+u*1.31;
      const r=.78+1.32*u;
      return v3(cos(a)*r,sin(a)*r+j*.36*sin(u*PI),0);
    },s.light,1.9,.88,36);
  }
}
class HeldFx{
  constructor(parent,s,lite){
    const g=this.root=layer(parent);
    this.s=s;
    const id=s.id,wand=s.school==='wand';
    this.halo=aura(g,s.dark,2.36,1.4,.57);
    this.ray=spark(g,s.light,1.27,1.77,.84);
    this.soft=aura(g,s.light,1.16,1.5,.67);
    const count=wand?22:34;
    this.flecks=shardCloud(g,lite?Math.max(10,Math.round(count*.45)):count,665,s.light,s.dark,.73);
    if(energies.has(id)){
      const hot=['fireball','meteor','nova','phoenix'].includes(id);
      const dark=['rift','gravity','blue','hakai'].includes(id);
      const amount=id==='spiral'?15:7;
      this.ball=vortex(g,s.light,s.dark,dark?2:hot?1:0,lite?Math.min(amount,4):amount,lite);
      this.ball.scale.setScalar(.71);
      if(id==='shuriken'){this.blades=layer(g);arcBlade(this.blades,s,4)}
      if(id==='lotus'){
        this.blades=layer(g);
        for(let i=0;i<8;i++){
          const a=i*PI/4,o=form(this.blades,needle,s.light,1.85,.78);
          o.scale.set(.19,.53,.22);o.position.set(.86*cos(a),.86*sin(a),0);o.rotation.z=a-PI/2;
        }
      }
      if(hot){
        this.tail=flame(g,s.light,s.dark);this.tail.scale.set(1.3,1.47,1);this.tail.position.set(0,.55,-.33);
      }
    }else if(id==='eclipse'||id==='ember'){
      this.tail=flame(g,s.light,s.dark,id==='eclipse');this.tail.scale.set(1.04,1.39,1);this.tail.position.y=.52;
      this.halo.scale.setScalar(3.9);
    }else if(id==='chidori'||id==='storm'||id==='thunderCage'||id==='blackFlash'){
      this.arcs=[];
      for(let i=0;i<5;i++){
        const a=i*TAU/5;
        const end=v3(1.4*cos(a),1.15*sin(a),random(i+47)*.74);
        const bolt=electric(g,v3(),end,s.light,s.dark,47*i,.028,.74,2);
        this.arcs.push([bolt,end]);
      }
    }
    if(!wand&&(!this.ball||s.school==='chant')){
      this.glyph=sigil(g,s.light,1.03,id==='cut'?0:2,2.5,.85);
      this.glyph.rotation.x=0;
      this.glyph.position.z=-.98;
    }
    if(wand){
      const star=spark(g,'#fff9de',1,3.4);star.position.z=.1;
      this.core=form(g,sphere,s.light,4);this.core.scale.setScalar(.117);
    }
  }
  update(t,at,charge,size,scale,angle,dt){
    const g=this.root;
    g.position.copy(at);g.visible=scale>.01;
    const p=size*scale*(1+.033*sin(2.9*t)+.18*charge);
    g.scale.setScalar(p);
    if(this.ball){
      // Vary angular speed, never multiply elapsed session time by a
      // changing charge. The latter skipped whole rotations on long runs.
      this.spin=(this.spin??t)+dt*(1+.63*charge);
      this.ball.animate(this.spin);
    }
    if(this.tail){
      this.tail.material.uniforms.t.value=t*1.15;
      this.tail.rotation.z=angle*.27;
    }
    if(this.blades)this.blades.rotation.z=t*3.5;
    if(this.glyph)this.glyph.rotation.z=t*.53;
    if(this.arcs){
      for(let i=0;i<this.arcs.length;i++){
        const [o,end]=this.arcs[i];
        o.rotation.z=t*(.17+i*.27);o.strike(v3(),end,t,.018+.012*(1+sin(23*t+i)));
      }
    }
    this.halo.material.opacity=(.43+.27*charge)*(1+.1*cos(4.2*t));
    this.ray.material.rotation=.17*sin(1.3*t);this.ray.material.opacity=this.ball?.08:.94;
    this.soft.material.opacity=this.ball?.1:.78;
    this.flecks.step(t,1.59,2.3,t*.41,'spiral');this.flecks.position.y=-1.02;
  }
}
// A responsive thread between the two live tracked palms. It only lights
// once a stable two-hand seal exists, ahead of the acoustic trigger.
class SigilThread{
  constructor(scene){
    this.g=layer(scene);this.g.visible=false;this.intensity=0;
    this.anchors=[-1,1].map(side=>{
      const mount=layer(this.g),ring=sigil(mount,'#fff2bb',.77,3,1.86,.76);
      ring.rotation.x=0;
      const light=aura(mount,'#67efff',2.17,1.77,.42);
      const tip=spark(mount,'#ffed9f',1.11,2.37,.66);
      return {side,mount,ring,light,tip};
    });
    this.threads=[0,1,2].map(()=>ribbon(this.g,()=>v3(),'#88cfff',2,.65,62));
    this.motes=Array.from({length:10},(_,i)=>{
      const o=form(this.g,needle,'#fff2be',2.04,.89);
      o.scale.set(.041,.113,.036);return o;
    });
    const seal=this.seal=layer(this.g);
    this.glyph=sigil(seal,'#ffeda6',.58,0,1.94,.71);this.glyph.rotation.x=0;
    this.halo=aura(seal,'#ff5c1e',1.76,1.76,.42);
    this.star=spark(seal,'#fffdf2',1.13,2.35,.89);
  }
  update(t,dt,s,left,right,level,calm){
    const hot=!!s&&left&&right;
    this.intensity=damp(this.intensity,hot?1:0,hot?9:16,dt);
    const k=this.intensity;
    this.g.visible=k>.024;
    if(!this.g.visible)return;
    if(hot){
      this.p=left.clone();this.q=right.clone();this.p.z=this.q.z=1.89;
      this.p.y+=.09;this.q.y+=.09;
      if(this.id!==s.id){
        this.id=s.id;
        for(const x of this.anchors){
          x.light.material.color.copy(tint(s.dark,1.4));
          x.ring.material.color.copy(tint(s.light,1.73));
          x.tip.material.color.copy(tint(s.light,1.95));
        }
        this.threads.forEach((o,i)=>o.material.color.copy(tint(i?s.dark:s.light,1.86)));
        this.glyph.material.color.copy(tint(s.light,1.87));
        this.halo.material.color.copy(tint(s.dark,2.15));
      }
    }
    const a=this.p,b=this.q;
    if(!a||!b)return;
    const length=a.distanceTo(b),wave=.71*Math.min(1,length/6);
    const charge=calm?0:clamp(level*.93);
    const scale=k*(1+.27*charge);
    const clock=t*(calm?.63:1);
    const path=(u,index)=>{
      const m=a.clone().lerp(b,u),belly=sin(u*PI);
      m.y+=wave*belly*(.22+index*.32*sin(u*9.76-clock*3.47))+.39*belly;
      return m;
    };
    for(const [i,o] of this.threads.entries()){
      o.rebuild((u,d)=>{
        const p=path(u,[0,-1,1][i]);p.y+=d*(i?.022:.011)*scale;return p;
      });
      o.material.opacity=k*(i?.47:.83);
    }
    this.anchors.forEach((v,i)=>{
      v.mount.position.copy(i?b:a);
      v.mount.scale.setScalar(scale);
      v.ring.rotation.z=clock*v.side*.91;
      v.tip.material.rotation=-v.side*clock*.72;
    });
    for(let i=0;i<this.motes.length;i++){
      const p=this.motes[i],u=(i*.1+clock*.26)%1;
      p.position.copy(path(u,i%2?1:-1));
      p.rotation.z=clock*1.29+i*.51;
      p.material.opacity=k*sin(u*PI);
    }
    this.seal.position.copy(path(.5,0));this.seal.scale.setScalar(scale);
    this.glyph.rotation.z=clock*1.28;
    this.star.material.rotation=-clock*.78;
  }
}
export class Hands{
  constructor(models,{mobile=false,quality='high'}={}){
    this.mobile=mobile;this.lite=mobile&&quality==='low';
    this.rigs=new Map();this.setRigs();
    this.extra=new T.Scene();this.effects=new T.Scene();lit(this.extra);
    this.thread=new SigilThread(this.effects);
    this.armory=new Armory(this.extra,this.effects);
    this.wand=models.wand?.clone(true);
    if(this.wand){
      this.extra.add(this.wand);
      this.wandTip=this.wand.getObjectByName('Tip');
    }
    this.r=basis();this.l=basis();this.l.y=1.52;
    this.useLeft=false;this.origin={...defaultPoint};
    this.secondOrigin={x:.25,y:.57};
    this.frame=null;this.selected='';this.activity=0;this.heldCache=new Map();
    this.small=aura(this.effects,'#bff6ed',1.12,1.57,.7);
    this.logo=sigil(this.effects,'#ffd78b',1.12,1,2.4,.8);this.logo.rotation.x=0;
    this.ticks=0;
  }
  setRigs(){
    const lite=this.lite;
    if(!this.rigs.has(lite)){
      const left=createHand({lite}),right=createHand({lite});
      left.scene.scale.x=-1;left.scene.visible=false;left.scene.updateMatrixWorld(true);
      this.rigs.set(lite,{left,right});
    }
    Object.assign(this,this.rigs.get(lite));
  }
  setQuality(quality){
    const lite=this.mobile&&quality==='low';
    if(this.lite===lite)return;
    this.lite=lite;this.setRigs();this.selected='';
  }
  setSpell(s){
    if(this.selected===s.id)return;
    if(this.held)this.held.root.removeFromParent();
    this.selected=s.id;
    const key=this.lite?'lite/'+s.id:s.id;
    if(!this.heldCache.has(key))this.heldCache.set(key,new HeldFx(this.effects,s,this.lite));
    this.held=this.heldCache.get(key);
    if(!this.held.root.parent)this.effects.add(this.held.root);
    this.activity=.25;
  }
  update(t,dt,{s,aspect,frame,draw,cast,charge=0,bob=0,calm=false,relaxed=true,pre=0,hidden=false,mudra=null,level=0,body=null,form=null,tracking=false}){
    this.setSpell(s);
    const [right,left]=castingHands(frame);
    const spare=frame?.mode==='wand'?null:left;
    // Once a camera is present, show the physical lock faithfully. Without
    // a camera we keep the preview model for the spellbook and rehearsals.
    const wand=(frame?.mode==='wand'||(frame?!!frame.wand:s.school==='wand'))&&!draw;
    const h=this.r,lean=aspect<.95;
    const hasBall=energies.has(s.id);
    let x=lean?.84:.825,y=(lean?.79:.743)+bob*.095+(calm?0:sin(t*1.68)*.007);
    let roll=wand?-.095:-.105+.019*sin(t*1.1),curls=wand?grip:hasBall?palmUp:s.id==='cut'?point:idle,contact=0,sweep=0;
    const age=cast?.age??99,atContact=cast?.s?.hit||.4;
    const ultimate=cast&&cast.s.id==='nova'&&age<2.1;
    const paired=(s.mudra||s.domain||s.id==='purple'&&cast)&&!frame&&!hidden;
    const ritualPose=paired?(s.mudra==='points'||s.id==='void'?point:s.mudra==='fists'||s.id==='caldera'?fist:s.id==='purple'?pinch:opened):null;
    if(paired)curls=ritualPose;
    if(s.id==='blackFlash')curls=fist;
    if(right&&!wand){
      x=clamp(right.x,.095,.94);
      y=clamp(.13+right.y*.82,.31,.86);
      curls=right.curls;roll=right.roll;contact=right.pinch;
    }
    if(wand){
      y+=.036;
      if(frame?.wand){
        x=clamp(frame.wand.baseX,.13,.9);y=clamp(frame.wand.baseY+.04,.4,.89);
        roll=clamp(Math.atan2((frame.wand.x-frame.wand.baseX)*aspect,frame.wand.baseY-frame.wand.y),-1.07,1.07);
      }
    }
    if(draw){
      const p=draw.to;
      x=p.x+.149/aspect;y=p.y+.043;contact=1;
      curls=pinch;roll=(p.x-.55)*.29;
    }
    let showPower=1;
    if(cast&&age<atContact+1.03){
      const preCast=cast.s.school==='chant'||cast.s.mudra||cast.s.domain||cast.s.id==='purple'||cast.s.id==='kirin'||cast.s.id==='meteor';
      const wind=preCast?clamp(age/(atContact*.76)):0;
      const launch=preCast?atContact*.68:0;
      const p=age-launch;
      const impulse=Math.sin(PI*clamp(p/.52));
      const recover=1-ease((p-.35)/.75);
      const raise=ease(wind)*(1-ease(p/.24));
      sweep=impulse;
      x+=(-.104*impulse-.028*recover+.027*raise)*(cast.plane?.dir===1?-.57:1);
      y+=-.069*impulse+.108*recover-.16*raise;
      roll+=-.14*impulse+.18*raise;
      curls=wand?grip:opened;
      if(s.id==='blackFlash'){curls=fist;x-=impulse*.13;y-=impulse*.09}
      if(paired&&p<0)curls=ritualPose;
      contact=0;
      showPower=1-clamp(p*20)+ease((p-.43)/.5);
      if(ultimate){curls=opened;roll=-.04}
    }
    if(!relaxed)x+=.014;
    x-=charge*.035;y-=charge*.058;
    const motion=s.school==='body',beam=joinedBlast.has(s.id),sword=['shura','excalibur'].includes(s.id);
    const ascended=formIds.includes(s.id);
    const bodyPair=motion&&(beam||sword||ascended||s.id==='spiritBomb'||s.id==='worldStop');
    let farX=.8,farY=.75,farRoll=-.13,farCurls=opened;
    if(motion){
      const lunge=cast?ease((age-.025)/.33)*(1-ease((age-.91)/.75)):0;
      const buildup=cast?1-ease((age-.04)/.39):charge;
      const sep=clamp(1.6/aspect,.86,1.34);
      if(beam){
        const leftSide=(cast?.motionDir||body?.dir||1)<0;
        const slide=(leftSide?-1:1)*buildup*(s.id==='finalFlash'?0:.15);
        const apart=s.id==='finalFlash'?.19*buildup:0;
        const span=.151+.096*(1-Math.max(buildup,lunge))+apart;
        x=.5+span+slide;farX=.5+span-slide;
        y=.793-.082*buildup-.168*lunge;farY=y+.026;
        roll=-.61+.33*lunge;farRoll=roll;
        curls=opened;farCurls=opened;
        showPower=1-lunge;
      }else if(s.id==='excalibur'){
        const chop=cast?ease((age-.04)/.36)*(1-ease((age-.92)/.67)):0;
        x=.621-.094*buildup-.065*chop;farX=1-x+.046/aspect;
        y=.795-.398*buildup+.093*chop;farY=y+.078;
        curls=farCurls=grip;roll=-.17;farRoll=-.11;showPower=0;
      }else if(s.id==='shura'){
        const cut=cast?ease((age-.05)/.24)*(1-ease((age-.75)/.62)):0;
        x=.69-.26*buildup+.16*cut;y=.812+.012*buildup-.275*cut;
        farX=.75;farY=.855;farRoll=.18;roll=.39-1.13*cut;
        curls=farCurls=grip;showPower=0;
      }else if(ascended||s.id==='worldStop'||s.id==='spiritBomb'){
        const together=ascended?.17:0;
        x=farX=.767+(.084*lunge-together*buildup)*sep;
        y=farY=.78-.49*buildup+(ascended?.075:-.113)*lunge;
        roll=farRoll=.16*buildup-.23;
        curls=farCurls=s.id==='spiritBomb'?opened:fist;
        showPower=s.id==='spiritBomb'?.69*(1-lunge):.17;
      }else{
        x=.78-.137*lunge;y=.76-(s.id==='kiDisc'?.49:.23)*buildup-.21*lunge;
        if(s.id==='beamCannon'||s.id==='blink')curls=point;
        if(s.id==='hakai')curls=opened;
      }
    }
    if(hidden)y=1.6;
    const a=1-Math.exp(-dt*(draw?41:frame?.wand?33:right?24:cast?20:13));
    h.x=mix(h.x,x,a);h.y=mix(h.y,y,a);h.roll=mix(h.roll,roll,a);h.aspect=aspect;
    h.sweep=sweep;h.power=clamp(.59+.37*charge+.11*pre);h.pinch=mix(h.pinch,contact,a);
    for(let i=0;i<5;i++)h.curls[i]=mix(h.curls[i],curls[i],a);
    this.right.update(t,dt,h);
    const l=this.l;
    const dual=!!spare||ultimate||pre>0||paired||bodyPair;
    l.aspect=aspect;l.x=damp(l.x,spare?1-spare.x:lean?.85:.799,spare?24:14,dt);
    l.y=damp(l.y,dual&&!hidden?(spare?.y!=null?clamp(.13+.82*spare.y,.31,.86):.733-.17*clamp(pre*.5))+(ultimate?.072*ease(age):0):1.53,12,dt);
    l.pinch=spare?.pinch||0;l.roll=spare?-spare.roll:-.11;
    l.sweep=sweep;l.power=h.power;
    if(paired){l.sweep=sweep;l.y=damp(l.y,y,34,dt);l.roll=-.06-.15*sweep}
    if(bodyPair&&!hidden){l.x=damp(l.x,farX,41,dt);l.y=damp(l.y,farY,49,dt);l.roll=farRoll}
    for(let i=0;i<5;i++)l.curls[i]=mix(l.curls[i],(spare?.curls||(bodyPair?farCurls:paired?curls:opened))[i],a);
    this.useLeft=this.left.scene.visible=l.y<1.34;
    if(this.useLeft){
      // The sleeve is a sibling of the palm and the rig computes its socket
      // in world space. Pose in the unreflected space, then mirror both once.
      const scene=this.left.scene;
      scene.scale.x=1;scene.updateMatrixWorld(true);
      this.left.update(t,dt,l);
      scene.scale.x=-1;scene.updateMatrixWorld(true);
    }
    const camera=this.right.camera;
    const local=(p,z=1.4)=>v3((p.x-.5)*10*aspect,(.5-p.y)*10,z);
    const pivot=local(this.right.palm,.05);
    const modelScale=clamp(aspect*1.16,.69,1.055)/1.055;
    let orbPoint=local(this.right.tip,1.39);
    if(this.wand){
      this.wand.visible=!!wand&&!hidden;
      if(wand){
        const rod=this.wand;
        rod.position.copy(pivot);rod.position.x-=.47*modelScale;rod.position.y+=.36*modelScale;
        rod.position.z=-.36;
        const target=frame?.wand?local(frame.wand,.05).sub(rod.position):null;
        const ang=target?Math.atan2(-target.x,target.y):.58+.056*sin(t*1.4)+sweep*.45;
        rod.rotation.set(-.23,.26,ang,'ZXY');
        const scale=modelScale*9.05;
        rod.scale.setScalar(scale);
        // Aim along the real shaft without enlarging the gem or the grip.
        if(target){
          // Orthographic camera. Solve the actual tip socket at the sensed
          // screen position. The grip and jewel retain their usual width.
          const length=Math.hypot(target.x,target.y);
          rod.scale.y=Math.max(.01,length/((this.wandTip?.position.y||.46)*Math.cos(.23)));
        }
        rod.updateMatrixWorld(true);
        orbPoint=this.wandTip?this.wandTip.getWorldPosition(v3()):rod.localToWorld(v3(0,.46,0));
        orbPoint.z=1.7;
      }
    }
    if(!wand&&hasBall&&!draw){
      const angle=.19-h.roll;
      orbPoint=pivot.clone().add(v3(-.65-1.83*sin(angle),2.11*cos(angle),1.44).multiplyScalar(modelScale));
    }
    if(s.id==='chidori'&&!wand)orbPoint=pivot.clone().add(v3(-.31,.89,1.08));
    if(beam)orbPoint=local({x:(h.x+1-l.x)*.5,y:(h.y+l.y)*.5-.134},1.45);
    if(s.id==='spiritBomb')orbPoint=local({x:.5,y:mix(.52,.117,charge)},1.45);
    if(draw)orbPoint=local(draw.to,1.47);
    this.origin={x:.5+orbPoint.x/(10*aspect),y:.5-orbPoint.y/10};
    this.activity=damp(this.activity,1,6,dt);
    // A live camera uses a small resting spark. Power grows with an actual
    // cue, leaves the palm on launch and stays gone during recovery.
    const sensed=tracking&&(motion||s.sequence||s.school==='seal')&&!draw;
    const castingNow=cast&&age<(motion?.24:s.id==='purple'?atContact*.69:.14);
    const liveScale=!sensed||castingNow?1:cast?0:
      (motion?.12:.26)+(motion?.88:.74)*clamp(charge*(motion?1.05:1.5));
    const scale=frame&&s.school==='wand'&&!frame.wand?.15:this.activity*showPower*liveScale*(right?.fist&&!wand?.36:1);
    const size=draw?.51:wand?.47:hasBall?1.07:s.id==='chidori'?1.25:s.id==='eclipse'?.99:.62;
    this.held.update(t,orbPoint,charge+pre*.16,modelScale*size,scale,h.roll,dt);
    this.logo.visible=this.small.visible=this.useLeft&&l.y<1.2&&!mudra&&!motion;
    const leftPoint=this.useLeft?local({x:1-this.left.palm.x,y:this.left.palm.y}):null;
    this.armory.update(t,{s,cast,charge,aspect,pivot,off:leftPoint,hidden,form,calm});
    this.thread.update(t,dt,!hidden&&!draw&&!wand&&left&&right?mudra:null,leftPoint,pivot,level,calm);
    if(this.useLeft){
      const pos=v3((.5-l.x)*10*aspect,(.5-l.y)*10+1.22,1.45);
      this.small.position.copy(pos);this.logo.position.copy(pos);
      this.logo.rotation.z=-t*.72;
      this.logo.material.color.copy(tint(s.light,1.96));this.small.material.color.copy(tint(s.light,1.46));
      this.secondOrigin={x:.5+pos.x/(aspect*10),y:.5-pos.y/10};
    }
  }
  render(r){
    const c=this.right.camera;
    if(this.left.scene.visible)r.render(this.left.scene,this.left.camera);
    r.render(this.right.scene,c);
    if(this.wand?.visible||this.armory.long.visible||this.armory.short.visible)r.render(this.extra,c);
    r.render(this.effects,c);
  }
}
