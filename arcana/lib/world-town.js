import * as T from 'three';
import {Shape,sin,cos,abs,min,max,TAU,PI,land,seed,tint,clamp} from './world-math.js';

const dark='#513642', timber='#864a34', gold='#efad42', trim='#fbdfa8';
const roofs=['#c55736','#a03e31','#2f6781','#9e4d39','#804246','#496577'];
function cottage(ctx,g,windows,x,z,a,scale,scheme) {
  const y=land(x,z)-.08, roof=roofs[scheme%roofs.length];
  const stucco=['#ffe1a5','#f6d498','#fad69e','#ffe7bb','#edd29b'][scheme%5];
  g.frame(x,y,z,a,scale);windows.frame(x,y,z,a,scale);
  g.box(0,-.47,0,4.7,1.57,3.66,'#8a7773');
  g.box(0,.35,0,4.65,.27,3.59,'#baa48a');
  g.box(0,1.8,0,4.45,2.91,3.48,stucco);
  g.box(0,3.21,0,4.76,.24,3.69,dark);
  for(const k of [-1,1]) {
    // Ridge, verge, eaves and alternating bands of terracotta tiles.
    g.tri([-2.31,3.306,k*1.75],[2.31,3.306,k*1.75],[0,5.28,k*1.75],stucco);
    g.box(0,4.19,k*1.76,.143,1.76,.12,timber);
    g.box(k*2.21,1.72,0,.181,3.36,3.72,timber);
    g.box(k*2.323,1.72,0,.071,2.77,3.34,stucco);
    g.box(k*2.38,1.72,0,.081,2.79,.123,dark);
    g.box(k*1.32,4.21,0,3.46,.171,4.16,roof,0,0,-k*.694);
    g.box(k*2.647,3.12,0,.177,.225,4.26,dark);
    g.box(k*1.32,4.23,2.11,3.55,.174,.159,timber,0,0,-k*.694);
    for(let j=0;j<7;j++) {
      const t=(j+.5)/7;
      g.box(k*(2.64*t+.048),5.42-t*2.2,0,.536,.077,4.26,tint(roof,j%2?.97:1.085),0,0,-k*.701);
    }
    for(const z0 of [-1.782,1.782]){
      for(const u of [1.97,.615])g.box(k*u,1.806,z0,.143,2.89,.126,timber);
      g.box(k*1.33,1.855,z0*1.029,1.046,1.246,.133,dark);
      windows.box(k*1.33,1.847,z0*1.067,.86,1.04,.045,'#ffce68');
      g.box(k*1.33,1.9,z0*1.092,.924,.073,.065,timber);
      g.box(k*1.33,1.865,z0*1.091,.069,1.057,.065,timber);
      g.box(k*1.33,1.203,z0*1.064,1.21,.139,.29,timber);
      if(z0>0) {
        g.box(k*1.33,1.304,2.058,1.09,.123,.21,'#478448');
        for(let h=0;h<6;h++)g.rock(k*1.33+(h-2.5)*.162,1.39,2.05,.131,.098,.131,h%2?'#fa9382':'#ffd974',0,h*1.31);
      }
    }
    for(const ez of [-.92,.92]) {
      g.box(k*2.38,1.88,ez,.12,1.23,.92,dark);
      windows.box(k*2.457,1.87,ez,.058,.963,.726,'#ffd782');
      g.box(k*2.51,1.81,ez,.07,.073,.814,timber);
    }
  }
  g.box(0,5.424,0,.29,.15,4.42,timber);
  g.box(0,1.345,1.87,1.136,2.249,.202,dark);
  g.box(0,1.341,1.992,.937,2.06,.098,'#9e5134');
  for(const j of [.56,1.89]) g.box(0,j,2.061,.918,.099,.069,dark);
  g.rock(.32,1.233,2.103,.072,.072,.061,gold);
  g.box(0,.194,2.122,1.61,.273,.79,'#b7a890');
  g.box(0,.09,2.575,1.801,.183,.38,'#9e9784');
  g.box(0,2.748,2.169,1.65,.111,.898,roof,.14);
  g.box(-1.25,4.779,-.74,.53,1.51,.51,'#a7755c');
  g.box(-1.25,5.506,-.74,.683,.182,.68,dark);
  g.box(-1.25,5.656,-.74,.59,.165,.59,'#d6aa84');
  ctx.solid(x,z,2.54*scale,5.3*scale,'house',y);
}

function windmill(ctx,x,z,a,scale) {
  const close=ctx.block('mill','风车磨坊');
  const y=land(x,z);
  const g=new Shape().frame(x,y,z,a,scale);
  const linen='#fff4d4',tile='#b44b37';
  g.column(0,.1,0,2.24,2.61,1.91,'#93857d',12);
  g.column(0,3.75,0,1.45,2.21,6.23,'#f6ddb3',14);
  for(const [yy,r,c] of [[.82,2.23,dark],[1.177,2.19,timber],[4.63,1.87,timber],[6.68,1.71,dark],[6.95,1.75,trim]]) {
    g.column(0,yy,0,r,r+.036,.153,c,14);
  }
  g.column(0,7.82,0,.146,1.99,1.86,tile,14);
  for(let k=0;k<5;k++){
    const r=1.93-k*.36;
    g.column(0,7.11+k*.34,0,r-.31,r+.093,.359,k%2?'#b44635':'#d5643b',14);
  }
  g.column(0,8.9,0,.017,.169,.6,gold,9);
  g.rock(0,8.92,0,.15,.154,.153,gold);
  for(let i=0;i<12;i++){
    const a=i*TAU/12,u=sin(a),v=cos(a);
    g.box(2.16*u,4.03,2.16*v,.98,.148,1.08,timber,0,a);
    g.box(2.54*u,4.488,2.54*v,.09,.977,.09,dark,0,a);
    const p=(i+1)*TAU/12;
    g.beam([2.54*u,4.904,2.54*v],[2.54*sin(p),4.904,2.54*cos(p)],.105,.102,dark);
    if(i%3===0){
      g.box(1.634*u,5.62,1.634*v,.62,1.092,.14,dark,0,a);
      g.box(1.703*u,5.62,1.703*v,.473,.922,.087,'#f2ba55',0,a);
    }
  }
  g.box(0,1.38,2.151,1.35,2.68,.25,dark);
  g.box(0,1.37,2.286,1.082,2.47,.099,'#a65d3c');
  g.box(0,2.86,2.268,1.96,.155,1.44,tile,.18);
  g.column(0,6.43,1.92,.315,.38,2.11,dark,12,Math.PI/2);
  g.build(ctx.root,null,true,true,'磨坊');
  ctx.solid(x,z,2.4*scale,8.8*scale,'mill',y);
  const blades=new Shape();
  for(let i=0;i<4;i++) {
    const a=i*PI/2,c=cos(a),s=sin(a);
    const pt=(u,v,w=0)=>[u*c-v*s,u*s+v*c,w];
    blades.beam(pt(.11,0),pt(4.69,0),.132,.169,dark);
    blades.beam(pt(1.54,.57),pt(4.64,1.11),.068,.071,timber);
    for(let j=0;j<9;j++){
      const u=1.51+j*.387,v=.57+j*.069;
      blades.beam(pt(u,-.119),pt(u,v+.093),.068,.076,timber);
      if(j===8)continue;
      blades.quad(pt(u+.013,.044,.017),pt(u+.371,.044,.013),pt(u+.371,v+.04,.04),pt(u+.013,v,.033),j===7?'#d1513e':linen);
    }
  }
  blades.column(0,0,.071,.37,.42,.37,'#a45434',12,PI/2);
  blades.column(0,0,.304,.236,.26,.16,gold,12,PI/2);
  const rotor=blades.build(ctx.root,null,true,true,'转动风帆');
  rotor.position.set(x+sin(a)*scale*3.07,y+6.43*scale,z+cos(a)*scale*3.07);
  rotor.rotation.order='YXZ';rotor.rotation.y=a;rotor.scale.setScalar(scale);
  ctx.updates.push(t=>{rotor.rotation.z=t*.37+a-1.09;});
  close();
}

function fence(g,x1,z1,x2,z2) {
  const n=Math.ceil(Math.hypot(x2-x1,z2-z1)/2.1);
  let last=null;
  for(let i=0;i<=n;i++){
    const x=x1+(x2-x1)*i/n,z=z1+(z2-z1)*i/n,y=land(x,z);
    g.box(x,y+.51,z,.143,1.21,.146,timber);
    g.box(x,y+1.132,z,.18,.096,.183,trim);
    if(last) for(const h of [.4,.83])g.beam([last[0],last[1]+h,last[2]],[x,y+h,z],.112,.148,'#ad7443');
    last=[x,y,z];
  }
}
function stalls(ctx,frame,banner) {
  const rand=seed(773);
  for(const [x,z,a,c] of [[20,-15,-.108,'#b94a42'],[28,-16,-1.16,'#458e8c'],[27,-24,-1.42,'#e18746']]) {
    const close=ctx.block('stall','集市摊位');
    frame=new Shape();
    const y=land(x,z);
    frame.frame(x,y,z,a);
    frame.box(0,.66,0,2.79,1.24,1.31,timber);
    for(let k=0;k<9;k++)frame.box((k-4)*.298,.63,.663,.277,1.177,.11,k%2?'#bd8459':'#b4774d');
    frame.box(0,1.27,0,2.98,.145,1.46,'#d6a469');
    for(const k of [-1,1]) frame.box(k*1.27,1.47,-.39,.148,2.98,.146,dark);
    for(let j=0;j<9;j++) {
      const u=(j-4)*.35,col=j%2?trim:c;
      frame.box(u,2.845,.11,.35,.088,1.86,col,.25);
      frame.box(u,2.48,1.015,.346,.29,.069,col);
      frame.tri([u-.173,2.344,1.05],[u+.173,2.344,1.05],[u,2.228,1.05],col);
    }
    for(let i=0;i<3;i++){
      const u=(i-1)*.93;
      frame.box(u,1.39,.06,.87,.161,.87,'#885038');
      for(let j=0;j<9;j++)frame.rock(u+(j%3-1)*.214,1.53+rand()*.075,(Math.floor(j/3)-1)*.192,.123,.149,.122,['#cd4834','#efb43d','#88b555'][i],.3,rand()*TAU);
    }
    ctx.solid(x,z,1.39,2.98,'stall',y);
    frame.build(ctx.root,null,true,true,'集市摊位');
    close();
  }
  for(const [x1,z1,x2,z2] of [[19,-23,28,-21],[19,-27,27,-26],[12,-15,18,-18]]) {
    const y1=land(x1,z1)+4.33,y2=land(x2,z2)+4.33;
    const at=t=>[x1+(x2-x1)*t,y1+(y2-y1)*t-sin(PI*t)*.79,z1+(z2-z1)*t];
    for(const [x,y,z] of [at(0),at(1)])banner.column(x,y-2.18,z,.059,.099,4.71,timber,7);
    for(let k=0;k<18;k++) {
      const a=at(k/18),b=at((k+1)/18),c=at((k+.5)/18);c[1]-=.43;
      banner.beam(a,b,.027,.027,dark);
      if(k%2===0)banner.tri(a,b,c,['#e04b44','#fcb339','#4086a7'][k%3]);
    }
  }
}

export function town(ctx) {
  const g=new Shape(),flags=new Shape(),lm=new T.MeshBasicMaterial({vertexColors:true});
  const houses=[
    [12.23,-27.4,-.27,.89,0],[20.4,-31.2,-.17,.92,2],[29.45,-28.5,-.91,.95,1],
    [33.65,-20.1,-1.88,.91,3],[36.7,-40,.21,1.09,4],[19.9,-39.2,.22,1.05,1],
    [26.7,-39.2,-.42,1.09,5],[43,-33.5,-.58,.82,2],[45.1,-24.2,-1.55,.82,3],
    // Keep the walkable approach to the observatory and the full radius
    // of the moving fight clear of eaves and bright foreground windows.
    [13.64,-33.52,-.11,.78,2],[22.72,-47.16,.27,1.06,1],
    [-59,-39,.63,.94,0],[-59.3,-51.3,.32,1.16,5],[-45.4,-49.9,.01,.85,3]
  ];
  for(const h of houses){
    const close=ctx.block('house','风行民居'),walls=new Shape(),lights=new Shape();
    cottage(ctx,walls,lights,...h);
    walls.build(ctx.root,null,true,true,'民居');
    lights.build(ctx.root,lm,false,false,'暖窗');
    close();
  }
  for(const p of [[16.85,-22.86,-.49,1.11],[33.8,-34.74,-.94,1.16],[-52.3,-46.3,.37,1.1]])windmill(ctx,...p);
  stalls(ctx,g,flags);
  g.frame();
  for(const span of [[10.8,-10.44,10.4,-15.5],[10.4,-15.5,12.9,-19.1],[14,-16,18.3,-17.21],
    [30.1,-12.2,35.7,-13.8],[37.8,-12.85,39.6,-18.88],[-43,-29,-39,-33],[-39,-33,-39,-41],
    [-45.4,-36.4,-49,-38.4],[-57,-32,-63,-34],[-61,-47,-64,-44.3]])fence(g,...span);
  g.build(ctx.root,null,true,true,'麦风镇');
  flags.build(ctx.root,null,false,true,'节庆彩旗');
  ctx.palettes.push(p=>lm.color.setScalar(p.moon>.1?1.28:.59));
}

