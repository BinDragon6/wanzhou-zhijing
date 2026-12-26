import {cutFromStroke} from '../../src/gesture.js';
import {clamp,hypot} from './utils.js';
import {byId,practiceHint} from './grimoire.js';
const el=id=>document.getElementById(id);
const position=e=>({x:clamp(e.clientX/innerWidth,.003,.997),y:clamp(e.clientY/innerHeight,.003,.997)});
const middle={x:.5,y:.5};
const motion=['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','ArrowUp','ArrowRight','ArrowDown','ArrowLeft'];
export function bindInput(g){
  const canvas=el('game'),joy=el('joystick'),{nav,ui,panels:p,sound}=g;
  const unlock=()=>{if(!sound.ctx||sound.ctx.state==='suspended')sound.unlock()};
  const zone=el('joyZone'),knob=joy.firstElementChild;
  let joyId=null,originX=0,originY=0,maxR=0,lastWheel=0,jumpId=null;
  function stopJoy(){
    const id=joyId;joyId=null;
    if(id!==null&&zone.hasPointerCapture(id))zone.releasePointerCapture(id);
    nav.stick={x:0,y:0};
    joy.classList.remove('active','sprinting');
    joy.style.transform=knob.style.transform='';
  }
  function clear(){
    g.director.chase.cancel();g.press=null;g.stroke=null;nav.release();jumpId=null;stopJoy();
  }
  zone.addEventListener('pointerdown',e=>{
    if(joyId!==null||p.view||g.demo||g.loadingRealm||e.button!==0)return;
    joyId=e.pointerId;zone.setPointerCapture(joyId);
    // Layout offsets stay at rest even during the previous return animation.
    const width=joy.offsetWidth,r=width/2,safe=getComputedStyle(zone);
    originX=clamp(e.clientX,r+parseFloat(safe.paddingLeft),innerWidth-r-parseFloat(safe.paddingRight));
    originY=clamp(e.clientY,r+parseFloat(safe.paddingTop),innerHeight-r-parseFloat(safe.paddingBottom));
    maxR=Math.max(48,width*.43);
    const x=originX-joy.offsetLeft-r,y=originY-joy.offsetTop-r;
    joy.classList.add('active');
    joy.style.transform=`translate3d(${x}px,${y}px,0)`;
    nav.stick={x:0,y:0};
  });
  zone.addEventListener('pointermove',e=>{
    if(e.pointerId!==joyId)return;
    const dx=e.clientX-originX,dy=e.clientY-originY,dist=hypot(dx,dy);
    const dead=.09,rawMag=Math.min(1,dist/maxR);
    const curved=rawMag<=dead?0:Math.pow((rawMag-dead)/(1-dead),1.15);
    const scale=dist?curved/dist:0,travel=dist?Math.min(dist,maxR)/dist:0;
    nav.stick={x:dx*scale,y:dy*scale};
    knob.style.transform=`translate3d(${dx*travel}px,${dy*travel}px,0)`;
    joy.classList.toggle('sprinting',curved>.85);
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture']){
    zone.addEventListener(name,e=>{if(e.pointerId===joyId)stopJoy()});
  }
  document.addEventListener('pointerdown',e=>{
    unlock();
    if(e.pointerType==='touch'&&!g.touch){g.touch=true;document.body.classList.add('touch')}
  },{capture:true});
  const step=inc=>g.stepSpell(inc);
  const basic=(pos,press)=>{
    const s=g.spell;
    if(s.school==='body'){
      ui.toast(g.vision.active?practiceHint(s):'按 C 开启体感，或按 L 观看这招的演示',2600);return;
    }
    if(s.school!=='seal'&&!s.sequence){
      if(s.mudra){
        ui.toast((g.vision.active&&g.voice.active?'':'开启手势和语音，')+practiceHint(s),3400);return;
      }
      const v=s.school==='wand';
      ui.toast(v?(!g.voice.active||!g.vision.active?'魔杖术需要手势和语音。也可以打开法术书看演示。':'举起木棍，杖尖亮起后念「'+s.name+'」')
        :g.voice.active?'请念「'+s.name+'」':'先点右上角「语音」，再念「'+s.name+'」。法术书可看演示。',3400);return;
    }
    if(!g.ready())return;
    if(s.id==='cut'&&press){
      const from=press.from,to=pos,plane=cutFromStroke(from,to,g.camera.aspect);
      if(!plane){ui.toast('按住后向左或向右划过目标，再松开');return}
      g.cast(s.id,{x:(from.x+to.x)*.5,y:(from.y+to.y)*.5},'practice',{from,to,plane});
    }else g.cast(s.id,pos,'practice',s.id==='cut'?{plane:{slope:.11,height:2.3,dir:1}}:{});
  };
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('pointerdown',e=>{
    const orbit=(e.button===1||e.altKey&&e.button===0)&&g.director.chase.enabled&&!g.demo;
    if(p.view||g.press||e.button===1&&!orbit)return;
    if(orbit){e.preventDefault();g.director.chase.begin()}else g.director.chase.cancel();
    if(g.demo){g.stopDemo();return}
    const from=position(e);
    const touch=e.pointerType==='touch';
    // Never block a camera drag during recovery. Only an intentional click
    // which began off cooldown may become a cast when released.
    const swipe=g.spell.id==='cut'&&(e.button===2||touch)&&g.ready();
    const look=orbit||!swipe&&(e.button===2||e.altKey);
    g.press={id:e.pointerId,at:g.t,x:e.clientX,y:e.clientY,ox:e.clientX,oy:e.clientY,
      look,orbit,swipe,touch,from,spell:g.spell.id,clickable:!look&&g.ready()&&e.button===0};
    if(swipe)g.stroke={from,to:from};
    canvas.setPointerCapture(e.pointerId);canvas.focus({preventScroll:true});
  });
  const movePointer=e=>{
    const m=g.press;if(!m||e.pointerId!==m.id||p.view)return;
    if(!m.swipe&&!m.look){
      if(hypot(e.clientX-m.ox,e.clientY-m.oy)<(m.touch?7:5))return;
      m.look=true;m.clickable=false;g.stroke=null;
      m.x=e.clientX;m.y=e.clientY;return;
    }
    const dx=e.clientX-m.x,dy=e.clientY-m.y;
    if(m.look){
      const amount=g.settings.sensitivity*(m.touch?2.85:2.61)/Math.max(450,innerHeight);
      if(m.orbit)g.director.chase.orbit(dx*amount*1.62,dy*amount);
      else nav.turn(dx*amount,dy*amount*.82);
    }else if(m.swipe&&g.stroke)g.stroke.to=position(e);
    m.x=e.clientX;m.y=e.clientY;
  };
  canvas.addEventListener('pointermove',movePointer);
  canvas.addEventListener('pointerup',e=>{
    const m=g.press;if(!m||e.pointerId!==m.id)return;
    movePointer(e);
    if(m.orbit)g.director.chase.end();
    g.stroke=null;g.press=null;
    if(!m.look&&(m.clickable||m.swipe)&&m.spell===g.spell.id&&!p.view)basic(position(e),m.swipe?m:null);
  });
  for(const event of ['pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{
    if(g.press?.id===e.pointerId){if(g.press.orbit)g.director.chase.end();g.press=null;g.stroke=null}
  });
  canvas.addEventListener('wheel',e=>{
    if(p.view||g.demo||e.ctrlKey)return;
    e.preventDefault();if(!e.deltaY||performance.now()-lastWheel<113)return;
    lastWheel=performance.now();step(e.deltaY>0?1:-1);
  },{passive:false});
  el('strip').addEventListener('wheel',e=>{
    if(p.view||g.demo||e.ctrlKey)return;
    e.preventDefault();if(!e.deltaY||performance.now()-lastWheel<185)return;
    lastWheel=performance.now();g.swapBar(e.deltaY>0?1:-1);
  },{passive:false});
  const act=(key,d={})=>{
    if(g.loadingRealm)return;
    if(g.demo&&!['sound','full','stopDemo','record','perspective'].includes(key))g.stopDemo();
    if(p.handle(key,d))return;
    switch(key){
      case 'mode':g.changeMode(d.mode);break;
      case 'select':g.select(d.id);break;
      case 'perspective':g.switchView();break;
      case 'orbitView':
        if(!g.director.chase.enabled)g.switchView('third');
        g.director.chase.inspect();
        if(g.director.chase.inspecting)ui.toast('环绕观察　·　移动或再按 I 返回',1600);
        break;
      case 'focus':g.toggleFocus();break;
      case 'deck':g.swapBar(d.step);break;
      case 'learnVoice':g.learnVoice();break;
      case 'camera':
      case 'mic':{
        if(p.view)p.close();const dev=key==='camera'?g.vision:g.voice;
        if(dev.active||dev.opening)dev.stop();else dev.start();
        break;
      }
      case 'hideCamera':ui.hideFeed(true);break;
      case 'showCamera':ui.hideFeed(false);break;
      case 'calibrate':if(g.vision.calibrateWand())ui.toast('举稳木棍，让手和杖尖都留在画面中',4100);break;
      case 'sound':g.settings.muted=!g.settings.muted;g.applySettings('muted');if(!g.settings.muted)sound.cue('ready');break;
      case 'chest':
        if(!g.arena.combat&&!g.arena.openChest()){
          if(g.nav.area.id==='gate')p.boss();else ui.toast('走近宝箱后按 E 开启');
        }
        break;
      case 'full':g.fullscreen();break;
      case 'record':p.close();g.reel.toggle();break;
      case 'reset':p.close();g.reset(g.arena.combat?'court':g.nav.area.id);break;
      case 'stopDemo':g.stopDemo();break;
      case 'cast':basic(middle);break;
      case 'jump':{
        const event=nav.pressSpace(d.at??performance.now());
        if(event==='rise')ui.toast(d.touch?'起飞　·　按住跳跃上升　双击跳跃落地':'起飞　·　空格上升　Shift 下降　双击空格降落',2350);
        if(event==='land')ui.toast('正在降落',950);
        break;
      }
    }
  };
  // The on-screen jump control needs a matching release, just like
  // Space. A pointer tap also produces a click, so handle it only once.
  const jump=el('touchButtons').querySelector('[data-act=jump]');
  jump.addEventListener('pointerdown',e=>{
    if(jumpId!=null||e.button!==0||p.view||nav.keys.has('Space')||g.loadingRealm)return;
    jumpId=e.pointerId;jump.setPointerCapture(jumpId);act('jump',{touch:true,at:e.timeStamp});
  });
  const releaseJump=e=>{
    if(e.pointerId!==jumpId)return;
    jumpId=null;nav.releaseSpace(e.timeStamp);
  };
  for(const name of ['pointerup','pointercancel','lostpointercapture'])jump.addEventListener(name,releaseJump);
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-act]');if(!b||b.disabled)return;
    if(b===jump){
      if(e.detail===0&&!p.view){act('jump',{touch:true,at:e.timeStamp});nav.releaseSpace(e.timeStamp)}
      b.blur();return;
    }
    if(b.closest('#hud')&&p.view)return;
    act(b.dataset.act,b.dataset);
    if(!p.view&&b.closest('#hud')&&e.detail>0)b.blur();
  });
  document.addEventListener('keydown',e=>{
    if(g.loadingRealm||e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
    const k=e.code,number=/^Digit[1-9]$/.test(k)?Number(k.slice(5))-1:-1;
    if(e.target.matches?.('#loadoutName')&&k!=='Tab'){
      if(k==='Enter'||k==='Escape'){e.preventDefault();e.target.blur()}
      return;
    }
    unlock();
    if(k==='F9'){e.preventDefault();if(!e.repeat)act('record');return}
    if(k==='Escape'){
      e.preventDefault();if(e.repeat)return;
      if(p.view)p.close();else if(g.demo)g.stopDemo();else if(g.clean)g.cleanView(false);else p.options();
      return;
    }
    if(p.view){
      if(k==='Tab'){
        const nodes=[...el('panel').querySelectorAll('button:not(:disabled),input')];
        const first=nodes[0],last=nodes.at(-1);
        if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
        else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
      }
      if(e.repeat)return;
      if(p.view==='book'&&k==='KeyU'){p.shelf.list();return}
      if(p.view==='shelf'){
        if(k==='KeyU'){p.close();return}
        if(number>=0){p.shelfKey(number);return}
      }
      if(k==='BracketLeft'||k==='BracketRight'){p.turnPage(k==='BracketLeft'?-1:1);return}
      if(p.view==='book'&&number>=0){act('put',{slot:number});return}
      if(({KeyH:'help',KeyB:'book',KeyT:'trial',KeyM:'map'})[k]===p.view)p.close();
      return;
    }
    if(['Space','Enter'].includes(k)&&e.target.closest?.('button'))return;
    if(k==='Space'){
      e.preventDefault();
      if(!e.repeat)act('jump',{at:e.timeStamp});
      return;
    }
    if(motion.includes(k)){
      e.preventDefault();if(!g.demo)nav.keys.add(k);return;
    }
    if(e.repeat)return;
    if(number>=0){act('select',{id:g.bar[number]});return}
    if(k==='KeyO'){act('perspective');return}
    if(k==='KeyI'&&!g.demo){act('orbitView');return}
    if(k==='KeyK'){act('focus');return}
    if(['KeyZ','KeyX','KeyN'].includes(k)){act('mode',{mode:({KeyZ:'hand',KeyX:'wand',KeyN:'body'})[k]});return}
    if(k==='KeyJ'||k==='BracketLeft'||k==='BracketRight'){
      act('deck',{step:k==='KeyJ'?0:k==='BracketLeft'?-1:1});return
    }
    if(k==='KeyU'){act('shelf');return}
    if(k==='KeyY'){act('learnVoice');return}
    if(k==='KeyG'){g.cleanView(!g.clean);return}
    if(k==='KeyR'&&g.arena.combat){p.trial();return}
    if(k==='KeyQ'){if(!g.demo)step(-1);return}
    if(k==='KeyL'){if(!g.arena.combat&&!g.demo)g.demoSpell(g.spell.id,false,true);return}
    const a={Enter:'cast',KeyH:'help',KeyB:'book',KeyM:'map',KeyE:'chest',KeyT:'trial',KeyC:'camera',KeyV:'mic',KeyF:'full',KeyP:'sound',KeyR:'reset'}[k];
    if(a){e.preventDefault();act(a)}
  });
  document.addEventListener('keyup',e=>{
    if(e.code==='Space')nav.releaseSpace(e.timeStamp);
    else nav.keys.delete(e.code);
  });
  window.addEventListener('blur',clear);
  return clear;
}
