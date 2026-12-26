"""Assemble the editable city from the evaluated, visual-only R2 export plus
the independently modeled district. Runs in a separate Blender process."""
import bpy, sys, json, math, numpy as np
from pathlib import Path
from mathutils import Matrix, Vector
bake, dest = (Path(x).resolve() for x in sys.argv[sys.argv.index('--') + 1:])
dest.mkdir(exist_ok=True,parents=True)
meta = json.loads((bake/'R2.json').read_text(encoding='utf-8'))
assert meta['sha']=='f6bc09f4d3d79acf3515a81b2cc31602bc22a3592edf59f6fca11b6f2b0b6772'
raw = (bake/'R2.mesh').read_bytes()
bpy.ops.wm.open_mainfile(filepath=str(bake/'Starforge.blend'), load_ui=False, use_scripts=False)
bpy.context.preferences.filepaths.save_version=0
s=bpy.context.scene
s.name='万咒之境 · 裂谷熔城'
s.world.name='裂谷清空'
s['版本']='铸星街区 / 1.0'
s['地形来源']='M02 Rift City · R2.0.0 / 30'
s['原场景指纹']=meta['sha']
def collection(name,parent=None):
    c=bpy.data.collections.new(name)
    (parent or s.collection).children.link(c)
    return c
ward=collection('01 · 铸星街区 / 119 组扩建')
for c in list(s.collection.children):
    if c!=ward:
        s.collection.children.unlink(c);ward.children.link(c)
def pivot(m):
    v=np.empty((len(m.vertices),3),np.float32)
    m.vertices.foreach_get('co',v.ravel())
    lo=v.min(axis=0);hi=v.max(axis=0)
    base=Vector(((lo[0]+hi[0])*.5,(lo[1]+hi[1])*.5,lo[2]))
    m.transform(Matrix.Translation(-base))
    return base
for o in list(s.objects):
    if o.type=='MESH':
        o.location+=pivot(o.data)
        o['图层']='铸星街区'
        o.select_set(False)
main=collection('02 · 双岸工业城')
route=collection('03 · 城道与双层高架')
land=collection('04 · 峡谷地貌与植被')
names={
 0:('大地与崖岸',land),1:('道路铺装',route),2:('旧矿场',main),3:('铸造厂与主楼',main),4:('岩台与碎石',land),
 5:('雷鸣机枢',main),6:('铸星大桥',route),7:('赤焰熔炉',main),8:('物流区',main),9:('松木与阔叶林',land),
 10:('河流与瀑布',land),11:('水轮装置',main),15:('街区标志',main),16:('远山与云幕',land),17:('厂区基座',main),
 18:('云轨高架',route),19:('道路设施',route),20:('设备广场',main),21:('桥面标志',route)}
spares=collection('备用灯组 · 游戏中隐藏',route)
spares.hide_render=True;spares.hide_viewport=True
groups={k:collection('%02d / '%k+v[0],v[1]) for k,v in names.items()}
palette=[]
for i,row in enumerate(meta['materials']):
    m=bpy.data.materials.new('R2 %03d · '%i+row['name'])
    m.diffuse_color=(*row['color'],1)
    m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=m.diffuse_color
    bs.inputs['Roughness'].default_value=.75
    if row['emission']>0:
        bs.inputs['Emission Color'].default_value=m.diffuse_color
        bs.inputs['Emission Strength'].default_value=row['emission']*.78
    if 'water' in row['name'].lower():bs.inputs['Roughness'].default_value=.29
    palette.append(m)
lookup={};repairs=[]
def mesh_for(name):
    if name in lookup:return lookup[name]
    row=meta['sources'][name];q=row['offset'];n=row['vertices'];f=row['faces']
    co=np.frombuffer(raw,np.float32,n*3,q)
    tr=np.frombuffer(raw,np.int32,f*3,q+n*12)
    tint=np.frombuffer(raw,np.uint16,f,q+n*12+f*12)
    m=bpy.data.meshes.new('R2 · '+name)
    mats,idx=np.unique(tint,return_inverse=True)
    for a in mats:m.materials.append(palette[a])
    m.vertices.add(n);m.vertices.foreach_set('co',co)
    m.loops.add(f*3);m.loops.foreach_set('vertex_index',tr)
    m.polygons.add(f);m.polygons.foreach_set('loop_start',np.arange(f,dtype=np.int32)*3)
    m.polygons.foreach_set('material_index',np.asarray(idx,dtype=np.int32))
    m.polygons.foreach_set('use_smooth',np.zeros(f,dtype=np.bool_))
    m.update(calc_edges=True)
    if m.validate(verbose=False):repairs.append(name)
    origin=pivot(m)
    lookup[name]=(m,origin)
    return m,origin
scale=Matrix.Diagonal((.18,.18,.18,1.0)) @ Matrix.Translation((0,0,-70))
total=0
for row in meta['instances']:
    name=row['name'];g=row['group']
    m,base=mesh_for(name)
    total+=len(m.polygons)
    o=bpy.data.objects.new(row['parent']+'  /  '+name if row['parent']!=name else name,m)
    if row['parent'] in ('Mast 123','Mast 085','Mast 086'):spares.objects.link(o)
    else:groups[g].objects.link(o)
    t=row['transform']
    o.matrix_world=scale @ Matrix((t[0:4],t[4:8],t[8:12],(0,0,0,1))) @ Matrix.Translation(base)
    o['原模型']=name;o['区块']=row['parent']
    if row['role']:o['地物类型']=row['role']
print('Scene',total,'r2 tris',len(lookup),'templates',len(s.objects),'meshes. validated fixes',len(repairs))
# Reusable lighting rig, entirely local. The horizon stays gently hazy while
# in-town marker views keep near masonry, stairs, and windows readable.
rig=collection('05 · 天光与日照')
world=s.world
world.use_nodes=True
bg=world.node_tree.nodes.get('Background')
bg.inputs['Color'].default_value=(.49,.688,.97,1)
bg.inputs['Strength'].default_value=.53
def sun(name,angles,color,energy,diameter,where):
    l=bpy.data.lights.new(name,'SUN');l.color=color;l.energy=energy;l.angle=math.radians(diameter)
    lamp=bpy.data.objects.new(name,l);rig.objects.link(lamp)
    lamp.location=where;lamp.rotation_euler=[math.radians(x) for x in angles]
sun('暖阳 · 午后', (29,-32,22),(1,.861,.751),2.86,5.1,(-42,-70,87))
sun('冷调轮廓光',(-48,21,-24),(.538,.72,1),.6,16,(36,62,75))
s.render.engine='CYCLES'
s.cycles.samples=20;s.cycles.use_denoising=True;s.cycles.max_bounces=4
s.cycles.diffuse_bounces=2;s.cycles.glossy_bounces=2
s.render.resolution_percentage=100;s.render.resolution_x=1920;s.render.resolution_y=1080
s.render.image_settings.file_format='PNG'
s.render.filepath='//预览/裂谷熔城-'
s.view_settings.view_transform='AgX'
try:s.view_settings.look='AgX - Very High Contrast'
except Exception:pass
s.view_settings.exposure=.18
s.world.mist_settings.start=87;s.world.mist_settings.depth=369;s.world.mist_settings.falloff='LINEAR'
s.view_layers[0].use_pass_mist=True
s.use_nodes=True
tree=s.node_tree;tree.nodes.clear()
layers=tree.nodes.new('CompositorNodeRLayers');layers.location=(-590,90)
fac=tree.nodes.new('CompositorNodeMath');fac.operation='MULTIPLY';fac.inputs[1].default_value=.31;fac.location=(-365,-130)
mix=tree.nodes.new('CompositorNodeMixRGB');mix.inputs[2].default_value=(.57,.793,1.05,1);mix.location=(-130,90)
output=tree.nodes.new('CompositorNodeComposite');output.location=(125,90)
tree.links.new(layers.outputs['Mist'],fac.inputs[0]);tree.links.new(fac.outputs[0],mix.inputs[0])
tone=tree.nodes.new('CompositorNodeHueSat');tone.location=(100,85);output.location=(355,85)
tone.inputs['Saturation'].default_value=1.175
tree.links.new(layers.outputs['Image'],mix.inputs[1]);tree.links.new(mix.outputs[0],tone.inputs['Image'])
tree.links.new(tone.outputs['Image'],output.inputs[0])
cams=collection('06 · 游览镜头 / 选择时间线标记')
def point(x,y,z):return Vector((x,-z,y))
def lens(title,at,aim,mm,frame):
    camera=bpy.data.cameras.new(title)
    camera.lens=mm;camera.clip_end=1600;camera.clip_start=.085;camera.display_size=1.9
    camera.passepartout_alpha=.91
    obj=bpy.data.objects.new(title,camera);cams.objects.link(obj)
    obj.location=point(*at);obj.rotation_euler=(point(*aim)-obj.location).to_track_quat('-Z','Y').to_euler()
    mark=s.timeline_markers.new(title,frame=frame);mark.camera=obj
    return obj
s.frame_start=1;s.frame_end=240;s.render.fps=24
s.camera=lens('00 · 双岸全景',(-53,65,105),(-4,3,-20),28,1)
lens('01 · 铸星大桥',(-10.08,-1.802,20.1),(-10.08,5.78,-23),20,30)
lens('02 · 星钟市街',(19.6,1.14,-57.6),(30.3,6.94,-43.3),19,60)
lens('03 · 赤焰熔炉',(-70.5,2.11,-44.1),(-70.57,12.8,-79),19,90)
lens('04 · 雷鸣机枢',(82.43,.63,-16.4),(81.9,10.36,-57.4),21,120)
lens('05 · 云轨高架',(-23.7,8.10,-31.1),(4,12.52,-43.8),21,150)
lens('06 · 南岸集市',(-88.4,1.55,52.6),(-66,5.1,61),21,180)
lens('07 · 风炉山坡',(-19.02,10.98,53.22),(-8,5.83,12),22,210)
s.frame_set(1)
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.clip_end=2400;space.clip_start=.042
            space.shading.type='SOLID';space.shading.color_type='MATERIAL';space.shading.show_shadows=True
            space.shading.show_cavity=True;space.shading.cavity_type='WORLD'
            space.overlay.show_overlays=False
            space.region_3d.view_perspective='CAMERA'
            space.region_3d.view_camera_zoom=12
readme=bpy.data.texts.new('读我 · 熔城')
readme.write("""万咒之境   /   裂谷熔城

打开时间线第 1 帧看双岸，30 至 210 帧每隔 30 帧有一个地标镜头。小键盘 0 退出镜头，Shift + 中键平移，滚轮缩放。
第 01 组为新增铸星街区。按图层或建筑名称即可找到钟楼、灯座、店铺、摊位、屋顶和桥门。各建筑原点已移到自身底面。
第 02 至 04 组为 M02 R2 主场景第 30 帧的可视网格，按步行比例对齐。树木和重复物件共享网格。编辑单个实例前，可点网格名旁的使用数量创建单用户副本。
第 05、06 组为照明和镜头。F12 渲染当前视图。场景未链接外部资源，不需要运行脚本。
假人、宝箱、碎块动力学、手部特效、昼夜切换与实时粒子由游戏在运行时加入。此文件可用于编辑和渲染静态地图。
""")
bpy.context.view_layer.objects.active=None
bpy.context.view_layer.update()
assert len(list(o for o in s.objects if o.type=='MESH'))==len(meta['instances'])+119
assert not list(bpy.data.libraries)
bpy.ops.wm.save_as_mainfile(filepath=str(dest/'裂谷熔城.blend'),compress=True,relative_remap=False)
(bake/'scene.json').write_text(json.dumps(dict(repaired=repairs,meshes=len(meta['instances'])+119,shotCount=len(s.timeline_markers),templates=len(lookup),tris=total+571748),ensure_ascii=False),encoding='utf-8')
