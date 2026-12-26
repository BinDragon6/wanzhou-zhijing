# The honey vault | quarter-sawn walnut, blued bands, amber seal
start('Base')
velvet='32213E';velour='58284D';navy='152945';lapis='244B6D';darkwood='572929';amber='F89013'
def frame(z,x,y,b,h,c,e=.005):
    for f in [-1,1]:
        box((0,f*(y-b*.5),z),(x*2,b,h),c,e)
        box((f*(x-b*.5),0,z),(b,2*(y-b),h),c,e)
def key(x,y,z,co,scale=1):
    diamond((x,y,z),.026*scale,.038*scale,.01,co,.003)
def scroll(y,points,sgn,co,w=.008):
    tube([(sgn*x,y,z) for x,z in points],w,co,6,False)
def span_plate(poly,y,dep,co,s=1,edge=.003):
    plate([(x*s,z) for x,z in poly],y,dep,co,edge)
zone('Carcase and feet')
for s in [-1,1]:
    for t in [-1,1]:
        x,y=.459*s,.271*t
        lathe((x,y,0),[(0,.075),(.016,.083),(.033,.079),(.067,.063),(.082,.085),(.105,.083)],[old,gold,brass,old,gold],8,sm=False,phase=pi/8)
box((0,0,.101),(1.109,.665,.09),darkwood,.013)
frame(.099,.567,.344,.055,.072,navy,.01)
frame(.079,.571,.348,.043,.018,gold,.004)
frame(.132,.558,.341,.041,.019,brass,.003)
for s in [-1,1]:
    for j in range(4):
        z=.177+j*.081
        box((0,s*.299,z),(1.064,.054,.081),['864427','AE5831','9B482B','793724'][j],.0041)
        box((s*.517,0,z),(.052,.55,.081),['8C412A','B65B31','9B4B2A','84412B'][j],.004)
    box((0,s*.269,.294),(.982,.014,.301),velvet,.004)
    box((s*.488,0,.294),(.014,.539,.301),velvet,.004)
    for t in [-1,1]:
        box((.508*s,.295*t,.292),(.086,.099,.344),navy,.009)
        box((.534*s,.319*t,.291),(.039,.058,.313),gold,.006)
        box((.536*s,.32*t,.17),(.05,.064,.082),brass,.006)
    for x in [-.364,.364]:
        box((x,s*.329,.295),(.092,.037,.321),navy,.006)
        for dx in [-.038,.038]:
            box((x+dx,s*.348,.295),(.009,.008,.302),gold,.002)
        for z in [.178,.268,.386]:
            bolt((x,s*.35,z),.014,Y*s,gold,7)
    for x in [-.491,.491]:
        for z in [.184,.382]:bolt((x,.345*s,z),.014,Y*s,sun)
frame(.446,.559,.345,.071,.048,navy,.005)
frame(.432,.562,.347,.023,.012,gold,.002)
frame(.468,.56,.346,.054,.012,brass,.002)
zone('Velvet well')
box((0,0,.154),(.976,.546,.037),velour,.01)
frame(.176,.471,.259,.011,.007,brass,.002)
for s in [-1,1]:
    for j in range(4):
        box((s*(.066+.118*j),0,.174),(.114,.502,.009),['48203E','50213F'][j%2],.003)
zone('Bail handles')
for s in [-1,1]:
    for t in [-1,1]:
        p=V((s*.545,t*.122,.32))
        disc(p,.058,.026,navy,10,.005,X,False)
        disc(p+X*s*.012,.041,.026,brass,10,.004,X,False)
        bolt(p+X*s*.032,.018,X*s,sun)
    tube([(s*x,y,z) for x,y,z in [(.555,-.119,.32),(.581,-.119,.315),(.582,-.103,.25),(.58,-.071,.228),(.58,.071,.228),(.582,.103,.25),(.581,.119,.315),(.555,.119,.32)]],.0136,gold,8)
    rod((s*.58,-.071,.228),(s*.58,.071,.228),.020,navy,10,.004)
zone('Engraved apron')
for s in [-1,1]:
    # Split palmette growing out from the lock, filigree is relief geometry.
    span_plate([(.061,.384),(.188,.397),(.289,.353),(.309,.238),(.264,.173),(.126,.209)],-.336,.019,navy,s,.005)
    scroll(-.345,[(.081,.249),(.169,.304),(.223,.315),(.266,.294),(.265,.255),(.237,.24),(.214,.251),(.223,.271)],s,gold,.009)
    span_plate([(.093,.287),(.138,.354),(.214,.367),(.176,.326),(.14,.323)],-.35,.017,gold,s)
    span_plate([(.148,.267),(.185,.276),(.207,.227),(.247,.201),(.178,.216)],-.35,.019,brass,s)
    span_plate([(.186,.333),(.244,.355),(.289,.321),(.251,.325),(.232,.333)],-.351,.018,sun,s)
    diamond((s*.164,-.36,.335),.016,.022,.015,azure,.002)
    key(.413*s,-.337,.282,gold,.73)
    for end in [-1,1]:
        q=[(.323,.191),(.366,.22),(.413,.191),(.442,.143),(.299,.143)]
        if end>0:q=[(x,.57-z) for x,z in q]
        span_plate(q,-.357,.03,gold,s)
        bolt((s*.366,-.36,.179 if end<0 else .394),.012,F,old)
    for i in range(2):
        box((s*.359,.351,.392+i*.036),(.103,.027,.041),brass,.004)
        bolt((s*.359,.365,.392+i*.036),.01,Y,sun)
zone('Keeper')
plate([(-.095,.36),(-.113,.281),(0,.148),(.113,.281),(.095,.36)],-.345,.038,old,.006)
diamond((0,-.364,.272),.078,.107,.042,gold,.005)
disc((0,-.374,.273),.022,.01,ink,10)
plate([(-.009,.269),(-.017,.226),(.017,.226),(.009,.269)],-.379,.012,ink)
# Back hinge pin belongs to the stationary carcass. Alternating knuckles go with the lid.
for s in [-1,1]:
    rod((s*.36-.103,.353,.48),(s*.36+.103,.353,.48),.015,old,10,.002)
    for a in [-.073,.073]:
        disc((s*.36+a,.353,.48),.029,.056,gold,12,.004,X)
        box((s*.36+a,.346,.452),(.047,.042,.059),brass,.006)
start('Lid',(0,.353,.48),'Base')
zone('Steam bent staves')
def arch(t,r=0):return (-cos(t)*(.329+r),.488+sin(t)*(.244+r))
def dome(x,w,t0,t1,r0,r1,co,n=14):
    pp=[t0+(t1-t0)*i/n for i in range(n+1)]
    rings=[]
    for a in pp:
        rings.append([V((x+u,*arch(a,r))) for u,r in [(-w/2,r0),(w/2,r0),(w/2,r1),(-w/2,r1)]])
    shell(rings,co,False)
for j in range(13):
    t0=pi*j/13;t1=pi*(j+1)/13
    dome(0,1.05,t0+.001,t1-.001,-.028,0,['894123','AD572B','9C492C','BA6537','93442A','B35D31'][j%6],2)
dome(0,.998,0,pi,-.036,-.027,navy,22)
for s in [-1,1]:
    def endwall(x,r,dep,c,edge=.003):
        prism([(x*s,*arch(a,r)) for a in [j*pi/16 for j in range(17)]],(dep*s,0,0),c,edge)
    endwall(.492,-.003,.051,wood)
    endwall(.544,-.029,.009,navy)
    dome(s*.549,.017,0,pi,-.039,.008,gold,16)
    dome(s*.551,.014,0,pi,-.074,-.061,brass,14)
    for j in range(5):
        a=.37+j*.6
        y,z=arch(a,-.05)
        bolt((s*.559,y,z),.012,X*s,gold,7)
    for j in [-1,1]:
        prism([(s*.551,j*y,z) for y,z in [(.004,.523),(.118,.597),(.176,.58),(.112,.56),(.072,.521)]],(s*.009,0,0),gold,.003)
    facet((s*.556,0,.57),.046,.035,.015,amber,s*X,4)
    for x in [.36,.506]:
        w=.096 if x==.36 else .069
        dome(s*x,w,0,pi,-.01,.019,navy,18)
        for k in [-1,1]:dome(s*x+k*(w/2-.005),.011,0,pi,.015,.026,gold,18)
        for a in [.16,.644,1.19,1.91,2.48,2.97]:
            y,z=arch(a,.019)
            bolt((s*x,y,z),.014,V((0,-cos(a)*.244,sin(a)*.329)).normalized(),gold,7)
    # Interior ribs
    dome(s*.358,.031,0,pi,-.043,-.034,brass,16)
    disc((s*.36,.353,.48),.029,.082,brass,12,.003,X)
    box((s*.36,.344,.519),(.073,.036,.087),gold,.005)
    bolt((s*.36,.362,.537),.012,Y,old)
    box((0,s*.326,.499),(1.111,.048,.055),navy,.006)
    box((0,s*.347,.484),(1.112,.015,.014),gold,.003)
zone('Amber sun latch')
plate([(-.136,.51),(-.109,.428),(-.06,.345),(0,.31),(.06,.345),(.109,.428),(.136,.51),(0,.624)],-.379,.025,gold,.009)
diamond((0,-.389,.469),.148,.159,.034,navy,.008)
diamond((0,-.407,.469),.122,.145,.034,brass,.005)
diamond((0,-.417,.469),.103,.122,.026,sun,.005)
diamond((0,-.425,.469),.088,.106,.017,old,.004)
facet((0,-.432,.469),.077,.093,.043,'F77B0C',F,8)
for i in range(4):
    t=i*pi/2
    bolt((.111*sin(t),-.408,.469+.13*cos(t)),.012,F,sun)
for s in [-1,1]:
    for i in range(3):
        x=s*(.117+i*.069);y=-.336+i*.001;z=.531+i*.012
        p=[(x,y,z),(x+s*.02,y,z+.039),(x+s*.064,y+.033,z+.067),(x+s*.054,y+.006,z+.017)]
        prism(p,(0,.026,0),gold,.003)
    # Studs follow the actual arch above.




zone('Astral marquetry')
def surface(x,a,r):return V((x,*arch(a,r)))
# A compass on both sides of the curved lid. Sample the actual inner shell
# for each point, so the gilding follows the arch when Lid rotates.
def star(cx,a0,dr,outer,inner,c,k,inv):
    rr=[]
    for h,f in [(0,1),(.0028,1),(.005,.87)]:
        row=[]
        for i,a in enumerate(points(k*2)):
            r=(outer if i%2==0 else inner)*f
            row.append(surface(cx+cos(a)*r,a0+sin(a)*r/.31,dr+h*inv))
        rr.append(row)
    shell(rr,c,False)
for side in [1,-1]:
    rad=.0002 if side>0 else -.036
    for r,w,c in [(.112,.0055,brass),(.103,.0025,sun)]:
        pp=[surface(r*cos(a),pi*.5+r*sin(a)/.31,rad+side*.002) for a in points(32)]
        tube(pp,w,c,5,True,True)
    star(0,pi*.5,rad,.135,.044,gold,8,side)
    star(0,pi*.5,rad+side*.005,.092,.026,navy,4,side)
    star(0,pi*.5,rad+side*.0086,.053,.025,sun,4,side)
    for s in [-1,1]:
        for j in range(3):
            x=s*(.171+.049*j)
            star(x,pi*.5,rad,.018 if j!=1 else .029,.008,gold,4,side)
        for d in [-1,1]:
            line=[surface(s*x,pi*.5+d*h,rad+side*.003) for x,h in [(.117,.194),(.182,.173),(.239,.23),(.278,.344)]]
            tube(line,[.001,.005,.004,.0006],gold,5,False)
# Long, tapered grain strokes on the bent walnut slats
zone('Quarter-sawn grain')
for j in range(13):
    for k in range(3):
        mid=rng(-.255,.247);l=min(.316-abs(mid),rng(.05,.19));a=pi*(j+[.21,.68,.83][k])/13
        path=[surface(mid+l*(i-3)/3,a+.009*sin(i*.81+j),.00002) for i in range(7)]
        ribbon(path,[.0001,.0011,.0018,.002,.0014,.001,.0001],.00055,tint(['894123','AD572B','9C492C','BA6537','93442A','B35D31'][j%6],.68 if k!=1 else 1.38),V((0,-cos(a)*.244,sin(a)*.329)))
use('Base');zone('Back escutcheon')
for i in range(4):
    z=.177+i*.081
    for j in range(3):
        x=rng(-.178,.163);w=rng(.064,.135);h=z+rng(-.026,.023)
        ribbon([(x+w*(t-2)/2,.3264,h+.003*sin(t*1.77+i)) for t in range(5)],[.0004,.0018,.0021,.0013,.0001],.0004,'874026' if j!=1 else 'BC6939',Y)
diamond((0,.327,.291),.155,.129,.019,brass,.005)
diamond((0,.342,.291),.123,.094,.018,navy,.005)
diamond((0,.354,.291),.064,.052,.013,gold,.004)
for s in [-1,1]:
    scroll(.331,[(s*.115,.242),(s*.186,.281),(s*.22,.325),(s*.279,.328)],1,gold,.006)
    bolt((s*.212,.327,.247),.014,Y,brass,7)


