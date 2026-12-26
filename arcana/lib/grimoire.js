import {bodyRows,bodyHint,bodyLine,bodySelf,flightForms} from './body-index.js';
import {readings} from './incantations.js';
// Art index, spell name, rule, colour pair, area, kinetic impulse, training
// damage, contact time, recovery time and magical behaviour form one contract.
export const schools=[
  {id:'seal',name:'结印术',short:'结印',tag:'印',description:'同栏招式可直接结印，单手式全程用同一只手。按 K 锁定当前手势和咒语。'},
  {id:'chant',name:'吟唱术',short:'吟唱',tag:'咏',description:'按 V 开启麦克风，念中文咒语或卡片上的原语。吟唱不需要摄像头。'},
  {id:'wand',name:'魔杖术',short:'魔杖',tag:'杖',description:'摄像头和麦克风同时开启。握住细直的木棍，杖尖亮起后念咒。'},
  {id:'secret',name:'秘印术',short:'秘印',tag:'秘',description:'同时开启手势和语音。保持双手结印，看到「秘印就绪」后，念出对应的四字咒语。'},
  {id:'curse',name:'咒术',short:'咒术',tag:'咒',description:'按 Z、U、2 打开咒术栏。可直接念招名，也可选中后结印或单击练习。先展开领域，再念领域名能延长持续时间。'},
  {id:'body',name:'体感奥义',short:'奥义',tag:'体',description:'按 C 开启摄像头，头肩、双肘和双腕入镜。可坐着玩。按 U 选页，按 K 锁定当前动作。'},
];
export const signs={
  fist:'握拳',palm:'张掌',victory:'剪刀手',point:'竖食指',ok:'捏合',horns:'伸食指和小指',thumb:'竖拇指',
  palms:'双手张掌',fists:'双手握拳',points:'双手竖食指',victories:'双手剪刀手',
  fist_palm:'一拳一掌',pinches:'双手捏合',point_palm:'一指一掌',horns_pair:'双手角印',thumbs:'双手竖拇指',
  wand:'握住魔杖',none:'请举手',swipe:'横划后松开',
};
const raw=[
  // Hand seals. Both the two-hand recipe and a one-hand adaptation are valid.
  ['spiral','螺旋丸','旋流','掌心凝成高速旋转的风球，命中后把近处的目标卷起并击退。','49eaff','1964ff',4.6,17,92,.46,1.04,'fists palms','fist palm'],
  ['eclipse','天照','灼烧','锁定落点，黑焰从地底窜出。余焰持续灼烧圈内的假人。','ff3059','481075',4.8,4.8,68,.38,1.23,'points fists','victory fist'],
  ['chidori','千鸟','贯穿','蓝白电弧聚成一束，沿瞄准方向贯穿一整排目标。','adfaff','315dff',2.4,14,107,.24,.95,'fist_palm points','point fist'],
  ['fireball','豪火球','爆破','吐出炽热火球，在撞击处爆开，留下持续燃烧的火圈。','ffcb43','ff330b',5.7,14,84,.56,1.12,'fists point_palm','victory palm'],
  ['dragon','水龙弹','冲浪','水龙沿弧线翻腾而下，扬起浪墙，把一大片目标推向远处。','58fff0','047ae9',6,18,90,.84,1.38,'palms points','palm point'],
  ['wall','土流壁','地形','召出一道实体岩壁，挡住正面的飞弹与冲锋，数秒后岩层沉降。','ffe69a','9a6541',4,8,36,.25,1.15,'palms fists','palm fist'],
  ['shuriken','螺旋手里剑','风刃','四翼风刃疾旋飞出，落点爆发多层切割风环。','bdfff2','09caca',6.4,16,111,.53,1.27,'victories palms','victory point'],
  ['echo','影分身','协攻','两道灵影出现在身侧，锁定近处目标，连续发射追踪飞弹。','e0c2ff','9158ff',5.4,9,56,.55,1.32,'pinches victories','fist victory'],
  ['rift','神威','扭曲','打开扭曲空间的漩涡，卷起目标后将它们甩至半空。','e875ff','4f1ab2',6.7,13,86,.37,1.42,'victories pinches','point victory'],
  ['kirin','麒麟','雷击','雷兽从云间俯冲，降下分岔雷柱，震开地面上的目标。','74dcff','3937ec',7.6,21,139,.94,1.7,'thumbs points','thumb point'],
  ['cut','裂空斩','切割','捏住拇指和食指，横划后松开。金色刃光能按划线角度切开城堡。','ffef97','ff901f',7.4,13,122,.33,1.26,'ok swipe','ok swipe'],
  ['lotus','绯莲华','绽放','绯色莲瓣在目标脚下依次绽开，将圈内的物体挑向空中。','ffb9ec','ed257d',5.6,16,93,.53,1.28,'point_palm palms','thumb palm'],
  ['nova','爆裂魔法','终极','三重焰阵汇入天穹，落下一道白炽光柱。可先念两段前咒，扩大爆心与冲击范围。','ffca49','ff2309',10.8,28,210,1.48,2.71],
  ['meteor','天降陨石','轰击','从天空召来熔岩陨石，落地冲击能掀飞假人和木箱，震碎城堡。','ffab38','e62b14',8.4,23,169,1.08,1.97],
  ['storm','雷霆万钧','连锁','闪电在邻近的敌人之间跳跃，短时间内多次电击。','d8c8ff','763cff',8.5,10,78,.49,1.47],
  ['frost','冰封万里','冻结','寒潮自落点向外推进，冰棱破土，圈内目标被封进厚冰中。','affaff','389bff',8.5,3,53,.47,1.38],
  ['gravity','万象天引','牵引','构造小型引力核心，把附近散落的物件和假人持续拖向中心。','ff87ff','6226db',10.5,12,43,.45,1.54],
  ['repel','神罗天征','斥力','以自身为中心放出冲击波，同时弹开附近的假人、碎片和来袭飞弹。','fff6bc','e59941',13,23,94,.28,1.17],
  ['time','时间静止','时停','静止训练场里的活动目标、飞弹与碎片。你可以继续走动和瞄准。','ffdb60','33dbca',38,0,0,.33,1.41],
  ['heal','万物复苏','治愈','恢复自身生命，唤醒倒下的训练假人，绿色光树随之生长。','bbff94','13cb87',14,0,0,.42,1.29],
  ['gate','星门开启','位移','在眼前打开一座星门，穿门抵达下一个地标，也可以继续往前探索。','83dbff','4245fa',3,0,0,.66,1.38],
  ['phoenix','烈火重生','焰翼','展翅的火鸟横贯前方，焰浪扫过敌人，回流的星火回复部分生命。','ffed74','ff4f17',8,13,117,.79,1.44],
  ['cyclone','风暴降临','卷风','持续旋转的风柱卷起周围物体，让它们围绕风眼飞旋。','9afbf9','1d99be',8,14,67,.36,1.29],
  ['stars','星河倾泻','星雨','星雨锁定多个目标，循着不同轨迹交错降下，连续打击一片区域。','aeedff','6b62fd',9,11,83,.63,1.82],
  ['disarm','除你武器','缴械','赤红杖光撞开握柄，练习剑会从假人手里飞出，碰撞后落地。','ffbd93','ff234d',3.2,7,47,.29,.95],
  ['verdant','阿瓦达索命','终结','碧绿电光追向单个机关，瞬间耗尽耐久，使其解体。','acff65','13d23e',2.4,9,999,.39,1.14],
  ['light','荧光闪烁','照明','在身边点亮一颗能随你移动的暖光星。夜间可以照亮路径与周围物体。','fff5bc','ffad4d',0,0,0,.18,.7],
  ['guardian','呼神护卫','守护','召唤奔向目标的星鹿，驱散前方来袭物，并为自己披上护盾。','e2fcff','54aaff',7,13,79,.61,1.18],
  ['stun','昏昏倒地','昏迷','玫红色冲击击倒目标，使其暂时停止行动与攻击。','ffc7ed','ff2788',3.2,7,45,.24,.82],
  ['lift','漂浮升空','悬浮','让目标和附近的小物件摆脱重力，悬空数秒后回落。','f3d5ff','ae62ff',4.7,4,12,.4,1.02],
  ['stone','统统石化','定身','使目标褪色、变硬，停在原地。石化期间再次受到攻击会碎裂。','e7ddce','77799e',4.4,0,48,.37,.93],
  ['shield','盔甲护身','防御','在身边张开六边形光盾，数秒内抵御机关发射的飞弹。','acebff','3279ff',3.5,0,0,.16,.87],
  ['ember','火焰熊熊','喷焰','杖尖喷出连续火舌，灼烧沿途和落点的目标。','ffd246','fc380d',4.3,7,67,.3,1.16],
  ['volley','万弹齐发','穿刺','多道金色光矢逐一出膛，分头追击瞄准点附近的目标。','ffea7a','ef4499',6.7,9,74,.42,1.23],
  ['fetch','飞来飞去','召回','用牵引丝线把附近的剑、木箱等活动物件拉到你的脚边。','83ffde','09b0a8',9,9,0,.3,.92],
  ['tide','清水如泉','水流','喷涌水柱推开目标，熄灭范围内的普通火焰与黑焰。','d2faff','269bff',5.6,11,48,.35,1.1],
  ['jian','万剑归宗','剑阵','金色飞剑在空中展开，随后分批俯冲。最后一柄巨剑刺入阵心，把周围的机关震飞。','fff6b4','ff841c',8.8,24,257,1.39,3.64],
  ['thunderCage','九霄雷狱','禁锢','九根玄石环绕目标升起。雷电沿石柱合围，将阵中的机关定在原地，再引天雷劈下。','edcaff','8638ff',8.1,11,221,1.64,3.71],
  ['equinox','日月同辉','星蚀','金日与银月在目标上方交会，形成一圈日冕。交会的光浪冲击周围目标，并为你恢复 32 点生命。','fff097','269eff',10,20,235,1.91,4.05],
  ['blue','术式顺转·苍','收束','蓝色引力核把机关、木箱和碎石吸向同一点。趁核心尚在时放出「赫」，把聚拢的目标同时轰开。','65f9ff','1241fc',10.6,4,46,.48,1.19],
  ['red','术式反转·赫','排斥','将压缩的红光打进目标，强斥力向四周展开，击飞机关、弹回来袭飞弹，掀开整片屋顶。','ff9371','ff092f',7.5,27,117,.52,1.34],
  ['purple','虚式·茈','贯穿','苍与赫在眼前合流，紫色核心贯穿前方机关和建筑。六秒内连续放出苍、赫，再用茈可扩大贯穿范围。','efbaff','9222ff',6.3,28,246,1.56,2.95],
  ['blackFlash','黑闪','重击','拳锋带着黑红电弧击中目标。短促的冲击波会震晕幸存的守卫，并在墙面留下缺口。','ff6555','c80022',3.9,20,128,.29,.93],
  ['dismantle','斩击·解','分割','交错的银色斩痕沿准星方向展开，切过同一直线上的机关，对建筑造成局部破坏。','ffe9dc','f23452',4.6,11,97,.36,1.09],
  ['domain','领域展开','结界','以脚下为中心张开护壁，格挡飞弹。结界内接任意具名领域，持续时间额外增加三秒。','bafff4','0bcdbe',23,0,0,.31,.64],
  ['void','无量空处','静滞','将附近机关和飞弹悬停在星海中。你仍可移动、瞄准和施法。曜蚀天枭会减速，无法被完全定住。','cdfeff','315bff',23,0,0,.77,1.73],
  ['shrineRite','伏魔御厨子','连斩','朱月升起，刃阵连续八次追斩领域内的机关。第一轮还会劈开范围内的建筑。','ffb998','fd143a',23,9,24,.86,1.94],
  ['caldera','盖棺铁围山','熔岩','火山口合围战场，脚下岩浆沿裂缝涌出。熔岩每秒灼烧机关，每三轮喷发一次，将它们击向空中。','ffe078','ff570e',23,12,21,.81,1.92],
];
const firstBody=raw.length;
raw.push(...bodyRows);
const mudras={jian:'points',thunderCage:'fists',equinox:'palms'};
// These gestures are available when selected or equipped on the current
// hand shelf. Spoken rituals have separate requirements.
const curseSigns={blue:'palm victory',red:'fist point',purple:'fists victories',blackFlash:'thumb fist',
  dismantle:'point palm',domain:'fists points',void:'points victories',shrineRite:'palms victories',caldera:'victories fists'};
const durations={domain:6,void:8,shrineRite:8,caldera:9};
export const spells=raw.map(([id,name,effect,about,light,dark,radius,force,damage,hit,cooldown,both,one],index)=>{
  const school=schools[index>=firstBody?5:curseSigns[id]?4:Math.floor(index/12)];
  if(flightForms.includes(id))about+=' 变身后双击空格起飞或降落，按住空格上升，按住 Shift 下降。';
  const seals=both?[both.split(' '),one.split(' ')]:[];
  if(seals.length&&both===one)seals.pop();
  return Object.freeze({id,name,index,school:school.id,category:school.name,effect,about,light:'#'+light,dark:'#'+dark,radius,force,damage,hit,cooldown,seals,phrase:both?null:name,mudra:mudras[id],sequence:curseSigns[id]?.split(' '),domain:durations[id]||0});
});
export const byId=Object.fromEntries(spells.map(s=>[s.id,s]));
export const byName=Object.fromEntries(spells.map(s=>[s.name,s]));
export const prefixes=['沉睡的星火','听从我的召唤'];
export const aliases={'阿瓦达啃大瓜':'阿瓦达索命','爆裂吧':'爆裂魔法','艾克斯普洛申':'爆裂魔法','飞来咒':'飞来飞去','羽加迪姆勒维奥萨':'漂浮升空','星光之雨':'星河倾泻',
  '术式顺转苍':'术式顺转·苍','顺转苍':'术式顺转·苍','术式反转赫':'术式反转·赫','反转赫':'术式反转·赫',
  '虚式茈':'虚式·茈','虚式紫':'虚式·茈','斩击解':'斩击·解','斩击术式':'斩击·解','伏魔御厨':'伏魔御厨子'};
export const curseBar=spells.filter(s=>s.school==='curse').map(s=>s.id);
// During free hand practice, allow the next seal after the hit has settled.
// Spoken incantations, domains, trials and clicking retain the regular cooldown.
export function sealRecovery(s){
  return s.sequence&&!s.domain?Math.min(s.cooldown,Math.max(1.1,s.hit+.48)):s.cooldown;
}
export const defaultBar=['spiral','eclipse','chidori','cut','nova','gravity','frost','meteor','storm'];
export const nameOf=id=>byId[id]?.name||'';
export const formatSigns=seq=>seq.map(s=>signs[s]).join(' → ');
export const practiceHint=s=>s.school==='body'?bodyHint(s.id):s.sequence?formatSigns(s.sequence)+'　或念「'+s.name+'」':s.mudra?signs[s.mudra]+'，念「'+s.name+'」':s.id==='cut'?'右键横划切割，左键拖动转向':s.school==='seal'?formatSigns(s.seals[0]):s.school==='wand'?'持杖念「'+s.name+'」'+(globalThis.__ARCANA_ASSETS__?.mandarinOnly?'':'或 '+readings[s.id][0]):'念出「'+s.name+'」';
export function iconStyle(spell){
  if(spell.school==='body'){
    const i=(spell.index-firstBody)%9,bank=spell.index-firstBody>=9?'power':'motion';
    return '--'+bank+':1;--ix:'+(i%3*50)+'%;--iy:'+(Math.floor(i/3)*50)+'%;--a:'+spell.light+';--b:'+spell.dark;
  }
  if(spell.sequence){
    const i=spell.index-39,row=Math.floor(i/3);
    return '--curse:1;--ix:'+(i%3*50)+'%;--iy:'+([0,45.1,100][row])+'%;--crop:'+([326,315,267][row])+'%;--a:'+spell.light+';--b:'+spell.dark;
  }
  if(spell.mudra)return '--secret:1;--ix:'+((spell.index-36)*50)+'%;--iy:50%;--a:'+spell.light+';--b:'+spell.dark;
  return '--ix:'+((spell.index%6)*20)+'%;--iy:'+(Math.floor(spell.index/6)*20)+'%;--a:'+spell.light+';--b:'+spell.dark;
}
export const targetMode=s=>s.domain||bodySelf.includes(s.id)||['repel','light','shield','time','heal','gate'].includes(s.id)?'self':bodyLine.includes(s.id)||['cut','purple','dismantle'].includes(s.id)?'line':'point';
