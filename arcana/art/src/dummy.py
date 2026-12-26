# Pip, the duelling rook. Woodworking dimensions in metres.
start('Base')
zone('Weighted plinth')
lathe(O,[(0,.375),(.014,.40),(.055,.40),(.082,.38),(.10,.355),(.205,.32),(.22,.296)], [ink,night,blue,bark,wood,oak],24)
for z,r,h,c in [(.07,.396,.029,brass),(.188,.35,.032,gold),(.229,.303,.03,iron),(.25,.251,.025,gold)]:
    disc((0,0,z),r,h,c,24,.006,Z)
for a in points(8,pi/8):
    p=V((cos(a),sin(a),0));u=Z.cross(p)
    prism([p*x-u*.048+Z*z for x,z in [(.245,.025),(.436,.025),(.436,.076),(.318,.222),(.23,.224)]],u*.096,night,.012)
    bolt(p*.379+Z*.14,.017,(p+Z*.7).normalized())
zone('Return spring and bearing')
lathe(O,[(.245,.193),(.267,.2),(.296,.18),(.312,.134),(.388,.125),(.41,.11),(.431,.109)],[iron,brass,gold,old,brass,iron],20)
rod((0,0,.32),(0,0,.668),.071,ink,16,.01)
tube([(cos(t)*.104,sin(t)*.104,.39+t*.012) for t in [i*tau/15 for i in range(51)]],.021,gold,7)
disc((0,0,.608),.128,.062,iron,16,.01,Z)
ball((0,0,.648),.122,brass,14,7)
start('Body',(0,0,.648),'Base')
zone('Turned waist')
lathe(O,[(.644,.096),(.69,.144),(.729,.145),(.752,.124),(.96,.132),(1.016,.18),(1.10,.17)],[ink,night,blue,bark,wood,oak],16)
for z,r,c in [(.734,.151,gold),(.975,.17,brass),(1.025,.192,gold)]:
    disc((0,0,z),r,.034,c,16,.006,Z)
zone('Walnut barrel')
lathe(O,[(1.02,.18,.15),(1.059,.243,.174),(1.29,.304,.22),(1.54,.332,.228),(1.685,.285,.199),(1.74,.195,.165)],lambda j,i: tint([bark,wood,oak,wood,bark][j],[1,.81,.94,1.1,.77][i%5]),16,Z,False,pi/16)
for z,r,w,c in [(1.06,.263,.191,night),(1.105,.267,.198,brass),(1.625,.32,.231,night),(1.68,.30,.216,gold)]:
    lathe(O,[(z-.022,r-.008,w-.007),(z-.016,r,w),(z+.016,r,w),(z+.022,r-.008,w-.007)],c,16,phase=pi/16)
rod((-.46,0,1.588),(.46,0,1.588),.094,bark,12,.012)
disc((0,0,1.772),.134,.155,iron,16,.008,Z)
disc((0,0,1.805),.152,.047,gold,16,.008,Z)
zone('Target drum')
T=V((0,-.24,1.38))
disc(T,.372,.158,bark,36,.018)
disc(T+F*.04,.387,.08,night,36,.01)
hoop(T+F*.084,.385,.033,.03,gold,36,F,.004)
disc(T+F*.089,.348,.028,cream,40,.005)
for rr,dy,co in [(.287,.104,red),(.224,.112,cream),(.162,.12,red),(.094,.128,cream),(.066,.136,cherry)]:
    disc(T+F*dy,rr,.014,co,40,.003)
for a in points(12):
    p=V((sin(a),0,cos(a)))
    bolt(T+p*.368+F*.102,.012,F,old)
    if abs(sin(a)*cos(a))<.01:
        u=V((cos(a),0,-sin(a)))
        v=T+F*.114
        prism([v+p*k+u*l for k,l in [(.374,0),(.337,-.023),(.298,0),(.337,.023)]],Y*.02,gold,.003)
zone('Back winding socket')
disc((0,.212,1.394),.189,.052,ink,20,.007,Y)
hoop((0,.248,1.394),.162,.024,.033,gold,20,Y,.005)
disc((0,.256,1.394),.113,.054,wood,12,.009,Y)
disc((0,.292,1.394),.069,.044,brass,8,.006,Y)
box((0,.323,1.394),(.074,.026,.024),ink,.004,rot(.7))
start('Head',(0,0,1.812),'Body')
zone('Carved mask')
lathe(O,[(1.832,.132,.124),(1.86,.183,.154),(1.965,.219,.183),(2.115,.224,.188),(2.213,.20,.169),(2.256,.151,.143),(2.263,.095,.10)],lambda j,i:tint([bark,oak,'D48445','D9894E',oak,wood][j],[1,.91,1.05,.98][i%4]),16,Z,False,pi/16)
disc((0,0,1.853),.165,.038,brass,16,.006,Z)
for s in [-1,1]:
    disc((s*.214,.008,2.022),.071,.055,iron,12,.009,X)
    bolt((s*.248,.008,2.022),.044,X*s,gold)
    o=V((s*.091,-.169,2.018))
    norm=V((s*.32,-1,0)).normalized()
    disc(o,.066,.035,bark,16,.006,norm)
    hoop(o+norm*.021,.061,.009,.017,gold,16,norm,.002)
    disc(o+norm*.024,.052,.01,ink,16,.002,norm)
    disc(o+norm*.032,.027,.009,'3BDCD7',12,.002,norm)
    ball(o+norm*.039+V((-.006,0,.009)),(.009,.006,.011),'FFF6CD',7,4)
    plate([(s*.019,2.056),(s*.153,2.119),(s*.177,2.096),(s*.057,2.035)],-.213,.061,bark,.006)
    for j in range(2):
        p=V((s*(.128+j*.024),-.152+j*.026,1.946))
        rod(p,p+V((.012*s,.008,.025)),.0057,red,5)
tube([(-.08,-.171,1.94),(-.042,-.18,1.924),(0,-.18,1.92),(.05,-.179,1.935),(.078,-.17,1.954)],.007,ink,6)
for xx in [-.041,.041]:
    rod((xx,-.183,1.917),(xx+.004,-.184,1.944),.0043,ink,5)
zone('Velvet bandanna')
def band(profile,c):
    shell([[V((r*cos(a),w*sin(a),z-.028*cos(a)+.009*sin(3*a+z*8))) for a in points(24)] for z,r,w in profile],c,True)
band([(2.098,.215,.18),(2.112,.24,.202),(2.139,.246,.206),(2.16,.24,.204),(2.207,.235,.202),(2.231,.216,.182),(2.245,.192,.156)],[wine,red,cherry,red,cherry,red])
band([(2.139,.246,.209),(2.15,.249,.21),(2.161,.244,.206)],[wine,cherry])
ball((.217,.051,2.132),(.077,.07,.068),red,10,6)
for j,(p,w) in enumerate([([(.231,.05,2.15),(.325,.071,2.215),(.439,.096,2.197),(.542,.113,2.228),(.595,.092,2.259)],[.025,.058,.054,.043,.002]),([(.23,.05,2.13),(.32,.084,2.117),(.403,.123,2.06),(.501,.113,2.055)],[.028,.049,.043,.003])]):
    ribbon(p,w,.013,[cherry,red][j])
diamond((0,-.222,2.168),.036,.037,.018,gold,.003)
diamond((0,-.227,2.168),.014,.018,.01,red)
for s in [-1,1]:
    name='ArmR' if s<0 else 'ArmL'
    S=V((s*.421,0,1.588));E=V((s*.704,-.015,1.327 if s<0 else 1.362));H=V((s*(.913 if s<0 else .841),-.28 if s<0 else -.222,1.435 if s<0 else 1.109))
    start(name,S,'Body')
    zone('Shoulder drum')
    ball(S,.138,iron,12,7)
    for j,(r,h,c) in enumerate([(.132,.075,brass),(.106,.036,night),(.066,.031,gold),(.036,.022,old)]):
        disc(S+F*[.08,.129,.155,.171][j],r,h,c,14,.006)
    box(S+F*.184,(.042,.007,.011),gold,.002,rot(-s*.65))
    zone('Staves and cuffs')
    for i,(p,q) in enumerate([(S,E),(E,H)]):
        d=(q-p).normalized()
        rod(p,q,.091 if i else .101,wood,12,.012,.081 if i else .091,False)
        for t,r,h,c in [(.30,.121,.088,night),(.39,.122,.022,gold),(.70,.106,.052,brass),(.77,.10,.021,ink)]:
            disc(lerp(p,q,t),r,h,c,12,.005,d)
    zone('Elbow pivot')
    ball(E,.116,iron,12,6)
    disc(E+F*.09,.094,.058,brass,12,.006)
    disc(E+F*.125,.065,.026,ink,12,.004)
    bolt(E+F*.141,.045,F,sun,6)
    zone('Articulated mitt')
    box(H+Y*.043,(.193,.147,.19),bark,.033,rot(-s*.23),2)
    for j in range(3):
        p=H+V(((1-j)*(-s)*.015,-.054,(j-1)*.058))
        box(p,(.148,.108,.054),oak,.012,rot(-s*.17))
        box(p+V((.064*s,.01,0)),(.061,.104,.052),wood,.011,rot(-s*.17))
    box(H+V((-.071*s,-.093,.02)),(.071,.073,.122),honey,.017,rot(.44*s))
    if s<0:handle=H
start('Weapon',handle,'ArmR')
zone('Waster')
D=V((-.391,-.085,.917)).normalized();A=V((D.z,0,-D.x)).normalized();B=D.cross(A).normalized()
def wp(x,y,z):return handle+x*A+y*B+z*D
rod(wp(0,0,-.202),wp(0,0,.174),.037,bark,12,.005)
for h in [-.136,.128]:disc(wp(0,0,h),.045,.03,gold,12,.004,D)
disc(wp(0,0,-.219),.078,.065,wood,14,.009,-B)
disc(wp(0,-.038,-.219),.047,.02,gold,12,.004,-B)
bolt(wp(0,-.05,-.219),.024,-B,night)
prism([wp(x,-.041,z) for x,z in [(-.212,.135),(-.204,.20),(-.062,.226),(0,.248),(.062,.226),(.204,.2),(.212,.135),(.061,.161),(0,.144),(-.061,.161)]],B*.082,wood,.011,2)
for s in [-1,1]:
    box(wp(s*.19,0,.169),(.035,.088,.069),gold,.005,rot(atan2(D.x,D.z)+s*.17))
disc(wp(0,-.046,.197),.047,.024,gold,8,.004,-B)
disc(wp(0,-.061,.197),.027,.012,red,8,.002,-B)
shell([[wp(w*x,d*y,z) for x,y in [(-1,-.28),(-.69,-.8),(0,-1),(.69,-.8),(1,-.28),(1,.28),(.69,.8),(0,1),(-.69,.8),(-1,.28)]] for z,w,d in [(.197,.067,.034),(.277,.079,.036),(.843,.054,.024),(.935,.041,.022),(.976,.018,.014),(.981,.009,.009)]],lambda j,i:[cream,'E9A45A','D58A49',honey,oak,honey,oak,'D88B4B',honey,oak][i],False)
ribbon([wp(0,-d,z) for z,d in [(.26,.036),(.325,.036),(.717,.028),(.896,.024)]],[.001,.009,.006,.0008],.002,bark,-B)

# Surface pass. Taper each stalk separately, keep the central score rings quiet.
use('Head');zone('Wheat crest')
straw=['E7A746','FFC769','D18532','F4B951','FFDF89']
def tuft(o,d,length,count,w,spread):
    d=V(d).normalized();u,v,k=basis(d)
    for i in range(count):
        a=tau*i/count+rng(-.28,.28);b=u*cos(a)+v*sin(a)
        p=V(o)+b*w*rng(.3,1);l=length*rng(.54,1)
        q=p+d*l*.54+b*spread*.38;e=p+d*l+b*spread*rng(.5,1.1)+X*.012
        tube([p,q,e],[rng(.009,.017),rng(.008,.015),.002],random.choice(straw),4,False)
tuft((-.051,0,2.226),(.22,0,1),.131,19,.108,.075)
zone('Embroidered seam')
for i in range(14):
    a=-pi*.84+i*.16
    def stitch(t):return (.244*cos(t),.208*sin(t),2.128-.028*cos(t)+.009*sin(3*t+2.117*8))
    p=V(stitch(a));q=V(stitch(a+.077));u=V((cos(a),sin(a),0));tube([p-u*.0045,(p+q)*.5,q-u*.0045],.0036,'F89961',5)
for s in [-1,1]:
    use('ArmR' if s<0 else 'ArmL');zone('Straw at sleeve and pin')
    S=V((s*.421,0,1.588));E=V((s*.704,-.015,1.327 if s<0 else 1.362));H=V((s*(.913 if s<0 else .841),-.28 if s<0 else -.222,1.435 if s<0 else 1.109))
    tuft(lerp(S,E,.39),E-S,.121,14,.11,.051)
    tuft(lerp(E,H,.71),H-E,.114,12,.093,.047)
    for a in points(4,pi/4):
        bolt(S+F*.146+V((.086*cos(a),0,.086*sin(a))),.009,F,sun,6)
    for t in [.45,.51]:
        tor(lerp(E,H,t),.088,.009,'DFA25D',12,5,H-E)
    for j in range(3):
        p=H+V(((1-j)*(-s)*.015,-.11,(j-1)*.058))
        bolt(p,.009,F,brass,6)
use('Body');zone('Hempen lashing')
for i in range(4):
    tor((0,0,.837+.029*i),.136,.017,['D39A55','F1B968','C88543','EBAD56'][i],20,6)
for a in points(14):
    p=V((cos(a),sin(a),0));u=Z.cross(p)
    tube([p*.142+Z*.823-u*.018,p*.155+Z*.878,p*.145+Z*.931+u*.018],.006,'96602F',4)
for s in [-1,1]:
    tube([(.10,-.075,.895),(.17,-.132,.93+s*.018),(.218,-.114,.87+s*.045),(.196,-.109,.841+s*.011),(.13,-.12,.879)],.015,'F3BC72' if s==1 else 'BE8544',6)
ball((.132,-.119,.88),(.046,.036,.044),'D2964D',9,5)
for i in range(2):
    p=V((.20+.058*i,-.115,.738+.045*i))
    tube([(.136,-.13,.873),(.186+.021*i,-.159,.827+.016*i),p],.014,'E7AF61',6)
    disc(p,.023,.031,red,8,.003,Z)
    tuft(p,(.2,.06,-1),.074,6,.015,.018)
zone('Collar packing')
for s in [-1,1]:
    tuft((s*.15,.013,1.66),(s*.48,0,1),.152,14,.07,.056)
zone('Worn enamel')
for i in range(23):
    a=rng(0,tau);r=random.choice([.278,.225,.16,.098]);t=V((cos(a),0,sin(a)));u=Z.cross(Y)
    u=V((-sin(a),0,cos(a)))
    # Chips cluster on the edges of the painted scoring plates.
    h={.278:.111,.225:.119,.16:.127,.098:.127}[r]
    p=T+t*r+F*(h+.0013)
    k=rng(.006,.022)
    prism([p-u*k,p+t*rng(.003,.006),p+u*k*.42,p-t*rng(.004,.012)],Y*.002,'C7884A' if i%2 else 'F5C57D')
use('Weapon');zone('Hand planed grain')
for s in [-1,1]:
    for j in range(3):
        startz=.282+rng(.0,.15);endz=rng(.52,.81)
        path=[]
        for i in range(7):
            t=i/6;z=startz+(endz-startz)*t;w=.079-.025*(z-.277)/.566
            x=w*(.19+j*.164+.04*sin(i*1.4+j*2))*s
            d=(.036-.012*(z-.277)/.566)*(1-.2*abs(x)/(.69*w))
            path.append(wp(x,-d-.0003,z))
        ribbon(path,[.0004,.001,.0017,.0024,.0014,.001,.0003],.00075,'B86937' if j%2==0 else 'F8C778',-B)
for z in [.32,.374]:
    for s in [-1,1]:
        ribbon([wp(s*x,-d,z+y) for x,d,y in [(.009,.036,.008),(.028,.034,.027),(.046,.031,.052)]],[.001,.005,.0006],.0012,red,-B)


