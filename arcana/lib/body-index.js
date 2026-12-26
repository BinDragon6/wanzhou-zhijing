// Body-only repertoire. A column is a row in the same spell catalogue as the
// original academy spells. Secondary moves require an explicit selection or call.
export const bodyRows=[
  ['kame','龟派气功波','气功','在体侧将双掌相对，凝成一团蓝光。双掌向前推出，光束沿途贯穿机关和建筑。','d6ffff','0682ff',5.3,26,238,.58,2.42],
  ['shura','一刀修罗','拔刀','在腰侧合手握住刀柄，留一手在鞘边，另一手朝对侧斜上方拔刀。一线寒光之后，沿途建筑错开断裂。','fff0eb','ea174c',7.1,21,265,.62,2.13],
  ['worldStop','世界·时停','时停','双臂分开举过头，定住姿势。金色钟环合拢，冻结整个战场的机关、散落物与飞弹。你仍能行动。','ffef9d','c48821',64,0,0,.42,1.37],
  ['excalibur','誓约胜利之剑','圣剑','双手并拢举过头顶，蓄满后用双手向前挥下。高耸的金色剑光沿地面斩出一道宽阔的破坏带。','fff8bd','ffa119',8.4,33,322,.84,3.02],
  ['super1','超级赛亚人一','变身','金焰升起，震开身边的目标。接下来的攻击伤害提高 20%。','fff6a5','f7ad11',6.6,15,49,.37,1.12],
  ['super2','超级赛亚人二','变身','金色电弧缠绕双臂，震飞附近目标。攻击伤害提高 35%，冲击力提高 15%。','fff18b','3da9ff',7.5,17,63,.39,1.18],
  ['super3','超级赛亚人三','变身','三层金焰向上喷薄，击退大范围目标。攻击伤害提高 50%，冲击力提高 25%。','fff5c4','ff7906',9.2,20,80,.44,1.24],
  ['super4','超级赛亚人四','变身','绯红气焰裹住双拳。攻击伤害提高 65%，并在变身时恢复 20 点生命。','ffb744','e61036',10.3,24,94,.49,1.32],
  ['instinct','自在极意功','闪避','银白流光沿手臂游走，攻击伤害提高 40%。受到攻击时自动闪避，每次闪避后需间隔一秒。','f3ffff','8c95ff',8.1,14,72,.44,1.24],
  ['spiritBomb','元气弹','聚能','双臂张开举过头顶汇聚星光，蓄满后双手一齐压下。巨大的蓝白光球从高空坠向准星。','cfffff','1071ff',13.6,36,340,1.34,3.42],
  ['finalFlash','终极闪光','爆发','双臂向两侧平伸，蓄力后向胸前合掌推出。金色光束冲向远处，命中时向侧面扩散。','fffcd2','ffaa17',6.4,30,259,.59,2.45],
  ['galick','伽力克炮','螺旋','在腰侧聚拢双手，蓄力后向前推。两股紫焰互相缠绕，钻穿前方的障碍。','f7caff','8724ff',5.7,25,218,.55,2.16],
  ['kiDisc','气圆斩','旋刃','一只手高举托起旋转的能量圆盘，另一只手放低。将举起的手向前甩出，横切途中的建筑。','ffffc5','f9a318',6.1,16,184,.55,1.73],
  ['beamCannon','魔贯光杀炮','穿刺','一只手靠近额角，另一手向下。蓄力后向前指，旋转电光集中穿透一条狭长路线。','ffef91','d937e9',3.6,18,245,.43,1.88],
  ['hakai','破坏','湮灭','一只手伸向前方，与肩齐高，定住蓄力。紫黑立方体向内压缩，瓦解准星附近的目标。','ff96fa','6206d3',5.7,9,315,.85,2.21],
  ['blink','瞬间移动','闪身','单手在额角停留片刻，随后放下。沿准星方向闪到前方空地，遇到障碍会停下。','e0ffff','46b6d6',1,0,0,.19,.91],
  ['superBlue','超级赛亚人蓝','变身','冷蓝气流护住全身。攻击伤害提高 55%，变身时获得六秒护盾。','c9ffff','007aff',9,20,78,.46,1.27],
  ['kaioken','界王拳','爆发','双拳从头顶向两侧猛拉。赤色气流提高 85% 伤害和 40% 冲击力，维持时间较短。','ffe6d7','ff0032',8,22,82,.36,1.1]
];
export const mainBody=bodyRows.slice(0,9).map(x=>x[0]);
export const advancedBody=bodyRows.slice(9).map(x=>x[0]);
export const formIds=['super1','super2','super3','super4','instinct','superBlue','kaioken'];
export const flightForms=Object.freeze(['super1','super2','super3','super4','superBlue']);
export const formStats=Object.freeze({
  super1:[1.2,1,38],super2:[1.35,1.15,35],super3:[1.5,1.25,31],super4:[1.65,1.2,27],
  instinct:[1.4,1.1,26],superBlue:[1.55,1.25,30],kaioken:[1.85,1.4,14],
});
const steps={
  kame:['双手捧球','腰侧停约 0.3 秒','双掌推向镜头'],
  shura:['腰侧合手','一手留在腰间','另一手斜拔'],
  worldStop:['双臂分开','高举过头','保持 1.7 秒'],
  excalibur:['双手合握','头顶蓄力 2.2 秒','双手前挥'],
  spiritBomb:['双臂分开高举','蓄力 2 秒','双手快速压到脸前或胸前'],
  finalFlash:['双臂平展','保持 0.8 秒','胸前合掌'],
  galick:['双掌相对','腰侧停约半秒','双掌推向镜头'],
  kiDisc:['单手高举','保持 0.7 秒','向前甩出'],
  beamCannon:['单手贴额','蓄力 0.7 秒','向前指，稍停一下'],
  hakai:['单臂前伸','手掌朝前，与肩齐平','保持 1.2 秒'],
  blink:['单手贴额','保持半秒','迅速放下'],
};
for(const id of formIds)steps[id]=['双拳举过头','稍停约 0.3 秒','向两侧下拉'];
export const bodySteps=Object.freeze(steps);
export const bodyLine=['kame','shura','excalibur','finalFlash','galick','kiDisc','beamCannon'];
export const bodySelf=[...formIds,'worldStop','blink'];
export const bodyCharge=id=>({excalibur:2200,worldStop:1700,spiritBomb:2000,finalFlash:800,kiDisc:700,beamCannon:700,blink:500,hakai:1200,galick:490,shura:90,kame:265}[id]||235);
export function bodyTime(id,tempo=1){
  const scale=Math.max(.8,Math.min(1.25,Number(tempo)||1));
  return bodyCharge(id)*(id==='excalibur'?Math.max(.92,scale):scale);
}
// The control card, in-game prompt and movement validator share one clock.
export function bodyStep(id,step,tempo=1){
  const text=steps[id]?.[step]||'';
  if(Number(tempo)===1||id==='shura')return text;
  const length=(Math.ceil(bodyTime(id,tempo)/100)/10)+' 秒';
  return text.replace(/(?:约)?\d+(?:\.\d+)? 秒|约?半秒/,length);
}
export const bodyHint=(id,tempo=1)=>steps[id]?.map((_,i)=>bodyStep(id,i,tempo)).join(' → ')||'';
// The fast two-hand throw may span several samples on a slow camera.
// Accept its next opening earlier, without shortening either charge or hit.
export const windupWindow=(id,tempo)=>Math.max(900,Math.min(2800,bodyTime(id,tempo)+(id==='spiritBomb'?340:180)));
