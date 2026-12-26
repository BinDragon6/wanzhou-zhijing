"""Export visible street geometry and PBR swatches, with no runtime logic."""
from pathlib import Path
import bpy
import json
import sys
import struct
source, target = (Path(v).resolve() for v in sys.argv[sys.argv.index('--')+1:])
bpy.ops.wm.open_mainfile(filepath=str(source), load_ui=False, use_scripts=False)
scene = bpy.context.scene
assert scene.name == '万咒之境 · 裂谷熔城'
scene.frame_set(1)
# Explicit selection excludes our spare lamps even if the view layer changes.
visible = []
for o in scene.objects:
    if o.type != 'MESH' or o.hide_render or any(c.hide_render for c in o.users_collection):
        o.select_set(False)
        continue
    o.select_set(True)
    visible.append(o)
assert len(visible)>3000
polys = sum(sum(p.loop_total-2 for p in m.data.polygons) for m in visible)
target.parent.mkdir(parents=True, exist_ok=True)
status = bpy.ops.export_scene.gltf(
    filepath=str(target), export_format='GLB', use_selection=True,
    export_materials='EXPORT', export_yup=True, export_normals=True, export_texcoords=False,
    export_lights=False, export_cameras=False, export_animations=False,
    export_extras=False, export_apply=False, export_skins=False,
    export_draco_mesh_compression_enable=False)
assert 'FINISHED' in status
with target.open('rb') as src:
    head=src.read(20)
    magic,version,total,sz,kind=struct.unpack('<4sIII4s',head)
    assert magic==b'glTF' and version==2 and total==target.stat().st_size and kind==b'JSON'
    doc=json.loads(src.read(sz))
assert not doc.get('images') and not doc.get('animations') and not doc.get('cameras')
assert not any(b.get('uri') for b in doc['buffers'])
nodes = [o for o in doc['nodes'] if 'mesh' in o]
assert len(nodes)==len(visible),(len(nodes),len(visible))
tris=sum(doc['accessors'][primitive['indices']]['count']//3 for node in nodes for primitive in doc['meshes'][node['mesh']]['primitives'])
assert tris==polys,(tris,polys)
print('Verified GLB', total, 'bytes',len(nodes),'nodes',len(doc['meshes']),'shared meshes',tris,'triangles',len(doc['materials']),'materials')
