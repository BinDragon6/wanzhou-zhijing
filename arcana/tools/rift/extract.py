"""Read the frozen R2 scene in a background Blender. The input is never saved.
blender -b --factory-startup --disable-autoexec -P extract.py -- SOURCE.blend OUT
"""
import bpy, sys, numpy as np, math, json, hashlib, time
from pathlib import Path
from collections import Counter
source, folder = (Path(s).resolve() for s in sys.argv[sys.argv.index('--')+1:])
folder.mkdir(parents=True, exist_ok=True)
digest=hashlib.sha256(source.read_bytes()).hexdigest()
if digest!='f6bc09f4d3d79acf3515a81b2cc31602bc22a3592edf59f6fca11b6f2b0b6772':
    raise RuntimeError('Unexpected R2 revision. Check the input and the contact surface data together.')
bpy.ops.wm.open_mainfile(filepath=str(source), load_ui=False,use_scripts=False)
scene=bpy.context.scene
assert 'RIFT CITY' in scene.name
scene.frame_set(30)
graph=bpy.context.evaluated_depsgraph_get()
idx={}; palette=[]; sources={}; overview=Counter(); instances=[]; excluded=Counter()
def swatch(mat):
    if mat is None: raise RuntimeError('Missing surface material')
    if mat.name not in idx:
        p=mat.node_tree.nodes.get('Principled BSDF') if mat.node_tree else None
        color=list(mat.diffuse_color[:3])
        if p: color=list(p.inputs['Base Color'].default_value[:3])
        strength=p.inputs['Emission Strength'].default_value if p else 0
        short=mat.name.split(' / ')[-1]
        idx[mat.name]=len(palette)
        palette.append(dict(name=short,color=[round(x,6) for x in color],emission=round(strength,4)))
    return idx[mat.name]
with open(folder/'R2.mesh','wb') as output:
    for inst in graph.object_instances:
        o=inst.object
        if o.type!='MESH' or not len(o.data.polygons): continue
        origin=o.original
        root=inst.parent.original if inst.is_instance else origin
        group=root.users_collection[0].name[:2] if root.users_collection else '--'
        name=origin.name
        geom=o.data
        if group in ('12','13','14','22') or root.hide_render or origin.get('export_visual')==False:
            excluded[group]+=1;continue
        if not group.isnumeric(): raise RuntimeError(group+' '+name)
        if name not in sources:
            geom.calc_loop_triangles()
            coords=np.empty((len(geom.vertices),3),np.float32)
            geom.vertices.foreach_get('co',coords.ravel())
            faces=np.empty((len(geom.loop_triangles),3),np.uint32)
            geom.loop_triangles.foreach_get('vertices',faces.ravel())
            slots=np.empty(len(faces),np.int32)
            geom.loop_triangles.foreach_get('material_index',slots)
            if not np.isfinite(coords).all() or np.max(faces)>=len(coords):raise ValueError(name)
            materials=np.array([swatch(m) for m in geom.materials],dtype=np.uint16)
            colors=materials[slots]
            sources[name]=dict(offset=output.tell(),vertices=len(coords),faces=len(faces))
            coords.tofile(output);faces.tofile(output);colors.tofile(output)
            if len(faces)%2:output.write(b'\0\0')
        transform=np.asarray(inst.matrix_world,dtype=np.float64)
        overview[group]+=sources[name]['faces']
        instances.append(dict(name=name,parent=root.name,group=int(group),transform=np.round(transform[:3],7).ravel().tolist(),
            collision=bool(origin.get('export_collision',True)),role=str(origin.get('m02_role',''))))
data=dict(sha=digest,scene=scene.name,frame=scene.frame_current,materials=palette,sources=sources,instances=instances,
    summary=dict(overview),excluded=dict(excluded),blender=bpy.app.version_string)
(folder/'R2.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),encoding='utf8')
print('R2',len(sources),'templates',len(instances),'placed meshes',sum(overview.values()),'triangles',len(palette),'materials',excluded)
