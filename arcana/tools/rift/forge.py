"""Procedurally authored block architecture for the pedestrian version of Rift City.
Builds the additive district only, using a clean file. No M02 project code or
externally referenced images. All coordinates below use metres in game axes.
"""
import bpy,sys,math,json,random,numpy as np
from pathlib import Path
from mathutils import Vector,Matrix
from math import pi,cos,sin
folder=Path(sys.argv[sys.argv.index('--')+1]).resolve()
lots=json.loads((folder/'lots.json').read_text(encoding='utf8'))
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.name='裂谷熔城 · 铸星街区'
bpy.context.preferences.filepaths.save_version=0
scene.unit_settings.system='METRIC'
scene.unit_settings.scale_length=1.0
labels={'inn':'锻夜旅社','foundry':'符钢工坊','spire':'星钟楼','cottage':'瓦檐民居','shrine':'祈愿龛','stall':'行商摊','kiosk':'魔药铺','lantern':'引航灯','arch':'铸星门'}
collections={}
for code,label in labels.items():
    col=bpy.data.collections.new('铸星街区 / '+label);scene.collection.children.link(col);collections[code]=col
materials={};palette=[]
def linear(s):
    x=int(s,16)/255
    return x/12.92 if x<.04045 else ((x+.055)/1.055)**2.4
def pigment(name,rgb,emission=0):
    color=tuple(linear(rgb[j:j+2]) for j in (0,2,4))
    m=bpy.data.materials.new('熔城 / '+name);m.diffuse_color=(*color,1)
    m.use_nodes=True
    node=m.node_tree.nodes.get('Principled BSDF')
    node.inputs['Base Color'].default_value=(*color,1)
    node.inputs['Roughness'].default_value=.75
    if emission:
        node.inputs['Emission Color'].default_value=(*color,1)
        node.inputs['Emission Strength'].default_value=emission
    materials[name]=m
    palette.append(dict(name='kit-'+name,color=[round(x,6) for x in color],emission=emission))
for name,code in dict(slate='284052',steel='567283',ash='87959a',blue='365677',zinc='b1bec1',joint='162638',basalt='33384a',tile='d2ab7e',plaster='f7e5b9',linen='fbeaba',
  gold='efae48',brass='bc702e',bronze='8b4628',red='c83c28',wine='723435',roof='346985',gun='22374f',copper='15948e',jade='205359',
  saffron='e88529',ivy='4c8045',moss='85aa48',leaf='b6c95e',earth='543c37',pine='815344',timber='502e2b',brick='b86443',clay='d88855',brick2='9d493b',
  shingle='862837',hull='38415c',black='182234',paper='f3dec2',lavender='74549a',plum='432d54',canopy='40869c',cerulean='267b9c',marine='214660').items():pigment(name,code)
for n,c,e in [('coal','321d20',0),('sun','ffb447',.83),('glass','67deea',.28),('glimmer','66f6ff',1.4),('mint','97fada',.69),('ruby','ff5036',1.6),('fire','ff8b32',2),('cream','ffeda6',.62),('lilac','d69aff',1.1)]:pigment(n,c,e)
styles=[
  ('brick','brick2','copper','jade','sun','red'),
  ('plaster','tile','blue','gun','glass','cerulean'),
  ('steel','slate','red','wine','sun','saffron'),
  ('clay','brick','jade','joint','mint','copper'),
  ('ash','steel','roof','marine','cream','wine'),
  ('tile','brick2','lavender','plum','lilac','lavender')]
faces6=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(2,3,7,6),(3,0,4,7),(1,2,6,5)]
# All solids are closed. X points right along the shopfront, +Z faces the street.
def poly(points,faces,mat):
    start=len(vs)
    primitive_tris.append(sum(len(f)-2 for f in faces))
    for x,y,z in points:
        x,z=ox+ca*x+sa*z,oz-sa*x+ca*z
        vs.append((x,-z,oy+y))
    for face in faces:
        fs.append(tuple(start+i for i in face))
        slots.append(mat)
def box(x,y,z,w,h,d,mat,rot=None,cut=True):
    if cut and max(w,h,d)>1.55:
        # A course of masonry, a post or a door should keep its thickness
        # when thrown. Each closed chunk owns an interior and an exterior.
        sizes=[w,h,d];count=[max(1,math.ceil(a/1.52)) for a in sizes]
        dims=[a/n for a,n in zip(sizes,count)]
        for i in range(count[0]):
            for j in range(count[1]):
                for k in range(count[2]):
                    delta=Vector(tuple((u+.5)*a-b*.5 for u,a,b in zip((i,j,k),dims,sizes)))
                    if rot:delta=rot@delta
                    box(x+delta.x,y+delta.y,z+delta.z,*dims,mat,rot,False)
        return
    if min(w,h,d)<.0001:raise ValueError((w,h,d,mat))
    v=[]
    for a,b,c in ((-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)):
        p=Vector((a*w*.5,b*h*.5,c*d*.5))
        if rot:p=rot@p
        v.append((p.x+x,p.y+y,p.z+z))
    poly(v,faces6,mat)
def beam(a,b,width,mat,depth=None):
    delta=Vector(b)-Vector(a);c=(Vector(b)+Vector(a))*.5
    box(*c,width,delta.length,depth or width,mat,Vector((0,1,0)).rotation_difference(delta).to_matrix())
def drum(x,y,z,r,h,n,mat,axis='y',ratio=1,phase=0):
    # Two ends, bevelled spires, wheel hubs and clock faces.
    verts=[];faces=[]
    for side,rad in ((-1,r),(1,r*ratio)):
        for j in range(n):
            a=2*pi*j/n+phase
            p=(cos(a)*rad,side*h*.5,sin(a)*rad)
            if axis=='z':p=(p[0],-p[2],p[1])
            if axis=='x':p=(p[1],-p[0],p[2])
            verts.append((x+p[0],y+p[1],z+p[2]))
    faces.extend([tuple(range(n)),tuple(range(2*n-1,n-1,-1))])
    for j in range(n):faces.append((j,n+j,n+(j+1)%n,(j+1)%n))
    poly(verts,faces,mat)
def octagon(cx,cy,cz,r,thick,mat,n=8):
    for j in range(n):
        a,b=2*pi*j/n,2*pi*(j+1)/n
        beam((cx+r*cos(a),cy+r*sin(a),cz),(cx+r*cos(b),cy+r*sin(b),cz),thick,mat)
def lamp(x,y,z,big=1):
    k=big
    box(x,y,z,.25*k,.47*k,.25*k,'fire')
    for side in [-1,1]:
        box(x,y+.225*side*k,z,.32*k,.08*k,.32*k,'joint')
        box(x+side*.125*k,y,z,.032*k,.42*k,.28*k,'brass')
    box(x,y+.31*k,z,.15*k,.11*k,.15*k,'gold')
def window(x,y,z,w,h,light,shutter=False):
    box(x,y,z,w+.21,h+.23,.13,'joint')
    box(x,y,z+.072,w,h,.07,light)
    box(x,y,z+.124,.08,h,.05,'slate')
    box(x,y+.11*h,z+.125,w,.074,.045,'slate')
    box(x,y-h*.5-.12,z+.069,w+.34,.135,.31,'zinc')
    box(x,y+h*.5+.13,z+.055,w+.21,.092,.22,'brass')
    if shutter:
        for s in [-1,1]:box(x+s*(w*.5+.16),y,z+.055,.13,h+.1,.17,'pine')
def frontDoor(x,z,light):
    box(x,1.23,z,1.63,2.5,.14,'timber')
    box(x,1.17,z+.1,1.35,2.31,.115,'pine')
    for s in [-1,1]:
        box(x+.315*s,1.63,z+.167,.47,.73,.08,light)
        box(x+.315*s,.61,z+.17,.47,.71,.06,'timber')
        box(x+.134*s,1.1,z+.24,.1,.13,.14,'gold')
    box(x,1.16,z+.171,.071,2.26,.12,'timber')
    box(x,.11,z+.22,1.78,.22,.55,'ash')
def awning(width,x,y,z,cloth):
    count=max(5,int(width/.51)|1)
    for i in range(count):
        u=width/count;col=cloth if i%2==0 else 'linen';a=x-width*.5+(i+.5)*u
        box(a,y-.19,z+.49,u,.1,1.08,col,Matrix.Rotation(.36,3,'X'))
        box(a,y-.44,z+.984,u,.23 if i%2 else .31,.1,col)
    for u in [-1,1]:
        beam((x+u*(width*.5-.15),y-.86,z),(x+u*(width*.5-.15),y-.39,z+.94),.07,'brass')
def rune(x,y,z,glow,design):
    # Cut metal trade signs: alchemy flask, sword, star, cog.
    patterns=[['0011100','0001000','0001000','0010100','0100010','0111110','0011100'],
              ['0001000','0001000','0001000','0101010','0011100','0001000','0001000'],
              ['0001000','0101010','0011100','1110111','0011100','0101010','0001000'],
              ['0011100','0100010','1001001','1011101','1001001','0100010','0011100']]
    bitmap=patterns[design%len(patterns)]
    box(x,y,z,1.06,1.2,.14,'gold');box(x,y,z+.047,.94,1.08,.104,'joint')
    for row,s in enumerate(bitmap):
        for column,v in enumerate(s):
            if v=='1':box(x+(column-3)*.115,y+(3-row)*.115,z+.108,.118,.118,.064,glow)
def planter(x,y,z,l):
    box(x,y,z,l,.27,.38,'bronze')
    for j in range(max(3,int(l*4))):box(x-l*.43+j*.23,y+.22+rnd.random()*.09,z,.22,.23+rnd.random()*.22,.31,rnd.choice(['ivy','moss','leaf']))

def spireTop(w,d,H,cap,shadow,light):
    r=.5*min(w,d)
    box(0,H+.16,0,w+.7,.32,d+.7,'slate')
    box(0,H+.42,0,w+.84,.16,d+.84,'gold')
    # Clockwork lantern, clock hands and copper courses with stepped ridges.
    y=H+1.92
    box(0,y,0,w*.87,2.94,d*.87,shadow)
    for k in [-1,1]:
        for i in [-1,1]:box(k*w*.41,y,i*d*.41,.34,3.53,.34,'brass')
        box(k*w*.439,y,0,.13,2.16,d*.42,'black')
        for i in [-1,0,1]:box(k*(w*.44+.08),y,i*d*.144,.087,1.68,d*.083,light)
        z=k*(d*.436+.095)
        drum(0,y,z,1.34,.23,16,'brass','z')
        drum(0,y,z+.14*k,1.12,.145,16,'joint','z')
        drum(0,y,z+.23*k,.98,.085,16,'cream','z')
        for j in range(12):
            a=j*pi/6
            box(math.sin(a)*.838,y+math.cos(a)*.838,z+.307*k,.082,.2,.071,'bronze',Matrix.Rotation(-a,3,'Z'))
        beam((0,y,z+.36*k),(.38,y+.59,z+.36*k),.095,'joint')
        beam((0,y,z+.36*k),(-.5,y+.17,z+.36*k),.13,'joint')
        box(0,y,z+.39*k,.2,.2,.11,'ruby')
    box(0,H+3.48,0,w+.72,.33,d+.72,shadow)
    for j in range(8):
        radius=(1-j/8)*r*1.59+.1
        height=.53 if j<5 else .68
        drum(0,H+3.89+.5*j,0,radius,height,8,cap if j%3 else 'brass',ratio=.84,phase=pi/8)
    for k in [-1,1]:
        for i in [-1,1]:
            x,z=k*w*.45,i*d*.45
            drum(x,H+3.85,z,.34,1.21,6,'brass',ratio=.11)
    drum(0,H+8.4,0,.115,2.64,8,'gold')
    drum(0,H+9.05,0,.42,.51,6,'glimmer',ratio=.075)
    drum(0,H+8.53,0,.033,.54,6,'glimmer',ratio=12.46)
    beacons.append([round(ox,3),round(oy+H+8.8,3),round(oz,3),tag])
def bladeRoof(w,d,H,cap,shadow,accent):
    # Asymmetrical stepped roof with a narrower dormer and a chimney.
    n=max(5,round(w*1.1));dx=(w+1.08)/(2*n)
    for j in range(n):
        inset=j*dx
        box(0,H+.16+.24*j,0,w+1.02-inset*2,.33,d+.93,cap if j%3 else shadow)
        for s in [-1,1]:
            box(0,H+.17+j*.24,s*(d*.5+.45),w+1.08-inset*2,.22,.16,'brass' if j==0 else accent)
    box(0,H+.17+n*.24,0,.46,.23,d+1.15,'gold')
    for s in [-1,1]:box(0,H+.39+n*.24,(d*.5+.44)*s,.25,.37,.26,'brass')
    box(-w*.245,H+.95,-d*.27,.61,2.62,.65,'brick2')
    box(-w*.245,H+2.29,-d*.27,.77,.2,.8,'slate')
    box(-w*.245,H+2.42,-d*.27,.58,.14,.62,'coal')
    stacks.append([round(ox+ca*(-w*.245)+sa*(-d*.27),3),round(oy+H+2.5,3),round(oz-sa*(-w*.245)+ca*(-d*.27),3),tag])
def worksRoof(w,d,H,cap,shadow,light):
    box(0,H+.18,0,w+.37,.42,d+.37,'joint')
    box(0,H+.42,0,w+.47,.12,d+.47,'gold')
    box(0,H+.74,0,w*.88,.58,d*.75,cap)
    for j in [-1,1]:
        x,z=j*w*.26,-d*.23
        height=(3.51 if j==1 else 2.64)+rnd.random()*.5
        drum(x,H+height/2+.4,z,.53,height,8,shadow,ratio=.77,phase=pi/8)
        for i in range(3):drum(x,H+height+.25-.42*i,z,.51,.17,8,'brass' if i!=1 else 'saffron',phase=pi/8)
        drum(x,H+height+.51,z,.55,.28,8,'steel',phase=pi/8)
        drum(x,H+height+.655,z,.42,.025,8,'fire',phase=pi/8)
        stacks.append([round(ox+ca*x+sa*z,3),round(oy+H+height+.7,3),round(oz-sa*x+ca*z,3),tag])
    for k in range(3):box(0,H+1.025,d*(k*.085+.065),w*.6,.21,.19,'zinc')
    # Raised service rail and fat copper utility conduits.
    for j in [-1,1]:
        for i in [-1,0,1]:box(w*.436*i,H+.91,d*j*.454,.081,.86,.08,'brass')
        box(0,H+1.25,d*j*.454,w*.913,.08,.085,'gold')
    for j in (-1,1):
        drum(j*(w*.5+.16),H*.48,-d*.28,.117,H*.98,8,'brass')
        for i in range(int(H//2.8)+1):drum(j*(w*.5+.16),.4+i*2.62,-d*.28,.16,.19,8,'slate')
def building(q):
    w,d,n=q['w'],q['d'],q['floors'];front=d*.5;t=q['type']
    wall,accent,cap,shadow,light,cloth=styles[q['color']]
    high=t=='spire'
    if t=='foundry':wall,accent=rnd.choice([('brick','brick2'),('ash','slate'),('steel','slate'),('tile','bronze')])
    H=3.27+2.68*(n-1)
    # Foundation extends past the downhill corner on a slope.
    drop=q['drop']+.21
    box(0,.15-drop*.5,0,w+.26,.34+drop,d+.26,'basalt')
    box(0,.34,0,w+.14,.22,d+.14,'ash')
    # Unequal masonry courses are closed solids, so rupture reveals real
    # interior surfaces instead of planar stickers or a hollow billboard.
    for i in range(n):
        h=3.27 if not i else 2.68;y=(3.27+2.68*(i-1) if i else 0)+h*.5
        w0=w-.14 if not i else w
        cols=max(3,int(w0/1.28));rows=2
        for j in range(cols):
            x=-w0*.5+w0*(j+.5)/cols
            for k in range(rows):
                Y=y-h*.5+h*(k+.5)/rows
                for side in [-1,1]:
                    color=wall if rnd.random()>.095 else accent
                    box(x,Y,side*(d*.5-.285),w0/cols,h/rows,.57,color)
        for side in [-1,1]:
            x=side*(w0*.5-.285)
            count=max(2,round(d/1.61))
            for k in range(count):box(x,y,(d-1.14)*((k+.5)/count-.5),.57,h,d/count-1.14/count,wall)
        box(0,y+h*.5-.068,0,w+.23,.21,d+.23,shadow)
        box(0,y+h*.5-.247,0,w+.155,.124,d+.155,'brass' if i%2==0 else accent)
        for j in [-1,1]:
            for side in [-1,1]:
                box((w*.5-.095)*j,y,side*(front-.095),.32,h,.32,shadow)
                box((w*.5-.09)*j,y+.92,side*(front-.09),.41,.29,.41,'brass' if i%2==0 else accent)
            # Side elevations matter because every lane is walkable.
            for k in [-1,1]:
                z=k*d*.215
                box(j*(w*.5+.03),y,z,.12,1.5,d*.224,'joint')
                box(j*(w*.5+.105),y,z,.08,1.24,d*.172,light if rnd.random()>.27 else 'marine')
                box(j*(w*.5+.155),y,z,.069,.09,d*.19,'steel')
                box(j*(w*.5+.153),y,z,.069,1.24,.064,'joint')
                box(j*(w*.5+.149),y+.741,z,.169,.084,d*.224,'brass')
                box(j*(w*.5+.14),y-.808,z,.29,.125,d*.235,'ash')
        if i==0:
            frontDoor(-w*.185,front,light)
            window(w*.208,1.54,front,w*.292,1.46,light)
            awning(w*.87,0,2.84,front+.08,cloth)
            lamp(-w*.413,1.93,front+.23,.93)
            if w>5.4:planter(w*.218,.63,front+.26,1.29)
        else:
            column=3 if w>5.55 else 2
            for j in range(column):
                x=(j-(column-1)*.5)*w*.73/column
                window(x,y,front,1.11,1.37,light if rnd.random()>.27 else 'marine',w>5)
            if i%2 and t in ('inn','cottage'):
                box(0,y-.89,front+.38,w*.82,.16,.82,'timber')
                for j in range(9):box((j-4)*w*.094,y-.49,front+.721,.078,.82,.084,'pine')
                box(0,y-.14,front+.73,w*.82,.105,.11,'brass')
                planter(w*.19,y-.51,front+.8,w*.36)
        for k in [-1,1]:
            x=k*w*.223
            box(x,y,-front-.048,w*.23,1.52,.14,'joint')
            box(x,y,-front-.13,w*.18,1.17,.063,light if rnd.random()<.6 else 'marine')
            box(x,y,-front-.17,w*.21,.098,.08,'timber')
    for k in [-1,1]:
        for j in (-1,1):
            box(j*(w*.5-.085),.76,k*(front-.082),.49,.74,.49,'steel')
            box(j*(w*.5-.085),1.12,k*(front-.082),.55,.105,.55,'gold')
    if n>1:
        box(w*.434,5.21,front+.43,.14,.14,1.03,'brass')
        box(w*.434,4.98,front+.87,.085,.47,.12,'gold')
        rune(w*.434,4.36,front+.87,rnd.choice(['cream','glimmer','sun','mint']),q['seed'])
    if t=='spire':spireTop(w,d,H,cap,shadow,light)
    elif t=='foundry':worksRoof(w,d,H,cap,shadow,light)
    else:bladeRoof(w,d,H,cap,shadow,accent)

def booth(q):
    w,d=q['w'],q['d'];t=q['type']
    wall,accent,cap,shadow,light,cloth=styles[q['color']]
    box(0,-.16,0,w+.14,.5+q['drop'],d+.12,'basalt')
    box(0,.148,0,w,.21,d,'pine')
    for i in [-1,1]:
        for k in [-1,1]:
            x=i*(w*.5-.12);z=k*(d*.5-.13)
            box(x,1.44,z,.19,2.94,.19,'timber')
            box(x,.46,z,.26,.51,.26,'brass')
            box(x,2.57,z,.31,.15,.31,'gold')
    box(0,1.48,-d*.49,w-.29,2.7,.15,shadow)
    for i in range(5):box((i-2)*w*.165,1.45,-d*.51,w*.134,2.24,.09,accent)
    if t=='shrine':
        box(0,.52,0,w*.53,.67,d*.45,'steel')
        drum(0,1,0,w*.33,.29,8,'gold')
        drum(0,1.42,0,.04,.66,6,'glimmer',ratio=8.86)
        drum(0,2.07,0,.355,.65,6,'mint',ratio=.1)
        octagon(0,1.77,-.28,.91,.105,'gold')
        for i in [-1,1]:lamp(i*w*.39,2.13,d*.41,1.02)
        bladeRoof(w,d,2.85,cap,shadow,'brass')
    else:
        box(0,.67,d*.235,w*.83,.91,.77,accent)
        box(0,1.15,d*.235,w+.1,.125,.97,'pine')
        for j in range(2):
            z=d*(.14+j*.19)
            for i in range(5):
                h=rnd.uniform(.16,.35);x=(i-2)*w*.147
                color=rnd.choice(['mint','ruby','glass','lilac','sun','moss'])
                drum(x,1.22+h*.5,z,.111,h,6,color)
                drum(x,1.22+h+.06,z,.059,.16,6,'brass')
        if t=='stall':
            box(0,2.8,-.31,w+.35,.19,d-.3,cloth)
            awning(w+.51,0,2.88,d*.5-.51,cloth)
            lamp(-w*.33,2.11,d*.5,1.05)
        else:
            for i in range(4):box(0,2.84+i*.31,0,(w+.44)*(1-i*.21),.36,(d+.45)*(1-i*.21),cap if i%2 else shadow)
            box(0,4.15,0,.17,.74,.17,'gold')
            rune(0,2.88,d*.5+.31,'glimmer',0)
            for i in [-1,1]:box(i*w*.5,1.64,0,.115,2.6,d*.76,'pine')
def streetlight(q):
    drum(0,.22,0,.35,.48,8,'slate')
    drum(0,.5,0,.28,.17,8,'brass')
    drum(0,1.97,0,.11,3.01,8,'joint')
    for y in (1.27,2.58,3.41):drum(0,y,0,.155,.145,8,'gold')
    beam((0,2.71,0),(0,3.61,.73),.096,'brass')
    box(0,3.58,.39,.136,.153,1.46,'joint')
    box(0,3.43,1,.11,.4,.11,'brass')
    lamp(0,2.89,1,1.55)
    box(.01,2.58,-.33,.1,1.46,.59,'red' if q['color']%2 else 'copper')
    for s in [-1,1]:box(.08*s,2.58,-.36,.062,.38,.34,'gold',Matrix.Rotation(.76,3,'X'))
def arch(q):
    # Brass sun gate with a wide, unobstructed pedestrian span.
    w=q['w']
    for k in [-1,1]:
        x=k*w*.5
        for y,h,b,m in [(.33,.88,1.58,'basalt'),(.91,.24,1.47,'brass'),(3.82,5.69,1.09,'slate'),(6.33,.34,1.67,'steel'),(6.66,.31,1.92,'brass'),(7.19,1.15,1.31,'brick')]:
            box(x,y,0,b,h,b,m)
        for j in range(4):box(x,1.68+j*1.18,0,1.22,.13,1.22,'gold')
        for side in [-1,1]:
            box(x,3.67,side*.58,.42,4.86,.13,'joint')
            box(x,3.67,side*.68,.13,4.48,.09,'glimmer')
            beam((x,4.51,side*.53),(k*(w*.5-2.47),6.83,side*.53),.43,'brass')
            lamp(x-k*.94,4.27,side*.88,1.31)
        for i in range(4):box(x,7.98+.37*i,0,1.91-.43*i,.45,1.91-.43*i,'jade' if i%2 else 'copper')
        drum(x,9.61,0,.252,1.36,6,'gold',ratio=.11)
    for y,h,ww,d,m in [(6.51,.18,w+1.42,1.24,'gold'),(6.99,.82,w+1.5,1.22,'slate'),(7.45,.22,w+1.78,1.33,'brass'),(7.76,.31,w+1.1,1.12,'jade')]:
        box(0,y,0,ww,h,d,m)
    for s in [-1,1]:
        for j in [-1,1]:
            box(j*(w*.5-1.16),5.42,s*.77,1.29,2.73,.103,'red' if j==1 else 'cerulean')
            box(j*(w*.5-1.16),4.23,s*.85,1.32,.18,.11,'gold')
            box(j*(w*.5-1.16),5.28,s*.865,.68,.68,.12,'cream',Matrix.Rotation(pi/4,3,'Z'))
        drum(0,7.27,s*.78,1.24,.25,12,'joint','z')
        octagon(0,7.27,s*1.02,1.19,.19,'gold',12)
        octagon(0,7.27,s*1.08,.76,.13,'glimmer')
        box(0,7.27,s*1.135,.66,.66,.17,'sun',Matrix.Rotation(pi/4,3,'Z'))
        for j in [-1,1]:
            box(j*(w*.23),6.99,s*.66,w*.21,.118,.08,'cream')
    drum(0,8.81,0,.22,2.37,8,'brass',ratio=.1)
    beacons.append([ox,oy+9.78,oz,tag])

beacons=[];stacks=[];objects=[];extra=[]
def add_lot(tag,x,y,z,face,t,w=1,color=0):
    extra.append(dict(id=tag,x=x,z=z,y=y,face=face,type=t,color=color,w=w,seed=332+len(extra)))
# Bridgehead lanterns and two freestanding gates across broad promenades.
for side in [-1,1]:
    for i,z in enumerate([.22,6.15,12.31,18.4,24.48]):
        add_lot('L'+str(len(extra)+1).zfill(3),-10.08+side*5.31,-3.954,z,1 if side==-1 else 3,'lantern',color=i%2)
add_lot('A001',-10.08,-3.96,-4.1,0,'arch',10.31)
add_lot('A002',-70.63,2.67,-64.43,0,'arch',10.62)
kitfile=open(folder/'K.mesh','wb')
for q in lots+extra:
    ox,oy,oz=q['x'],q['y'],q['z']
    tag=q['id'];rnd=random.Random(q['seed'])
    sa=round(sin(q['face']*pi*.5));ca=round(cos(q['face']*pi*.5))
    vs=[];fs=[];slots=[];primitive_tris=[]
    if q['type']=='lantern':streetlight(q)
    elif q['type']=='arch':arch(q)
    elif q['type'] in ('stall','shrine','kiosk'):booth(q)
    else:building(q)
    name=tag+' · '+labels[q['type']]
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(vs,[],fs)
    if mesh.validate(verbose=False):raise ValueError(name+' invalid mesh')
    used=list(dict.fromkeys(slots))
    lookup={n:i for i,n in enumerate(used)}
    for n in used:mesh.materials.append(materials[n])
    mesh.polygons.foreach_set('material_index',np.array([lookup[n] for n in slots],dtype=np.int32))
    mesh.update();mesh.calc_loop_triangles()
    ob=bpy.data.objects.new(name,mesh);collections[q['type']].objects.link(ob)
    ob['role']='destructible';ob['module']=q['type']
    co=np.empty((len(mesh.vertices),3),np.float32);mesh.vertices.foreach_get('co',co.ravel())
    co=co[:,[0,2,1]].copy();co[:,2]*=-1
    triangles=np.empty((len(mesh.loop_triangles),3),np.uint32)
    mesh.loop_triangles.foreach_get('vertices',triangles.ravel())
    mi=np.empty(len(triangles),np.int32);mesh.loop_triangles.foreach_get('material_index',mi)
    indices=np.array([list(materials).index(n) for n in used],dtype=np.uint16)[mi]
    assert sum(primitive_tris)==len(indices)
    objects.append(dict(name=name,kind=q['type'],tag=tag,vertices=len(co),faces=len(indices),offset=kitfile.tell(),site=q,primitives=primitive_tris))
    co.tofile(kitfile);triangles.tofile(kitfile);indices.tofile(kitfile)
    if len(indices)%2:kitfile.write(b'\0\0')
kitfile.close()
(folder/'K.json').write_text(json.dumps(dict(materials=palette,items=objects,stacks=stacks,beacons=beacons),ensure_ascii=False,separators=(',',':')),encoding='utf8')
scene.world=bpy.data.worlds.new('熔城日光')
scene.world.color=(.33,.43,.58)
scene.view_settings.view_transform='Standard'
# Keep the new editable ward self-contained. No external scripts or libraries.
bpy.ops.wm.save_as_mainfile(filepath=str(folder/'Starforge.blend'),compress=True)
print('kit',len(objects),'modules',len(stacks),'chimneys',len(beacons),'beacons',sum(o['faces'] for o in objects),'triangles')
