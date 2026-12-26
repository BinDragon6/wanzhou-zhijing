# "Tide swallow" | negative space around a double-terminated beryl
start('Grip')
def circ(z,r,h,c,n=20,edge=.00065):
    disc((0,0,z),r,h,c,n,edge,Z)
def helix(t,h,r):
    return V((cos(t)*r,sin(t)*r,h))
def sweep(path,widths,depths,c,angles):
    rr=[]
    for i,p in enumerate(path):
        direction=(path[min(i+1,len(path)-1)]-path[max(i-1,0)]).normalized()
        nor=V((cos(angles[i]),sin(angles[i]),0))
        a=nor.cross(direction).normalized();b=direction.cross(a).normalized()
        rr.append([p+a*widths[i]*cos(t)+b*depths[i]*sin(t) for t in points(6)])
    shell(rr,c,False)
zone('Heel and counterweight')
lathe(O,[(-.089,.0035),(-.086,.0085),(-.081,.012),(-.076,.014),(-.070,.013),(-.062,.0095),(-.053,.011)], [old,gold,brass,gold,brass,sun],16)
lathe(O,[(-.09,.002),(-.088,.006),(-.085,.008),(-.082,.006)],[deep,jade,deep],8,sm=False)
circ(-.075,.0145,.006,night)
circ(-.0778,.0146,.0016,sun)
circ(-.0718,.0145,.0016,gold)
for a in points(8):
    d=V((cos(a),sin(a),0));bolt(d*.0143-Z*.0748,.00155,d,sun,6)
zone('Midnight calfskin')
lathe(O,[(-.064,.0105),(-.055,.012),(-.029,.0131),(.021,.0125),(.052,.011),(.072,.011)],bark,16)
def gripr(z):return .0118+.00163*cos(29*(z+.013))-.0009*z
for j in range(9):
    rr=[]
    for h,dr in [(-.0004,-.0004),(.0006,.0007),(.002,.0011),(.0118,.0007),(.0134,.00018)]:
        ring=[]
        for i,a in enumerate(points(18)):
            z=-.060+j*.0134+h+.0026*sin(a+.4)
            ring.append(helix(a,z,gripr(z)+dr))
        rr.append(ring)
    shell(rr,[ink,'37496A',['263752','293F60','2B3B56'][j%3],night],True)
for i in range(16):
    z=-.049+.0067*i;t=-1.93+.007*i
    rod(helix(t,z,gripr(z)+.001),helix(t+.27,z+.0025,gripr(z)+.00105),.00043,'CC995A',5)
for h in [-.058,.061]:
    circ(h,.0149,.009,gold,18,.0013)
    circ(h+.0003,.0151,.0038,brass,18,.0004)
    tor((0,0,h+.0003),.0152,.00055,sun,18,5)
zone('Quillon blossom')
lathe(O,[(.061,.012),(.07,.011),(.077,.013),(.082,.017),(.086,.017),(.093,.014),(.108,.0108),(.125,.0105)],[bark,wood,oak,'B6693D',wood,'793524',bark],20)
for h,r,co in [(.07,.0125,brass),(.079,.016,gold),(.086,.0177,gold),(.096,.0137,brass),(.106,.0118,sun)]:
    circ(h,r,.0026,co)
for a in points(4,pi/2):
    d=V((cos(a),sin(a),0));v=Z.cross(d)
    path=[d*r+Z*h for h,r in [(.067,.011),(.076,.014),(.085,.017),(.093,.0144),(.10,.0125),(.112,.0106)]]
    sweep(path,[.0007,.0063,.009,.006,.003,.0002],[.0008,.0017,.0027,.002,.0014,.0003],gold,[a]*6)
    facet(d*.019+Z*.084,.00435,.0068,.0035,jade,d,6)
zone('Spiral walnut')
def shaft(t):return .0108-.0052*t-.00165*sin(pi*t)+.0016*max((t-.78)/.22,0)**2
def stem(t,a,j=0):
    phase=a+t*5.97+.19*sin(8*t)
    r=shaft(t)*(1+.047*sin(a*5)+.024*sin(a*9)) + j
    return helix(phase,.092+t*.259,r)+V((.0029*sin(t*tau),-.0021*sin(t*pi),0))
shell([[stem(i/26,a) for a in points(25)] for i in range(27)],lambda j,i: tint(['85452A','AA6035','994A28','76371E','C7783C'][i%5],.78+.25*sin(j/26*pi)+.08*cos(i*2.4)),True)
for j,a in enumerate(points(7)):
    path=[stem(t/24,a+.067*sin(t*.75+a),-.00002) for t in range(25)]
    tube(path,[.0001+.00043*(sin(pi*t/24)**.7) for t in range(25)],['673122','E3984D','A25A2B'][j%3],4,False)
for j,a in enumerate(points(3,pi/2)):
    path=[stem(i/31,a,.00039) for i in range(32)]
    tube(path,[.00049+.00093*(.5+.5*cos(i*.203)) for i in range(32)],gold if j!=1 else brass,6)
    for i in [3,22]:
        t=i/31
        ph=a+t*5.97+.19*sin(8*t)
        leaf=[stem(t+k*.018,a+k*.147,.00075) for k in range(6)]
        sweep(leaf,[.0004,.0017,.0021,.00155,.00083,.00008],[.0005,.00095,.0011,.00083,.00055,.0001],sun,[ph+k*.25 for k in range(6)])
zone('Bud collar')
lathe(O,[(.326,.0066),(.335,.009),(.342,.0093),(.352,.0125),(.362,.0112),(.368,.0068)],[old,gold,brass,gold,brass],18)
for h,r,c in [(.332,.0087,sun),(.337,.0096,night),(.34,.01,sun),(.354,.0138,night),(.358,.0134,sun)]:circ(h,r,.0035,c,18)
zone('Ocean beryl')
rr=[]
for z,r,t in [(.353,.003,.08),(.37,.009,.08),(.397,.0124,.08),(.414,.0125,.08),(.429,.0094,.38),(.454,.0031,.38),(.46,.00032,.38)]:
    rr.append([helix(a,z,r) for a in points(7,t)])
shell(rr,lambda j,i:tint(['~116592','~1385B6','~149EC7','~3BD4D9','~62EADC','~ADFFF1'][j],[.47,.98,1.25,.60,.92,1.19,.51][(i+j//2)%7]),False)
zone('Gilded split branches')
# Each tine twists past its own plane and leaves a window to the crystal.
for j,a in enumerate(points(3,-pi*.47)):
    track=[(.321,.0028,-1.03),(.337,.0087,-.55),(.351,.012,-.21),(.365,.018,.03),(.379,.025,.18),(.393,.028,.38),(.407,.0253,.64),(.419,.018,.92),(.433,.012,1.18),(.444,.010,1.22)]
    ang=[a+u for z,r,u in track]
    path=[helix(a+u,z-(.009 if j==1 and i>7 else 0),r) for i,(z,r,u) in enumerate(track)]
    sweep(path,[.0018,.003,.0054,.0051,.0041,.0032,.0033,.0029,.0017,.00012],[.00125,.002,.0032,.0032,.0027,.0022,.002,.0016,.00095,.00015],lambda k,i:[gold,sun,gold,brass,brass,gold][i],ang)
    arc=[helix(a+u,z,r) for z,r,u in [(.348,.011,-.21),(.363,.019,-.124),(.373,.026,-.15),(.382,.032,-.24),(.392,.033,-.32),(.403,.032,-.36),(.412,.029,-.33)]]
    sweep(arc,[.0014,.003,.0046,.0049,.0037,.002,.0001],[.001,.002,.0024,.0021,.0016,.001,.0001],gold,[a-.2]*7)
    tube([arc[2],arc[3],arc[4],arc[5]],[.0008,.00145,.0011,.00018],night,5)
    gem=arc[3];norm=V((cos(a-.24),sin(a-.24),0))
    facet(gem+norm*.00165,.0027,.0056,.0018,jade,norm,6)
    strand=[helix(a+u,z,r) for z,r,u in [(.36,.012,.1),(.37,.015,.33),(.381,.018,.79),(.389,.017,1.21),(.396,.014,1.42),(.403,.012,1.57)]]
    tube(strand,[.0018,.0017,.0013,.0011,.0008,.00019],sun,6)



zone('Beryl calyx')
for a in points(3,-pi*.47):
    path=[helix(a+u,z,r) for z,r,u in [(.34,.009,-.12),(.357,.013,.32),(.369,.017,.62),(.377,.022,.79),(.386,.022,.92),(.39,.020,1.10),(.388,.019,1.29),(.383,.018,1.28),(.381,.017,1.08)]]
    tube(path,[.0012,.00155,.00155,.00137,.00116,.00098,.00088,.00068,.00032],sun,6)
    n=V((cos(a-.24),sin(a-.24),0))
    p=helix(a-.24,.382,.033)
    lathe(p,[(-.002,.0036,.007),(.0009,.0038,.0068),(.0017,.0031,.0058)],brass,8,n,False)
    bolt(path[-1],.00142,n,sun,7)
    vein=[helix(a+u,z,r) for z,r,u in [(.348,.012,-.24),(.365,.021,.03),(.379,.0276,.18),(.393,.030,.38),(.407,.027,.64),(.416,.021,.88)]]
    tube(vein,[.00019,.00047,.00068,.00066,.0004,.00006],old,5)
circ(.328,.0079,.0038,brass,18)
circ(.33,.0081,.00145,gold,18)
zone('Handle seam')
for j in range(16):
    z=-.049+.0067*j;t=-1.93+.007*j
    for h,u in [(z,t),(z+.0025,t+.27)]:
        n=V((cos(u),sin(u),0));disc(helix(u,h,gripr(h)+.00105),.00075,.00034,ink,7,.00010,n)
start('Tip',(0,0,.46),'Grip')
