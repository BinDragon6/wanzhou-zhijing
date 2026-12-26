import {flatDist,v3,clamp,vec} from './utils.js';
import {byId} from './grimoire.js';

export const chains=[
  {id:'thunderfire',name:'焰雷迸发',pair:['eclipse','chidori'],school:'双重结印',light:'#ffc875',dark:'#fa3457',about:'先用天照点燃木偶，再让千鸟穿过黑焰。雷火沿地面扩散，击飞附近的目标。'},
  {id:'shatter',name:'碎冰风暴',pair:['frost','spiral'],school:'冰与风',light:'#d7ffff',dark:'#369aff',about:'用冰封万里冻住周围的机关，再用螺旋丸震碎冰层，寒冰碎片会扫到附近目标。裂空斩同样有效。'},
  {id:'conduit',name:'水脉雷网',pair:['tide','storm'],school:'水与雷',light:'#adfeff',dark:'#5757ff',about:'清水如泉或水龙弹会让目标浸湿。接上雷霆万钧、千鸟或麒麟，电弧将在浸湿的目标间传导并短暂麻痹它们。'},
  {id:'firestorm',name:'焚天龙卷',pair:['fireball','cyclone'],school:'火与风',light:'#ffd770',dark:'#e62c0d',about:'在豪火球、天照或火焰熊熊留下的火焰上召唤风暴，火舌随涡流攀升，在整个风眼内蔓延。'},
  {id:'implosion',name:'引力坍缩',pair:['gravity','nova'],school:'双重吟唱',light:'#ffdc96',dark:'#d736fa',about:'先用万象天引将目标卷到一起，再在引力场内引爆爆裂魔法。扭曲的空间会在第二次冲击时崩塌。'},
  {id:'crystal',name:'棱晶破碎',pair:['stone','volley'],school:'魔杖连击',light:'#f9e9cb',dark:'#bb8eff',about:'趁目标被石化时用万弹齐发击碎外壳，直接拆散整只机关。其他造成伤害的法术也能击碎石化目标。'},
  {id:'recall',name:'回旋剑阵',pair:['disarm','fetch'],school:'魔杖连击',light:'#afffe7',dark:'#02ade5',about:'从木偶手中击落练习剑，再用飞来飞去召回。剑身会穿过沿途机关，落在你面前。'},
];
export const chainById=Object.fromEntries(chains.map(c=>[c.id,c]));
const center=a=>a.root.position.clone().add(v3(0,a.height*.58,0));
const conducts=new Set(['chidori','kirin','storm']);
function testCombo(a,id){
  if(a.stone>0&&id!=='stone')return 'crystal';
  if(a.freeze>0&&['spiral','cut','shuriken'].includes(id))return 'shatter';
  if(a.wet>0&&conducts.has(id))return 'conduit';
  if(a.burn>0&&id==='cyclone')return 'firestorm';
  if(a.burn>0&&id==='chidori')return 'thunderfire';
  if((a.link?.id==='gravity'||a.link?.id==='rift')&&id==='nova')return 'implosion';
}
export function collect(arena,e,a){
  const id=testCombo(a,e.s.id);
  if(!id)return;
  const at=center(a);
  e.links??=new Map();
  if(!e.links.has(id))e.links.set(id,[]);
  e.links.get(id).push({at,a});
  if(id==='shatter'){a.ice.visible=false;a.freeze=0}
  if(id==='conduit')a.wet=0;
  if(id==='thunderfire'){a.burn=0;a.scorch=0}
  if(id==='implosion')a.link=null;
}
export function resonate(arena,e){
  const links=e.links||new Map();
  if(e.s.id==='fetch'){
    const list=[];
    for(const it of arena.physics.live){
      if(it.kind!=='sword'||!it.owner?.disarmed||it.recalled||flatDist(it.body.position,e.player)>31)continue;
      const u=vec(it.body.position);
      const near=e.player.clone().addScaledVector(e.dir,1.63);near.y=arena.env.ground(near.x,near.z)+.63;
      const ctrl=near.clone().lerp(u,.45);ctrl.y=Math.max(u.y,near.y)+3.07;
      it.recalled={u,ctrl,near,age:0};it.bound=null;
      list.push({at:u,a:it.owner,near,ctrl});
    }
    if(list.length)links.set('recall',list);
  }
  for(const [id,group] of links){
    const info=chainById[id],at=group[0].at;
    const spell={id,light:info.light,dark:info.dark};
    const victims=arena.active.filter(a=>!arena.combat||a.inTrial);
    const targets=group.map(g=>g.at);
    let cost=0;
    for(const a of victims){
      const p=center(a);let d=flatDist(at,p);
      let bonus=0,kick=0;
      if(id==='conduit'){
        const damp=a.wet>0||group.some(x=>x.a===a);
        if(!damp||d>19)continue;
        bonus=38;kick=1.9;a.stun=2.3;a.wet=0;a.status='麻痹';
        if(!group.some(x=>x.a===a))targets.push(p);
      }else if(id==='thunderfire'||id==='shatter'){
        const radius=id==='thunderfire'?6.93:5.89;
        d=Math.min(...targets.map(x=>flatDist(x,p)));
        if(d>radius)continue;
        bonus=Math.ceil((id==='shatter'?62:72)*(1-.48*d/radius));
        kick=id==='shatter'?9:13;
      }else if(id==='firestorm'){
        d=flatDist(e.at,p);if(d>9.1)continue;
        a.burn=4.75;a.scorch=.31;a.burnSpell=byId.fireball;a.status='焚风';
        bonus=25;kick=4;
      }else if(id==='implosion'){
        d=flatDist(e.at,p);if(d>13)continue;
        bonus=129;kick=21;
      }else if(id==='recall'){
        let cut=false;
        for(const ray of group){
          const dir=ray.near.clone().sub(ray.at);dir.y=0;
          const v=p.clone().sub(ray.at);v.y=0;
          const k=clamp(dir.dot(v)/Math.max(.001,dir.lengthSq()));
          if(v.distanceTo(dir.multiplyScalar(k))<a.radius+2.2||a===ray.a)cut=true;
        }
        if(!cut)continue;bonus=88;kick=6;
      }
      if(bonus){
        const push=p.clone().sub(at);push.y=.14;push.normalize();
        arena.damage(a,bonus,push,kick,spell);cost++;
      }
    }
    if(arena.combat)arena.score+=100+cost*12;
    arena.callbacks.reaction?.({id,info,targets,at:at.clone(),ground:arena.env.ground(at.x,at.z),group,source:e.source,focus:e.at.clone()});
  }
}
