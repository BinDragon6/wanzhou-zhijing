"""Arcana | dimensioned geometry, metres. Blender front = -Y. No external packages."""
import bpy,bmesh,math,random,sys,json,os,struct,hashlib
from pathlib import Path
from mathutils import Vector as V, Matrix, Quaternion
from math import pi,tau,cos,sin,sqrt,radians,atan2
from collections import defaultdict,Counter
from functools import lru_cache
ART=Path(__file__).resolve().parents[1]
ASSET='eclipse-owl'
REV=sys.argv[sys.argv.index('--')+1]
DEST=ART/'out'/REV
DEST.mkdir(parents=True,exist_ok=True)
random.seed(526)
rng=random.uniform
X=V((1,0,0));Y=V((0,1,0));Z=V((0,0,1));F=-Y;O=V((0,0,0))
gold='+EAAA4C';sun='+FFDA81';brass='+BD7137';old='+77402A';copper='+DF7840';iron='+485267';dark='201E30';ink='15243C';night='1D3151';blue='285076';azure='3785A1'
wood='9E502F';oak='C9753C';bark='623023';honey='E89C52';cream='FFE6B0';red='C52B36';wine='7F1D38';cherry='E73D39';jade='~28D8DA';ice='~84FFF3';deep='~157FA1'
parts=defaultdict(list);piv={};parents={};group='';label=''
def start(name,at=(0,0,0),parent=None):
    global group,label
    group=name;label=name;piv[name]=V(at);parents[name]=parent
def zone(s):
    global label
    label=s
def use(name):
    global group
    group=name
def points(n,phase=0):
    return [phase+tau*i/n for i in range(n)]
def lerp(a,b,t):return V(a).lerp(V(b),t)
def basis(d):
    d=V(d).normalized()
    a=(Y if abs(d.y)<.99 else Z).cross(d).normalized()
    return a,d.cross(a),d
def apply(local,org,axis=Z):
    a,b,d=basis(axis)
    return [V(org)+a*x+b*y+d*z for x,y,z in local]
@lru_cache(None)
def rgb(c):
    c=c.lstrip('+~')
    def f(v):
        v=int(v,16)/255
        return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
    return tuple(f(c[k:k+2]) for k in (0,2,4))
def tint(c,m):
    return (c[0] if c[0] in '+~' else '')+''.join('%02X'%max(0,min(255,round(255*(1.055*(v*m)**(1/2.4)-.055 if v*m>.0031308 else 12.92*v*m)))) for v in rgb(c))
def add(vs,fs,c,sm=False,bevel=0,seg=1):
    vs=[V(v) for v in vs]
    if bevel:
        bm=bmesh.new()
        vv=[bm.verts.new(v) for v in vs]
        for f in fs:bm.faces.new([vv[i] for i in f])
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        bmesh.ops.bevel(bm,geom=list(bm.edges),offset=bevel,segments=seg,affect='EDGES',clamp_overlap=True,profile=.5)
        bm.verts.index_update();vs=[v.co.copy() for v in bm.verts];fs=[tuple(v.index for v in f.verts) for f in bm.faces]
        bm.free()
    colors=[c]*len(fs) if isinstance(c,str) else c
    assert len(colors)==len(fs),(len(colors),len(fs))
    mat='Gilt' if colors[0].startswith('+') else (luminous(group) if colors[0].startswith('~') else 'Enamel')
    parts[(group,label,mat)].append((vs,fs,colors,sm))
def shell(rings,c,sm=False,caps=True,loop=False):
    n=len(rings[0]);m=len(rings);v=[p for r in rings for p in r];fs=[];cc=[]
    for j in range(m if loop else m-1):
        for i in range(n):
            b=(j+1)%m;h=(i+1)%n
            fs.append((j*n+i,j*n+h,b*n+h,b*n+i))
            cc.append(c(j,i) if callable(c) else (c[j] if isinstance(c,list) else c))
    if caps and not loop:
        fs.extend([tuple(reversed(range(n))),tuple(range((m-1)*n,m*n))]);cc.extend([cc[0],cc[-1]])
    add(v,fs,cc,sm)
def lathe(o,profile,c,n=20,axis=Z,sm=True,phase=0,loop=False):
    a,b,d=basis(axis);o=V(o);rr=[]
    for k in profile:
        z,r=k[:2];w=k[2] if len(k)>2 else r
        rr.append([o+d*z+a*(r*cos(t))+b*(w*sin(t)) for t in points(n,phase)])
    shell(rr,c,sm,loop=loop)
def rod(p,q,r,c,n=12,edge=0,r2=None,sm=True,phase=0):
    p=V(p);q=V(q);d=q-p;l=d.length;r2=r if r2 is None else r2
    e=min(edge,l*.44,min(r,r2)*.7)
    prof=[(0,r-e),(e,r),(l-e,r2),(l,r2-e)] if e else [(0,r),(l,r2)]
    lathe(p,prof,c,n,d,sm,phase)
def disc(o,r,z,c,n=16,edge=0,axis=F,sm=True):
    rod(V(o)-V(axis).normalized()*z*.5,V(o)+V(axis).normalized()*z*.5,r,c,n,edge,sm=sm)
def hoop(o,r,w,h,c,n=24,axis=F,e=0,sm=True):
    a=h*.5;b=r-w;e=min(e,a*.85,w*.45)
    prof=[(-a,b+e),(-a,r-e),(-a+e,r),(a-e,r),(a,r-e),(a,b+e),(a-e,b),(-a+e,b)] if e else [(-a,b),(-a,r),(a,r),(a,b)]
    lathe(o,prof,c,n,axis,sm,loop=True)
def ball(o,r,c,n=12,k=7,sm=True,axis=Z):
    rx,ry,rz=(r,r,r) if isinstance(r,(int,float)) else r
    lathe(o,[(rz*sin(t),rx*cos(t),ry*cos(t)) for t in [pi*(j/k-.5)*.96 for j in range(k+1)]],c,n,axis,sm,pi/n)
def tube(path,r,c,n=7,sm=True,loop=False):
    path=list(map(V,path));rr=[];a=None
    for i,p in enumerate(path):
        d=(path[(i+1)%len(path) if loop else min(i+1,len(path)-1)]-path[i-1 if loop else max(0,i-1)]).normalized()
        a=basis(d)[0] if a is None else (a-d*a.dot(d)).normalized()
        b=d.cross(a);w=r[i] if isinstance(r,list) else r
        rr.append([p+(a*cos(t)+b*sin(t))*w for t in points(n)])
    shell(rr,c,sm,loop=loop)
def tor(o,r,w,c,n=24,k=6,axis=Z):
    a,b,d=basis(axis);o=V(o)
    shell([[o+(a*cos(t)+b*sin(t))*(r+w*cos(u))+d*w*sin(u) for u in points(k)] for t in points(n)],c,True,loop=True)
def ribbon(path,widths,thick,c,normal=F,bevel=0):
    rr=[];path=list(map(V,path));n=V(normal).normalized()
    for i,p in enumerate(path):
        d=(path[min(i+1,len(path)-1)]-path[max(i-1,0)]).normalized()
        u=d.cross(n).normalized()*widths[i];v=n*thick
        rr.append([p-u,p+v,p+u,p-v])
    shell(rr,c,False)
def prism(poly,depth,c,edge=0,seg=1):
    n=len(poly);v=list(map(V,poly));v+=[p+V(depth) for p in v]
    f=[tuple(range(n)),tuple(reversed(range(n,n*2)))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]
    add(v,f,c,False,edge,seg)
def plate(outline,y,h,c,e=0,seg=1):
    prism([(x,y,z) for x,z in outline],(0,h,0),c,e,seg)
def box(o,size,c,e=0,rot=None,seg=1):
    x,y,z=V(size)*.5
    m=rot if rot is not None else Matrix.Identity(3)
    prism([V(o)+m@V((i*x,j*y,-z)) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]],m@V((0,0,2*z)),c,e,seg)
def rot(a,axis='Y'):return Matrix.Rotation(a,3,axis)
def diamond(o,w,h,d,c,e=0):
    x,y,z=o;plate([(x-w,z),(x,z+h),(x+w,z),(x,z-h)],y,d,c,e)
def facet(o,w,h,d,c,axis=F,n=8):
    a,b,k=basis(axis);rr=[]
    for z,s,t in [(-.33,.72,0),(0,1,0),(.25,.93,0),(.83,.54,pi/n),(1,.30,pi/n)]:
        rr.append([V(o)+k*(z*d)+a*(w*s*cos(u))+b*(h*s*sin(u)) for u in points(n,t)])
    shell(rr,lambda j,i: tint(c,[.5,.83,1.05,1.3][j]*(.85+.26*sin(i*7.1+j))),False)
def bolt(p,r=.018,axis=F,c=sun,n=8):
    lathe(p,[(-r*.22,r),(r*.23,r),(r*.54,.65*r)],c,n,axis,False,pi/n)
def luminous(g):
    if g in ['WingL','WingTipL']:return 'WingL'
    if g in ['WingR','WingTipR']:return 'WingR'
    return {'Head':'Eyes','Core':'Core','Halo':'Corona'}.get(g,'Runes')
def make_mat(name):
    m=bpy.data.materials.new('Owl_'+name);m.use_nodes=True;m.use_backface_culling=True
    tree=m.node_tree;bs=tree.nodes.get('Principled BSDF')
    bs.inputs['Metallic'].default_value={'Gilt':.38,'Enamel':.105}.get(name,.14)
    bs.inputs['Roughness'].default_value={'Gilt':.33,'Enamel':.44}.get(name,.24)
    attr=tree.nodes.new('ShaderNodeVertexColor');attr.layer_name='Tint';attr.location=(-480,300)
    tree.links.new(attr.outputs['Color'],bs.inputs['Base Color'])
    emission={'Eyes':(.99,.385,.039),'Core':(.016,.48,.35),'WingL':(.005,.139,.22),'WingR':(.005,.139,.22),'Corona':(.63,.276,.038),'Runes':(.005,.175,.174),'Gilt':(.041,.015,.002)}
    if name in emission:
        bs.inputs['Emission Color'].default_value=(*emission[name],1)
        bs.inputs['Emission Strength'].default_value=1
    return m
def make_mesh(name,records,origin,mat):
    vs=[];fs=[];cc=[];smo=[]
    for v,f,c,s in records:
        off=len(vs);vs.extend([p-origin for p in v]);fs.extend([tuple(i+off for i in face) for face in f]);cc+=c;smo+=[s]*len(f)
    me=bpy.data.meshes.new(name)
    me.from_pydata(vs,[],fs);me.update()
    bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.faces.ensure_lookup_table()
    for f in bm.faces:f.smooth=smo[f.index]
    for ed in bm.edges:
        if ed.is_manifold:ed.smooth=ed.calc_face_angle(0)<radians(39)
    bm.to_mesh(me);bm.free()
    vc=me.color_attributes.new(name='Tint',type='BYTE_COLOR',domain='CORNER')
    me.color_attributes.active_color=vc
    col=[]
    for p,c in zip(me.polygons,cc):
        col.extend([(*rgb(c),1)]*p.loop_total)
    vc.data.foreach_set('color',[f for rgba in col for f in rgba])
    me.materials.append(mat);ob=bpy.data.objects.new(name,me)
    bpy.context.scene.collection.objects.link(ob)
    return ob
def create():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    sc=bpy.context.scene;sc.name=ASSET.title();sc.view_settings.view_transform='Standard'
    sc.unit_settings.system='METRIC';sc.unit_settings.scale_length=1
    obs={}
    for name,p in piv.items():
        ob=bpy.data.objects.new(name,None);sc.collection.objects.link(ob);obs[name]=ob
        par=parents[name];ob.parent=obs.get(par);ob.location=p-piv.get(par,O)
        ob.empty_display_type='PLAIN_AXES';ob.empty_display_size=.15
    mats={m:make_mat(m) for m in sorted({x[2] for x in parts})}
    for (g,l,m),rec in parts.items():
        ob=make_mesh(g+' | '+l+' | '+m,rec,piv[g],mats[m]);ob.parent=obs[g]
        mod=ob.modifiers.new('Polished normals','WEIGHTED_NORMAL');mod.keep_sharp=True;mod.weight=32
    for a in bpy.context.screen.areas:
        if a.type=='VIEW_3D':
            s=a.spaces.active;s.shading.color_type='VERTEX';s.overlay.show_overlays=False
            s.region_3d.view_distance=11.8
            s.region_3d.view_location=(0,0,0)
            s.region_3d.view_rotation=V((.18,1,-.08)).to_track_quat('-Z','Y')
    bpy.context.view_layer.update()
    bpy.ops.wm.save_as_mainfile(filepath=str(DEST/(ASSET+'.blend')),compress=True)
    batches=defaultdict(list)
    for (g,l,m),rec in parts.items():batches[g,m].extend(rec)
    for ob in list(sc.objects):
        if ob.type=='MESH':bpy.data.objects.remove(ob,do_unlink=True)
    for (g,m),rec in batches.items():
        ob=make_mesh(g+'_'+m,rec,piv[g],mats[m]);ob.parent=obs[g]
        mod=ob.modifiers.new('Polished normals','WEIGHTED_NORMAL');mod.keep_sharp=True;mod.weight=32
    bpy.context.view_layer.update()
    bpy.ops.export_scene.gltf(filepath=str(DEST/(ASSET+'.glb')),export_format='GLB',export_yup=True,export_apply=True,export_texcoords=False,export_vertex_color='MATERIAL',export_animations=False,export_cameras=False,export_lights=False,export_extras=False,export_draco_mesh_compression_enable=False)
    print('TRIS',sum(len(f)-2 for records in parts.values() for _,faces,_,_ in records for f in faces))
    print('GROUPS',[(k,sum(len(f)-2 for _,faces,_,_ in rec for f in faces)) for k,rec in batches.items()])
    print('BYTES',(DEST/(ASSET+'.glb')).stat().st_size)


