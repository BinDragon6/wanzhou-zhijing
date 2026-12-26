// Hand paths in shoulder widths around the midpoint of the shoulders.
// +x is the actor's sword hand. +y is down. -z is forward.
import {bodyCharge,formIds,mainBody,advancedBody} from '../lib/body-index.js';
export const schools=[mainBody,advancedBody],ids=schools.flat();
const rest=[[-.76,.91,-.22],[.76,.91,-.22]];
const still=(p,d=1)=>[[-d*p[0],p[1],p[2]],p];
const raised=still([.135,-1.19,-.27]),open=still([1.16,-1.05,-.18]);
const down=still([.13,.36,-.96]),fists=still([.98,.68,-.32]);
const side=[[-.95,.52,-.57],[-.525,.43,-.46]];
const push=still([.17,.045,-1.14]);
const draw=[[-.87,.57,-.32],[-.54,.48,-.41]];
const flash=still([1.60,-.04,-.13]);
const one=p=>[rest[0],p],forehead=one([.285,-.51,-.37]);
const aim=one([.33,.014,-1.16]);
const profiles={
  kame:[side,push,.5,.24],galick:[side,push,.72,.25],
  shura:[draw,[draw[0],[1.16,-.74,-.5]],.45,.225],
  excalibur:[raised,down,2.44,.28],worldStop:[open,open,1.79,.15],
  spiritBomb:[open,down,2.26,.29],finalFlash:[flash,push,1.05,.31],
  kiDisc:[one([.8,-1.2,-.15]),aim,.87,.27],
  beamCannon:[forehead,aim,.93,.27],hakai:[aim,aim,1.31,.16],
  blink:[forehead,rest,.7,.19],
};
for(const id of formIds)profiles[id]=[raised,fists,.465,.24];
export const instructions={
 kame:['掌心相对，在身体同一侧捧住一颗球。','收至腰侧，稳住双腕约 0.3 秒。','两手同时向前推，最后停在胸前。','在游戏里按 V 喊「龟派气功」。两手一起推，留一手在腰边容易变成拔刀。'],
 shura:['双手在腰的一侧合拢。','非惯用手扶住想象中的刀鞘。','另一手向对侧斜上方快速拔出。','空手练即可。拉开两腕的距离，别把两手一起推出。'],
 worldStop:['双臂向两侧打开，手腕比肩宽。','高举双手，手腕分开，保持身体正对镜头。','举满 1.7 秒时发动，再把手放低。','双手保持分开。合握高举会进入圣剑的起手。'],
 excalibur:['双手像握剑柄一样靠拢。','双腕举过头顶，标准蓄力 2.2 秒。','蓄满后，双手一起向前下方挥出。','抬到一半或只举不挥都不会释放。头顶要留够空间。'],
 spiritBomb:['双臂向外张开，掌心向上。','掌心朝上，高举约 2 秒。','双掌一起翻下，迅速压到脸前。','和时停共用起手。先选元气弹或喊出招名，蓄满再快压，慢慢放下可以取消。'],
 finalFlash:['向左右展开双臂，手腕接近肩高。','双腕保持在画面内，稳住 0.8 秒。','双手向胸前合拢，指向目标。','如果摄像头放不下平展的双腕，请向后退半步。'],
 galick:['在腰的同一侧托住想象中的能量球。','双掌相对，稳住约半秒。','蹬地转肩，双掌一起向前推。','在游戏里喊「伽力克炮」或「伽克力炮」。不喊时先选进阶页第 3 招。'],
 kiDisc:['只举一只手，另一只手自然放低。','手腕高于头顶，保持 0.7 秒。','向前甩出，手腕迅速落到肩下。','另一只手可以放在画面外。想连发，看到「可起手」再举手。'],
 beamCannon:['一手靠近额角，另一手放下。','手腕停在额角旁约 0.7 秒。','伸出食指向前指，稍停一下。','向前指时手腕也往前送。想连发，张开手回到额角，再重新蓄力。'],
 hakai:['抬起一只手，另一只放在身侧。','单掌前伸，手腕接近肩高。','朝前保持 1.2 秒，直到发动。','手肘别垂得太低。每次发动后把这只手放到胸口下方，再次前伸。'],
 blink:['只抬一手，指尖靠近额角。','手腕靠近面部，停约半秒。','这只手快速放低，回到身体一侧。','收势是放下手臂，向前直伸则更接近魔贯光杀炮。'],
};
for(const id of formIds)instructions[id]=['双拳上举，在头顶靠拢。','短暂停顿约 0.3 秒，保持双肘放松。','双拳同时向下、向两侧拉开。','在游戏里喊「'+({super1:'超级赛亚人一',super2:'超级赛亚人二',super3:'超级赛亚人三',super4:'超级赛亚人四',superBlue:'超蓝',instinct:'自在极意功',kaioken:'界王拳'})[id]+'」可直接指定。再次变身前放下双手。'];
const smooth=x=>(x=Math.max(0,Math.min(1,x)),x*x*(3-2*x));
const blend=(a,b,t)=>a.map((p,i)=>p.map((x,k)=>x+(b[i][k]-x)*t));
export function times(id){
 const [,,hold,cut]=profiles[id];
 const rise=formIds.includes(id)?.565:id==='excalibur'||id==='spiritBomb'?.89:.685;
 const holdAt=.38+rise,go=holdAt+hold,hit=go+cut,returnAt=hit+.58;
 return {holdAt,go,hit,returnAt,end:returnAt+.96,min:bodyCharge(id)/1000,cut};
}
export function sequence(id,t){
 const [prep,finish]=profiles[id],timing=times(id);
 const {holdAt,go,hit,returnAt,end,min}=timing;
 const lift=smooth((t-.38)/(holdAt-.38)),drive=smooth((t-go)/(hit-go)),back=smooth((t-returnAt)/.68);
 const progress=Math.min(1,Math.max(0,(t-holdAt)/min));
 const stage=t<holdAt?0:t<go?1:t<returnAt?2:3;
 let hands=blend(blend(rest,prep,lift),finish,drive);
 const high=formIds.includes(id)||id==='excalibur'||id==='spiritBomb'||id==='worldStop';
 if(high)for(let k=0;k<2;k++){
   const wave=Math.sin(Math.PI*lift);
   hands[k][2]-=.425*wave;
   if(formIds.includes(id))hands[k][0]+=(k?1:-1)*.12*Math.sin(Math.PI*drive);
   if(id==='excalibur'||id==='spiritBomb')hands[k][2]-=.36*Math.sin(Math.PI*drive);
 }
 if(id==='shura')hands[1][2]-=.59*Math.sin(Math.PI*drive);
 if(id==='kiDisc')hands[1][2]-=.42*Math.sin(Math.PI*drive);
 hands=blend(hands,rest,back);
 return {hands,progress,lift:lift*(1-back),drive,back,stage,time:t,end,hit,go,holdAt};
}
