import * as T from 'three';
import {Shape,seed,land,TAU,PI,min,max,sin,cos,abs,sqrt,smooth,tint,scatter,path} from './world-math.js';

function lightCloud(ctx,spawns,color,size,opacity,additive=true){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(spawns.flat(),3));
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:additive?T.AdditiveBlending:T.NormalBlending,
    uniforms:{clock:ctx.time,night:ctx.night,tone:{value:tint(color)},extent:{value:size},alpha:{value:opacity}},
    vertexShader:`
      uniform float clock,extent;
      varying float phase;
      void main(){
        vec4 mv=viewMatrix*vec4(position,1.);
        phase=.9+.1*sin(clock*2.4+position.z*6.+position.x);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(extent*700./-mv.z,1.,380.);
      }`,
    fragmentShader:`
      uniform vec3 tone;
      uniform float alpha,night;
      varying float phase;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        float f=pow(1.-smoothstep(.0,1.,r),2.);
        gl_FragColor=vec4(tone,f*alpha*phase*(.77+night*.43));
        #include <colorspace_fragment>
      }`});
  const points=new T.Points(g,m);points.name='微光';ctx.root.add(points);
}

function gate(ctx) {
  const walls=new Shape(),runes=new Shape();
  const stone='#bcb7a3',light='#e8dcc4',shade='#797984',gold='#ce9443',cyan='#88f7fd';
  const cx=8,cz=-63,base=land(cx,cz);
  walls.frame(cx,base,cz);runes.frame(cx,base,cz);
  const rand=seed(592);
  // Nine broken pylons mark the old observatory's meridian.
  for(let i=0;i<14;i++){
    if(i===0||i===7)continue;
    const close=ctx.block('pillar','星环石柱');
    const walls=new Shape().frame(cx,base,cz),runes=new Shape().frame(cx,base,cz);
    const a=TAU*i/14, x=8.1*sin(a),z=8.1*cos(a),h=[6,5.85,3.63,1.7,5.67,4.41,6.21][i%7];
    walls.column(x,.16,z,.91,1.05,.48,shade,8);
    walls.column(x,.46,z,.793,.954,.187,light,8);
    const pieces=Math.ceil((h-.55)/.61);
    for(let j=0;j<pieces;j++){
      const m=.67-j*.017;
      walls.column(x,.731+j*.61,z,m-.022,m,.598,rand()>.61?'#a6a293':stone,8,0,a+rand()*.09);
    }
    walls.column(x,h+.02,z,.69,.57,.255,gold,8);
    walls.column(x,h+.29,z,.834,.695,.31,light,8);
    if(h>4.1)runes.column(x,h+.51,z,.41,.54,.129,cyan,8);
    ctx.solid(cx+x,cz+z,.86,h+.6,'pillar',base);
    walls.build(ctx.root,null,true,true,'星环石柱');
    if(runes.points.length)runes.build(ctx.root,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),false,false,'石柱光环');
    close();
  }
  for(let i=0;i<54;i++){
    const a=TAU*i/54,b=a+TAU/54;
    const pt=(theta,r,y)=>[sin(theta)*r,y,cos(theta)*r];
    for(const r of [3.7,4.39,6.25]){
      walls.quad(pt(a,r-.17,.045),pt(a,r+.17,.045),pt(b,r+.17,.045),pt(b,r-.17,.045),i%3===0?light:stone);
      runes.quad(pt(a,r-.026,.057),pt(a,r+.026,.057),pt(b,r+.026,.057),pt(b,r-.026,.057),cyan);
    }
    if(i%3===0)runes.tri(pt(a,4.75,.046),pt(a+.12,4.75,.046),pt(a+.06,5.53,.046),cyan);
  }
  walls.build(ctx.root,null,false,true,'星环地面');
  runes.build(ctx.root,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),false,false,'星轨');
  walls.points=[];walls.paint=[];runes.points=[];runes.paint=[];
  const close=ctx.block('arch','星环拱门');
  // Mortised lintel blocks and three rotating astronomical bands.
  for(const side of [-1,1]){
    const x=side*4.32;
    walls.box(x,3.36,-1.8,1.24,6.75,1.79,'#888592');
    for(let j=0;j<9;j++)walls.box(x,.42+j*.76,-1.8,1.38,j===2?.69:.712,1.87,j===7?gold:stone);
    walls.box(x,6.83,-1.8,1.76,.48,2.25,light);
    walls.box(x,7.23,-1.8,1.94,.287,2.37,shade);
    runes.box(x,3.91,-.841,.081,4.11,.053,cyan);
    ctx.solid(cx+x,cz-1.8,.96,7.36,'pillar',base);
  }
  for(let i=0;i<18;i++) {
    const a=i*PI/18+.008,b=(i+1)*PI/18-.008;
    const p=(a,r,z)=>[r*cos(a),6.94+r*sin(a)*.59,z];
    const r=i===8||i===9?4.97:4.78;
    const f=p(a,3.89,-.94),g=p(b,3.89,-.94),l=p(a,r,-.94),m=p(b,r,-.94);
    walls.quad(f,g,m,l,i%3?stone:light);
    walls.quad(l,m,p(b,r,-2.51),p(a,r,-2.51),shade);
    walls.quad(f,g,p(b,3.89,-2.51),p(a,3.89,-2.51),shade);
    walls.quad(p(a,3.89,-2.51),p(b,3.89,-2.51),p(b,r,-2.51),p(a,r,-2.51),stone);
  }
  walls.build(ctx.root,null,true,true,'星环遗迹 · 柱廊');
  runes.build(ctx.root,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),false,false,'星环遗迹 · 铭文');
  for(let i=0;i<3;i++){
    const ring=new Shape(),r=2.68-.47*i;
    const p=(a,s,z)=>[s*cos(a),s*sin(a),z];
    for(let j=0;j<72;j++) {
      const a=TAU*j/72,b=TAU*(j+1)/72;
      const h=i===0?.148:.067;
      ring.beam(p(a,r,0),p(b,r,0),h,h,j%9===0?'#fff7bf':i===1?'#8af6ff':'#e7ab50');
      if(j%6===0)ring.quad(p(a,r-.156,0),p(a+.052,r,0),p(a,r+.232,0),p(a-.052,r,0),i===0?cyan:light);
    }
    const m=ring.build(ctx.root,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),false,false,'星环 · '+i);
    m.position.set(cx,base+4.25,cz-.97);m.rotation.order='YXZ';
    ctx.updates.push(t=>{m.rotation.y=i===0?.13:.69*sin(t*.47+i);m.rotation.x=i*.35*cos(t*.32+i);m.rotation.z=t*(i%2?.27:-.18);});
  }
  const core=new T.Mesh(new T.OctahedronGeometry(.85),new T.MeshBasicMaterial({color:'#abffff'}));
  core.scale.y=1.43;core.position.set(cx,base+4.25,cz-.97);ctx.root.add(core);
  ctx.updates.push(t=>{core.rotation.y=t*.8;core.position.y=base+4.26+.19*sin(t*1.4);});
  lightCloud(ctx,[[cx,base+4.25,cz-.08]],'#39e8ff',5.99,.81);
  close();
}

function shrine(ctx) {
  const red='#cc3c28', vermilion='#ec5836', deep='#682835', gold='#ffc568', ink='#30384b', wood='#714339';
  const stone='#9e9994', wall='#ffe4be',lit='#ffe9a9';
  let g=new Shape(), lamps=new Shape(),glow=[];
  const light=new T.MeshBasicMaterial({vertexColors:true});
  const finish=ctx.block('shrine','樱山神社');
  const x0=46,z0=58.7,y0=land(x0,z0);
  // The roof ridge rises at the ends. Each row of tiles shares the same curve.
  function roof(y,w,d,h) {
    const surface=(u,v)=>[u*w,y+h*(1-abs(v))**1.48+.44*abs(u)**3+.19*v*v,v*d];
    const n=14;
    for(let j=0;j<12;j++) for(let i=0;i<n;i++){
      const a=i*2/n-1,b=(i+1)*2/n-1;
      const v=j/6-1,q=(j+1)/6-1;
      const p0=surface(a,v),p1=surface(b,v),p2=surface(b,q),p3=surface(a,q);
      g.quad(p0,p1,p2,p3,i%2?'#374a60':'#435269');
      g.beam(p0,p3,.056,.043,'#57647a');
      if(j===0||j===11||j===5) {
        const A=j===0?p0:p3,B=j===0?p1:p2;
        g.beam(A,B,.201,.159,ink);
        g.beam([A[0],A[1]-.115,A[2]],[B[0],B[1]-.115,B[2]],.077,.095,gold);
      }
      if(i===0||i===n-1)g.beam(i===0?p0:p1,i===0?p3:p2,.123,.156,deep);
    }
    for(const k of [-1,1]) {
      g.column(k*w,y+h+.632,0,.024,.142,.5,gold,7);
      g.beam([k*(w-.08),y+h+.483,0],[k*(w+.279),y+h+.84,0],.116,.122,ink);
    }
  }
  g.frame(x0,y0,z0);lamps.frame(x0,y0,z0);
  g.box(0,.26,0,9.34,.58,6.96,stone);g.box(0,.68,0,9.58,.39,7.15,wood);
  for(let k=0;k<5;k++)g.box(0,.085+k*.139,-4.73+.314*k,3.93,.166,.47,'#b5aaa1');
  for(const k of [-1,1]){
    g.box(0,2.46,k*2.52,7.44,3.21,.197,wall);
    g.box(k*3.72,2.46,0,.179,3.21,5.32,wall);
    for(let i=-2;i<=2;i++){
      g.column(i*1.9,2.48,k*2.8,.134,.191,3.67,red,10);
      g.column(i*1.9,1.02,k*2.8,.218,.226,.43,ink,10);
      g.box(i*1.9,4.11,k*2.8,.65,.182,.59,gold);
      g.box(i*1.9,3.95,k*2.8,.46,.148,.53,red);
    }
    g.box(0,4.16,k*2.91,8.74,.36,.346,red);
    g.box(0,4.376,k*3,9.18,.144,.38,gold);
    for(let j=0;j<3;j++)g.box(0,1.39+j*.91,k*2.645,7.54,.083,.07,wood);
    for(let j=0;j<15;j++)g.box(-3.5+j*.5,2.45,k*2.659,.058,2.95,.063,wood);
    for(const u of [-3.71,3.71]){
      g.column(u,3.08,k*3.42,.277,.279,.661,red,10);
      g.column(u,3.44,k*3.42,.196,.27,.111,ink);
      g.column(u,2.718,k*3.42,.264,.191,.116,ink);
      g.column(u,2.547,k*3.42,.055,.028,.27,gold);
      lamps.column(u,3.08,k*3.42,.292,.292,.16,lit);
      glow.push([x0+u,y0+3.08,z0+k*3.42]);
    }
  }
  g.box(0,2.23,-2.73,2.72,2.77,.125,deep);
  for(const side of [-1,1]) {
    g.box(side*.63,2.179,-2.824,1.19,2.61,.105,red);
    g.rock(side*.226,2.186,-2.892,.093,.093,.083,gold);
    for(let j=0;j<3;j++)g.box(side*.62,1.3+j*.88,-2.913,1.16,.065,.054,wood);
  }
  roof(4.32,5.34,3.93,1.93);
  g.box(0,5.57,.05,5.19,2.12,3.09,red);
  g.box(0,6.376,.05,5.58,.26,3.57,gold);
  roof(6.31,3.29,2.51,1.62);
  ctx.solid(x0,z0,4.22,8.24,'shrine',y0);
  g.build(ctx.root,null,true,true,'樱山神社');
  lamps.build(ctx.root,light,false,false,'神社灯笼');
  lightCloud(ctx,glow,'#ffac56',2.67,.53);
  finish();
  g=new Shape();lamps=new Shape();glow=[];
  g.frame();lamps.frame();
  for(const z of [46.26,51.83]){
    const close=ctx.block('torii','朱门');
    g=new Shape();
    const y=land(x0,z);
    const scale=z<50?1.14:.89;
    g.frame(x0,y,z,0,scale);
    for(const side of [-1,1]){
      const x=2.57*side;
      g.column(x,2.61,0,.199,.254,5.48,red,12,0,0,.027*side);
      g.column(x,.49,0,.285,.31,1.1,ink,12);
      g.column(x,1.092,0,.268,.282,.12,gold);
      g.column(x,4.723,0,.269,.269,.164,gold);
      ctx.solid(x0+x*scale,z,.31*scale,5.52*scale,'gate',y);
    }
    g.box(0,4.17,0,6.55,.237,.259,red);
    g.box(0,4.64,0,.39,.792,.296,red);
    g.box(0,4.594,-.208,.575,.844,.16,gold);
    g.box(0,4.59,-.302,.455,.709,.068,ink);
    for(let j=0;j<3;j++)g.rock(0,4.38+j*.21,-.352,.079,.091,.038,gold);
    for(let i=0;i<18;i++) {
      const px=i/9-1,q=(i+1)/9-1;
      const a=5.02+.31*px**4,b=5.02+.31*q**4;
      g.beam([px*3.73,a,0],[q*3.73,b,0],.248,.377,vermilion);
      g.beam([px*3.83,a+.19,0],[q*3.83,b+.19,0],.21,.513,ink);
    }
    g.build(ctx.root,null,true,true,'朱门');close();
  }
  g.frame();lamps.frame();
  for(const s of [-1,1])for(let k=0;k<6;k++){
    const close=ctx.block('lamp','石灯笼');
    g=new Shape();lamps=new Shape();glow=[];
    const x=x0+s*2.15,z=42.15+k*2.46,y=land(x,z);
    g.column(x,y+.18,z,.36,.45,.398,stone,6);g.column(x,y+.769,z,.156,.208,.995,stone,6);
    g.column(x,y+1.21,z,.351,.224,.178,ink,6);
    lamps.column(x,y+1.479,z,.221,.221,.409,lit,6);
    g.column(x,y+1.83,z,.11,.47,.32,ink,6);g.rock(x,y+2.07,z,.124,.16,.124,gold);
    glow.push([x,y+1.45,z]);
    ctx.solid(x,z,.29,2.1,'lantern',y);
    g.build(ctx.root,null,true,true,'石灯');
    lamps.build(ctx.root,light,false,false,'灯芯');
    lightCloud(ctx,glow,'#ffac56',2.67,.53);close();
  }
}

function crystal(ctx) {
  const rand=seed(8133),g=new Shape(),stone=new Shape(),highlights=new Shape(),glow=[];
  const x0=-52,z0=22.35,y0=land(x0,z0);
  function shard(x,y,z,h,r,dx,dz,kind) {
    const tones=[['#373290','#9d57fa','#87f2ff'],['#263c91','#33a8ef','#bafaff'],['#74278e','#ff70cb','#ffdae7']][kind%3];
    const n=5,phase=rand()*TAU,point=[x+dx,y+h,z+dz];
    const ring=(i,f,radius)=>[x+r*radius*cos(i*TAU/n+phase)+dx*f,y+h*f,z+r*radius*sin(i*TAU/n+phase)+dz*f];
    for(let i=0;i<n;i++){
      const a=ring(i,0,.71),b=ring(i+1,0,.71),c=ring(i+1,.701,1),d=ring(i,.701,1);
      const bright=.62+rand()*.49;
      const shade=tint(tones[0],bright),lit=tint(tones[1],bright),peak=tint(tones[2],bright);
      g.tri(a,b,c,shade,shade,lit);g.tri(a,c,d,shade,lit,lit);
      g.tri(c,point,d,lit,peak,peak);
      if(h>2.3)highlights.beam(d,point,.012,.012,'#bbffff');
    }
    // Account for the tips which extend well past a cluster's walk collider.
    if(h>1.1)for(const f of [.31,.55,.74,.9]){
      ctx.canopies.push({x:x+dx*f,y:y+h*f,z:z+dz*f,r:r*(f>.8?.52:1.045)+.13});
    }
    if(h>1.97)glow.push([x+dx*.88,y+h*.86,z+dz*.88]);
  }
  for(let j=0;j<39;j++){
    const a=j*2.399,r=j<13?6.25+rand()*2.96:11.5+rand()*7.22;
    const x=x0+r*cos(a),z=z0+r*sin(a);
    if((z>z0&&abs(x-x0)<3.25)||path(x,z)<1.82)continue;
    const y=land(x,z),s=.94+rand()**2*3.85;
    stone.rock(x,y-.01,z,s*.46,s*.32,s*.43,'#43517a',rand(),rand()*TAU,.3);
    for(let k=0;k<6;k++) {
      const u=k*2.399;
      const h=s*(k===0?1.25:.32+rand()*.64);
      const x1=k===0?0:s*.28*cos(u),z1=k===0?0:s*.28*sin(u);
      shard(x+x1,y-.08,z+z1,h,h*(.12+.095*rand()),x1*1.48,z1*1.48,(j+k)%3);
    }
    ctx.solid(x,z,s*.399,s*1.25,'crystal',y);
  }
  const dark='#545578',gold='#e8ac71';
  for(const [y,r,h,c] of [[.09,3.45,.35,dark],[.39,2.84,.31,'#858cb3'],[.59,2.35,.15,gold],[.82,1.77,.45,dark],[1.068,1.69,.14,gold]]) {
    stone.column(x0,y+y0,z0,r,r+.13,h,c,10);
  }
  for(let j=0;j<12;j++) {
    const a=j*TAU/12,x=x0+cos(a)*2.56,z=z0+sin(a)*2.56;
    shard(x,y0+.49,z,1.03,.202,cos(a)*.36,sin(a)*.36,1);
  }
  ctx.solid(x0,z0,2.84,1.51,'altar',y0);
  const crystal=new Shape();
  for(let j=0;j<8;j++){
    const p=(i,r,h)=>[r*cos(i*PI/4),h,r*sin(i*PI/4)];
    const c=j%2?'#7753fa':'#ae7dff',l=j%2?'#50d9ff':'#a0f9ff';
    crystal.tri(p(j,1.24,.67),p(j+1,1.24,.67),[0,2.618,0],c,l,'#eeffff');
    crystal.tri(p(j+1,1.24,.67),p(j,1.24,.67),[0,-2.08,0],l,c,'#4f27bd');
  }
  const hero=crystal.build(ctx.root,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),true,false,'幽谷之心');
  hero.position.set(x0,y0+3.83,z0);
  ctx.updates.push(t=>{hero.position.y=y0+3.83+.19*sin(t*1.42);hero.rotation.y=t*.44;});
  const m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  g.build(ctx.root,m,true,false,'晶簇');
  highlights.build(ctx.root,m,false,false,'折光棱');
  stone.build(ctx.root,null,true,true,'晶石祭坛');
  lightCloud(ctx,glow,'#8873ff',4.27,.66);
  lightCloud(ctx,[[x0,y0+4.68,z0+1.25]],'#68a9ff',9.2,.74);
}
export function monuments(ctx) {gate(ctx);shrine(ctx);crystal(ctx);}

