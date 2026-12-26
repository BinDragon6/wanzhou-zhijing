"""Package the unchanged English Zipformer components and tokenize the game's calls.
Run using Python with sentencepiece, passing the unpacked sherpa-onnx model directory as argv[1].
"""
from pathlib import Path
import json, hashlib, sys
root=Path(__file__).resolve().parents[2]
import sentencepiece as spm
source=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else root/'.cache'/'sherpa-onnx-kws-zipformer-gigaspeech-3.3M-2024-01-01'
sp=spm.SentencePieceProcessor(model_proto=(source/'bpe.model').read_bytes())
dest=root/'arcana'/'assets'/'voice'
data=b''
files=[]
for part in ['encoder','decoder','joiner','tokens']:
    begin=len(data)
    file=source/'tokens.txt' if part=='tokens' else next(source.glob(part+'-*.int8.onnx'))
    data+=file.read_bytes()
    files.append(['/'+part+('.txt' if part=='tokens' else '.onnx'),begin,len(data)])
(dest/'english.bin').write_bytes(data)
print(len(data),hashlib.sha256(data).hexdigest())
raw=[
('阿瓦达索命','AVADA KEDAVRA','AVADA KADAVRA','AVADA KEDABRA','AVADA CADAVRA','A VADA KEDAVRA','AVADA KEDAVERA','AVADA CADAVER','AVADA KADABRA','AVADA KEDAVRAH'),
('除你武器','EXPELLIARMUS','EXPELLI ARMUS','EXPELLIARMAS','EXPELLIARMIS','EXPEL THE ARM US','EXPEL THE ARMIES','EXPELLI AMUS','EXPEL I ARM US'),
('荧光闪烁','LUMOS','LUMOS MAXIMA','LOU MOS','LOOM US'),
('呼神护卫','EXPECTO PATRONUM','EXPECTO PATRON','EXPECT A PATRONUM','EXPECTO PATRONAM'),
('昏昏倒地','STUPEFY','STUPIFY','STUPID FY'),
('漂浮升空','WINGARDIUM LEVIOSA','WINGARDIUM LEVI OSA','WINGARDIUM LEVIOS AH','WING GUARDIAN LEVIOSA'),
('统统石化','PETRIFICUS TOTALUS','PETRIFICUS TOTALIS','PETRIFICUS TO TALUS'),
('盔甲护身','PROTEGO','PRO TAY GO','PROTE GO'),
('火焰熊熊','INCENDIO','INCENDIA','IN SEND EO'),
('万弹齐发','OPPUGNO','OPUGNO','OPPUG NO'),
('飞来飞去','ACCIO','ACIO','ACK E O','AKIO'),
('清水如泉','AGUAMENTI','AGUA MENTI','AQUA MENTI'),
('爆裂魔法','EXPLOSION','EXPLOSIONS','EXPLO SION'),
('龟派气功波','KAMEHAMEHA','KAME HAME HA','KAMEHAME HA','KAME HAME HAA'),
('一刀修罗','ITTO SHURA'),('世界·时停','THE WORLD','ZA WARUDO','ZA WARDO','THE WARUDO','ZA WORLD'),
('誓约胜利之剑','EXCALIBUR','EX CALIBUR','EXCALIBER','EX CALIBER','CALIBUR','CALIBER'),
('超级赛亚人一','SUPER SAIYAN ONE','SUPER SAIYAN WON'),('超级赛亚人二','SUPER SAIYAN TWO','SUPER SAIYAN TO'),
('超级赛亚人三','SUPER SAIYAN THREE'),('超级赛亚人四','SUPER SAIYAN FOUR','SUPER SAIYAN FOR'),
('自在极意功','ULTRA INSTINCT'),('元气弹','SPIRIT BOMB'),('终极闪光','FINAL FLASH'),('伽力克炮','GALICK GUN','GALIC GUN','GARLIC GUN'),
('气圆斩','DESTRUCTO DISC','DESTRUCTO DISK'),('魔贯光杀炮','SPECIAL BEAM CANNON'),('破坏','HAKAI','HA KAI'),
('瞬间移动','INSTANT TRANSMISSION'),('超级赛亚人蓝','SUPER SAIYAN BLUE'),('界王拳','KAIOKEN','KAIO KEN')]
keywords=[]
for label,*phrases in raw:
    phrases=list(dict.fromkeys(phrases))
    encoded=[' '.join(sp.encode(z,out_type=str)) for z in phrases]
    short=min(map(lambda z:len(z.split()),encoded))<=3 or label=='爆裂魔法'
    keywords.append(dict(label=label,phrases=encoded,threshold=.28 if short else .16,score=1.08 if short else 1.57))
out='// Generated from English command spellings by tools/english-pack.py.\n'
out+='const englishFiles='+json.dumps(files,separators=(',',':'))+';\n'
out+='const englishWords='+json.dumps(keywords,ensure_ascii=False,indent=1)+';\n'
(root/'arcana/lib/voice-english.js').write_text(out,encoding='utf-8')
print(keywords[0]['phrases'][0],keywords[12]['phrases'][0])
