"""曜蚀天枭 • Articulated owl. Author in metres facing the player, Z up in Blender.
Run with blender -b --factory-startup -P forge.py -- <new revision>."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
sys.dont_write_bytecode=True
from owl_geometry import *
# All control triples below are (horizontal, height, front), independent of Blender axes.
def P(x,h,f=0):return V((x,-f,h))
def side(s):
    return lambda x,h,f=0:P(s*x,h,f)
def cut(s,path,f,depth,c,e=0):
    plate([(x*s,h) for x,h in path],-f,depth,c,e)
def strips(path,ww,dd,c,normal=F):
    # section-by-section crown chamfer, central rib and recessed back
    rings=[]
    for i,p in enumerate(path):
        d=(path[min(len(path)-1,i+1)]-path[max(0,i-1)]).normalized()
        u=normal.cross(d).normalized() if normal is not None else (-X+d*d.x).normalized()
        v=d.cross(u)
        a=ww[i]*u;b=dd[i]*v
        rings.append([p+a*.96-b*.35,p+a,p+a*.72+b*.68,p+b,p-a*.72+b*.68,p-a,p-a*.96-b*.35,p-b*.8])
    shell(rings,c,False)
def rail(pts,ww,thick,c,n=F):
    ribbon(pts,ww,thick,c,n)
def almond(p,q,w,thick,c,normal=F):
    d=q-p;u=d.cross(normal).normalized()*w;k=normal*thick
    m=p+d*.46
    add([p,m+u,q,m-u,m+k,m-k],[(i,(i+1)%4,4) for i in range(4)]+[(i,5,(i+1)%4) for i in range(4)],c)
def plume(root,bend,end,w,col,edge=None,mark=None,th=.072,back=False,style=0,rib=None):
    # Hand-set quadratic spine, lenticular section, ridge and tapered barb edges.
    n=Y if back else F
    pts=[];rr=[];spine=[];bord=[]
    ts=(0,.18,.39,.58,.75,.89,1)
    for j,t in enumerate(ts):
        p=(1-t)**2*root+2*(1-t)*t*bend+t*t*end
        d=((1-t)*(bend-root)+t*(end-bend)).normalized()
        u=P(d.z, -d.x,0).normalized()
        if end.x<0:u=-u
        a=(.41,.78,1,.978,.766,.397,.028)[j]*w
        b=(.63,.91,1,.92,.71,.48,.10)[j]*th
        pts.append(p)
        rr.append([p-u*(a*.98)-n*(.32*b),p-u*a,p-u*(a*.88)+n*(.34*b),p+u*(a*.015)+n*b,
                   p+u*(a*.83)+n*(.41*b),p+u*(a*.99),p+u*(a*.94)-n*(.30*b),p-n*(.70*b)])
        spine.append(rr[-1][3]);bord.append(rr[-1][1])
    mul=(.54,.68,.80,1.05,1.15,.88) if style==0 else (.64,.87,1.04,1.10,1.00,.88)
    def bands(j,i):
        if style==2 and j in (3,4):return tint(peacock,(.40,.81,.67,.88,.61,.48,.60,.79)[i])
        if style==3 and j in (3,4):return tint(peacock,(.71,.89,1.26,1.14,.91,.63,.84,.76)[i])
        return tint(col,mul[j]*(.38,1.29,.81,1.13,.61,.44,.65,.72)[i])
    shell(rr,bands,False)
    if style==2:
        for sign in [1,-1]:
            crest=spine if sign==1 else [r[-1] for r in rr]
            surf=[crest[3].lerp(crest[4],.08),crest[4],crest[5],crest[5].lerp(crest[6],.44)]
            rail(surf,[.004,w*.315,w*.14,.002],.016,ivory,n*sign)
    if edge:
        # stepped leading edge of the quill; root is buried in its overlapping cover
        rail(bord,[w*t for t in (.05,.09,.105,.10,.086,.065,.012)],.013,edge,n)
    if rib:
        rail(spine[:6],[w*t for t in (.035,.085,.075,.05,.027,.006)],.012,rib,n)
    if mark:
        # A split teardrop set directly on the central crest
        m=[spine[2].lerp(spine[3],.3),spine[3],spine[4],spine[5],spine[5].lerp(spine[6],.62)]
        rail(m,[w*k for k in (.016,.125,.224,.114,.008)],.016,mark,n)
    return spine
ivory='+FFEEC6';bone='+E5C88E';frost='DBF2E4';night='172343';abyss='0C142D'
navy='213461';deepblue='234876';petrol='105074';turq='107E93';peacock='139FAD';lagoon='37C2BA'
opal='~64FFF0';cyan='~37DFEA';ruby='~FFAD22';gilt='+E7A346';pale='+FFDF91';bronze='+96522E';silk='FFEDCE'
start('Owl')
start('Body',O,'Owl')
zone('Heartwood • keel')
lathe(O,[(-1.06,.16,.19),(-.94,.38,.35),(-.69,.58,.47),(-.31,.74,.55),(.09,.805,.58),(.42,.78,.51),(.66,.57,.41),(.74,.32,.32)],lambda j,i:tint(navy,[.58,.73,.76,.84,.90,.74,.68][j]),24,Z,True,pi/24)
# shouldered wing frames with joint socket and protective back
for s in [-1,1]:
    a=side(s)
    zone('Scapular bearings')
    ball(a(.67,.375,-.075),(.312,.305,.328),abyss,14,8)
    disc(a(.726,.392,.13),.227,.155,bronze,16,.019)
    for i in range(4):
        t=i/3
        plume(a(.39+.22*t,.43-.28*t,.30),a(.74+.11*t,.34-.39*t,.39),a(.91-.13*t,-.15-.62*t,.13),.135, [petrol,turq,deepblue,navy][i],gilt if i==0 else None,th=.087)
    zone('Ruff • collar')
    for i,(u,v,w) in enumerate([(.69,-.45,.15),(.556,-.61,.16),(.40,-.76,.16),(.204,-.88,.148)]):
        plume(a(u*.78,.39-i*.105,.37+i*.043),a(u+.034,.19-i*.14,.505+i*.027),a(u,v,.36+i*.057),w,[turq,peacock,petrol,deepblue][i],bone if i==1 else None,th=.071,style=1)
    for i,(u,v) in enumerate([(.78,-.20),(.64,-.32),(.495,-.39)]):
        plume(a(.43-i*.13,.59,.39+i*.048),a(u,.37,.5+i*.05),a(u,v,.405+i*.053),.121,[ivory,petrol,ivory][i],gilt if i!=1 else None,th=.066)
    zone('Back • saddle')
    for j in range(3):
        for i in range(3):
            xx=.11+.205*i
            plume(a(xx*.79,.55-.31*j,-.459+i*.064),a(xx+.045,.22-.25*j,-.67+.10*i),a(xx*.87+.13,-.29-.34*j+.105*i,-.54+.065*i+.07*j),.155,[deepblue,petrol,turq][2-j],gilt if j==0 and i==2 else None,th=.075,back=True)
zone('Spinal • interlocking plates')
for j in range(3):
    h=.225-.283*j
    f=-.64+.024*j
    for s in [-1,1]:
        a=side(s)
        plume(a(.248,h+.152,f+.082),a(.205,h+.039,f-.06),a(.005,h-.153,f+.006),.071,[gilt,turq,deepblue][j],None,None,.039,back=True,style=1)
zone('Sternum • lower plates')
for i in range(3):
    z=-.45-i*.19
    for s in [-1,1]:
        a=side(s)
        plume(a(.255-i*.045,z+.38,.535-i*.036),a(.17,z+.08,.607-.06*i),a(.012,z-.09,.53-i*.064),.135,[turq,petrol,navy][i],bone if i==1 else None,th=.055)
zone('Pectoral • sun cage')
C=P(0,.08,.664)
disc(C+Y*.13,.45,.24,abyss,24,.034)
hoop(C+Y*.044,.434,.071,.10,gilt,24,F,.014)
hoop(C+Y*.006,.379,.066,.076,night,24,F,.01)
hoop(C+F*.043,.321,.030,.062,ivory,24,F,.008)
for k,u in enumerate(points(12)):
    d=X*sin(u)+Z*cos(u);w=X*cos(u)-Z*sin(u)
    p=C+d*.375+F*(.047 if k%3==0 else .030)
    if k%3==0:
        almond(p-d*.105,p+d*.168,.082,.058,gilt)
        almond(p-d*.058+F*.05,p+d*.088+F*.046,.035,.019,ivory)
    else:bolt(p,.027,F,pale)
start('Core',C,'Body')
zone('Prismatic heart')
disc(C+F*.027,.293,.081,'0B595F',16,.016)
facet(C+F*.068,.242,.265,.151,'~0ECCB4',F,10)
hoop(C+F*.123,.226,.016,.017,opal,20,F)
# A four-point iris separates the white heart from its turquoise outer facets.
diamond(P(0,.08,.893),.109,.187,.056,'0A6874',.009)
diamond(P(0,.08,.900),.088,.157,.033,pale,.006)
facet(P(0,.08,.901),.073,.134,.017,opal,F,4)
for s in [-1,1]:
    a=side(s)
    almond(a(.098,.08,.881),a(.182,.08,.844),.026,.019,opal)
# At the wrist, the fan rides on the secondary axle, behind the forearm.
for s,hand in [(-1,'L'),(1,'R')]:
    a=side(s)
    start('Wing'+hand,a(.682,.395,-.072),'Owl')
    zone('Arm • long arch')
    path=[a(*p) for p in [(.565,.395,-.077),(.89,.497,-.08),(1.28,.56,-.113),(1.74,.716,-.078),(2.17,.88,-.027),(2.39,1.025,-.013)]]
    strips(path,[.196,.287,.25,.24,.192,.075],[.22,.253,.242,.194,.178,.097],lambda j,i:tint(night,(.74,.81,1,1.1,.86,.74,.66,.71)[i]))
    # Vanes descend from the leading spar, fanning in progressively shallower arcs.
    zone('Secondaries • flight')
    for j,(x,h) in enumerate([(.855,-.87),(1.13,-1.03),(1.43,-1.09),(1.77,-1.075),(2.12,-.994),(2.45,-.87),(2.72,-.681)]):
        u=.751+j*.193;z=.389+.059*j
        plume(a(u,z,-.11),a(.52*u+.48*x+.144,.40*h+.23*z,-.11-.011*j),a(x,h,-.38-.035*j),.204+.012*j,[navy,deepblue,petrol,deepblue,petrol,deepblue,navy][j],gilt if j in [1,4] else None,None,.085,style=2 if j in (1,4) else 0,rib=turq)
    zone('Greater coverts')
    for j,(x,h) in enumerate([(1.016,-.38),(1.255,-.565),(1.52,-.628),(1.803,-.588),(2.1,-.479),(2.395,-.33),(2.689,-.106)]):
        u=.735+.201*j;z=.515+.057*j
        plume(a(u,z,.021),a(x-.048,h*.35+.31,.102),a(x,h,-.02-.014*j),.194,[turq,peacock,petrol,turq,peacock,petrol,turq][j],None,None,.085,style=1,rib=lagoon if j%2 else None)
    zone('Mantle • overlapping lames')
    for j in range(6):
        u=.775+j*.215;z=.534+.028*j+.011*j*j
        plume(a(u,z,.162),a(u+.27,z+.026,.265),a(u+.54,z-.566+.038*j,.166),.167,[petrol,deepblue,turq,petrol,deepblue,turq][j],bone if j in [0,3] else None,th=.079,style=2 if j in (1,4) else 1)
        plume(a(u,z,-.235),a(u+.24,z-.1,-.34),a(u+.455,z-.72+.045*j,-.333),.179,[turq,deepblue,petrol][j%3],gilt if j in [1,4] else None,th=.065,back=True)
    # Armoured leading edge and long gold pinstripe.
    zone('Leading edge • bow')
    q=[a(*p) for p in [(.633,.49,.12),(.86,.628,.141),(1.207,.701,.152),(1.645,.826,.117),(2.052,1.009,.09),(2.39,1.115,.05)]]
    strips(q,[.087,.186,.148,.129,.102,.026],[.106,.16,.153,.127,.079,.024],lambda j,i:tint([navy,petrol,turq,peacock,lagoon][j],(.48,.77,1.28,1,.74,.59,.61,.54)[i]))
    rail([p+Z*d+F*t for p,d,t in zip(q,[.082,.175,.136,.116,.09,.023],[.03,.057,.054,.04,.025,.003])],[.029,.055,.043,.035,.034,.005],.027,gilt)
    rail([p+F*t for p,t in zip(q,[.11,.16,.154,.134,.08,.024])],[.02,.056,.034,.026,.014,.003],.021,ivory)
    # Proud shoulder medallions, inset and pinned into the armour.
    zone('Epaulet • eclipse locks')
    p=a(.981,.443,.258)
    disc(p,.254,.138,night,16,.024)
    hoop(p+F*.066,.221,.034,.071,gilt,16,F,.009)
    disc(p+F*.08,.176,.041,petrol,12,.008)
    facet(p+F*.099,.115,.144,.07,lagoon,F,6)
    for k in range(4):
        t=pi*.5*k+pi*.25
        bolt(p+P(.192*cos(t),.192*sin(t),.105),.021,F,ivory,6)
    start('WingTip'+hand,a(2.067,.791,-.069),'Wing'+hand)
    zone('Carpal • fan')
    ball(a(2.133,.819,-.049),(.319,.233,.242),petrol,12,7)
    # Distinct fingertip lengths and leading edge bends. The outer feathers twist aft.
    tips=[(4.008,1.955,3.245,1.126),(3.966,1.493,3.299,.846),(3.894,1.056,3.244,.53),(3.80,.624,3.09,.285),(3.613,.204,2.998,.049),(3.393,-.178,2.89,-.128),(3.11,-.504,2.665,-.273),(2.825,-.76,2.349,-.445)]
    zone('Primaries • eight blades')
    for j,(x,h,bx,bh) in enumerate(tips):
        t=j/7
        root=a(2.014-.116*t,.917-.328*t,-.06-.096*t)
        end=a(x,h,-.25-.409*t)
        w=[.182,.197,.207,.218,.219,.227,.219,.208][j]
        plume(root,a(bx,bh,-.135-.26*t),end,w,[turq,petrol,deepblue,navy,deepblue,petrol,deepblue,navy][j],pale if j in (0,3,6) else None,cyan if j in (0,1,2,4,6) else None,.083,style=2 if j in (3,7) else 0,rib=bone if j in (0,3,6) else turq)
    zone('Outer coverts • scallops')
    for j,(x,h) in enumerate([(3.417,1.38),(3.339,1.024),(3.233,.681),(3.119,.372),(2.971,.074),(2.778,-.174),(2.571,-.391)]):
        v=.93-.055*j
        plume(a(1.995,v,.002),a(x*.64+.867,v*.32+.68*h-.138,.114-.021*j),a(x,h,-.086-.025*j),.165+.004*j,[lagoon,peacock,turq,petrol,turq,peacock,petrol][j],ivory if j in (0,4) else None,None,.073,style=1,rib=gold if j in [0,4] else None)
        plume(a(2.01,v,-.189),a(x*.55+1.04,v*.55+.45*h,-.339),a(x-.08,h-.015,-.367-.034*j),.156,[turq,petrol,deepblue][j%3],bone if j in (0,4) else None,th=.071,back=True)
    zone('Carpal • cuffs')
    for j in range(5):
        plume(a(2.025,.852-.065*j,.062),a(2.398,.978-.188*j,.215),a(2.884-.078*j,1.107-.239*j,.075-.022*j),.139,[ivory,turq,petrol,deepblue,petrol][j],gilt if j in (0,3) else None,th=.072)
    p=a(2.179,.818,.255)
    disc(p-F*.049,.191,.202,night,16,.016)
    hoop(p+F*.059,.179,.037,.046,gilt,16,F,.009)
    facet(p+F*.054,.072,.108,.056,cyan,F,6)
    for k in [-1,1]:
        almond(p+P(k*.083,0,.075),p+P(k*.161,0,.075),.024,.016,pale)
    # Gilded pointed cap carries the spar contour across the rotating wrist
    plume(a(1.902,.885,.112),a(2.191,1.121,.216),a(2.703,1.156,.052),.106,petrol,pale,None,.068,style=1,rib=gilt)

# Rectrices grouped around a central long spear, all seated in the rump.
start('Tail',P(0,-.688,-.262),'Owl')
zone('Fan • rudder')
ball(P(0,-.762,-.245),(.395,.26,.279),navy,14,7)
for s in [-1,1]:
    a=side(s)
    for j,(x,h) in enumerate([(.796,-1.733),(.642,-1.959),(.466,-2.126),(.252,-2.242)]):
        plume(a(.23-.054*j,-.673,-.243),a(.569-.132*j,-1.327,-.658+.053*j),a(x,h,-.983+.077*j),.203,[petrol,deepblue,navy,turq][j],gilt if j in [1,3] else None,None,.081,style=2 if j==1 else 0,rib=peacock)
    for j,(x,h) in enumerate([(.556,-1.472),(.38,-1.677),(.176,-1.792)]):
        plume(a(.152,-.69,-.217),a(.5-.139*j,-1.277,-.356),a(x,h,-.48),.165,[peacock,turq,petrol][j],bone if j==1 else None,th=.063)
        plume(a(.142,-.66,-.381),a(.53-.17*j,-1.22,-.713),a(x,h+.043,-.87),.169,[turq,petrol,navy][j],th=.071,back=True)
plume(P(0,-.76,-.215),P(0,-1.523,-.261),P(0,-2.341,-.652),.195,deepblue,ivory,None,.099,style=3,rib=gilt)
plume(P(0,-.775,-.148),P(0,-1.207,-.19),P(0,-1.951,-.423),.152,petrol,None,None,.078,style=2,rib=gilt)
use('Body')
zone('Belly • pendent scales')
for i in range(3):
    h=-.409-.155*i
    f=.635-.052*i
    for s in [-1,1]:
        a=side(s)
        plume(a(.203-i*.031,h+.123,f-.035),a(.11,h+.045,f+.035),a(.009,h-.069,f-.014),.057,[gilt,peacock,bone][i],None,None,.035)
for s in [-1,1]:
    a=side(s)
    zone('Greaves • hind limb')
    A=a(.379,-.614,.082);B=a(.52,-.911,.15);D=a(.614,-1.138,.388)
    ball(A,(.254,.268,.261),night,12,7)
    rod(A,B,.201,petrol,12,.039,.171)
    ball(B,.158,abyss,12,6)
    rod(B,D,.137,bronze,10,.018,.092)
    rod(B.lerp(D,.15),B.lerp(D,.68),.144,gilt,10,.016,.118)
    rod(B.lerp(D,.61),B.lerp(D,.76),.131,ivory,10,.008,.124)
    disc(B+X*(s*.119),.104,.064,gilt,12,.01,axis=X)
    disc(B+X*(s*.16),.055,.03,night,10,.007,axis=X)
    for j in range(3):
        plume(a(.273+.119*j,-.448,.313),a(.357+.107*j,-.706,.391),a(.401+.145*j,-.923+.03*j,.29),.107,[petrol,turq,deepblue][j],bone if j==1 else None,th=.062)
    zone('Clutch • articulations')
    ball(D,(.164,.173,.119),night,12,6)
    for j in [-1,0,1]:
        u=.61+.128*j
        k=abs(j)
        b=a(u,-1.16+.043*k,.464)
        c=a(u+.101*j,-1.208+.052*k,.655-.073*k)
        e=a(u+.138*j,-1.305+.074*k,.751-.085*k)
        rod(D+X*(.045*s*j),c,.082,bronze,8,.013,.069)
        rod(b,c,.091,gilt,8,.01,.074)
        ball(c,.083,night,10,5)
        rod(c.lerp(e,.28),e,.078,gilt,8,.01,.062)
        disc(c+X*(s*.061),.04,.028,gilt,8,.004,axis=X)
        claw=[e.lerp(c,.112),e,a(u+.154*j,-1.414+.064*k,.779-.101*k),a(u+.124*j,-1.519+.078*k,.704-.11*k),a(u+.069*j,-1.556+.077*k,.569-.103*k)]
        tube(claw,[.062,.068,.05,.03,.0045],ivory,7,False)
    tube([D,a(.676,-1.219,.245),a(.696,-1.331,.19),a(.697,-1.417,.252)],[.081,.073,.049,.005],gilt,8,False)
# Disk mantle. A shallow face bowl, recessed amber irises and a swept eyebrow.
start('Head',P(0,.739,.139),'Owl')
zone('Cranium • occiput')
lathe(P(0,0,.146),[(.465,.241,.285),(.543,.478,.445),(.707,.675,.525),(.913,.792,.581),(1.14,.797,.563),(1.319,.738,.502),(1.459,.574,.415),(1.526,.37,.286),(1.558,.124,.119)],lambda j,i:tint(navy,[.43,.65,.82,.85,.94,.95,1.11,1.1][j]),24,Z,True,pi/24)
for s in [-1,1]:
    a=side(s)
    zone('Nape • layered mantle')
    for j in range(4):
        u=.07+.167*j
        plume(a(u,1.476-j*.032,-.102),a(u+.113,1.14,-.577+.036*j),a(u+.048,.637+.051*j,-.346+.041*j),.157,[deepblue,petrol,turq,petrol][j],gilt if j==2 else None,th=.089,back=True)
    zone('Crown • chased cap')
    # The seam from brow to occiput follows the turning skull, not the free dial.
    for j in range(3):
        u=.078+.148*j
        q=[a(*v) for v in [(u*.37,1.422-.022*j,.495-.026*j),(u*.84,1.545-.024*j,.31),
                           (u,1.566-.027*j,.126),(u*1.08,1.513-.031*j,-.112),
                           (u*.94,1.345-.034*j,-.321+.031*j),(u*.70,1.125+.055*j,-.476+.032*j)]]
        strips(q,[.085,.134,.142,.146,.131,.012],[.034,.063,.068,.067,.064,.012],lambda k,i:tint([petrol,navy,deepblue][j],[.5,.81,1,1.15,.91,.58,.49,.54][i]),normal=None)
        if j==1:
            tube([p+P(0,h,f) for p,h,f in zip(q,[.024,.05,.058,.044,.023,.005],[.021,.02,-.014,-.038,-.049,-.007])],[.01,.027,.024,.021,.016,.004],gilt,6,False)
    zone('Occipital • feather crest')
    plume(a(.044,1.432,-.277),a(.195,1.203,-.519),a(.426,.872,-.404),.113,petrol,bone,None,.057,back=True,style=1)
    plume(a(.062,1.344,-.403),a(.129,1.075,-.531),a(.247,.756,-.464),.092,deepblue,gilt,None,.051,back=True,style=1)
    zone('Tufts • swept horns')
    for j,(ux,uz) in enumerate([(.997,1.81),(1.022,1.597),(.99,1.385)]):
        plume(a(.403,1.151-.11*j,.114),a(.827,1.369-.091*j,.113),a(ux,uz,.04-.116*j),.177-.014*j,[turq,petrol,deepblue][j],gilt if j==0 else None,th=.13,style=1,rib=ivory if not j else None)
    for j,(ux,uz) in enumerate([(.925,.992),(.964,.763),(.869,.569),(.695,.435)]):
        plume(a(.536,1.254-.135*j,.31),a(.789,1.123-.15*j,.249),a(ux,uz,.12+.045*j),.142,[deepblue,petrol,turq,ivory][j],gilt if j in (1,3) else None,th=.113)
    zone('Facial disc • scalloped mask')
    o=a(.341,1.008,.603)
    # nested, fluted elliptical bowl; clipped inner sectors tuck behind the bridge
    def rose(r,t,h=0):
        dx=cos(t)*r;dz=sin(t)*r
        return o+a(dx*(.98 if dx<0 else 1.16),dz*(1 if dz>0 else 1.1),h-.23*dx)
    rr=[]
    for r,d in [(.211,-.112),(.37,-.157),(.411,-.059),(.393,.004),(.335,.059),(.261,.085),(.206,.081)]:
        rr.append([rose(r,t,d) for t in points(24)])
    shell(rr,lambda j,i:tint([navy,petrol,gilt,ivory,bone,night,abyss][j],1 if i%2 else .88),False,loop=True)
    for j in range(10):
        t=radians(29-17.2*j);u=t+.06
        v=.463+.036*sin(j*1.6)
        plume(rose(.234,u,.066),rose(.356,t,.067),rose(v,t-.134,-.019),.081,[bone,ivory,ivory,ivory,bone,ivory,ivory,bone,ivory,bone][j],None,None,.043,style=1)
    zone('Orbital escapement')
    o=a(.346,1.024,.708)
    disc(o,.267,.149,abyss,28,.021)
    hoop(o+F*.061,.25,.028,.047,gilt,24,F,.006)
    hoop(o+F*.087,.225,.039,.05,'111326',24,F,.01)
    # Convex amber optical element, black pupil and reflected twin glints.
    lathe(o,[(.082,.189),(.116,.184),(.147,.153),(.163,.116),(.169,.081)],lambda j,i:tint(ruby,[.42,.82,1.24,1.49][j]*(.81+.21*sin(i*2.14))),24,F,False)
    p=o+F*.158+P(-s*.014,-.007)
    ball(p,(.095,.049,.11),'0B1021',18,9)
    ball(p+P(-.036,.052,.039),(.032,.014,.032),'~FFFCD7',10,5)
    ball(p+P(.034,-.049,.041),(.012,.009,.012),'~FFE290',8,4)
    zone('Brow • blade')
    # Low inner corners and an upswept outer crest create a watchful expression.
    brow=[a(*v) for v in [(0,1.099,.884),(.159,1.174,.87),(.361,1.296,.827),(.618,1.385,.701),(.839,1.525,.543),(.995,1.757,.32)]]
    strips(brow,[.053,.127,.127,.096,.053,.009],[.034,.098,.092,.081,.047,.009],lambda j,i:tint([night,petrol,turq,petrol,deepblue][j],(.5,.81,1.05,1.15,.72,.49,.50,.66)[i]))
    rail([p+P(0,h,f) for p,h,f in zip(brow,[-.032,-.095,-.094,-.067,-.039,-.002],[.015,.055,.059,.048,.025,.006])],[.018,.051,.045,.041,.029,.004],.028,pale)
    rail([p+P(0,h,f) for p,h,f in zip(brow,[.015,.042,.052,.051,.026,.005],[.033,.087,.078,.061,.043,.006])],[.018,.036,.038,.028,.022,.004],.016,ivory)
    plume(a(.055,1.237,.697),a(.31,1.521,.524),a(.745,1.688,.291),.118,petrol,gilt,None,.078,rib=turq)
zone('Occipital • compass')
r=P(0,1.148,-.492)
diamond(r+Y*.002,.126,.243,.058,gilt,.011)
facet(r+Y*.061,.091,.179,.054,lagoon,Y,6)
zone('Beak • hooked maxilla')
# Taper turns under the raised cere. Width and forward reach change independently.
def bill(section,c):
    rr=[]
    for h,f,w,d in section:
        rr.append([P(x*w,h,f+y*d) for x,y in [(-1,-.47),(-.76,.48),(0,1),(.76,.48),(1,-.47),(0,-.92)]])
    shell(rr,lambda j,i:tint(c,[.61,.94,1.25,.76,.46,.39][i]*(1-.081*j)),False)
bill([(1.062,.814,.092,.107),(.967,.878,.159,.129),(.849,.936,.14,.131),(.736,.984,.078,.081),(.613,.967,.012,.024)],gilt)
bill([(.877,.818,.13,.123),(.713,.876,.091,.099),(.652,.905,.013,.043)],night)
for s in [-1,1]:
    a=side(s)
    almond(a(.081,.982,.962),a(.101,.912,.991),.016,.012,bronze)
    plume(a(.044,1.162,.847),a(.159,1.052,.813),a(.16,.795,.788),.067,ivory,None,None,.062)
zone('Diadem • crescent')
for s in [-1,1]:
    a=side(s)
    q=[a(.003,1.111,.883),a(.117,1.323,.741),a(.249,1.483,.563),a(.34,1.661,.438),a(.341,1.82,.36)]
    strips(q,[.041,.077,.066,.047,.004],[.038,.07,.049,.032,.005],lambda j,i:tint(gilt,[.62,.93,1.3,1,.74,.48,.51,.57][i]))
    almond(a(.285,1.436,.594),a(.543,1.731,.371),.045,.048,ivory)
diamond(P(0,1.36,.764),.139,.235,.099,bronze,.012)
facet(P(0,1.379,.788),.091,.145,.062,lagoon,F,6)
p=P(0,1.676,.488)
disc(p,.196,.082,abyss,24,.014)
hoop(p+F*.026,.207,.032,.047,pale,24,F,.008)
disc(p+F*.057,.134,.037,bronze,24,.006)
disc(p+P(.019,.026,.079),.125,.026,night,24,.006)
diamond(P(0,1.93,.455),.059,.161,.047,gilt,.006)
# A free, coaxial dial, visually distinct even as the scripted halo rotates.
start('Halo',P(0,1.062,-.624),'Owl')
zone('Perpetual corona')
o=piv['Halo']
hoop(o,.965,.171,.076,night,48,F,.009)
hoop(o+F*.044,.957,.045,.048,gilt,48,F,.008)
hoop(o+F*.038,.825,.023,.026,pale,48,F)
hoop(o+Y*.043,.944,.066,.028,gilt,48,Y)
for j,t in enumerate(points(24)):
    d=P(sin(t),cos(t));u=P(cos(t),-sin(t));m=j%3==0
    l=1.206 if m else (1.067 if j%3==1 else 1.025)
    a=o+d*.861
    almond(a+F*.019,o+d*l+F*.021,.083 if m else .041,.054 if m else .031,gilt if m else bone)
    if m:
        almond(o+d*.919+F*.073,o+d*1.144+F*.05,.034,.018,'~FFCD65')
        almond(o+d*.917+Y*.031,o+d*1.127+Y*.008,.039,.018,petrol)
    else:bolt(a+F*.037,.019,F,ivory,6)
create()
