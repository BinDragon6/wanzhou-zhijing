// Assign a distinct gesture in sound to each spell. h is the exact instant
// the simulation resolves contact. All settings vary a little on each cast.
import {hz} from './sound-palette.js';

function fire(e,t,d,w) {
  e.smoke(t,d,w,373);
  e.noise(t,d,2480,247,.88*w,-.15,.021,'gravel',.68,.241,.4,.58);
  e.scatter(t,d*.95,13,w,'fire');
}
function chain(e,t,w,p) {
  e.fm(t,.177,651,66,1.37,3.06,.274*w,p,.0009,.052);
  e.noise(t,.165,8210,671,.683*w,p,.001,'air',.65,.075);
  e.noise(t+.013,.29,2366,290,.82*w,p,.001,'gravel',.82,.078,p,.84);
}
function fault(e,t,w,d=.86) {
  for(let i=0;i<4;i++){
    const p=e.side(),s=t+.089*i*e.between(.72,1.2);
    e.noise(s,d*.55,840-i*98,85,.76*w,p,.004,'gravel',.61,.181,p,.52);
    e.tone(s,d*.37,183-i*22,59,.186*w,p*.4,'bronze',.004,.097,.62);
  }
  e.scatter(t+.036,d,11,w);
}
function breath(e,h,f,weight=1) {
  e.flare(0,h*.83,.71*weight,f);
  e.noise(0,h*1.08,2780,577,.237*weight,.21,.031,'ash',1.76,.39,-.44);
}
function wand(e,h,key,pan=1) {
  e.noise(0,.085,5040,752,.54,0,.001,'air',.97,.035);
  e.tone(0,.102,778,215,.121,.03,'bronze',.002,.071,.49);
  e.fm(.008,h*.96,key*1.731,key*.464,1.42,.731,.153,-.22*pan,.011,.257);
  e.noise(.01,h*.98,338,5260,.717,-.4*pan,h*.63,'ash',1.41,.416,.5*pan);
}
function lift(e,t,f,d,w=1) {
  for (const [j,r] of [1,1.499,2.003].entries()){
    const p=j%2?.45:-.33;
    e.tone(t+j*.049,d,f*r*.53,f*r,.124*w,p,'felt',d*.263,.51,.86,-p);
  }
}
function bolt(e,t,d,w,p){
  e.noise(t,d,340,4830,.69*w,p,d*.28,'air',1.42,.09,-p);
  e.tone(t,d,1577,166,.148*w,p,'velvet',.007,.123,.94,-p);
  e.noise(t+d*.7,.063,4060,980,.54*w,-p,.001,'ash',.75,.104);
}

export function scoreSpell(e,s,boost) {
  const h=s.hit, dir=e.rand()>.5?1:-1;
  if(['light','heal','lift','guardian','lotus','echo','fetch'].includes(s.id))e.material='silk';
  if(['cut','disarm','stun','shield','volley','frost','shuriken'].includes(s.id))e.material='alloy';
  if(['dragon','tide'].includes(s.id))e.material='water';
  if(['rift','time','gate','gravity','repel','verdant'].includes(s.id))e.material='field';
  if(['spiral','cyclone','stars'].includes(s.id))e.material='wind';
  if(['kirin','chidori','storm'].includes(s.id))e.material='thunder';
  switch(s.id){
    case 'jian':{
      e.material='alloy';
      // A single bronze strike opens into a rising pentatonic flock.
      e.metal(0,164.81,.94,0,1.17);
      for(let k=0;k<5;k++){
        const p=(k-2)*.36;
        e.metal(.079+k*.097,[220,277.18,329.63,415.3,493.88][k],.42,p,1.31);
        e.noise(k*.09,.53,410,4770,.31,p,.126,'air',1.66,.18,-p);
      }
      e.flare(.36,h-.44,.96,440);
      for(let i=0;i<15;i++){
        const p=dir*(i%2?1:-1)*(.86-.036*i),t=h+.065*i;
        bolt(e,t-.34,.32,.51,p);
        e.metal(t,670+47*(i%5),.26,p*.6,.319);
        if(i%3===0)e.slam(t,.38,77-i*1.9,.42,p*.42);
      }
      e.slash(h+.57,.375,1.06,-dir,.67);
      e.slam(h+.91,1.36,41,1.29);fault(e,h+.92,.83,1.13);
      e.metal(h+.934,220,.99,-.28,1.31);break;
    }
    case 'thunderCage':{
      e.material='thunder';
      e.fm(0,h,73,269,1.37,2.12,.24,-.25,.38,.45);
      for(let i=0;i<9;i++){
        const t=.059*i,p=Math.sin(i*.698)*.72;
        e.noise(t,.47,106,767,.56,p,.028,'gravel',.82,.19);
        chain(e,.45+.077*i,.63,p);
      }
      e.scatter(.63,.82,28,.8,'arc');e.flare(.5,h-.65,.84,635);
      e.slam(h,1.65,41,1.35);fault(e,h+.035,.87,1.06);
      for(const [i,t] of [0,.12,.29,.54,.93,1.18].entries()){
        const p=i%2?-.61:.6;
        chain(e,h+t,1.37-i*.106,p);
        e.noise(h+t+.017,.42,2570,210,.83,p,.003,'ash',.59,.21,-p);
      }
      e.slam(h+.54,1.1,54,.73,-.44);e.smoke(h+.33,1.55,.97,172);break;
    }
    case 'equinox':{
      e.material='field';
      for(const [j,f] of [146.83,220,293.66,369.99,440].entries()){
        const p=(j%2?1:-1)*.75;
        e.tone(j*.084,h+.16,f*.5,f,.114,p,'felt',.57,.52,.92,-p);
        e.tone(.22+j*.073,h-.37,f*2.02,f*2,.058,-p,'velvet',.64,.49,.82,p);
      }
      lift(e,.14,293.66,1.31,.83);e.spin(.03,h-.12,5,.7,1.31);
      e.flare(.75,h-.93,1.04,227);e.slam(h,1.79,37,1.31);
      e.slam(h+.167,1.56,49,.73,.56);e.noise(h,1.74,4920,94,1.07,-.37,.01,'air',.88,.57,.53);
      for(let k=0;k<6;k++)e.metal(h+.12+.089*k,[293.66,440,587.33,659.25,739.99,880][k],.31,e.side(),1.8);
      e.smoke(h+.04,2.02,.78,241);break;
    }
    case 'spiral':
      e.spin(0,h+.071,6,.93,1.42);
      e.fm(0,h,98,588,1.996,1.18,.21,-.13,h*.74,.12);
      e.flare(.054,h*.86,.64,639);
      e.slam(h,1.07,49,.81);
      e.spin(h+.02,.85,5,.77,.72);
      e.smoke(h,.95,.57,449);
      break;
    case 'eclipse':
      e.flare(0,h*.956,.75,201);
      e.fm(.034,h,386,43,1.054,1.134,.198,.13,.086,.277);
      e.slam(h,1.04,41,1.23);
      fire(e,h,1.74,1.14);
      for(const j of [0,1,2])e.tone(h+.122*j,1.19,71+j*5,52+j*2,.102,dir*(j-1)*.38,'bronze',.137,.283);
      break;
    case 'chidori':
      e.scatter(0,.192,9,1.23,'arc');
      e.fm(0,.26,727,2570,1.77,1.36,.102,.13,.162,.17);
      e.slash(.014,.213,1,dir,1.42);
      chain(e,h,1.25,.08);
      e.slam(h,.862,57,.56);
      chain(e,h+.055,.76,-.55*dir);chain(e,h+.102,.61,.67*dir);
      e.scatter(h+.089,.711,10,.78,'arc');
      break;
    case 'fireball':
      breath(e,h,353);e.slash(.013,h*.9,.65,dir,.51);
      e.noise(.01,h*1.04,780,112,.76,.15,.071,'gravel',.6,.54,-.31,.63);
      e.slam(h,1.14,44,1.08);fire(e,h,1.63,1.14);
      e.slam(h+.169,.38,60,.52,.34*dir);
      break;
    case 'dragon':
      e.flare(0,h*.86,.94,347);
      e.noise(.003,h+.091,280,1354,.91,-.74,.172,'ash',.62,.6,.78,.75);
      e.fm(.013,h,133,346,1.06,1.33,.17,-.36,.13,.36);
      e.scatter(.07,h*.86,9,.8,'water');
      e.slam(h,.992,45,1);
      e.noise(h,1.6,3087,391,.913,.18,.014,'air',.54,.29,-.78);
      e.smoke(h,1.73,.82,472);e.scatter(h+.064,1.37,18,1.01,'water');
      break;
    case 'wall':
      e.noise(0,h,1150,108,.73,-.31,.07,'gravel',.56,.48,.27,.55);
      e.tone(0,h,43,116,.29,0,'velvet',.132,.46);
      e.slam(h,1.18,47,.793);fault(e,h,1.28,1.03);
      e.slam(h+.206,.55,59,.487,.48);
      break;
    case 'shuriken':
      e.spin(0,h,8,1.12,1.67);
      e.tone(.01,h,355,1394,.093,.19,'bronze',.12,.64,.83,-.22);
      e.metal(.018,857,.76,.44,.28);e.slam(h,1,53,.66);
      for(let i=0;i<4;i++)e.slash(h+i*.086,.233,.78*(1-i*.136),i%2?1:-1,1.92-.23*i);
      e.scatter(h+.081,.69,9,.72,'ice');
      break;
    case 'echo':
      for(const p of [-1,1]){
        const a=p===1?.145:0;
        e.noise(a,.331,3690,122,.674,p*.67,.017,'ash',.58,.168,p*.93);
        e.tone(a,.312,p>0?369:311,82,.168,p*.71,'reed',.005,.155);
        e.chime(a+.031,p>0?698:523,.623,.7,p*.84);
      }
      e.slam(h,.777,61,.589);
      for(let i=0;i<5;i++)bolt(e,h-.045+.121*i,.255,.593,(i%2?1:-1)*.72);
      break;
    case 'rift':
      e.fm(0,h,596,67,1.006,2.2,.139,.06,.043,.61);
      e.noise(0,h,3120,86,.9,.83,h*.84,'ash',.73,.1,-.52);
      e.slam(h,.99,38,1.08);
      e.spin(h,1.158,7,.72,.73);
      for(const r of [1,1.011])e.tone(h,1.73,213*r,44*r,.17,r===1?-.69:.69,'velvet',.021,.285,.96);
      break;
    case 'kirin':
      e.smoke(0,h,.65,232);
      e.flare(.046,h*.79,.95,783);
      e.scatter(.13,.55,9,.84,'arc');
      chain(e,h-.167,.683,-.64);
      chain(e,h,1.21,.06);e.slam(h,1.31,44,1.57);
      e.slam(h+.158,.69,57,1.04,-.59);
      e.slam(h+.337,.53,47,1.29,.69);
      e.smoke(h,2.23,1.19,245);
      e.scatter(h+.03,1.04,16,1.01,'arc');
      break;
    case 'cut':
      e.metal(0,701,.964,-.42*dir,.396);
      e.slash(.018,h*.98,1.09,dir,1.22);
      e.tone(.036,h,476,1907,.084,-.67*dir,'reed',.145,.44,.88,.71*dir);
      e.slam(h,1.17,47,.843);
      e.metal(h+.019,523,1.25,.13,1.14);
      e.slash(h+.017,.431,.78,-dir,.84);
      e.scatter(h+.018,.86,12,.82,'ice');
      break;
    case 'lotus':
      breath(e,h,496,.84);
      e.chime(.025,698,.583,.99,-.42);
      e.slam(h,.903,54,.798);
      for(const [i,n] of [64,69,71,76,81,83].entries()){
        const p=Math.sin(i*2.519);
        e.chime(h+i*.078,hz(n),1.032,.81,p*.78);
        e.noise(h+i*.075,.22,2908,347,.35,p,.023,'ash',1.37,.19);
      }
      e.bloom(h+.136,50,[0,7,14],1.073,.63);
      break;
    case 'nova': {
      // Rising circles, vacuum before contact, a deep pressure front,
      // delayed secondary fronts, wide ignition and a long rain of cinders.
      const power=1+.115*boost;
      for(let i=0;i<3;i++){
        const t=[0,.356,.711][i],p=(i-1)*.61;
        e.metal(t,[293.66,440,587.33][i],.79+.106*boost,p,.741);
        e.noise(t,.392,2180,144,.52,p,.013,'ash',.6,.13,-p);
        e.tone(t,.771,[146.83,220,293.66][i],[147.3,221.7,295.34][i],.125,p,'velvet',.046,.322);
        if(i<boost)e.chime(t+.09,880+294*i,.712,.853,-p);
      }
      e.flare(.048,h-.206,power,652);
      e.tone(.13,h-.271,37,111,.32,0,'bronze',h-.438,.49);
      e.noise(h-.467,.351,4320,78,.92,.58,.259,'ash',.55,.08,-.6);
      e.slam(h,1.51*power,44,1.57);
      e.slam(h+.077,.87*power,54,1.21,-.61);
      e.slam(h+.253,.764*power,40,1.31,.59);
      e.noise(h,1.41,4400,138,1.33,-.1,.002,'air',.53,.157,.74);
      fire(e,h,2.349+boost*.18,1.36*power);
      fault(e,h+.18,.92*power,1.41);
      e.scatter(h+.6,1.773,12,.716,'ice');
      if(boost)e.bloom(h+.351,38,[0,7,12,19],1.938,.544*power,.094);
      break;
    }
    case 'meteor':
      e.noise(0,h,580,7680,1.09,-.69,h*.83,'air',1.27,.39,.13);
      e.noise(0,h,56,1280,.92,.76,h*.89,'ash',.62,.16,-.06);
      e.fm(.073,h-.074,784,70,1.55,.94,.173,-.21,h*.664,.54);
      e.tone(.034,h,92,43,.23,0,'velvet',h*.68,.53);
      e.slam(h,1.496,39,1.416);
      e.slam(h+.143,.872,54,.793,.558);
      fire(e,h,1.907,1.046);fault(e,h+.093,1.33,1.483);
      break;
    case 'storm':
      e.scatter(0,h,9,.96,'arc');
      e.flare(.021,h*.88,.906,741);
      e.slam(h,1.08,51,1.11);
      for(const [i,t] of [0,.093,.211,.393,.564].entries()){
        const p=[-.17,.74,-.68,.59,-.38][i];
        chain(e,h+t,1.21-.115*i,p);
        if(i%2===0)e.slam(h+t,.475,67-i*4,.49,p);
      }
      e.smoke(h+.11,1.979,.923,203);
      break;
    case 'frost':
      e.flare(0,h*.94,.796,1110);e.scatter(.046,h*.73,9,.647,'ice');
      e.slam(h,.886,55,.797);e.metal(h,999,.765,-.13,.413);
      e.noise(h,1.717,5560,680,1.01,.24,.017,'air',1.31,.238,-.42);
      e.scatter(h,1.183,22,1.29,'ice');
      e.bloom(h+.163,62,[0,7,14],1.498,.523,.093);
      break;
    case 'gravity':
      e.flare(0,h,.762,260);
      e.fm(.006,h,573,52,1.007,1.42,.258,.11,.167,.44);
      e.slam(h,.87,37,1.643);
      for(let j=0;j<3;j++){
        e.tone(h+.082*j,1.756,172+j*3,38+j*5,.132,(j-1)*.48,'bronze',.081,.393,.954);
        e.noise(h+.042*j,1.234,2910,69,.53,(j-1)*.84,.127,'ash',1.71,.22,0);
      }
      e.spin(h,1.314,6,.674,.65);
      break;
    case 'repel':
      e.noise(0,h*.842,3910,83,.97,0,h*.654,'ash',.55,.27);
      e.tone(0,h*.843,266,44,.243,0,'felt',.036,.38);
      e.slam(h,1.348,44,1.461);
      for(const p of [-1,1])e.noise(h,.887,1813,119,.953,0,.01,'ash',.49,.241,p,.71);
      e.smoke(h+.118,1.716,.92,217);
      e.metal(h+.017,396,.616,.39,.691);
      break;
    case 'time':
      e.metal(.008,811,.734,-.59,.15);e.metal(.151,536,.772,.59,.132);
      e.noise(.062,h-.071,1670,343,.6,.26,h*.68,'air',1.03,.14,-.46);
      e.slam(h,.714,49,.891);e.chime(h,659.255,2.338,1.21,.102);
      e.tone(h,1.917,196.7,196,.111,-.535,'felt',.037,.377);
      e.tone(h,1.917,194.2,196,.111,.535,'felt',.037,.377);
      for(const [i,t] of [.147,.341,.636,1.12].entries())e.metal(h+t,773-113*i,.41-.086*i,i%2?.47:-.47,.092);
      break;
    case 'heal':
      e.noise(0,h,392,3875,.325,-.216,h*.81,'ash',.67,.19,.35);
      e.chime(.017,587.33,.773,.699,-.4);e.chime(.168,880,.836,.668,.4);
      e.slam(h,.416,64,.693);
      e.bloom(h,50,[0,7,12,16,19],1.893,.752,.106);
      for(const [i,n] of [90,93,100,98].entries())e.chime(h+.277+i*.139,hz(n),1.257,.292,e.side(.7));
      e.noise(h,1.611,255,3881,.412,-.42,.274,'ash',1.08,.26,.484);
      e.scatter(h+.163,1.29,9,.376,'water');
      break;
    case 'gate':
      e.flare(0,h*.91,.921,459);
      e.spin(.052,h,4,.57,1.08);e.slam(h,.882,45,1.161);
      e.bloom(h,43,[0,7,14,17],1.925,.91,.075);
      e.noise(h,1.452,3130,174,.67,.73,.047,'ash',.75,.342,-.73);
      break;
    case 'phoenix':
      e.flare(0,h*.8,.845,839);
      for(let i=0;i<3;i++)e.slash(.034+i*.211,.32,.769,i%2?-1:1,.67);
      e.fm(.097,h,.324e3,1.513e3,2.018,.53,.074,.41,.239,.367);
      e.slam(h,1.13,48,.971);fire(e,h,1.81,1.012);
      e.bloom(h+.132,50,[0,7,12,14],1.63,.75);
      break;
    case 'cyclone':
      e.spin(0,h,4,.932,.708);
      e.slam(h,.836,48,1.281);e.spin(h,1.673,11,1.044,.838);
      for(const p of [-1,1])e.noise(h,1.895,241,1374,.621,p,.146,'ash',.67,.51,-p,.62);
      break;
    case 'stars':
      e.flare(.01,h*.91,.724,1104);
      e.bloom(.061,62,[0,7,12],.75,.637,.097);
      e.slam(h,.83,57,.857);
      for(const [i,t] of [0,.083,.191,.32,.414,.637,.786,.954].entries()){
        const p=e.side(.89);
        bolt(e,h+t-.116,.155,.719,-p);
        e.chime(h+t,hz([81,76,74,69,71,81,86,83][i]),.877,.717,p);
        e.noise(h+t,.173,1832,187,.611,p,.001,'ash',.59,.15);
      }
      break;
    case 'disarm':
      wand(e,h,721,dir);
      e.noise(h,.067,6623,2690,.803,.07,.001,'air',.756,.038);
      e.noise(h+.007,.207,1694,206,.726,.11,.001,'ash',.53,.097);
      e.tone(h+.003,.464,167,57,.473,-.04,'velvet',.002,.184,.341);
      e.metal(h+.016,871,1.069,.027,.623);
      e.noise(h+.018,.292,1590,309,.706,0,.041,'ash',.81,.193,.82*dir);
      e.metal(h+.241,543,.687,dir*.641,.393);
      break;
    case 'verdant':
      wand(e,h,267,dir);e.fm(.028,h,226,63,1.077,1.617,.236,.17,.097,.291);
      e.noise(.023,h*.885,840,5670,.578,-.374,h*.61,'gravel',.79,.244,.528);
      e.slam(h,1.207,39,1.256);chain(e,h,.876,.08);
      e.smoke(h,1.36,.963,238);
      e.fm(h+.066,1.244,186,41,1.019,1.056,.185,-.31,.043,.171);
      break;
    case 'light':
      wand(e,h,1019,dir);
      e.chime(h,1174.66,1.326,1.03,.14);e.chime(h+.087,1760,1.279,.644,-.223);
      e.bloom(h+.089,62,[0,7,16],1.218,.463,.054);
      e.noise(h,.621,2266,7520,.27,.221,.376,'air',1.11,.23,-.313);
      break;
    case 'guardian':
      wand(e,h,528,dir);e.flare(.063,h*.814,.546,772);
      e.slam(h,.727,61,.785);e.bloom(h,50,[0,7,12,19],1.626,.842,.075);
      for(const [i,t] of [0,.083,.26,.344,.516,.612].entries()){
        e.tone(h+t,.113,257,97,.121,(i%2?1:-1)*.33,'velvet',.002,.097,.52);
        e.noise(h+t,.131,2132,338,.271,(i%2?1:-1)*.46,.002,'gravel',.71);
      }
      break;
    case 'stun':
      wand(e,h,884,dir);e.slam(h,.959,58,.66);
      e.fm(h+.006,.393,581,92,1.551,1.3,.139,.05,.008,.117);e.scatter(h,.513,6,.66,'arc');
      break;
    case 'lift':
      wand(e,h,486,dir);e.slam(h,.51,64,.526);
      lift(e,h,397,1.687,1.023);
      e.chime(h+.083,587,.936,.74,.46);e.chime(h+.273,880,1.127,.632,-.463);
      e.noise(h,1.141,374,4330,.46,-.56,.43,'ash',1.14,.41,.593);
      break;
    case 'stone':
      wand(e,h,415,dir);e.slam(h,1.05,53,.687);
      fault(e,h,.83,.778);e.metal(h+.049,377,.656,.33,.311);
      break;
    case 'shield':
      wand(e,h,661,dir);e.slam(h,.861,52,.721);
      e.metal(h,553,.683,.04,.771);e.bloom(h+.014,50,[0,7,14],.917,.733,.036);
      e.slash(h+.025,.323,.548,-dir,.74);
      break;
    case 'ember':
      wand(e,h,404,dir);e.slam(h,.776,58,.56);
      fire(e,h-.077,1.417,.957);
      for(let i=0;i<3;i++)e.noise(h+.16*i,.386,656,2610,.55,e.side(.5),.063,'ash',.51,.33,e.side(.64));
      break;
    case 'volley':
      wand(e,h,965,dir);
      for(let i=0;i<7;i++){
        const t=h+.079*i,p=e.side(.871);
        bolt(e,t-.179,.203,.884,-p);
        e.noise(t,.18,2370,186,.53,p,.001,'ash',.64,.11);
        e.tone(t,.114,264,62,.217,p,'bronze',.002,.121,.46);
      }
      e.slam(h,.716,66,.541);
      break;
    case 'fetch':
      wand(e,h,633,-dir);e.slam(h,.591,63,.48);
      e.noise(h,.837,4122,287,.566,dir*.82,.403,'air',1.48,.41,0);
      e.chime(h+.146,659,.671,.675,.274);e.chime(h+.269,494,.774,.681,-.215);
      e.tone(h,.579,212,571,.104,-.71,'reed',.183,.46,.781,.013);
      break;
    case 'tide':
      wand(e,h,531,dir);
      e.slam(h,.838,58,.713);e.scatter(h-.123,1.18,16,1.14,'water');
      e.noise(h,1.154,3870,588,.786,-.35,.028,'air',.71,.311,.69);
      e.noise(h,1.066,763,176,.768,.52,.031,'ash',.65,.249,-.81,.71);
      break;
    default:
      breath(e,h,446);e.slam(h,.85,56,.735);
  }
}
