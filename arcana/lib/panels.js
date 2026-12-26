import {spells,schools,signs,byId,iconStyle,aliases,practiceHint,defaultBar,formatSigns,sealRecovery} from './grimoire.js';
import {readings} from './incantations.js';
import {storyboard} from './postures.js';
import {advancedBody,formIds} from './body-index.js';
import {icon,handIcon} from './insignia.js';
import {Shelf,pageTabs} from './shelf.js';
import {placeSpell,schoolMode,pageNumber,offsetPage} from './loadouts.js';
import {drawChart,chartCoord} from './chart.js';
import {locations as plains} from './world-math.js';
import {riftLocations,riftName} from './rift.js';
import {chains,chainById} from './resonance.js';
import {readSetting,saveSetting,clamp} from './utils.js';
const el=id=>document.getElementById(id),kind={seal:'hand',chant:'mic',wand:'wand',secret:'magic',curse:'curse',body:'swords'};
const hours={day:'晴昼',sunset:'落日',night:'星夜'};
const caption={
  court:'城门前的练习木偶会自动复原。横划一道刃光，试试斩断高塔。',
  falls:'穿过飞桥，跟着水声找到山崖下的巨瀑。',
  mill:'沿着麦田和木屋之间的小路，走进风车小镇。',
  grove:'河岸的幽谷长满紫色晶簇。入夜后去看看它们的微光。',
  shrine:'沿山道穿过层层鸟居，在樱花树下寻找守卫。',
  gate:'到达后按 E 或念「解开封印」，唤醒曜蚀天枭。',
  ridge:'登上草坡，在风中眺望河谷与天空浮岛。',
};
const art=s=>`<i class="art" style="${iconStyle(s)}"></i>`;
const btn=(act,title,mark='',cls='',data='')=>`<button data-act="${act}" class="btn ${cls}" ${data}>${mark?icon(mark):''}<span>${title}</span></button>`;
const row=(title,html,desc='')=>`<div class="optionRow"><div><strong>${title}</strong>${desc?'<small>'+desc+'</small>':''}</div>${html}</div>`;
function choice(key,values,current){
  const entries=Array.isArray(values)?values:Object.entries(values);
  return '<div class="choice">'+entries.map(([value,title])=>`<button data-act="choice" data-key="${key}" data-value="${value}" class="${current===value?'chosen':''}">${hours[value]?icon(value):''}${title}</button>`).join('')+'</div>';
}
function toggle(key,value){return `<button data-act="toggle" class="switch" data-key="${key}" role="switch" aria-checked="${!!value}"><i></i></button>`}
function slider(key,value,label,min=0,max=100){
  const v=Math.round(value*100);
  return `<div class="slider"><input type="range" min="${min}" max="${max}" value="${v}" data-key="${key}" aria-label="${label}"><output>${v}%</output></div>`;
}
function original(s){
  const r=readings[s.id];
  if(!r)return '';
  return '<div class="originalCall"><span>原语</span><b>'+r[0]+'</b>'+(r.length>1?'<small>'+r.slice(1).join('　/　')+'</small>':'')+'</div>';
}
function recipe(s,mandarinOnly){
  const reading=mandarinOnly?'':original(s);
  if(s.school==='body'){
    const extra=s.id==='galick'||s.id==='kame'?'体侧捧球半秒后前推。按 V 开麦，喊「龟派气功」或「伽力克炮」选招。':
      formIds.includes(s.id)?'按 V 开麦，起手时念出形态可直接变身。不指定形态时可逐级变身。':
      advancedBody.includes(s.id)?'先选招或喊招名，再完成动作。':
      s.id==='excalibur'?'必须在头顶合握蓄满，再用双手向前挥下。':'可以直接做动作。按 K 锁住这招，避免误放。';
    return storyboard(s)+reading+'<p class="tip">'+extra+' 按 C 开启摄像头，坐姿也可以。</p>';
  }
  if(s.sequence){
    const voice=s.id==='purple'?'虚式紫':s.id==='blue'?'顺转苍':s.id==='red'?'反转赫':s.name.replace('·','');
    const desc=s.id==='purple'?'「茈」读作 zǐ 或 cǐ 均可。合流就绪后，十秒内施放可强化。':
      s.domain&&s.id!=='domain'?'可直接念领域名，或先念「领域展开」再接招名。':
      s.id==='domain'?'听到展开声后，接「无量空处」「伏魔御厨子」或「盖棺铁围山」。':
      '可直接念咒。招式在当前栏时，做完两道手印即可施放。';
    const tempo=sealRecovery(s)<s.cooldown?'自由探索时，用手势施放只需 '+sealRecovery(s).toFixed(2)+' 秒收势。':'单击可练习。';
    return `<div class="recipe ritualRecipe"><div>${s.sequence.map(k=>`<span>${handIcon(k)}<b>${signs[k]}</b></span>`).join(icon('forward'))}</div>
      <div><small>或念</small>${icon('mic')}<span>「${voice}」</span></div></div><p class="tip">${desc} ${tempo}</p>`+reading;
  }
  if(s.mudra)return `<div class="recipe secretRecipe"><div><span>${handIcon(s.mudra)}<b>${signs[s.mudra]}</b></span>${icon('plus')}<span>${icon('mic')}<b>「${s.name}」</b></span></div></div><p class="tip">先竖一根食指瞄准，或直接面向目标。双手入镜，保持上图手势，等「秘印就绪」亮起后念咒。</p>`;
  if(s.school==='seal'){
    return '<div class="recipe">'+s.seals.map((seq,i)=>`<div><small>${s.id==='cut'?'单手':i?'单手':'双手'}</small>${seq.map(x=>`<span>${handIcon(x)}<b>${signs[x]}</b></span>`).join(icon('forward'))}</div>`).join('')+'</div>'+
      reading+'<p class="tip">'+(s.id==='cut'?'拇指和食指捏住，向左或向右划过目标后松开。':'单手式全程用同一只手，看到打勾就换印。同栏招式可直接结印，按 K 锁定。'+(readings[s.id]?(mandarinOnly?'中文':'中日语')+'报招只选招，出招还要结印。':''))+'</p>';
  }
  const other=Object.entries(aliases).filter(([k,v])=>v===s.name).map(([k])=>k);
  return `<div class="recipe spoken"><div>${icon(kind[s.school])}<span>「${s.name}」</span></div>${s.id==='nova'?'<p>强化吟唱<br>沉睡的星火 → 听从我的召唤 → 爆裂魔法</p>':''}${other.length?'<small>也可以说「'+other.join('」「')+'」</small>':''}</div>
    ${reading}<p class="tip">${s.school==='wand'?'手握清晰可见的细直木棍，杖尖亮起后，保持举杖，用中文'+(mandarinOnly?'':'或英文')+'念咒。':s.id==='nova'?'可以直接念咒。强化时分段念，每句停一拍，等提示亮起再继续。':'念出中文口令'+(mandarinOnly?'':'或上面的原语')+'。可以先竖食指指向目标，默认瞄准准星。'}</p>`;
}
export class Panels{
  constructor(game){
    this.g=game;this.panel=el('panel');this.view='';this.body=el('content');
    this.shelf=new Shelf(this);
    this.entry=null;this.mapId='';this.assign=false;
    this.panel.addEventListener('input',ev=>{
      if(ev.target.type!=='range')return;
      const t=ev.target,key=t.dataset.key;this.g.settings[key]=Number(t.value)/100;
      t.nextElementSibling.textContent=t.value+'%';this.g.applySettings(key);
    });
    el('veil').addEventListener('pointerdown',e=>{if(e.target===el('veil'))this.close()});
  }
  frame(id,title,sub,mark){
    const change=this.view!==id;
    if(!this.view){
      this.g.clearInput();this.g.ritual.clear('session');this.g.voice.discard();this.g.sound.cue('open');
      // An unfocusable body leaves the hidden close button active until
      // the next paint. Restore keyboard focus explicitly so the first
      // jump after leaving a map or settings panel is never swallowed.
      const prev=document.activeElement;
      this.prev=prev!==document.body&&prev?.matches(':focus-visible')?prev:el('game');
    }
    this.view=id;this.panel.dataset.view=id;
    el('shelfLink').hidden=id!=='book';
    el('chainLink').hidden=!['book','chains'].includes(id);
    el('chainLink').dataset.act=id==='chains'?'backBook':'chains';
    el('chainLink').innerHTML=id==='chains'?icon('back')+'<span>法术书</span>':icon('magic')+'<span>连携谱</span>';
    el('panelTitle').textContent=title;el('panelSub').textContent=sub;
    el('panelIcon').innerHTML=icon(mark);
    el('veil').hidden=false;el('hud').inert=true;
    if(change){this.body.scrollTop=0;this.panel.querySelector('[data-act=close]').focus({preventScroll:true})}
    el('peek').hidden=true;
  }
  close(){
    if(!this.view)return;
    this.g.clearInput();this.g.ritual.clear('session');this.g.voice.discard();
    this.view='';el('veil').hidden=true;el('hud').inert=false;this.g.sound.cue('close');
    if(this.prev?.isConnected)this.prev.focus({preventScroll:true});
    if(document.activeElement===document.body||el('veil').contains(document.activeElement))
      el('game').focus({preventScroll:true});
  }
  shelfKey(i){this.shelf.key(i)}
  turnPage(step){
    if(this.view==='shelf')this.shelf.turn(step);
    else if(this.view==='book')this.book(this.entry,true,offsetPage(this.assignPage,step));
  }
  book(id=this.g.spell.id,assign=false,target){
    const g=this.g,s=byId[id],family=schools.find(t=>t.id===s.school);
    this.frame('book','法术书',g.mastered.size+' / '+spells.length+'　已亲手施放','book');
    this.entry=s.id;this.assign=assign;
    const page=this.assignPage=target??g.lastDeck[schoolMode(s)];
    const chosen=g.decks[page].includes(id)?page:g.deckFor(id);
    const slot=g.decks[chosen].indexOf(id);
    const stats=s.domain?s.domain+' 秒领域'+(s.damage?' · 每击 '+s.damage:''):s.id==='verdant'?'终结':!s.damage?'辅助':s.damage+' 伤害';
    const selectRow=assign?`<div class="slots"><small>选择页码，再点格子或按 1 – 9 放入</small>${pageTabs(g,page)}<div>${g.decks[page].map((x,i)=>`<button data-act="put" data-slot="${i}" title="替换${byId[x].name}">${art(byId[x])}<b>${i+1}</b></button>`).join('')}</div></div>`:'';
    const tabs=schools.map(c=>`<button data-act="school" data-id="${c.id}" class="${s.school===c.id?'chosen':''}">${icon(kind[c.id])}${c.name}<small>${spells.filter(x=>x.school===c.id).length}</small></button>`).join('');
    const cards=spells.filter(x=>x.school===s.school).map(x=>{
      const at=x===s?chosen:g.deckFor(x.id),j=g.decks[at].indexOf(x.id),extra=at!==g.lastDeck[schoolMode(x)];
      const slotLabel=j<0?'':'<kbd class="'+(extra?'extraPage':'')+'">'+(extra?pageNumber(at)+'·':'')+(j+1)+'</kbd>';
      if(x.mudra)return `<button data-act="inspect" data-id="${x.id}" class="spellCard secretCard ${s.id===x.id?'selected':''}" style="${iconStyle(x)}">${art(x)}<span><strong>${x.name}</strong><small>${signs[x.mudra]}　·　${x.effect}</small></span>${handIcon(x.mudra)}${slotLabel}${g.mastered.has(x.id)?'<span class="got">'+icon('check')+'</span>':''}</button>`;
      return `<button data-act="inspect" data-id="${x.id}" class="spellCard ${s.id===x.id?'selected':''}" style="${iconStyle(x)}">${art(x)}<strong>${x.name}</strong>${slotLabel}${g.mastered.has(x.id)?'<span class="got">'+icon('check')+'</span>':''}</button>`;
    }).join('');
    this.body.innerHTML=`<div class="bookGrid">
      <div class="collection"><nav class="tabs">${tabs}</nav><div class="library ${s.mudra?'secrets':s.sequence?'curses':s.school==='body'?'moves':''}">${cards}</div>
      <div class="hint">${icon(kind[s.school])}<span>${g.mandarinOnly&&s.school==='chant'?'按 V 开启麦克风，念中文咒语。吟唱不需要摄像头。':family.description}</span></div></div>
      <div class="detail" style="${iconStyle(s)}">
        <div class="spellArt">${art(s)}<div><small>${s.category}　·　${s.effect}</small><h3>${s.name}</h3>
        <div class="stats">${stats} <em></em> ${s.cooldown.toFixed(1)} 秒冷却</div></div></div>
        <p class="description">${s.about}</p>
        ${recipe(s,g.mandarinOnly)}
        <div class="bookFoot">${selectRow}
         <div>${btn('assign',assign?'取消':(slot>=0?pageNumber(chosen)+' 页 '+(slot+1)+' 格 · 调整':'放入快捷栏'),'','quiet')}
         ${!g.arena.combat?btn('demo','演示','play','quiet'):''}
         ${btn('equip','选用','check','gold')}</div>
        </div>
      </div></div>`;
  }
  chains(){
    const g=this.g;
    this.frame('chains','连携谱',g.recipes.size+' / '+chains.length+'　已掌握','magic');
    this.body.innerHTML='<div class="combinations">'+chains.map(c=>{
      const [s,t]=c.pair.map(id=>byId[id]);
      const link=x=>'<button class="chainItem" data-act="inspect" data-id="'+x.id+'">'+art(x)+'<small>'+x.name+'</small></button>';
      const marker=g.recipes.has(c.id)?'<i class="learned">'+icon('check')+' 已掌握</i>':'<small>'+c.school+'</small>';
      return '<article style="--tone:'+c.light+'"><div class="chainPair">'+link(s)+icon('forward')+link(t)+'</div>'+
      '<div class="chainDesc"><div><h3>'+c.name+'</h3>'+marker+'</div><p>'+c.about+'</p></div>'+
      (g.arena.combat?'':btn('pair','演示','play','quiet','data-id="'+c.id+'"'))+'</article>';
    }).join('')+'</div>';
  }
  map(id,realm=this.g.world.id){
    const g=this.g,rift=realm==='rift',current=g.world.id===realm;
    const list=rift?riftLocations:plains,name=rift?riftName:'风行原野';
    const found=current?g.arena.found:new Set(readSetting(rift?'riftTreasures':'treasures',[]));
    const loc=list.find(x=>x.id===id)||(current?g.nav.area:list[0]);
    id=loc.id;this.mapId=id;this.mapRealm=realm;
    this.frame('map',name,'已找到 '+found.size+' / 7 个宝箱','map');
    const spots=list.map((l,i)=>`<button class="mapPin ${id===l.id?'selected':''}" style="left:${chartCoord(l.x,rift)}%;top:${chartCoord(l.z,rift)}%" data-act="loc" data-id="${l.id}" aria-label="${l.name}" title="${l.name}">${i+1}</button>`).join('');
    const entries=list.map((l,i)=>`<button data-act="loc" data-id="${l.id}" class="loc ${id===l.id?'selected':''}"><i>${i+1}</i><span>${l.name}</span>${current&&g.nav.area.id===l.id?'<small>所在区域</small>':''}${found.has(i)?icon('check'):icon('chest')}</button>`).join('');
    const tabs=[['plains','风行原野','compass'],['rift',riftName,'magic']].map(([key,label,mark])=>
      '<button data-act="realm" data-realm="'+key+'" aria-pressed="'+(realm===key)+'">'+icon(mark)+label+(key===g.world.id?'<small>当前</small>':'')+'</button>').join('');
    this.body.innerHTML=`<div class="mapGrid">
    <div class="chart"><nav class="realms" aria-label="选择世界">${tabs}</nav>
      <div class="atlas"><canvas id="chartPaint"></canvas>${spots}</div>
      <div class="legend">${current?icon('location')+' 当前位置　 '+icon('chest')+' 未开启宝箱　 '+icon('check')+' 已收集':rift?'双层高架　·　可破坏街区　·　7 处传送点':'风车小镇　·　城堡试炼　·　7 处传送点'}</div>
    </div>
    <div class="mapRight">${choice('day',hours,g.settings.day)}
      <div class="places">${entries}</div>
      <p class="tip">${loc.note||caption[id]}</p>${g.arena.combat?'<p>试炼中暂时不能传送</p>':btn('travel','传送至'+loc.name,'magic','gold')}</div></div>`;
    drawChart(el('chartPaint'),g.nav,g.arena,rift,current);
  }
  options(){
    const g=this.g,s=g.settings;
    this.frame('options','设置','识别、画面与声音','gear');
    this.body.innerHTML=`<div class="settings">
      ${g.mandarinOnly?row('咒语语言','中文','当前便携版内置中文离线语音'):
        row('咒语语言',choice('language',{auto:'自动',zh:'中文',ja:'日语',en:'英语'},s.language),'自动可混用中文与原语。选择日语后，法杖页仍听中英咒语')}
      ${row('体感喊招',choice('bodyVoice',{assist:'喊招优先',strict:'必须喊招',motion:'仅动作'},s.bodyVoice),'按 V 开麦。动作相同可喊招名选定招式，不喊也能出招。按 K 锁定时只认当前招式。')}
      ${row('蓄力时长',choice('tempo',{'0.85':'较短','1':'标准','1.2':'较长'},s.tempo),'只改变体感蓄力时间。圣剑至少需要两秒')}
      ${row('游戏视角',choice('perspective',{first:'第一人称',third:'第三人称'},s.perspective),'按 O 切换，按 I 环绕观察。按住中键拖动可自由查看角色')}
      ${s.perspective==='third'?row('镜头位置',choice('shoulder',{left:'左肩',right:'右肩'},s.shoulder))+row('跟随距离',choice('chaseDistance',{'3.8':'近景','4.85':'标准','6.25':'远景'},s.chaseDistance),'靠墙时镜头会自动收近，离开障碍后恢复'):''}
      ${row('奥义镜头',choice('cinema',{demo:'仅演示',always:'实战也用',off:'不切镜'},s.cinema),'临时切到侧面看蓄力、挥剑和贯穿。时停与瞬移保持游戏视角')}
      ${row('总音量',slider('volume',s.volume,'总音量'))}
      ${row('音乐',slider('music',s.music,'音乐音量'),'开启麦克风时会自动压低背景声')}
      ${row('音效力度',choice('punch',{cinema:'震撼',flat:'均衡',quiet:'轻柔'},s.punch))}
      ${row('静音',toggle('muted',s.muted))}
      ${row('画面品质',choice('quality',{low:'流畅',medium:'均衡',high:'精细'},s.quality))}
      ${row('帧率上限',choice('frameCap',[['auto','自动'],['30','30 帧'],['45','45 帧'],['60','60 帧']],s.frameCap),'自动模式下，移动设备上限为 30 帧，电脑不限帧。')}
      ${row('性能监控',toggle('perfHud',s.perfHud))}
      ${row('时辰',choice('day',hours,s.day))}
      ${row('熔城建筑复原',choice('rebuild',{auto:'自动',manual:'手动'},s.rebuild),'自动模式会在 24 至 39 秒后重建。手动模式保留废墟，按 R 或切换地图复原。')}
      ${row('减弱闪光和震动',toggle('calm',s.calm),'降低强光与画面扭曲，关闭镜头震动')}
      ${row('隔空换招',toggle('palmPaging',s.palmPaging),'手势模式单手张掌快划。左划选下一招，右划选上一招，上划到下一页，下划到上一页。收手后可继续同向划，停稳到小窗亮起再反划。按 K 锁定时暂停。')}
      ${row('魔杖辅助瞄准',toggle('aimAssist',s.aimAssist),'杖尖未对准目标时，优先锁定视野内的木偶')}
      ${row('视角灵敏度',slider('sensitivity',s.sensitivity,'视角灵敏度',25,200))}
      ${row('录制游戏　F9',btn('record',g.reel.active?'停止并保存':'开始录制',g.reel.active?'check':'play'),'仅录制游戏画面和音效，不录入摄像头与麦克风')}
      <div class="optionsFoot">${btn('help','操作指南','help')}${btn('full',document.fullscreenElement?'退出全屏':'全屏','full')}${btn('reset',g.arena.combat?'退出试炼':'重置场景','reset')}</div></div>`;
  }
  help(){
    this.frame('help','施法入门','从这四招开始','help');
    const g=this.g;
    this.body.innerHTML=`<div class="lesson">
      <div class="guides">
        <article>${art(byId.spiral)}<h3>螺旋丸</h3>
        <p>手心朝镜头，单手握拳，停半秒后张掌。也可以双手一起做。</p>${btn('trySeal','练习结印','hand')}</article>
        <article>${art(byId.nova)}<h3>爆裂魔法</h3>
        <p>按 V 说「爆裂魔法」、Explosion 或「エクスプロージョン」。</p>${btn('tryVoice','练习咏唱','mic')}</article>
        <article>${art(byId.disarm)}<h3>除你武器</h3>
        <p>切到法杖魔法，开启摄像头与语音。握住细直木棍，露出约两掌长，轻晃至杖尖亮起，念「除你武器」。</p>${btn('wandHelp','练习法杖','wand')}</article>
          <article>${art(byId.excalibur)}<h3>誓约胜利之剑</h3>
          <p>双手合握高举，蓄满 2.2 秒后向前挥下。可喊 Excalibur，按 O 切到第三人称。</p>${btn('tryBody','练习体感','swords')}</article>
      </div>
      <div class="keyGrid">${[['W A S D','移动'],['Shift','疾跑'],['空格','跳跃'],['超赛 · 双击空格','起飞 / 降落'],['飞行 · 空格 / Shift','上升 / 下降'],['左键拖动','转动视角'],['O / I','切换视角 / 环绕观察'],['按住中键拖动','自由查看角色'],['单击 / 右键划','结印 / 裂空斩'],['1 – 9','快捷栏'],['单掌 ← / →','下一招 / 上一招'],['单掌 ↑ / ↓','下一页 / 上一页'],['B / M','法术书 / 地图'],['C / V','摄像头 / 语音'],['J','成对切换快捷栏'],['U','整理与切换快捷栏'],['[  /  ]','上一页 / 下一页'],['Z / X / N','手势 / 法杖 / 体感'],['K','锁定当前招式'],['Y','跟读校准'],['E','开启宝箱'],['R','复原场景'],['H / T','入门 / 试炼'],['F / G','全屏 / 隐藏界面']].map(([k,d])=>`<div><kbd>${k}</kbd><span>${d}</span></div>`).join('')}</div>
      <p class="tip">摄像头和麦克风默认关闭，画面和声音仅在本机识别。按 N 练体感，头肩和施法的手入镜。按 U 选页。同栏可直接结印，看打勾换印，「可起手」时接下一招，「已接招」后等它自动发出。单击练结印，按 L 看演示。触屏用左侧摇杆移动，滑动转向。</p>
      <footer>${btn('showcase','连续演示','play','',g.arena.combat?'disabled':'')}${btn('book','查看全部法术','book','gold')}</footer></div>`;
  }
  wandHelp(){
    this.frame('wandHelp','魔杖练习','先握杖，再开口','wand');
    const g=this.g;
    this.body.innerHTML=`<div class="wandLesson">
    <div class="wandArt">${art(byId.disarm)}${icon('wand')}${art(byId.verdant)}</div>
    <ol><li>拿一根细直的木棍，让它斜向上伸出约两掌长，整只手和杖尖都要留在镜头内。</li>
    <li>选和棍身有反差的背景，避开窗框。轻轻左右摇动，看到预览里的金线跟住杖身，杖尖就锁定了。</li>
    <li>举着木棍念「除你武器」或 Expelliarmus。如果一直没有锁定，点预览下方的「校准木棍」，举稳约四秒。</li></ol>
    <p class="tip">程序根据轮廓和握姿追踪细杆，不能判断材质。可以用边缘清楚的笔代替。</p>
    <footer>${btn('wandSetup',g.vision.active&&g.voice.active?'开始练习':'开启摄像头与语音','wand','gold')}</footer></div>`;
  }
  trial(){
    const g=this.g,a=g.arena;
    if(a.boss)return this.boss();
    this.frame('trial',a.combat?'守卫试炼进行中':'守卫试炼','三波攻势　·　两分钟','swords');
    this.body.innerHTML=`<div class="trialCard">
    <div class="swordSeal">${icon('swords')}</div><h3>${a.combat?'第 '+a.wave+' 波　·　'+a.score+' 分':'守住晴风城门'}</h3>
    <p>${g.world.rift?'开始后将前往风行原野。':''}在两分钟内击破三波进攻的机关。用土流壁拦下飞弹，或侧移躲避。试炼中可以切换全部法术，演示和传送暂停。</p>
    <div class="best">${icon('trophy')} 个人最佳　<strong>${g.record}</strong></div>
    <footer>${a.combat?btn('abandon','退出试炼','back')+btn('close','继续','play','gold'):btn('boss','挑战天枭','owl')+btn('startTrial','开始试炼','swords','gold')}</footer></div>`;
  }
  boss(){
    const g=this.g,a=g.arena,active=!!a.boss;
    if(a.combat&&!active)return;
    this.frame('boss',active?'星环决战进行中':'星环决战','星环遗迹　·　两分钟','owl');
    this.body.innerHTML=`<div class="trialCard owlCard">
      <div class="swordSeal">${icon('owl')}</div><h3>曜蚀天枭</h3>
      <p>击破金色护甲，趁星核暴露时集中攻击。生命降到一半，天枭会重铸护甲，进入日蚀阶段。</p>
      <div class="tactics"><div>${icon('target')}<span><b>飞羽与落星</b> 　侧移躲避，或用神罗天征反弹飞羽。</span></div>
      <div>${icon('up')}<span><b>掠地环刃</b> 　光圈靠近时跳起，或用土流壁阻挡。</span></div>
      <div>${icon('wand')}<span><b>日蚀蓄能</b> 　连续命中星核，或用除你武器打断。</span></div></div>
      <p class="tip">原野已收集 ${g.realms.plains.arena.found.size} / 7 枚星印　·　对护甲的伤害提高 ${+(g.realms.plains.arena.found.size*3.5).toFixed(1)}%</p>
      <div class="best">${icon('trophy')} 天枭最高分 <strong>${g.owlRecord||'—'}</strong>${g.owlCleared?'已击破':''}</div>
      <footer>${active?btn('abandon','退出决战','back')+btn('close','继续','play','gold'):btn('trial','守卫试炼','swords')+btn('startBoss','前往决战','owl','gold')}</footer></div>`;
  }
  result(result){
    const g=this.g;
    if(result.boss){
      const r=result;
      this.frame('result','星环战报','星环遗迹','owl');
      this.body.innerHTML=`<div class="trialCard owlCard">
        <div class="swordSeal">${icon(r.victory?'trophy':'owl')}</div>
        <h3>${r.victory?'曜蚀天枭已击破':'星环再度封闭'}</h3>
        <p>用时 ${Math.floor(r.time)} 秒　·　得分 ${r.score}<br>破甲 ${r.breaks} 次　·　成功反弹 ${r.reflects} 次</p>
        <div class="best">${icon('trophy')} 天枭最高分　<strong>${g.owlRecord}</strong></div>
        <footer>${btn('close','返回遗迹','back')}${btn('startBoss','再来一局','reset','gold')}</footer></div>`;
      return;
    }
    this.frame('result','试炼战报','晴风城堡','trophy');
    this.body.innerHTML=`<div class="trialCard">
    <div class="swordSeal">${icon(result.victory?'trophy':'swords')}</div>
    <h3>${result.victory?'守卫击破':'再接再厉'}</h3><p>抵达第 ${result.wave} 波　 ·　用时 ${Math.floor(result.time)} 秒　 ·　得分 ${result.score}</p>
    <div class="best">${icon('trophy')} 个人最佳　<strong>${g.record}</strong></div>
    <footer>${btn('close','返回原野','back')}${btn('startTrial','再来一局','reset','gold')}</footer></div>`;
  }
  handle(act,d){
    const g=this.g;
    if(this.shelf.handle(act,d))return true;
    if(act==='close')this.close();
    else if(act==='book'||act==='guide')this.book();
    else if(act==='backBook')this.book(this.entry||g.spell.id);
    else if(act==='chains')this.chains();
    else if(act==='pair'){this.close();g.demoPair(d.id)}
    else if(act==='help'||act==='options'||act==='map'||act==='trial'||act==='wandHelp')this[act]();
    else if(act==='inspect')this.book(d.id);
    else if(act==='school')this.book(spells.find(x=>x.school===d.id).id);
    else if(act==='equip'){
      const page=g.decks[this.assignPage]?.includes(this.entry)?this.assignPage:g.deckFor(this.entry);this.close();
      if(g.deck!==page&&g.decks[page].includes(this.entry))g.changeMode(schoolMode(byId[this.entry]),this.entry,page);
      g.select(this.entry);
    }
    else if(act==='pageTab'){
      if(this.view==='shelf')this.shelf.edit(Number(d.page),this.shelf.slot);
      else this.book(this.entry,true,Number(d.page));
    }
    else if(act==='assign')this.book(this.entry,!this.assign,this.assignPage);
    else if(act==='put'){
      const i=Number(d.slot);if(i<0||i>=9)return;
      const page=this.assignPage;
      if(placeSpell(g.decks[page],i,this.entry))g.storeDeck(page,i);
      this.book(this.entry,false,page);
    }else if(act==='demo'||act==='showcase'){
      this.close();g.demoSpell(act==='demo'?this.entry:'spiral',act==='showcase');
    }else if(act==='loc')this.map(d.id,this.mapRealm);
    else if(act==='otherMap')this.map(null,g.world.rift?'plains':'rift');
    else if(act==='realm')this.map(null,d.realm);
    else if(act==='travel'){
      this.close();
      if(this.mapRealm===g.world.id)g.travel(this.mapId);else g.visit(this.mapRealm,this.mapId);
    }
    else if(act==='toggle'||act==='choice'){
      g.settings[d.key]=act==='toggle'?!g.settings[d.key]:d.value;g.applySettings(d.key);
      if(this.view==='options')this.options();else if(this.view==='map')this.map(this.mapId,this.mapRealm);
    }else if(act==='startTrial'){this.close();g.startTrial()}
    else if(act==='boss')this.boss()
    else if(act==='startBoss'){this.close();g.startBoss()}
    else if(act==='abandon'){this.close();g.reset()}
    else if(act==='trySeal'||act==='tryVoice'||act==='tryBody'){
      this.close();g.select(({trySeal:'spiral',tryVoice:'nova',tryBody:'excalibur'})[act]);
      const dev=act==='tryVoice'?g.voice:g.vision;
      if(!dev.active&&!dev.opening)dev.start();
    }
    else if(act==='wandSetup'){
      this.close();g.select('disarm');
      if(!g.vision.active)g.vision.start();
      if(!g.voice.active)g.voice.start();
    }else return false;
    return true;
  }
}
