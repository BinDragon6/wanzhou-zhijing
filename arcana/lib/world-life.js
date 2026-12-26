import {scenery} from './world-profile.js';
import * as T from 'three';
import {Shape,TAU,PI,sin,cos,max,min,abs,clamp,seed,tint,land,riverX,riverWidth,scatter} from './world-math.js';

function archipelago(ctx) {
  const rand=seed(2289);
  const islands=[
    [-10.5,21.7,-42,3.98],[-16.3,20.9,-45.5,1.27],
    [25,26.83,-49,4.1],[34.5,24.45,-54,1.93],
    [-55.8,27.3,-14.88,4.84],[-12.1,22.11,40.65,3.63],
    [52.2,25.4,9.6,3.44],[59.15,24.3,5.3,1.91],
    [12.11,23.61,72.13,5.17],[-62.41,32.2,56.14,4.44]
  ];
  for(const [x,y,z,s] of islands){
    const g=new Shape();
    const stone=['#536076','#6e7688','#878687','#514d63'];
    const n=13;
    const lower=[],upper=[];
    for(let i=0;i<n;i++){
      const a=i*TAU/n,r=.89+rand()*.18;
      lower.push([cos(a)*r*.68,-.36-rand()*.26,sin(a)*r*.68]);
      upper.push([cos(a)*r,-.046+rand()*.052,sin(a)*r]);
    }
    for(let i=0;i<n;i++){
      const b=(i+1)%n;
      g.tri(lower[i],lower[b],[.11,-1.24,.08],stone[i%4],stone[b%4],'#353a53');
      g.quad(lower[i],upper[i],upper[b],lower[b],stone[i%4],stone[(i+1)%4]);
      g.tri(upper[i],upper[b],[0,.088,0],'#9bcc51','#79ab42','#bbd76c');
      const [u,v,w]=upper[i];
      const ht=.21+rand()*.56;
      const sz=.112+rand()*.16;
      g.column(u*.87,v-ht*.51,w*.87,sz,.022,ht,stone[i%4],5,.085,.19*i,.15);
      g.rock(u*.88,v+.007,w*.88,.228,.102,.25,['#4c9757','#80b23e','#b0cf5e'][i%3],rand(),rand()*TAU,.16);
      if(i%3===0)g.column(u*.88,v-.12,w*.88,.083,.006,.387,'#4d9459',5);
    }
    if(s>=3){
      for(const k of [-1,1]){
        g.column(k*.28,.32,0,.063,.079,.64,'#ebe0b9',6);
        g.column(k*.28,.623,0,.095,.11,.083,'#b88f51',6);
      }
      g.box(0,.693,0,.787,.119,.181,'#dbd2bf');
      g.box(0,.764,0,.809,.035,.193,'#dda54c');
      g.rock(0,.386,0,.096,.222,.096,'#86fdff',0,.26,.28);
    }
    for(let j=0;j<5;j++){
      const u=.35+.26*rand(),w=rand()-.5,h=.32+rand()*.44;
      const d=j%2?1:-1;
      g.column(u*d,h*.21,w,.023,.051,h*.53,'#854835',6);
      g.column(u*d,h*.56,w,.033,h*.273,h*.74,'#377065',7);
      g.column(u*d,h*.81,w,.018,h*.217,h*.66,'#79a949',7);
    }
    for(let j=0;j<8;j++){
      const a=rand()*TAU,r=.9+rand()*.42,u=cos(a)*r,w=sin(a)*r;
      const size=.048+rand()*.113;
      g.rock(u,-.41-rand()*.66,w,size,size*1.33,size,stone[j%4],rand(),j,rand());
    }
    const mesh=g.build(ctx.root,null,false,false,'流云浮岛');
    mesh.position.set(x,y,z);mesh.scale.setScalar(s);
    mesh.rotation.y=rand()*.37;
    ctx.updates.push(t=>{
      mesh.position.y=y+.37*sin(t*.285+x)+.09*cos(t*.41+z);
      mesh.rotation.z=.017*cos(t*.28+z);
    });
  }
}

function swallows(ctx) {
  const rand=seed(5234);
  const g=new T.BufferGeometry();
  const birds=[];
  for(let i=0;i<29;i++)birds.push({
    centerX:[-17,21,47,-42][i%4],centerZ:[-33,-26,54,20][i%4],
    offset:rand()*2.81,length:14+rand()*14,height:9.58+rand()*6.11,phase:rand()*TAU,
    size:.32+rand()*.29
  });
  const positions=new Float32Array(birds.length*3*3*6),attr=new T.BufferAttribute(positions,3);
  attr.setUsage(T.DynamicDrawUsage);
  g.setAttribute('position',attr);
  const m=new T.MeshBasicMaterial({color:'#354254',side:T.DoubleSide});
  const flock=new T.Mesh(g,m);flock.name='雨燕';flock.frustumCulled=false;ctx.root.add(flock);
  let last=-Infinity;
  ctx.updates.push(t=>{
    if(ctx.mobile&&ctx.quality==='low'&&t-last<1/15-.002)return;
    last=t;
    let index=0;
    for(const b of birds){
      const a=t*.213+b.offset+b.centerX*.31;
      const x=b.centerX+cos(a)*b.length,z=b.centerZ+sin(a)*b.length*.63;
      const y=b.height+sin(a*2.3+b.phase)*.8;
      const phase=b.phase%5<1?.091:sin(t*(9.2+b.offset)+b.phase)*.49;
      const wing=(r,h,l)=>{
        positions[index++]=x+b.size*(r*cos(a)-l*sin(a));
        positions[index++]=y+b.size*(h+.26*r);
        positions[index++]=z+b.size*(r*sin(a)+l*cos(a));
      };
      for(const k of [-1,1]) {
        wing(0,0,.42);wing(k*.51,.24+phase*.31,.1);wing(0,0,-.29);
        wing(k*.51,.24+phase*.31,.1);wing(k,phase,-.38);wing(0,0,-.29);
        wing(0,-.02,.24);wing(k*.11,0,-.58);wing(-k*.09,0,-.23);
      }
    }
    attr.needsUpdate=true;
  });
}

function motes(ctx) {
  const rand=seed(92),positions=[],phases=[],colors=[];
  function add(x,y,z,mode,size,c) {
    positions.push(x,y,z);phases.push(mode,rand()*TAU,size);
    colors.push(...tint(c).toArray());
  }
  for(let i=0;i<1310;i++) {
    const a=rand()*TAU,r=21*rand(),mode=i%3;
    if(i<346) {
      const x=46+cos(a)*r,z=52+sin(a)*r;
      add(x,land(x,z),z,0,.064+.111*rand(),rand()<.5?'#ffabc9':'#ffe3eb');
    }else if(i<605){
      const x=-52+cos(a)*r*.79,z=22+sin(a)*r*.74;
      add(x,land(x,z),z,1,.061+rand()*.155,rand()<.5?'#91fbff':'#e3aaff');
    }else{
      const x=rand()*146-73,z=rand()*146-73;
      add(x,land(x,z),z,2,.076+rand()*.18,rand()<.5?'#ffd65a':'#fffcc2');
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('phase',new T.Float32BufferAttribute(phases,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexColors:true,
    uniforms:{clock:ctx.time,night:ctx.night},
    vertexShader:`
      uniform float clock,night;
      attribute vec3 phase;
      varying vec3 tint;
      varying float seed,mode,gain;
      void main(){
        mode=phase.x;seed=phase.y;
        float petal=1.-step(.5,mode);
        float f=fract(seed*3.19+clock*mix(.115,.093,petal));
        vec3 p=position;
        p.y+=mix(.3+3.4*f,7.1*(1.-f),petal);
        p.x+=sin(seed+clock*.77+f*.49)*.86+petal*(f*3.86-1.);
        p.z+=cos(p.x*.31+clock*.97)*.69;
        vec4 mv=viewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        float distance=-mv.z;
        gain=smoothstep(.0,.19,f)*(1.-smoothstep(.79,1.,f))*(1.-smoothstep(21.,54.,distance));
        gain*=mode>1.5?(.071+.95*night):.87;
        tint=color;
        gl_PointSize=clamp(phase.z*820./distance,1.,37.);
      }`,
    fragmentShader:`
      uniform float clock;
      varying vec3 tint;
      varying float seed,mode,gain;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float a=clock*1.42+seed*9.;
        p=mat2(cos(a),sin(a),-sin(a),cos(a))*p;
        float r=length(p),alpha=1.-smoothstep(.022,.45,r);
        if(mode<.5){
          p.x*=1.8+.47*sin(clock+seed);
          alpha=1.-smoothstep(.31,.42,length(p));
        }else{
          alpha=pow(alpha,2.)+.12*alpha;
        }
        gl_FragColor=vec4(tint,alpha*gain);
        #include <colorspace_fragment>
      }`});
  // Draw every other mote in each biome, keeping the same distribution.
  if(ctx.mobile){
    g.setIndex(Array.from({length:1310},(_,i)=>i%655*2+(i>=655?1:0)));
    ctx.detail(lite=>g.setDrawRange(0,lite?655:1310));
  }
  const p=new T.Points(g,m);p.name='落英与萤火';ctx.root.add(p);
}

function riverGarden(ctx,lite) {
  const r=seed(655);
  const g=new Shape(),plants=new Shape();
  // Reed beds and water lilies gather near the slower side of each bend.
  for(let k=0;k<(lite?90:210);k++) {
    const z=r()*122-44,side=r()>.5?1:-1;
    if(abs(z+16)<3.3||abs(z-31)<3.3)continue;
    const x=riverX(z)+side*(riverWidth(z)+r()*.74-.86);
    const y=land(x,z);
    if(y>-.33||y< -1.28)continue;
    for(let i=0;i<11;i++){
      const ox=x+r()*.72-.36,oz=z+r()*.72-.36,h=.47+r()*.91;
      const top=[ox+.29*(r()-.5),y+h,oz+.35*(r()-.5)];
      const tone=['#799b5a','#a5ba55','#627f4f'][i%3];
      g.tri([ox-.035,y-.14,oz],[ox+.043,y-.14,oz],top,tone,tone,'#d4d986');
      if(i===3)g.column(top[0],top[1],top[2],.032,.051,.221,'#8e643e',5);
    }
    if(r()>.54)continue;
    const bx=x-side*1.72;
    for(let i=0;i<(lite?2:6);i++){
      const xx=bx+(r()-.5)*1.21,zz=z+(r()-.5)*1.6;
      const rad=.156+r()*.189;
      plants.column(xx,-.59,zz,rad,rad*.91,.037,i%2?'#5ba35c':'#3e8064',lite?4:8);
      if(lite){
        if(!i)plants.quad([xx-.11,-.55,zz],[xx,-.48,zz-.11],[xx+.11,-.55,zz],[xx,-.48,zz+.11],'#ffbada','#fff5ee');
        continue;
      }
      if(i<2)for(let j=0;j<6;j++)
        plants.rock(xx+.055*cos(j*TAU/6),-.528,zz+.055*sin(j*TAU/6),.073,.096,.043,
          j%2?'#ffc5d8':'#fff0e4',.58,j*TAU/6,.48);
    }
  }
  g.build(ctx.root,null,false,true,'风中芦苇');
  const flowers=plants.build(ctx.root,null,false,false,'睡莲');
  ctx.updates.push(t=>{flowers.position.y=.021*sin(t*1.77);});
}

export function life(ctx) {
  archipelago(ctx);swallows(ctx);motes(ctx);scenery(ctx,riverGarden);
}

