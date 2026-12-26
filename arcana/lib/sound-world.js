import {hz} from './sound-palette.js';

export function feedback(e,id,water,alternate) {
  const sd=alternate?1:-1;
  const pluck=(t,m,v,p=0)=>{
    const f=hz(m);
    e.fm(t,.251,f,f*.986,1.48,.357,.118*v,p,.003,.098);
    e.noise(t,.076,2860,721,.191*v,p,.001,'air',1.26);
    e.tone(t,.075,381,112,.12*v,p,'felt',.001,.062,.51);
  };
  switch(id){
    case 'owlRise':
      e.slam(.04,1.6,42,.94);e.smoke(.18,2.32,.79,146);
      for(const [i,f] of [55,82.41,110,164.81,220].entries()){
        e.tone(.12+i*.084,2.72,f*.782,f,.164,i*.29-.58,'bronze',.37,.77,.36);
        e.metal(.076+i*.148,f*4.25,.52,-.4+i*.2,1.13);
      }
      e.bloom(.45,45,[0,7,10,14,19],2.82,.62,.093);break;
    case 'owlFlare':
      e.spin(.01,1.72,7,.76,.69);e.slam(.09,1.36,39,1.14);
      e.slash(.33,.87,.65,-1,.83);e.slash(.73,.87,.65,1,.81);
      e.bloom(.08,42,[0,7,13,16,19],2.38,.81,.106);break;
    case 'owlWings':
      for(let i=0;i<3;i++){
        e.noise(i*.38,.61,155,1441,.63,i%2?.72:-.72,.13,'ash',.97,.28,i%2?-.69:.69);
        e.tone(i*.38,.33,122,53,.27,0,'felt',.08,.19,.38);
      }break;
    case 'owlTell':
      for(let i=0;i<3;i++)e.chime(i*.307,554.37+277.2*i,.69,.6,(i-1)*.37);
      e.noise(.07,.96,120,1461,.31,-.38,.47,'air',.97,.36,.38);break;
    case 'owlFocus':
      e.bloom(.06,40,[0,7,12,19,24],2.15,.51,.093);
      e.tone(.05,2.69,55,247,.26,0,'bronze',.22,.42,.48);
      e.flare(.13,2.45,.69,374);e.spin(.27,2.52,8,.37,.4);break;
    case 'owlCrash':
      e.slam(0,.81,49,.93);e.slam(.088,.49,67,.69);e.smoke(.029,1.03,.8,158);
      e.scatter(.04,.69,9,.73,'rock');break;
    case 'owlBreak':
      e.slam(.01,.92,43,.99);e.scatter(.07,1.21,17,.89,'ice');
      e.metal(.137,271,.91,-.42,.92);e.metal(.21,383,.55,.55,.58);
      e.chime(.4,1174.66,1.52,.47,-.14);break;
    case 'owlFall':
      e.spin(.06,1.03,8,.86,.86);e.tone(0,1.01,390,52,.34,0,'bronze',.11,.19,.39);
      e.slam(1.09,1.31,37,1.27);e.slam(1.26,.77,53,.87);
      e.smoke(1.14,1.92,.85,184);e.scatter(1.23,1.31,22,.92,'ice');
      e.bloom(1.43,50,[0,7,12,16,21],2.66,.71,.106);break;
    case 'verse':
    case 'ascend':{
      const rising=id==='ascend',f=rising?220:146.83;
      e.flare(0,1.11,.54,rising?518:311);
      e.tone(.08,2.63,f*.5,f,.139,0,'reed',.35,.41);
      e.bloom(.06,rising?57:50,[0,7,12,15,19],2.23,.68,.115);
      e.spin(.12,1.74,4,.31,.68);
      for(let i=0;i<(rising?7:4);i++)e.chime(.08+.18*i,f*[2,3,4,4.5,6,8,9][i],.79,.36,i%2?.51:-.51);
      break;
    }
    case 'shatter':
    case 'crystal':{
      const ice=id==='shatter';
      e.slam(.048,.61,ice?64:53,.43);
      e.scatter(.03,.84,14,.86,ice?'ice':'rock');
      for(let i=0;i<5;i++)e.metal(.06+.078*i,(ice?948:523)*(1+i*.189),.33,e.side(.84),.33);
      break;
    }
    case 'firestorm':
      e.spin(0,2.88,6,.72,.76);e.smoke(.075,2.65,.68,211);
      e.slam(.13,.72,43,.83);e.noise(.4,1.82,130,1600,.32,.7,.4,'gravel',.71,.15,-.6);break;
    case 'conduit':
    case 'thunderfire':
      for(let i=0;i<7;i++){
        const k=.11+i*.074,p=i%2?.64:-.64;
        e.noise(k,.17,4100,430,.41,p,.001,'air',.88,.16,-p);
        e.fm(k,.22,747,134,1.54,2.5,.13,p);
      }
      e.slam(.38,.75,id==='conduit'?61:45,.76);break;
    case 'implosion':
      e.noise(.02,.289,76,1543,.65,.44,.25,'ash',.74,.31,-.47);
      e.slam(.35,1.04,43,1.21);e.slam(.57,.78,51,.92);
      e.bloom(.38,42,[0,7,12,16],1.82,.61,.083);break;
    case 'recall':
      e.slash(.03,.7,.82,1,1.3);e.slash(.26,.61,.67,-1,1.1);
      e.metal(.56,1068,.62,.23,.6);e.metal(.89,487,.45,-.55,.34);break;
    case 'select':pluck(0,alternate?76:74,.833);break;
    case 'seal':
      e.noise(0,.124,2583,127,.613,.1,.002,'ash',.677,.118);
      e.tone(0,.186,171,62,.273,0,'velvet',.002,.113,.463);
      e.chime(.021,alternate?740:880,.611,.841,.142);
      e.chime(.094,alternate?1109:1318,.576,.543,-.143);
      break;
    case 'pinch':
      pluck(0,82,.936,.12);
      e.noise(.014,.351,480,4470,.423,-.25,.205,'ash',1.035,.15,.196);
      e.tone(.012,.292,553,1319,.064,0,'reed',.093,.357);
      break;
    case 'open':
      e.noise(0,.368,349,2137,.29,.323,.074,'ash',.667,.347,-.253);
      pluck(0,62,.628,-.12);pluck(.057,69,.745,.12);e.chime(.084,880,.557,.46,.1);break;
    case 'close':
      e.noise(0,.256,2366,137,.28,-.41,.044,'ash',.754,.145,.297);
      pluck(0,69,.59,.11);pluck(.046,62,.662,-.14);break;
    case 'ready':
      e.chime(0,659,.72,.781,-.24);e.chime(.093,988,.836,.72,.24);
      e.tone(0,.28,220,330,.092,.01,'reed',.034,.21);break;
    case 'disarm':
      e.metal(0,911,.928,-.22,.429);e.slash(.012,.317,.426,sd,.87);
      e.metal(.193,571,.657,.53,.419);e.metal(.337,482,.38,.62,.264);break;
    case 'hit':
      e.noise(0,.096,3117,229,.46,0,.0008,'ash',.64,.106);
      e.tone(0,.142,208,54,.246,0,'velvet',.0015,.133,.45);
      e.noise(.009,.145,1331,349,.358,.08,.011,'gravel',.67,.094,.17,.6);
      break;
    case 'stone':
      e.slam(0,.317,66,.382);e.scatter(.008,.337,5,.616,'rock');break;
    case 'crate':
      for(const [i,f] of [229,405,537].entries()){
        const p=i===1?.33:-.18;
        e.tone(i*.019,.147,f,f*.713,.133-i*.024,p,'bronze',.001,.092,.51);
        e.noise(i*.019,.142,2370,246,.486,p,.002,'gravel',.73,.126,p,.82);
      }
      e.tone(0,.232,143,66,.174,0,'velvet',.003,.13,.37);break;
    case 'sword':
      e.metal(0,601,.995,.04,.574);
      e.metal(.084,862,.46,-.17,.322);
      e.noise(0,.161,1625,341,.33,.05,.002,'ash',.79,.17);break;
    case 'hurt':
      e.slam(0,.615,54,.489);
      e.fm(.006,.402,152,57,1.1,1.261,.186,.08,.013,.13);
      e.noise(.007,.277,1774,241,.6,-.09,.009,'gravel',.51,.104,-.23,.81);break;
    case 'defend':
      e.slam(0,.407,63,.373);e.metal(.008,571,.781,.11,.459);
      e.chime(.038,986,.529,.61,-.23);break;
    case 'step':
      if(water){
        e.noise(0,.147,1466,297,.314,sd*.15,.005,'ash',.619,.211);
        e.noise(.014,.217,3420,797,.227,sd*.18,.012,'air',1.37,.128);
        e.scatter(.011,.103,3,.417,'water');
      } else {
        e.noise(0,.166,873,114,.226,sd*.15,.003,'ash',.563,.18);
        e.noise(.009,.134,4181,893,.231,sd*.153,.006,'gravel',.793,.173,sd*.216,.713);
        e.noise(.035,.191,3520,724,.102,sd*.17,.037,'air',1.429,.22);
      }
      e.tone(0,.119,117,49,.077,sd*.115,'felt',.007,.191,.49);break;
    case 'takeoff':
      e.slam(0,.63,51,.69);
      e.noise(.009,.45,121,1870,.54,-.38,.036,'ash',.87,.22,.48);
      e.noise(.047,.65,445,2650,.36,.54,.085,'air',.91,.21,-.41);
      e.tone(.017,.4,62,202,.143,0,'felt',.032,.149);
      e.smoke(.11,.71,.38,195);
      break;
    case 'jump':
      e.noise(0,.312,133,1891,.413,-.19,.073,'ash',.64,.21,.323);
      e.tone(0,.177,92,177,.105,0,'felt',.023,.127);
      e.noise(.012,.13,1620,383,.322,.19,.007,'gravel',.59,.151);break;
    case 'land':
      e.slam(0,.383,59,.39);
      e.scatter(.001,.196,5,.43,water?'water':'rock');
      e.noise(.023,.317,water?2870:1530,417,.37,.25,.012,water?'air':'gravel',.78,.202,-.32);
      break;
    case 'enemy':
      e.noise(0,.213,224,1852,.413,-.19,.077,'ash',.84,.19,.28);
      e.fm(.01,.336,192,91,1.512,1.021,.205,.05,.095,.2);
      e.tone(.049,.341,277,137,.097,.15,'bronze',.041,.114,.561);
      e.metal(.167,359,.381,-.16,.267);break;
    case 'destroy':
      e.slam(0,.647,56,.611);
      e.noise(.03,.573,1632,136,.534,-.32,.002,'gravel',.601,.246,.397,.544);
      e.scatter(.006,.618,8,.77,'rock');e.metal(.011,485,.47,.313,.341);break;
    case 'rebuild':
      e.flare(0,.667,.643,675);
      e.scatter(.021,.507,7,.637,'ice');
      e.bloom(.371,50,[0,7,14,19],1.334,.627,.077);
      e.slam(.677,.388,51,.724);break;
    case 'victory':
      e.slam(0,.66,55,.88);e.bloom(.011,50,[0,7,12,16,19],2.42,.896,.042);
      for(const [i,n] of [62,69,74,76,81,86].entries()){
        const t=[0,.137,.276,.507,.641,.903][i];
        e.chime(t,hz(n),1.86,1.02-.07*i,(i-2.5)*.144);
        e.tone(t,.94,hz(n-12),hz(n-12)*.999,.116,(i%2?.29:-.29),'velvet',.047,.32);
      }
      e.smoke(.013,1.718,.391,349);break;
    case 'defeat':
      e.slam(0,.719,41,1.132);e.smoke(.015,1.636,.482,272);
      for(const [i,n] of [50,48,45,38].entries()){
        const f=hz(n),t=i*.247;
        e.tone(t,1.648,f,f*.989,.175,(i-1.5)*.132,'velvet',.04,.31);
        e.fm(t,1.05,f*2.01,f*1.957,1.47,.284,.079,-.16,.01,.196);
      }
      break;
    case 'chest':
      e.noise(0,.213,1870,330,.39,-.244,.006,'gravel',.91,.19);
      e.metal(.06,837,.64,-.143,.283);
      for(const [i,n] of [74,78,81,86].entries())e.chime(.118+i*.062,hz(n),1.357,.96,(i-1.5)*.274);
      e.bloom(.248,50,[0,7,16],1.47,.509,.05);break;
    case 'portal':
      e.spin(0,.706,4,.64,.799);
      e.flare(.015,.356,.613,629);
      e.slam(.368,.591,47,.786);
      e.bloom(.398,50,[0,7,14],1.26,.693,.054);break;
    case 'wave':
      e.slam(0,.779,47,.974);
      e.slam(.222,.487,57,.593);
      for(const [i,f] of [146.83,220,293.66].entries()){
        e.tone(.025+i*.123,1.133,f*.946,f,.185,(i-1)*.34,'bronze',.121,.37,.16);
        e.tone(.026+i*.123,1.168,f*1.033,f*.995,.104,-(i-1)*.34,'velvet',.129,.36,.19);
      }
      break;
    case 'collapse':
      for(const [i,t] of [0,.141,.276,.487,.691].entries()){
        const p=e.side(.73);
        e.slam(t,(1-.113*i)*.593,47+i*3,.81-i*.053,p);
        e.noise(t+.031,.613,1274,97,.754,p,.031,'gravel',.65,.22,p*.5,.427);
      }
      e.smoke(.012,1.82,.985,243);e.scatter(.096,1.464,21,1.04);
      break;
    default:return false;
  }
  return true;
}

// 8 bars in D Dorian, 6/8. A low bowed pedal, two open voices, and sparse
// felt mallets. The second pass has a responding motif. No recorded assets.
const bass=[38,36,41,43,38,45,43,36];
const dyads=[[57,64],[55,62],[57,65],[59,62],[57,65],[60,64],[59,62],[55,64]];
const melody=[
  [74,0,0,69,72,0],[0,0,67,0,69,0],[72,0,0,77,76,0],[0,74,0,0,0,0],
  [69,0,72,74,0,0],[76,0,0,69,0,0],[71,74,0,0,69,0],[67,0,0,0,0,0],
  [0,69,74,76,0,77],[0,0,76,0,72,0],[0,69,0,72,74,0],[79,0,0,76,74,0],
  [0,0,69,74,0,0],[0,69,72,76,0,0],[74,0,71,0,0,69],[0,0,67,0,0,0]
];
// The ruin has its own 12/8 battle score. In the second phase the low
// ostinato doubles in density while the answering brass moves up an octave.
const roots=[38,38,34,36,38,41,31,33];
const airs=[[0,7,12,13],[0,12,7,5],[0,7,12,16],[0,7,14,12],[0,12,13,12],[0,7,11,7],[0,7,10,12],[0,7,13,11]];
const calls=[[62,0,65,64],[62,0,57,0],[65,0,69,70],[67,0,0,64],[62,69,74,72],[69,0,65,0],[67,65,62,64],[61,0,0,0]];
export function eclipseBeat(e,beat,step,phase){
  const bar=Math.floor(beat/12)%8,k=beat%12,p=Math.floor(k/3),root=roots[bar];
  const f=hz(root),strong=k%3===0,charged=phase===2;
  if(k===0){
    for(let s of [-1,1]){
      e.tone(0,step*13.5,f*(1+s*.007),f*(1+s*.0024),.25,s*.46,'reed',.19,.61);
      const m=hz(root+19);
      e.tone(.019,step*11.94,m*.965,m*(1-s*.0035),.145,-s*.58,'velvet',.41,.76);
    }
  }
  if(strong||k===5||charged&&k===10){
    const accent=k===0||k===6;
    e.tone(0,accent?.57:.29,accent?138:175,accent?44:65,accent?.474:.25,-.16,'velvet',.004,.18,.46);
    e.noise(.006,.24,accent?930:1310,175,accent?.49:.29,k%2?.31:-.31,.004,'gravel',.93,.17);
    if(k===0)e.metal(.028,246.94,.23,.52,step*5.2);
  }
  if(charged||k%3!==1){
    const m=hz(root+airs[bar][p]+(k%3===1?12:0));
    const pan=k%2?-.42:.42;
    e.tone(0,step*1.77,m*.99,m,strong?.22:.129,pan,'bronze',.011,.107,.41);
    e.noise(.001,.081,3290,687,.103,-pan,.004,'air',1.03,.17);
  }
  if(strong&&calls[bar][p]){
    const m=hz(calls[bar][p]);
    const length=(calls[bar][p+1]?3.5:5.95)*step;
    for(const sign of [-1,1]){
      e.tone(.026,length,m*.987,m*(1+.0045*sign),.156,sign*.49,'bronze',.073,.32,.42);
      e.tone(0,length*1.12,m*.503,m*.499,.134,-sign*.33,'reed',.137,.41);
    }
    if(charged){
      e.fm(.024,length*.79,m*1.998,m*2.002,1.994,.43,.14,-.36,.025,.2);
      e.chime(.034,m*2,length*1.26,.27,.41);
    }
  }
}
export function musicBeat(e,beat,eighth,night,combat) {
  const bar=Math.floor(beat/6)%16,i=bar%8,k=beat%6;
  if(k===0){
    const bassHz=hz(bass[i]);
    for(const p of [-1,1]){
      e.tone(0,eighth*8.15,bassHz*(1+p*.004),bassHz*(1+p*.002),.165,p*.37,'reed',eighth*1.32,.643);
      const n=hz(dyads[i][p===1?0:1]);
      e.tone(.041,eighth*7.7,n*(1+p*.004),n,.094,p*.59,'felt',eighth*1.54,.654,.33);
      e.tone(.067,eighth*7.88,n*.501,n*.498,.047,-p*.54,'velvet',eighth*1.47,.729,.42);
    }
  }
  if(k===0||k===3){
    const f=hz(dyads[i][k===0?0:1]);
    e.fm(0,eighth*3.71,f,f*.999,1.994,.41,.095,k===0?-.436:.327,.007,.182);
    e.noise(0,.067,1330,376,.063,-.28,.002,'ash',1.7);
  }
  const m=melody[bar][k];
  if(m){
    const f=hz(m),p=e.side(.313),t=e.rand()*.026;
    e.tone(t,eighth*4.537,f*1.003,f,.123,p,'reed',.008,.229,.27);
    e.fm(t+.008,eighth*3.382,f*.998,f*.995,2.007,.53,.077,-p,.012,.163);
    e.noise(t,.136,2070,433,.056,p,.006,'ash',1.62,.12);
    if(night&&k===0)e.chime(t+.096,f*2.003,1.762,.216,-.28);
  }
  if(combat&&(k===0||k===2||k===3||k===5)){
    e.tone(0,.291,124,k===0?49:61,k===0?.263:.161,-.14,'velvet',.003,.154,.46);
    e.noise(.01,.237,870,118,.228,k%2?.4:-.4,.005,'ash',.731,.147);
  }
}

export function biome(e,{night,area,water}) {
  const p=e.side(.85);
  if(area==='gate'||area==='grove'||area==='shrine') {
    const n=area==='gate'?50:area==='grove'?74:69;
    e.chime(0,hz(n),2.146,.264,p);
    e.chime(e.between(.119,.311),hz(n+7),1.762,.163,p-.15);
    return;
  }
  if(water||area==='falls'){
    e.scatter(0,1.317,5,.123,'water');
    e.noise(.012,1.386,843,413,.107,p,.272,'ash',.614,.562,-p);
    return;
  }
  if(area==='mill'&&e.rand()<.55){
    for(let i=0;i<3;i++){
      e.noise(i*.513,.369,387,96,.124,p,.049,'gravel',.73,.283,p,.47);
      e.tone(i*.513,.196,271,196,.019,p,'bronze',.039,.126);
    }
    return;
  }
  if(night){
    for(let i=0;i<4;i++){
      const f=e.between(3468,3650);
      e.tone(i*.112,.071,f,f*1.03,.011,p,'sine',.009,.518);
    }
  }else{
    const root=e.between(1600,2460);
    for(let i=0;i<3;i++){
      const a=i===1?1.22:1,b=i===1?.94:1.28;
      e.tone(i*.156,.136,root*a,root*b,.024,p,'felt',.034,.328,.698,p-.036);
    }
  }
}
