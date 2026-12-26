// Original readings are spell commands. More than one pronunciation can
// lead to the same canonical id, never to another sensor's release path.
export const readings=Object.freeze({
  spiral:['螺旋丸','Rasengan'],eclipse:['天照','Amaterasu'],chidori:['千鳥','Chidori'],
  fireball:['火遁・豪火球の術','Katon Gōkakyū no Jutsu'],dragon:['水遁・水龍弾の術','Suiton Suiryūdan no Jutsu'],
  wall:['土遁・土流壁','Doton Doryūheki'],shuriken:['風遁・螺旋手裏剣','Fūton Rasenshuriken'],
  echo:['影分身の術','Kage Bunshin no Jutsu'],rift:['神威','Kamui'],kirin:['麒麟','Kirin'],
  nova:['エクスプロージョン','Ekusupurōjon','Explosion'],
  gravity:['万象天引','Banshō Ten’in'],
  repel:['神羅天征','Shinra Tensei'],
  disarm:['Expelliarmus'],verdant:['Avada Kedavra'],light:['Lumos'],guardian:['Expecto Patronum'],
  stun:['Stupefy'],lift:['Wingardium Leviosa'],stone:['Petrificus Totalus'],shield:['Protego'],
  ember:['Incendio'],volley:['Oppugno'],fetch:['Accio'],tide:['Aguamenti'],
  blue:['術式順転・蒼','Jutsushiki Junten Ao'],red:['術式反転・赫','Jutsushiki Hanten Aka'],
  purple:['虚式・茈','Kyoshiki Murasaki'],blackFlash:['黒閃','Kokusen'],dismantle:['斬撃・解','Zangeki Kai'],
  domain:['領域展開','Ryōiki Tenkai'],void:['無量空処','Muryō Kūsho','領域展開・無量空処'],
  shrineRite:['伏魔御厨子','Fukuma Mizushi'],caldera:['蓋棺鉄囲山','Gaikan Tecchisen'],
  kame:['かめはめ波','Kamehameha'],shura:['一刀修羅','Ittō Shura'],
  worldStop:['ザ・ワールド','Za Wārudo','The World','時よ止まれ'],
  excalibur:['エクスカリバー','Ekusukaribā','Excalibur','EX 咖喱棒'],
  super1:['スーパーサイヤ人','Sūpā Saiyajin','Super Saiyan One'],
  super2:['スーパーサイヤ人ツー','Sūpā Saiyajin Tsū','Super Saiyan Two'],
  super3:['スーパーサイヤ人スリー','Sūpā Saiyajin Surī','Super Saiyan Three'],
  super4:['スーパーサイヤ人フォー','Sūpā Saiyajin Fō','Super Saiyan Four'],
  instinct:['身勝手の極意','Migatte no Gokui','Ultra Instinct'],
  spiritBomb:['元気玉','Genki Dama','Spirit Bomb'],finalFlash:['ファイナルフラッシュ','Fainaru Furasshu','Final Flash'],
  galick:['ギャリック砲','Gyarikku Hō','Galick Gun'],kiDisc:['気円斬','Kienzan','Destructo Disc'],
  beamCannon:['魔貫光殺砲','Makankōsappō','Special Beam Cannon'],hakai:['破壊','Hakai'],
  blink:['瞬間移動','Shunkan Idō','Instant Transmission'],superBlue:['スーパーサイヤ人ブルー','Sūpā Saiyajin Burū','Super Saiyan Blue'],
  kaioken:['界王拳','Kaiōken'],
});
export const calls={
  spiral:['らせんがん'],eclipse:['アマテラス','あまてらす'],fireball:['豪火球の術','Goukakyuu no Jutsu'],
  dragon:['水龍弾の術','Suiryūdan no Jutsu'],wall:['土流壁','Doryūheki'],
  shuriken:['螺旋手裏剣','Rasenshuriken'],echo:['影分身','Kage Bunshin'],
  kame:['龟派气功','龟波气功','龟波气功波','卡美哈美哈','卡梅哈梅哈','かめはめは'],
  worldStop:['世界时停','砸瓦鲁多','砸瓦鲁多！','扎瓦鲁多','时停','时间停止吧','Za Warudo','Toki yo Tomare'],
  excalibur:['咖喱棒','誓约胜利之剑','誓约胜利之剑解放','艾克斯咖喱棒','约束胜利之剑','エクスカリバァー'],
  super1:['超一','超级赛亚人1','超级赛亚人','超赛一','Super Saiyan 1'],
  super2:['超二','超级赛亚人2','超赛二','Super Saiyan 2'],super3:['超三','超级赛亚人3','超赛三','Super Saiyan 3'],
  super4:['超四','超级赛亚人4','超赛四','Super Saiyan 4'],superBlue:['超蓝','超赛蓝'],
  instinct:['自在极意','身勝手の極意'],galick:['加力克炮','伽利克炮','加利克炮','伽克力炮','加克力炮','伽力炮','伽克利炮'],void:['无量空处','無量空處','りょういきてんかいむりょうくうしょ','むりょうくうしょ','Ryoiki Tenkai Muryo Kusho','Muryou Kuusho','Ryouiki Tenkai Muryou Kuusho'],
  domain:['りょういきてんかい','Ryouiki Tenkai'],purple:['きょしきむらさき','むらさき','Murasaki'],
  nova:['艾克斯普罗申','エクスプロージョン！','エクスプロージョン','Ekusupuroojon'],
  verdant:['阿瓦达啃大瓜','Avada Kadavra','Avada Kedavra!'],light:['Lumos Maxima'],shura:['いっとうしゅら','Ittou Shura']
};
export function simplify(text){
  return String(text).normalize('NFKC').replace(/[āēīōū]/gi,v=>('aeiou')['āēīōū'.indexOf(v.toLowerCase())])
    .toLowerCase().replace(/[\s.、,；;!?，。！？「」·・'’\-—:：]/g,'');
}
const spoken=new Map();
for(const [i,n] of ['一','二','三','四','蓝'].entries()){
  const id=i===4?'superBlue':'super'+(i+1);
  for(const token of [n,...(i===4?[]:[String(i+1)])]){
    for(const base of ['超','超赛','赛亚人','超级赛亚人'])spoken.set(base+token,id);
  }
}
for(const [id,arr] of Object.entries(readings))for(const word of [...arr,...(calls[id]||[])])spoken.set(simplify(word),id);
export const spokenId=text=>spoken.get(simplify(text));
export const sayHint=s=>{
  if(globalThis.__ARCANA_ASSETS__?.mandarinOnly)return s.name;
  const table=readings[s.id];
  return table?s.name+' / '+(table[1]||table[0]):s.name;
};
