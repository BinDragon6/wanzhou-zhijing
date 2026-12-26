# Warden of the meridian. The breastplate, collar, pauldrons and cuffs share
# one split-sun design. Deep relief lets it survive oblique light.
stone='7186A0';light='ABBDCA';pearl='D7DACA';slate='425778';cobalt='263859';charcoal='192742';obs='111C32';teal='18586C';patina='+558281'
def panel(poly,y,depth,co,bevel=.012,sign=1):
    plate([(sign*x,z) for x,z in poly],y,depth,co,bevel)
def line(poly,y,co,w=.01,sign=1,n=5):
    tube([(x*sign,y,z) for x,z in poly],w,co,n,False)
def shrink(poly,k,cx=None,cz=None):
    x=sum(p[0] for p in poly)/len(poly) if cx==None else cx
    z=sum(p[1] for p in poly)/len(poly) if cz==None else cz
    return [(x+(a-x)*k,z+(b-z)*k) for a,b in poly]
def die(poly,y,h,c,b=.025,s=1):
    # Cut-back shoulders and chisel bevels. Face outline remains planar.
    x=sum(p[0] for p in poly)/len(poly);z=sum(p[1] for p in poly)/len(poly)
    w=max(max(abs(a-x),abs(b-z)) for a,b in poly)
    shell([[V((s*a,yy,bb)) for a,bb in shrink(poly,m,x,z)] for yy,m in [(y,1-b/w),(y+b,1),(y+h-b,1),(y+h,1-b/w)]],[tint(c,1.14),c,tint(c,.74)],False)
def claw(o,dx,dy,c):
    facet(o,dx,dy,.055,c,F,4)
def sun_disc(p,r,n,co,depth=.026,axis=F):
    hoop(p,r,r*.113,depth,co,n,axis,.005,False)
def runed(i,r,origin,y,k):
    a=tau*i/k;x,z=origin.x+r*sin(a),origin.z+r*cos(a)
    return V((x,y,z))
def carved(zs,co,n=12):
    lathe(O,zs,co,n,Z,False,pi/n)
start('Base')
start('Body',(0,0,1.47),'Base')
zone('Floating keel')
carved([(.32,.089,.09),(.50,.234,.193),(.706,.308,.245),(.82,.263,.205)],[slate,cobalt,obs],8)
carved([(.142,.014,.015),(.32,.124,.109),(.44,.096,.09)],[jade,deep],6)
carved([(.338,.137,.119),(.375,.162,.148),(.425,.166,.148)],[gold,brass],8)
for j,(z,r,w,h,co) in enumerate([(.551,.269,.227,.06,gold),(.728,.352,.29,.056,brass),(.794,.33,.278,.045,jade),(.902,.391,.325,.11,slate),(.973,.425,.339,.058,sun),(1.034,.461,.348,.052,cobalt)]):
    carved([(z-h*.5,r*.93,w*.93),(z-h*.32,r,w),(z+h*.3,r,w),(z+h*.5,r*.94,w*.94)],co,10)
zone('Hanging tassets')
for s in [-1,1]:
    outline=[(.038,1.305),(.361,1.35),(.574,1.169),(.704,.773),(.501,.409),(.209,.73)]
    die(outline,-.184,.39,slate,.055,s)
    die(shrink(outline,.88),-.212,.076,cobalt,.022,s)
    panel([(.216,1.24),(.385,1.221),(.583,.778),(.497,.535),(.423,.728),(.453,.778)],-.235,.042,gold,.009,s)
    panel([(.308,1.178),(.366,1.177),(.527,.792),(.492,.696),(.48,.799)],-.247,.021,teal,.004,s)
    line([(.525,1.10),(.611,.793),(.515,.59)],-.19,light,.019,s)
    die([(.37,1.228),(.598,1.344),(.765,1.095),(.73,.872),(.624,.957)],-.10,.321,stone,.033,s)
    line([(.589,1.268),(.701,1.084),(.693,.991)],-.115,sun,.016,s)
    diamond((s*.489,-.261,.843),.036,.062,.035,jade,.004)
    panel([(.082,1.247),(.295,1.295),(.511,.949),(.466,.757),(.364,.833)],.214,.049,gold,.009,s)
    panel([(.134,1.245),(.273,1.243),(.459,.95),(.441,.849),(.39,.882)],.25,.046,stone,.009,s)
die([(-.289,1.282),(0,1.372),(.289,1.282),(.228,.86),(0,.526),(-.228,.86)],-.352,.25,night,.041)
die([(-.236,1.233),(0,1.314),(.236,1.233),(.172,.885),(0,.624),(-.172,.885)],-.382,.059,gold,.02)
die([(-.185,1.206),(0,1.259),(.185,1.206),(.133,.91),(0,.709),(-.133,.91)],-.402,.046,cobalt,.014)
for s in [-1,1]:line([(.118,1.127),(.092,.946),(0,.801)],-.413,sun,.012,s)
diamond((0,-.43,1.067),.076,.142,.05,brass,.009)
claw((0,-.428,1.067),.05,.101,jade)
zone('Separated belt and spine')
carved([(1.287,.374,.288),(1.361,.474,.332),(1.465,.407,.315)],[obs,slate],10)
for z,r,h,c in [(1.25,.42,.076,brass),(1.39,.458,.046,gold),(1.472,.337,.037,jade),(1.536,.329,.034,brass)]:
    carved([(z-h/2,r*.96,r*.74),(z-h*.29,r,r*.78),(z+h*.4,r,r*.78),(z+h*.5,r*.966,r*.733)],c)
for s in [-1,1]:
    die([(.048,1.369),(.346,1.43),(.52,1.381),(.468,1.265),(.169,1.22)],-.33,.61,slate,.032,s)
    line([(.086,1.34),(.343,1.398),(.457,1.36)],-.335,gold,.014,s)
    bolt((s*.359,-.334,1.328),.033,F,sun)
zone('Cuirass')
carved([(1.539,.277,.272),(1.65,.463,.322),(2.043,.741,.417),(2.416,.797,.435),(2.564,.55,.352),(2.596,.365,.284)],[obs,charcoal,cobalt,slate,stone])
for s in [-1,1]:
    for i in range(3):
        dz=.126*i
        die([(.182+dz*.62,1.528+dz),(.514+dz*.49,1.64+dz),(.616+dz*.5,1.815+dz),(.411+dz*.3,1.795+dz),(.146+dz*.7,1.648+dz)],-.367-.024*i,.608,[slate,stone,slate][i],.028,s)
        line([(.241+dz*.57,1.579+dz),(.47+dz*.50,1.67+dz),(.516+dz*.51,1.735+dz)],-.372-.024*i,gold,.014,s)
    p=[(.075,2.255),(.297,2.56),(.584,2.686),(.855,2.595),(.79,2.273),(.471,2.083),(.271,2.108)]
    die(p,-.449,.726,stone,.049,s)
    die(shrink(p,.834),-.48,.112,cobalt,.031,s)
    panel([(.245,2.359),(.373,2.509),(.694,2.591),(.561,2.462),(.741,2.46),(.592,2.318),(.352,2.299)],-.512,.06,gold,.008,s)
    panel([(.333,2.362),(.403,2.455),(.566,2.508),(.48,2.429),(.611,2.427),(.549,2.367)],-.524,.025,teal,.004,s)
    # layered dorsal vanes
    die([(.04,2.515),(.434,2.652),(.773,2.488),(.648,2.172),(.411,1.926),(.105,2.004)],.144,.306,slate,.04,s)
    line([(.151,2.478),(.413,2.548),(.624,2.414),(.522,2.217),(.355,2.118)],.453,gold,.023,s)
    line([(.246,2.44),(.408,2.477),(.534,2.388),(.477,2.30)],.454,light,.016,s)
zone('Back sun seal')
p=V((0,.411,2.167))
disc(p,.302,.122,ink,12,.022,Y,False)
hoop(p+Y*.079,.279,.04,.055,gold,12,Y,.008,False)
disc(p+Y*.091,.209,.057,stone,8,.008,Y,False)
diamond((0,.522,2.167),.128,.189,.045,brass,.009)
facet((0,.57,2.167),.082,.134,.042,jade,Y,4)
for i in range(8):
    bolt(runed(i,.248,p,.517,8),.018,Y,sun,6)
zone('Orrery socket')
C=V((0,-.493,2.066))
disc(C,.421,.153,obs,16,.02)
hoop(C+F*.061,.411,.052,.104,gold,16,F,.011,False)
hoop(C+F*.096,.347,.048,.068,slate,16,F,.009,False)
hoop(C+F*.114,.304,.017,.047,sun,24,F,.004)
hoop(C+F*.105,.267,.021,.04,jade,24,F,.003)
for i in range(8):
    p=runed(i,.384,C,-.611,8);a=i*tau/8
    box(p,(.094,.081,.102),brass,.012,rot(a))
    box(p+F*.034,(.074,.04,.083),gold,.008,rot(a))
    bolt(p+F*.059,.022,F,old,6)
for s in [-1,1]:
    p=[(.026,1.689),(.257,1.765),(.408,1.889),(.388,1.741),(.146,1.532),(.029,1.515)]
    die(p,-.505,.144,night,.021,s)
    line([(.044,1.625),(.172,1.673),(.343,1.801)],-.516,sun,.016,s)
start('Core',C+F*.141,'Body')
zone('Levitation heart')
q=piv['Core']
rr=[]
for h,r,a in [(-.16,.055,0),(-.056,.19,0),(0,.214,0),(.082,.18,pi/8),(.159,.102,0),(.183,.049,0)]:
    rr.append([q+V((r*sin(t),-h,r*1.13*cos(t))) for t in points(8,a)])
shell(rr,lambda j,i:tint(['~137F93','~0BB3B5','~18D7C1','~43EDD4','~A8FFEE'][j],[.68,.99,.43,1.1,.69,.98,.48,1.19][(i+j)%8]),False)
for s in [-1,1]:
    for d in [-1,1]:
        ribbon([q+V((s*x,-h,d*z)) for x,z,h in [(.003,.247,.005),(.154,.173,.051),(.222,.002,.016)]],[.008,.014,.008],.012,sun)
zone('North star')
facet(q+F*.184,.038,.063,.016,'~E5FFEA',F,4)
start('Head',(0,0,2.549),'Body')
zone('Bascinet')
carved([(2.554,.18,.179),(2.646,.283,.261),(2.89,.344,.314),(3.042,.285,.267),(3.12,.166,.163),(3.142,.061,.059)],[charcoal,cobalt,slate,stone,light],12)
die([(-.259,2.948),(0,3.016),(.259,2.948),(.231,2.669),(0,2.5),(-.231,2.669)],-.332,.255,obs,.032)
for s in [-1,1]:
    die([(.157,2.973),(.313,2.985),(.413,2.617),(.247,2.534),(.188,2.68)],-.208,.367,stone,.032,s)
    line([(.319,2.84),(.364,2.638),(.284,2.604)],-.226,gold,.019,s)
    die([(.047,2.733),(.221,2.81),(.248,2.626),(.071,2.479)],-.353,.137,slate,.019,s)
    panel([(.081,2.707),(.207,2.762),(.209,2.674),(.085,2.561),(.085,2.589),(.185,2.682),(.183,2.727),(.081,2.688)],-.37,.046,brass,.004,s)
    panel([(.029,2.817),(.246,2.888),(.188,2.792),(.081,2.759)],-.358,.055,jade,.006,s)
    panel([(.024,2.827),(.253,2.897),(.365,3.023),(.218,3.022),(.051,2.932)],-.39,.122,gold,.012,s)
    line([(.084,2.858),(.223,2.91),(.282,2.978)],-.396,sun,.01,s)
    for i in range(3):
        z=2.62+.112*i
        die([(.143,z),(.363-i*.024,z-.029),(.34-i*.016,z+.107),(.179,z+.157)],.082,.247-i*.026,[cobalt,slate,stone][i],.018,s)
zone('Sun crest')
die([(-.108,3.01),(0,3.216),(.108,3.01),(0,2.706)],-.408,.248,gold,.021)
diamond((0,-.427,3.014),.061,.125,.05,ink,.007)
facet((0,-.43,3.017),.044,.092,.034,jade,F,4)
die([(-.063,2.739),(0,2.812),(.063,2.739),(0,2.473)],-.392,.108,gold,.011)
for s in [-1,1]:
    zone('Crescent horns')
    path=[V((x*s,y,z)) for x,y,z in [(.214,-.146,2.948),(.332,-.152,3.012),(.48,-.126,3.126),(.562,-.081,3.278),(.596,-.019,3.444),(.574,.047,3.594)]]
    widths=[.116,.121,.101,.076,.04,.004]
    rings=[]
    for i,p in enumerate(path):
        d=(path[min(i+1,5)]-path[max(i-1,0)]).normalized();a=Y.cross(d).normalized();b=d.cross(a);r=widths[i]
        rings.append([p+(a*cos(t)+b*sin(t)*.794)*r for t in points(8,pi/8)])
    shell(rings,lambda j,i:[brass,gold,sun,gold,brass,gold,sun,gold][i],False)
    for i in [1,2]:
        d=(path[i+1]-path[i-1]).normalized()
        disc(path[i],widths[i]*1.025,.05 if i==1 else .021,night if i==1 else brass,8,.005,d,False)
    tube([path[i]+F*(widths[i]*.746) for i in range(1,6)],[.014,.016,.011,.005,.0009],old,5,False)

for s in [-1,1]:
    S=V((s*.994,0,2.388));E=V((1.29*s,-.049,1.86));W=V((1.365*s,-.34,1.255))
    start('ArmL' if s>0 else 'ArmR',S,'Body')
    zone('Shoulder axle')
    rod((s*.715,0,2.386),(s*1.185,0,2.386),.214,obs,12,.024,sm=False)
    for t,r,co in [(.775,.252,brass),(.844,.236,jade),(.927,.26,iron)]:
        disc((s*t,0,2.386),r,.041,co,12,.008,X,False)
    rod(S,E,.19,cobalt,10,.023,.152,False)
    for t,r,c in [(.45,.23,gold),(.64,.195,iron),(.756,.185,jade)]:
        disc(lerp(S,E,t),r,.064,c,10,.009,E-S,False)
    zone('Mantle lamellae')
    for i in range(3):
        off=.103*i;h=.143*i
        outline=[(.869+off,2.26-h),(1.029+off,2.596-h),(1.341+off,2.454-h),(1.466+off,2.033-h), (1.146+off,2.10-h)]
        outline=[(x,z+.18*i) for x,z in outline]
        die(outline,-.26+.02*i,.566,[cobalt,slate,stone][i],.031,s)
        line([(1.15+off,2.138+.037*i),(1.398+off,2.085+.037*i)],-.26+.02*i,gold,.019,s)
    zone('Sundial pauldrons')
    outline=[(.72,2.431),(.882,2.766),(1.149,2.927),(1.487,2.801),(1.687,2.392),(1.373,2.264),(.932,2.25)]
    die(outline,-.355,.732,stone,.068,s)
    die(shrink(outline,.896),-.402,.131,gold,.033,s)
    die(shrink(outline,.801),-.428,.106,night,.029,s)
    line([(.913,2.448),(1.016,2.659),(1.174,2.758),(1.38,2.682),(1.511,2.454)],-.434,light,.015,s)
    line([(.982,2.425),(1.182,2.369),(1.439,2.438)],-.441,brass,.014,s)
    diamond((s*1.184,-.457,2.552),.125,.159,.079,gold,.012)
    diamond((s*1.184,-.471,2.552),.079,.109,.043,teal,.007)
    facet((s*1.184,-.477,2.552),.049,.077,.025,jade,F,4)
    for d in [-1,1]:
        panel([(1.184+d*.109,2.537),(1.184+d*.227,2.617),(1.184+d*.186,2.492),(1.184+d*.109,2.471)],-.459,.053,gold,.005,s)
    die(shrink(outline,.822),.302,.123,cobalt,.036,s)
    line([(.902,2.491),(1.007,2.677),(1.164,2.799),(1.38,2.705),(1.498,2.459),(1.354,2.393),(1.129,2.381)],.428,gold,.019,s)
    diamond((s*1.191,.427,2.55),.139,.167,.044,stone,.007)
    diamond((s*1.191,.466,2.55),.067,.097,.025,gold,.004)
    zone('Knuckle joint')
    ball(E,.226,obs,12,6,False)
    for k,(r,c) in enumerate([(.182,brass),(.14,ink),(.098,gold),(.063,teal)]):
        disc(E+X*s*(.139+.041*k),r,.064,c,10,.009,X,False)
    bolt(E+X*s*.302,.042,X*s,jade)
    zone('Monolithic gauntlet')
    v=(W-E).normalized()
    for t,r,h,c in [(.106,.188,.084,brass),(.22,.173,.078,jade),(.37,.246,.134,obs),(.715,.263,.296,slate),(.945,.252,.083,old),(1.016,.25,.065,gold)]:
        disc(lerp(E,W,t),r,h,c,10,.014,v,False)
    p=[(1.035,1.529),(1.102,1.849),(1.39,1.949),(1.693,1.738),(1.641,1.313),(1.273,1.215)]
    die(p,-.543,.493,stone,.061,s)
    die(shrink(p,.816),-.575,.15,cobalt,.034,s)
    q=[(1.177,1.723),(1.373,1.828),(1.567,1.696),(1.526,1.437),(1.3,1.345),(1.188,1.562)]
    die(q,-.594,.078,slate,.031,s)
    line([(1.198,1.715),(1.373,1.81),(1.552,1.687),(1.519,1.494),(1.333,1.389)],-.605,gold,.022,s)
    line([(1.245,1.646),(1.364,1.705),(1.464,1.633),(1.436,1.546),(1.334,1.496),(1.302,1.558)],-.601,sun,.015,s)
    diamond((1.37*s,-.625,1.599),.039,.062,.044,jade,.004)
    zone('Hammer fist')
    P=V((s*1.345,-.368,1.044))
    box(P,(.549,.456,.399),charcoal,.075,rot(s*.087),2)
    for j in range(4):
        offset=(j-1.5)*.127
        r=rot(s*(.035+j*.023))
        c=P+V((s*offset,-.168,-.021+.025*cos(j*1.45)))
        box(c,(.124,.215,.273),[slate,stone,stone,slate][j],.023,r,2)
        box(c+V((.001,-.064,.063)),(.118,.119,.111),gold,.016,r)
        box(c+V((-.007*s,.027,-.129)),(.119,.235,.131),cobalt,.024,r)
        box(c+V((-.008*s,.114,-.156)),(.115,.124,.112),slate,.016,r)
        box(c+V((0,-.111,-.055)),(.077,.014,.026),night,.004,r)
    box(P+V((-.236*s,-.121,.018)),(.169,.247,.267),slate,.036,rot(-s*.57),2)
    box(P+V((-.157*s,-.202,-.059)),(.182,.165,.141),stone,.025,rot(-s*.31),2)
    box(P+V((-.23*s,-.23,.019)),(.109,.043,.085),gold,.014,rot(-s*.54))


# Side chiselling pass: construct metalwork in each sloping stone face's basis.
def relief(p,q,sgn,center,span,depth=0):
    a,b=V((p[0]*sgn,0,p[1])),V((q[0]*sgn,0,q[1]))
    n=(b-a).cross(Y).normalized()*sgn
    def project(t,v,h=0):return a.lerp(b,t)+Y*(center+v*span)+n*(depth+h)
    def slab(poly,h,d,c,bv):
        prism([project(u,v,h) for u,v in poly],n*d,c,bv)
    return project,slab,n
def enamel_side(p,q,s,cy,w,lg=False):
    map_,slab,n=relief(p,q,s,cy,w)
    slab([(.06,-.76),(.15,-1),(.78,-1),(.943,-.5),(.943,.5),(.78,1),(.15,1),(.06,.76)],-.008,.033,slate,.007)
    slab([(.09,-.64),(.19,-.912),(.74,-.912),(.879,-.44),(.879,.44),(.74,.912),(.19,.912),(.09,.64)],.021,.019,brass,.004)
    slab([(.124,-.61),(.214,-.842),(.70,-.842),(.822,-.397),(.822,.397),(.70,.842),(.214,.842),(.124,.61)],.034,.021,night,.005)
    for d in [-1,1]:
        path=[map_(u,v*d,.055) for u,v in [(.195,.58),(.336,.58),(.532,.323),(.662,.323),(.734,.156)]]
        tube(path,.009 if lg else .007,gold,5,False)
        bolt(map_(.226,d*.712,.054),.0125,n,sun)
    slab([(.168,0),(.42,-.323),(.677,0),(.42,.323)],.051,.021,gold,.006)
    slab([(.244,0),(.42,-.195),(.583,0),(.42,.195)],.069,.014,teal,.003)
    slab([(.318,0),(.42,-.101),(.518,0),(.42,.101)],.078,.014,jade,.002)
def chip(p,q,s,cy,w,co):
    h,slab,n=relief(p,q,s,cy,w)
    for i in range(6):
        u=rng(.125,.82);v=rng(-.92,.92);k=rng(.02,.055)
        slab([(u-k,v),(u,v+.027),(u+k*1.7,v-.013),(u+.009,v-.023)],-.002,.0035,tint(co,rng(.57,1.38)),0)
for s in [-1,1]:
    use('ArmL' if s>0 else 'ArmR');zone('Side plaques and survey marks')
    roof=[(.882,2.766),(1.149,2.927),(1.487,2.801),(1.687,2.392)]
    enamel_side(roof[2],roof[3],s,.012,.269,True)
    enamel_side((1.693,1.738),(1.641,1.313),s,-.294,.193)
    for p,q in zip(roof,roof[1:]):
        fn,slab,n=relief(p,q,s,0,.27)
        for j in [-1,1]:
            slab([(-.009,j*.658),(1.009,j*.658),(1.009,j*.83),(-.009,j*.83)],-.005,.021,gold,.004)
        if p!=roof[2]:
            chip(p,q,s,0,.24,stone)
            slab([(.06,-.474),(.91,-.474),(.91,.474),(.06,.474)],-.005,.019,slate,.005)
            slab([(.115,-.35),(.878,-.35),(.878,.35),(.115,.35)],.011,.015,stone,.004)
            for j in [-1,1]:
                bolt(fn(.47,.226*j,.026),.024,n,brass,8)
    # Gently canted, swept back stone fins above the elbow, behind the primary face.
    crest=[(1.172,2.754),(1.371,2.929),(1.632,3.039),(1.587,2.819),(1.422,2.636)]
    die(crest,-.109,.351,slate,.028,s)
    die(shrink(crest,.824),-.139,.081,gold,.019,s)
    die(shrink(crest,.599),-.153,.065,cobalt,.012,s)
    line([(1.36,2.813),(1.468,2.903),(1.554,2.962)],-.158,jade,.012,s)
    line([(1.39,2.883),(1.563,2.978),(1.536,2.85)],.245,gold,.012,s)
    for j in [-1,1]:
        f,slab,n=relief((1.39,1.949),(1.693,1.738),s,-.283,.19)
        slab([(.052,j*.465),(.91,j*.465),(.91,j*.718),(.052,j*.718)],-.007,.022,brass,.004)
    chip((1.39,1.949),(1.693,1.738),s,-.268,.18,stone)
    # Slant-cut back plates and stepped knuckle guards
    die([(1.132,1.565),(1.206,1.812),(1.496,1.813),(1.618,1.596),(1.545,1.30),(1.238,1.299)],-.115,.164,slate,.03,s)
    line([(1.214,1.629),(1.288,1.718),(1.482,1.694),(1.509,1.5),(1.386,1.384),(1.255,1.477)],.057,gold,.015,s)
    diamond((1.37*s,.052,1.566),.071,.117,.036,cobalt,.006)
    diamond((1.37*s,.08,1.566),.033,.073,.019,brass,.005)
    die([(1.153,1.151),(1.538,1.17),(1.57,.97),(1.449,.895),(1.216,.924)],-.166,.069,slate,.024,s)
    line([(1.212,1.076),(1.383,.984),(1.519,1.075)],-.089,gold,.012,s)
    for i in range(3):
        bolt((s*(1.198+i*.152),-.097,1.117),.016,Y,brass,6)
    for z in [2.424,2.507]:
        bolt((s*1.034,-.442,z),.012,F,sun,6)
    # Fine split cut beside the front inlay.
    for i in range(5):
        x=rng(1.06,1.28);z=rng(2.658,2.695);d=rng(.008,.034)
        panel([(x,z),(x+d,z-.008),(x+.011,z-.007)],-.43,.006,tint(cobalt,rng(1.3,2.6)),0,s)
use('Body');zone('Spine flutes')
for s in [-1,1]:
    enamel_side((.574,1.169),(.704,.773),s,.004,.139)
    for j in range(3):
        x=.139+.106*j;z=1.709+.071*j
        die([(x,z),(x+.079,z+.025),(x+.157,z+.24),(x+.031,z+.136)],.194,.209,slate,.016,s)
        line([(x+.047,z+.056),(x+.092,z+.147)],.413,brass,.013,s)
    # Cuff edging on the outboard lip of the breastplate
    for j in range(3):
        p=V((s*(.442+.063*j),-.37-.024*j,1.693+.125*j))
        bolt(p,.019,F,brass,6)
    line([(.35,2.366),(.451,2.405),(.526,2.42)],-.525,sun,.006,s)
use('Head');zone('Crest ridge and occipital guards')
for s in [-1,1]:
    line([(.036,3.106),(.18,3.041),(.241,2.924),(.254,2.821)],.189,brass,.022,s)
    for j in range(3):
        h=2.635+j*.11
        line([(.197,h+.031),(.299,h+.004)],.33-j*.026,gold,.014,s)
die([(-.107,3.112),(0,3.196),(.107,3.112),(.103,2.744),(0,2.59),(-.103,2.744)],.106,.206,slate,.025)
diamond((0,.309,2.923),.066,.193,.032,gold,.006)
diamond((0,.335,2.923),.04,.114,.013,teal,.003)



