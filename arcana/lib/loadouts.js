import {spells,byId,defaultBar,curseBar} from './grimoire.js';
import {mainBody,advancedBody} from './body-index.js';
import {readSetting,saveSetting} from './utils.js';

export const modes=['hand','wand','body'];
export const modeTitle={hand:'手势魔法',wand:'法杖魔法',body:'体感奥义'};
export const schoolMode=s=>s.school==='body'?'body':s.school==='wand'?'wand':'hand';
// The original six storage IDs remain stable, including custom order on disk.
export const pages={hand:[0,1,6,7,8,9],wand:[2,3,10,11,12,13],body:[4,5,14,15,16,17]};
const wand=spells.filter(s=>s.school==='wand').map(s=>s.id);
const loadouts=[
  ['常用',defaultBar,'bar'],['咒术',curseBar,'curseBar'],
  ['魔杖',wand.slice(0,9),'wandBar'],['进阶',wand.slice(9).concat(wand.slice(0,6)),'wandMore'],
  ['奥义',mainBody,'bodyBar'],['进阶',advancedBody,'bodyMore'],
  ['忍术','fireball dragon wall shuriken echo rift kirin lotus jian'],
  ['星咏','repel time heal gate phoenix cyclone stars thunderCage equinox'],
  ['破城','nova meteor purple red blackFlash shuriken dragon caldera jian'],
  ['守城','wall echo frost time gravity repel heal storm void'],
  ['决斗','disarm stun stone shield lift ember volley verdant guardian'],
  ['元素','ember tide light volley lift fetch stone guardian shield'],
  ['守护','guardian shield light disarm stone stun tide lift fetch'],
  ['突袭','verdant volley ember fetch lift stun disarm stone tide'],
  ['变身','super1 super2 super3 super4 superBlue kaioken instinct blink kame'],
  ['气功','kame galick finalFlash spiritBomb beamCannon kiDisc hakai blink instinct'],
  ['近战','blink shura worldStop excalibur kiDisc super4 instinct kaioken kame'],
  ['终式','excalibur spiritBomb hakai shura worldStop finalFlash galick beamCannon superBlue']
];
export const barDefaults=loadouts.map(([,ids])=>typeof ids==='string'?ids.split(' '):ids);
export const pageNames=loadouts.map(([name])=>name);
export const deckKeys=loadouts.map(([,_,key],i)=>key||'deck-'+i);
export const pageMode=i=>modes.find(m=>pages[m].includes(i));
export const pageNumber=i=>pages[pageMode(i)].indexOf(i)+1;
export const pageLabel=(g,i)=>pageNumber(i)+' · '+g.names[i];
export const cleanName=value=>typeof value==='string'?Array.from(value.replace(/[\u0000-\u001f\u007f<>]/g,'').trim()).slice(0,8).join(''):'';
export function loadBars(read=readSetting){
  const stored=read('loadouts',{})||{};
  const decks=barDefaults.map((ids,i)=>{
    const saved=Array.isArray(stored.pages?.[i])?stored.pages[i]:read(deckKeys[i],ids);
    if(!Array.isArray(saved)||saved.length!==9||new Set(saved).size!==9||
      !saved.every(x=>typeof x==='string'&&Object.hasOwn(byId,x)))return ids.slice();
    // A mixed old page keeps its valid bindings in place.
    const extras=ids.filter(id=>!saved.includes(id));
    return saved.map(id=>schoolMode(byId[id])===pageMode(i)?id:extras.shift());
  });
  const names=pageNames.map((n,i)=>cleanName(stored.names?.[i])||n);
  const lastDeck={};
  for(const m of modes)lastDeck[m]=pages[m].includes(stored.active?.[m])?stored.active[m]:pages[m][0];
  const savedSlots=decks.map((bar,i)=>bar.includes(stored.slots?.[i])?stored.slots[i]:bar[0]);
  return {decks,names,lastDeck,savedSlots};
}
export function rememberBars(g){
  // The complete snapshot is a single storage write. A full quota cannot
  // leave half an imported set mixed in with the previous configuration.
  return saveSetting('loadouts',{names:g.names,active:g.lastDeck,slots:g.savedSlots,pages:g.decks});
}
export function placeSpell(bar,i,id){
  if(!Number.isInteger(i)||i<0||i>=bar.length||!Object.hasOwn(byId,id)||schoolMode(byId[id])!==schoolMode(byId[bar[0]]))return false;
  const j=bar.indexOf(id);
  if(j===i)return false;
  if(j!==-1)bar[j]=bar[i];
  bar[i]=id;
  return true;
}
export function findPage(g,id){
  const m=schoolMode(byId[id]),page=g.lastDeck[m];
  return [page,page^1,...pages[m]].find(i=>g.decks[i].includes(id))??page;
}
export function offsetPage(page,step){
  const group=pages[pageMode(page)];
  return group[(group.indexOf(page)+step+group.length)%group.length];
}

export function exportBars(g){
  const groups={};
  for(const m of modes)groups[m]={
    active:pageNumber(g.lastDeck[m]),
    pages:pages[m].map(i=>({name:g.names[i],selected:g.savedSlots[i],spells:g.decks[i].slice()}))
  };
  return JSON.stringify({format:'arcana.loadouts',version:1,groups},null,2);
}
export function parseBars(text){
  if(typeof text!=='string'||text.length>65536)throw Error('请选择由本游戏导出的快捷栏文件。');
  let data;
  try{data=JSON.parse(text.replace(/^\uFEFF/,''))}catch{throw Error('无法读取这份文件，请选择快捷栏 JSON 备份。')}
  if(data?.format!=='arcana.loadouts'||data?.version!==1)throw Error('这份文件不是当前版本的快捷栏备份。');
  const decks=[],names=[],lastDeck={},savedSlots=[];
  for(const m of modes){
    const section=data.groups?.[m],p=section?.pages;
    if(!Array.isArray(p)||p.length!==pages[m].length||!Number.isInteger(section.active)||section.active<1||section.active>p.length){
      throw Error(modeTitle[m]+'的页数或当前页无效，请选择完整备份。');
    }
    lastDeck[m]=pages[m][section.active-1];
    for(const [j,row] of p.entries()){
      const id=pages[m][j],bar=row?.spells,name=cleanName(row?.name);
      if(!name||row.name!==name||!Array.isArray(bar)||bar.length!==9||new Set(bar).size!==9||!bar.includes(row.selected)||
          bar.some(x=>typeof x!=='string'||!Object.hasOwn(byId,x)||schoolMode(byId[x])!==m)){
        throw Error(modeTitle[m]+'第 '+(j+1)+' 页有误，原有配置未改动。');
      }
      names[id]=name;decks[id]=bar.slice();savedSlots[id]=row.selected;
    }
  }
  return {decks,names,lastDeck,savedSlots};
}
