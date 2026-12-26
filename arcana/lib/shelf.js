import {byId,spells,iconStyle} from './grimoire.js';
import {icon} from './insignia.js';
import {modes,modeTitle,pages,pageNames,pageMode,schoolMode,barDefaults,placeSpell,rememberBars,cleanName,offsetPage,exportBars,parseBars} from './loadouts.js';
const glyph={hand:'hand',wand:'wand',body:'swords'};
const art=id=>'<i class="art" style="'+iconStyle(byId[id])+'"></i>';
const esc=value=>value.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const btn=(act,title,mark='',more='')=>'<button data-act="'+act+'" class="btn" '+more+'>'+(mark?icon(mark):'')+'<span>'+title+'</span></button>';
export function pageTabs(g,page){
  return '<nav class="pageTabs" aria-label="选择快捷栏">'+pages[pageMode(page)].map((p,i)=>
    '<button data-act="pageTab" data-page="'+p+'" aria-pressed="'+(p===page)+'" title="'+esc(g.names[p])+'"><b>'+(i+1)+'</b><span>'+esc(g.names[p])+'</span></button>').join('')+'</nav>';
}

export class Shelf{
  constructor(panel){
    this.panel=panel;this.g=panel.g;
    panel.body.addEventListener('change',e=>{
      if(e.target.id==='loadoutFile'&&e.target.files[0])this.read(e.target,e.target.files[0]);
    });
    panel.body.addEventListener('input',e=>{
      if(e.target.id!=='loadoutName'||e.isComposing)return;
      this.rename(e.target.value,Number(e.target.dataset.page));
    });
    panel.body.addEventListener('focusout',e=>{
      if(e.target.id==='loadoutName'){const i=Number(e.target.dataset.page);this.rename(e.target.value,i);e.target.value=this.g.names[i]}
    });
    panel.body.addEventListener('dragstart',e=>{
      const b=e.target.closest('.loadoutEdit [data-id]');
      if(!b)return;
      this.drag=b.dataset.id;
      e.dataTransfer.effectAllowed='move';
      e.dataTransfer.setData('text/plain',this.drag);
    });
    panel.body.addEventListener('dragover',e=>{
      const b=e.target.closest('.slotTarget');
      if(this.drag&&b){e.preventDefault();e.dataTransfer.dropEffect='move';b.classList.add('dropHere')}
    });
    panel.body.addEventListener('dragleave',e=>e.target.closest('.slotTarget')?.classList.remove('dropHere'));
    panel.body.addEventListener('dragend',()=>{this.drag=null;panel.body.querySelectorAll('.dropHere').forEach(b=>b.classList.remove('dropHere'))});
    panel.body.addEventListener('drop',e=>{
      const b=e.target.closest('.slotTarget');
      if(!this.drag||!b)return;
      e.preventDefault();this.slot=Number(b.dataset.slot);
      this.put(this.drag);this.drag=null;
    });
  }
  rename(value,p){
    if(!pageMode(p))return;
    const g=this.g;
    const name=cleanName(value)||pageNames[p];
    if(g.names[p]===name)return;
    this.backup=null;g.names[p]=name;rememberBars(g);
    g.ui.bar();
    const tab=this.panel.body.querySelector('.pageTabs [aria-pressed=true]');
    if(tab&&this.page===p){tab.querySelector('span').textContent=name;tab.title=name}
  }
  list(mode=this.g.mode,note=''){
    const g=this.g;
    this.mode=mode;this.page=null;this.undo=null;this.drag=null;this.pending=null;
    this.panel.frame('shelf','快捷栏','每组 6 页　·　每页 9 招','book');
    const tabs=modes.map(m=>'<button data-act="shelfMode" data-mode="'+m+'" aria-pressed="'+(mode===m)+'">'+icon(glyph[m])+modeTitle[m]+'</button>').join('');
    const rows=pages[mode].map((p,i)=>{
      const active=g.lastDeck[mode]===p;
      const one=g.decks[p].map((id,j)=>'<button data-act="useSpell" data-page="'+p+'" data-id="'+id+'" aria-label="'+byId[id].name+'" title="第 '+(j+1)+' 格　'+byId[id].name+'">'+art(id)+'</button>').join('');
      return '<div class="loadoutRow'+(active?' current':'')+'"><button class="loadoutPick" data-act="usePage" data-page="'+p+'" aria-label="使用第 '+(i+1)+' 页 '+esc(g.names[p])+'"><kbd>'+(i+1)+'</kbd><span class="rowName">'+esc(g.names[p])+(active?'<small>'+icon('check')+(g.mode===mode?'使用中':'上次使用')+'</small>':'')+'</span></button><div class="slotPreview">'+one+'</div><button class="goLoadout" title="使用这页" aria-label="使用这页" data-act="usePage" data-page="'+p+'">'+icon('forward')+'</button>'+btn('editPage','整理','','data-page="'+p+'"')+'</div>';
    }).join('');
    this.panel.body.innerHTML='<div class="loadoutList"><div class="loadoutNav">'+tabs+'</div><p>点图标直接选招　·　点页名或按 1 – 6 换页　·　点「整理」改名和配招</p>'+rows+
      '<footer><span class="shelfNote" role="status">'+(note?esc(note):'<kbd>[</kbd> <kbd>]</kbd> 翻页　·　<kbd>J</kbd> 在 1/2、3/4、5/6 间互换')+'</span>'+
      '<div class="fileActions">'+(this.backup?btn('undoImport','撤回导入'):'')+btn('exportBars','导出','','title="保存全部 18 页的本地备份"')+btn('importBars','导入','','title="先查看本地备份，再确认替换"')+
      '<input type="file" id="loadoutFile" accept=".json,application/json" hidden>'+btn('book','法术书','book')+'</div></footer></div>';
    this.panel.body.scrollTop=0;
  }
  download(){
    if(window.__ARCANA_TOY__&&window.__ARCANA_TOY_SDK__?.exportLoadout){
      return window.__ARCANA_TOY_SDK__.exportLoadout(exportBars(this.g),this.panel.body.querySelector('.shelfNote'));
    }
    const data=new Blob([exportBars(this.g)],{type:'application/json'});
    const a=document.createElement('a');
    a.href=URL.createObjectURL(data);a.download='万咒之境-快捷栏.json';
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),15000);
  }
  async read(input,file){
    const live=()=>this.panel.view==='shelf'&&input.isConnected&&input.files?.[0]===file;
    try{
      if(file.size>65536)throw Error('文件过大，请选择快捷栏备份。');
      const plan=parseBars(await file.text());
      if(!live())return;
      this.preview(plan,file.name);
    }catch(e){
      if(live()){
        this.panel.body.querySelector('.shelfNote').textContent=e instanceof Error?e.message:'文件读取失败，请重试。';
        input.value='';
      }
    }
  }
  preview(plan,file){
    this.pending=plan;
    const g=this.g;
    this.panel.frame('barImport','导入快捷栏','18 页　·　162 格','book');
    const rows=modes.map(mode=>{
      const group=pages[mode].map((i,j)=>{
        const n=g.decks[i].filter((s,k)=>plan.decks[i][k]!==s).length;
        const detail=n?n+' 格变化':g.names[i]!==plan.names[i]?'新页名':g.savedSlots[i]!==plan.savedSlots[i]?'选招变化':'相同';
        return '<li><kbd>'+(j+1)+'</kbd><strong>'+esc(plan.names[i])+'</strong><small>'+detail+'</small></li>';
      }).join('');
      return '<section><h3>'+icon(glyph[mode])+modeTitle[mode]+'</h3><ol>'+group+'</ol></section>';
    }).join('');
    this.panel.body.innerHTML='<div class="importReview"><p>文件 <b>'+esc(file)+'</b> 将替换三种模式下的全部配招、页名和已选招式。宝箱、战绩与识别设置保持原样。</p>'+
      '<div>'+rows+'</div><footer><span class="shelfNote" role="status">导入后可以在总览里撤回。</span><div class="fileActions">'+
      btn('cancelImport','取消')+'<button class="btn gold" data-act="acceptImport">'+icon('check')+'确认导入</button></div></footer></div>';
    this.panel.body.scrollTop=0;
  }
  applyImport(undo){
    const next=undo?(this.backup&&parseBars(this.backup)):this.pending;
    if(!next)return;
    const current=exportBars(this.g);
    if(!this.g.replaceBars(next)){
      this.panel.body.querySelector('.shelfNote').textContent='浏览器无法保存，原有配置未改动。';
      return;
    }
    this.backup=undo?null:current;
    this.list(this.mode,undo?'已恢复导入前的配招。':'已导入 18 页快捷栏。');
  }
  edit(page,slot=0,keep=false){
    const g=this.g,bar=g.decks[page],m=pageMode(page);
    if(!bar||!m)return;
    if(this.page!==page)this.undo=null;
    this.page=page;this.mode=m;this.slot=slot;this.drag=null;
    const scroll=keep?this.panel.body.scrollTop:0;
    this.panel.frame('shelf','整理快捷栏',modeTitle[m]+'　·　自动保存','book');
    const slots=bar.map((id,i)=>'<button class="slotTarget" draggable="true" data-act="chooseSlot" data-id="'+id+'" data-slot="'+i+'" aria-pressed="'+(slot===i)+'" title="'+byId[id].name+'">'+art(id)+'<kbd>'+(i+1)+'</kbd><span>'+byId[id].name+'</span></button>').join('');
    const list=spells.filter(s=>schoolMode(s)===m).map(s=>{
      const i=bar.indexOf(s.id),hint=i<0?'放入第 '+(slot+1)+' 格':i===slot?'此格已装备':'与第 '+(i+1)+' 格互换';
      return '<button data-act="pickSpell" draggable="true" data-id="'+s.id+'" title="'+s.name+' · '+hint+'" aria-pressed="'+(i===slot)+'">'+art(s.id)+'<span>'+s.name+'</span>'+(i>=0?'<b>'+(i+1)+'</b>':'')+'</button>';
    }).join('');
    this.panel.body.innerHTML='<div class="loadoutEdit">'+pageTabs(g,page)+'<div class="loadoutTools"><label>页名 <input spellcheck="false" id="loadoutName" data-page="'+page+'" value="'+esc(g.names[page])+'" maxlength="8" placeholder="'+pageNames[page]+'" /></label><div>'+
      btn('undoPage','撤销','back',this.undo?'':'disabled')+btn('resetPage','恢复本页','reset')+'</div></div>'+
      '<div class="slotTargets">'+slots+'</div><div class="pickCaption"><strong>第 '+(slot+1)+' 格　'+byId[bar[slot]].name+'</strong><span>选格后点下方招式，或直接拖入。已装备的招式会互换位置。</span></div>'+
      '<div class="pickList">'+list+'</div><footer>'+btn('shelfMode','全部快捷栏','back','data-mode="'+m+'"')+'<button data-act="usePage" data-page="'+page+'" class="btn gold">'+icon('check')+'使用这页</button></footer></div>';
    this.panel.body.scrollTop=scroll;
  }
  put(id){
    const bar=this.g.decks[this.page],before=bar.slice();
    if(placeSpell(bar,this.slot,id)){
      this.undo={bar:before,name:this.g.names[this.page]};
      this.g.storeDeck(this.page,this.slot);
    }
    this.edit(this.page,this.slot,true);
  }
  key(i){
    if(this.page!=null)this.edit(this.page,i,true);
    else if(i<pages[this.mode].length)this.use(pages[this.mode][i]);
  }
  turn(step){
    if(this.page!=null)this.edit(offsetPage(this.page,step),this.slot);
    else{
      const next=(modes.indexOf(this.mode)+step+modes.length)%modes.length;
      this.list(modes[next]);
    }
  }
  use(p){this.panel.close();this.g.usePage(p)}
  handle(act,d){
    const page=this.page,g=this.g;
    switch(act){
      case 'shelf':this.list();break;
      case 'exportBars':this.download();break;
      case 'importBars':this.panel.body.querySelector('#loadoutFile')?.click();break;
      case 'cancelImport':this.list(this.mode);break;
      case 'acceptImport':this.applyImport(false);break;
      case 'undoImport':this.applyImport(true);break;
      case 'shelfMode':this.list(d.mode);break;
      case 'editPage':this.edit(Number(d.page));break;
      case 'usePage':this.use(Number(d.page));break;
      case 'useSpell':this.use(Number(d.page));g.select(d.id);break;
      case 'chooseSlot':this.edit(page,Number(d.slot),true);break;
      case 'pickSpell':this.put(d.id);break;
      case 'resetPage':
        this.undo={bar:g.decks[page].slice(),name:g.names[page]};
        g.decks[page]=barDefaults[page].slice();g.names[page]=pageNames[page];g.storeDeck(page);
        this.edit(page,this.slot,true);break;
      case 'undoPage':
        if(this.undo){
          g.decks[page]=this.undo.bar;g.names[page]=this.undo.name;this.undo=null;
          g.storeDeck(page);this.edit(page,this.slot,true);
        }
        break;
      default:return false;
    }
    return true;
  }
}
