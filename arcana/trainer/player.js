import {createStage} from './stage.js';
import {schools,ids,instructions,times,sequence} from './sequence.js';
import {byId} from '../lib/grimoire.js';
import {readings} from '../lib/incantations.js';
import {bodySteps,formIds} from '../lib/body-index.js';
import {BodyMotion} from '../lib/body-motion.js';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const marker=$('#bar'),canvas=$('#preview'),play=$('#play'),pad=n=>String(n).padStart(2,'0');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let stage=null,angle=0,target=0,pitch=.105,drag=null,flipped=false,trails=true;
let page=0,id='kame',clock=0,rate=1,run=!reduced,dirty=true,first=true,lastFrame=0,activeStep=-1;
const setPlaying=on=>{
 run=on;const label=run?'暂停':'播放';play.querySelector('use').setAttribute('href',run?'#pause':'#start');
 play.setAttribute('aria-label',label);dirty=true;
};
const verbs={worldStop:'定住',hakai:'保持',excalibur:'挥下',shura:'拔刀',blink:'放下',spiritBomb:'压下',finalFlash:'合拢',kiDisc:'甩出',beamCannon:'伸出'};
function update(){
 const m=times(id);
 clock=Math.min(m.end,Math.max(0,clock));
 const f=stage?stage.frame(id,clock,{yaw:angle,elev:pitch,tracking:trails}):sequence(id,clock);
 const phase=f.stage;
 if(activeStep!==phase){
   $$('.step').forEach((b,k)=>{b.classList.toggle('current',k===phase);b.setAttribute('aria-pressed',k===phase?'true':'false')});
   $('#status').textContent=['起手','蓄力',formIds.includes(id)?'下拉':verbs[id]||'前推','收势'][phase];
   activeStep=phase;
 }
 const left=phase===1?Math.min(m.min,Math.max(0,m.min-(clock-m.holdAt))):0;
 $('#clock').textContent=phase===1?(left>.04?left.toFixed(1)+' s':'已蓄满'):phase===2?'释放':'';
 $('#time').textContent=clock.toFixed(1)+' / '+m.end.toFixed(1)+' s';
 marker.value=String(Math.round(clock*1000));marker.style.setProperty('--percent',clock/m.end*100+'%');
 marker.setAttribute('aria-valuetext',clock.toFixed(1)+' 秒');dirty=false;
}
function showStep(i){
 const m=times(id);clock=[m.holdAt-.12,m.go-.065,m.hit+.14][i];setPlaying(false);update();
}
// Switch at the same phase of a move. A side view, slow playback and
// paused finishing posture are preserved even across different hotbars.
const groups=[['kame','galick','shura'],[...formIds,'excalibur'],['worldStop','spiritBomb'],['beamCannon','blink']];
const marks=key=>{const m=times(key);return [0,m.holdAt,m.go,m.hit,m.returnAt,m.end]};
$('#relative').addEventListener('change',e=>{
 const next=e.target.value;
 if(!ids.includes(next)||next===id)return;
 const a=marks(id),b=marks(next),playing=run;
 let i=1;while(i<a.length-1&&a[i]<clock)i++;
 const fraction=Math.min(1,Math.max(0,(clock-a[i-1])/(a[i]-a[i-1])));
 select(next);
 clock=b[i-1]+fraction*(b[i]-b[i-1]);setPlaying(playing);update();
});
function select(which){
 id=ids.includes(which)?which:'kame';page=schools[0].includes(id)?0:1;
 const index=schools[page].indexOf(id),s=byId[id],m=times(id);
 $('#name').textContent=s.name;$('#native').textContent=readings[id].slice(0,2).join('　·　');
 $('#index').textContent=pad(ids.indexOf(id)+1)+' / 18';
 $('#keys').textContent='游戏键位　N　'+(page?'J　':'')+(index+1);
 document.title=s.name+' · 万咒之境体感演武场';
 document.documentElement.style.setProperty('--accent',s.light);
 $('#advice').textContent=instructions[id][3];
 const group=groups.find(list=>list.includes(id))||[];
 $('#compare').hidden=!group.length;
 $('#relative').replaceChildren(...group.map(key=>new Option(byId[key].name,key,false,id===key)));
 $('.steps').replaceChildren(...bodySteps[id].map((label,k)=>{
   const b=document.createElement('button');b.className='step';b.title='定格第 '+(k+1)+' 步';
   b.innerHTML='<em>'+pad(k+1)+'</em><span><b>'+label+'</b><small>'+instructions[id][k]+'</small></span>';
   b.addEventListener('click',()=>showStep(k));return b;
 }));
 $$('#pages button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===page)));
 $('#tiles').replaceChildren(...schools[page].map((key,i)=>{
   const b=document.createElement('button'),label=byId[key].name;
   b.className='tile';b.dataset.spell=key;b.setAttribute('aria-pressed',String(id===key));
   b.innerHTML='<b>'+String(i+1)+'</b><i class="art sheet'+page+'" style="background-position:'+(i%3*50)+'% '+(Math.floor(i/3)*50)+'%"></i><span>'+label+'</span>';
   b.addEventListener('click',()=>select(key));return b;
 }));
 $('#marks').innerHTML=[m.holdAt,m.go,m.returnAt].map(t=>'<i style="left:'+t/m.end*100+'%"></i>').join('');
 activeStep=-1;clock=first||reduced?m.holdAt+.065:0;first=false;marker.max=String(Math.round(m.end*1000));
 if(!reduced)setPlaying(true);else setPlaying(false);
 if(location.hash!=='#'+id)try{history.replaceState(null,'','#'+id)}catch{}
 update();
}
function orient(n){
 const a=[0,Math.PI/2,Math.PI][n];
 target=angle+Math.atan2(Math.sin(a-angle),Math.cos(a-angle));pitch=.105;
 if(reduced)angle=target;
 $$('.angle button').forEach((b,i)=>b.setAttribute('aria-pressed',String(n===i)));
 dirty=true;
}
function toggleMirror(){
 flipped=!flipped;canvas.classList.toggle('flip',flipped);$('#flip').setAttribute('aria-pressed',String(flipped));
}
function toggleTrails(){
 trails=!trails;$('#trails').setAttribute('aria-pressed',String(trails));dirty=true;
}
async function fullscreen(){
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{$('#full').hidden=true}
}
function animate(now){
 const dt=Math.min(.072,Math.max(0,(now-lastFrame)*.001));lastFrame=now;
 if(!document.hidden){
   if(run){clock=(clock+dt*rate)%times(id).end;dirty=true}
   if(Math.abs(angle-target)>.0005){
     angle+=(target-angle)*(1-Math.exp(-dt*11));dirty=true;
   }
   if(dirty)update();
 }
 requestAnimationFrame(animate);
}
canvas.addEventListener('pointerdown',e=>{
 if(e.button!==0)return;canvas.setPointerCapture(e.pointerId);
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,angle,pitch};target=angle;
});
canvas.addEventListener('pointermove',e=>{
 if(drag?.id!==e.pointerId)return;
 const x=e.clientX-drag.x,y=e.clientY-drag.y;
 target=angle=drag.angle+(flipped?-1:1)*x*.009;
 pitch=Math.min(.57,Math.max(-.25,drag.pitch+y*.004));
 if(Math.abs(x)+Math.abs(y)>4)$$('.angle button').forEach(b=>b.setAttribute('aria-pressed','false'));
 dirty=true;
});
for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,e=>{if(drag?.id===e.pointerId)drag=null});
canvas.addEventListener('dblclick',()=>orient(0));
document.addEventListener('visibilitychange',()=>{lastFrame=performance.now()});
$$('.angle button').forEach((b,i)=>b.onclick=()=>orient(i));
$$('#pages button').forEach((b,k)=>b.onclick=()=>{if(k!==page)select(schools[k][0])});
$('#flip').onclick=toggleMirror;$('#trails').onclick=toggleTrails;
$('#speed').onclick=()=>{rate=rate===1?.5:rate===.5?.25:1;$('#speed').textContent=rate+'×'};
play.onclick=()=>setPlaying(!run);
$('#again').onclick=()=>{clock=0;setPlaying(true);update()};
if(!document.fullscreenEnabled)$('#full').style.display='none';else $('#full').onclick=fullscreen;
marker.addEventListener('input',()=>{setPlaying(false);clock=Number(marker.value)/1000;update()});
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey)return;
 if(e.target===$('#relative')&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','Enter','Home','End'].includes(e.key))return;
 if(e.target===marker&&e.key.startsWith('Arrow'))return;
 const key=e.key.toLowerCase();
 if(key===' '){e.preventDefault();setPlaying(!run)}
 if(key==='f')fullscreen();if(key==='r')$('#again').click();
 if(key==='j')select(schools[page^1][0]);
 if(key==='m')toggleMirror();
 if(/^[1-9]$/.test(key))select(schools[page][Number(key)-1]);
 if(key==='arrowright'||key==='arrowleft'){
   e.preventDefault();select(ids[(ids.indexOf(id)+(key==='arrowright'?1:ids.length-1))%ids.length]);
 }
});
try{
 stage=createStage(canvas);
 new ResizeObserver(()=>{stage.resize();dirty=true}).observe(canvas);
 $('#wait').hidden=true;
}catch(error){
 console.error(error);$('#wait').textContent='请用支持 WebGL 2 的 Chrome 或 Edge 打开';
}
select(location.hash.slice(1));requestAnimationFrame(animate);
if(typeof window.__DOJO_TEST__==='function')window.__DOJO_TEST__({stage,select,showStep,orient,times,sequence,ids,BodyMotion,
 tick:t=>{setPlaying(false);clock=t;update()},state:()=>({id,clock,page,angle,run,flipped,trails,rate})});
