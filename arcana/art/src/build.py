import sys
from pathlib import Path
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parent))
from forge import *
src=ART/'src'/(ASSET+'.py')
exec(compile(src.read_text(encoding='utf-8-sig'),str(src),'exec'))
create()
if ASSET in ('sentinel','chest','dummy'):
    from compact import compact
    compact(DEST/(ASSET+'.glb'),byte=(ASSET=='chest'))

