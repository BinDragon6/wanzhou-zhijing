import * as T from 'three';
import {clamp,smooth,flatDist} from './utils.js';

const palettes=[
  ['#78fff1','#96ffff','#52b8a5','#143440',1.54,1.49],
  ['#769bff','#739bff','#423789','#080832',1.75,1.42],
  ['#ff7648','#ec7692','#9c161b','#31061c',1.99,1.5],
  ['#ffbb5a','#ff7735','#f04810','#5e1508',2.04,1.43]
].map(p=>p.map((v,i)=>i<4?new T.Color(v):v));
export const domainIndex=id=>({domain:0,void:1,shrineRite:2,caldera:3})[id];

// Blend the real sun, bounce light and distance fog. Store the baseline in
// the palette setter so a time-of-day change inside a domain is reversible.
export function ambience(ctx,sun,sky){
  let base=null,modified=false;
  const fog=ctx.scene.fog;
  const growth=ctx.domainMask={value:new T.Vector4(0,0,0,0)};
  const leaves=new T.Color(),dust=new T.Color();
  ctx.palettes.push(()=>{
    base={sun:sun.color.clone(),ambient:sky.color.clone(),bounce:sky.groundColor.clone(),
      fog:fog.color.clone(),far:fog.far,near:fog.near,sPower:sun.intensity,hPower:sky.intensity};
    modified=false;growth.value.w=0;
  });
  return (zone,p)=>{
    if(!modified&&!zone)return;
    const d=zone?flatDist(p,zone.at):Infinity;
    const k=zone?smooth(zone.age/.46)*smooth(zone.life/.85)*smooth((zone.s.radius-d)/3.8):0;
    const [a,b,c,f,i,j]=palettes[domainIndex(zone?.s.id)??0];
    sun.color.copy(base.sun).lerp(a,k);sun.intensity=base.sPower*(1-k)+k*i;
    sky.color.copy(base.ambient).lerp(b,k);sky.groundColor.copy(base.bounce).lerp(c,k);
    sky.intensity=base.hPower*(1-k)+j*k;
    fog.color.copy(base.fog).lerp(f,k);fog.near=base.near*(1-k)+k*3.5;
    fog.far=base.far*(1-k)+(zone?.s.id==='domain'?48:25.3)*k;
    if(zone)growth.value.set(zone.at.x,zone.at.z,zone.s.radius,zone.s.id==='domain'?0:k);
    else growth.value.w=0;
    if(ctx.foliage){
      leaves.copy(ctx.foliage.base);
      if(zone&&zone.s.id!=='domain'){
        dust.set(zone.s.id==='void'?'#263a90':zone.s.id==='shrineRite'?'#930e26':'#6d1c0c');
        leaves.lerp(dust,k);
      }
      ctx.foliage.mat.color.copy(leaves);
    }
    modified=k!==0;
  };
}
const common=`
uniform float clock,mode,amount;
varying vec3 local;
float hash(vec2 p){
  vec3 v=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}
float val(vec2 p){
  vec2 i=floor(p),a=fract(p);
  a=a*a*(3.-2.*a);
  return mix(mix(hash(i),hash(i+vec2(1,0)),a.x),
    mix(hash(i+vec2(0,1)),hash(i+1.),a.x),a.y);
}
float fbm(vec2 p){
  mat2 a=mat2(1.77,1.13,-1.13,1.77);
  float f=.52*val(p);p=a*p+31.4;
  f+=.256*val(p);p=a*p-12.2;
  f+=.136*val(p);p=a*p+8.2;
  return f+.08*val(p);
}
float sline(float d,float w){
  return 1.-smoothstep(w,w+max(.0003,fwidth(d)*.88),abs(d));
}
float sq(float v){return v*v;}
float sat(float x){return clamp(x,0.,1.);}
float hex(vec2 p){
  vec2 e=vec2(1.73205,1.);
  vec2 m=mod(p,e)-e*.5,n=mod(p-e*.5,e)-e*.5;
  vec2 u=abs(dot(m,m)<dot(n,n)?m:n);
  return max(u.y,dot(u,vec2(.866025,.5)));
}
float stars(vec3 p,float density){
  vec3 k=floor(p*density),d=fract(p*density)-.5;
  float h=hash(k.xy+39.7*k.z);
  return (1.-smoothstep(.02,.153,length(d)))*smoothstep(.91,.995,h)*(.81+.16*sin(2.*clock+h*183.));
}
`;
const sky=common+`
vec3 abyss(vec3 d,vec2 p){
  float t=clock;
  vec2 j=p;
  float r=max(.0001,length(j));
  float a=atan(j.y,j.x);
  vec2 sp=vec2(cos(a+.22/r),sin(a+.22/r))*r;
  float phi=t*.025;
  float bands=fbm(sp*4.2+vec2(phi,-.05*t));
  float bands2=fbm(sp*8.+bands*2.8);
  float milky=pow(max(0.,.97-abs(d.y-.39+.24*d.x+.22*bands2)),6.);
  vec3 color=mix(vec3(.001,.001,.016),vec3(.009,.014,.088),milky);
  color+=mix(vec3(.06,.009,.24),vec3(.01,.18,.44),bands2)*pow(bands*1.25,3.)*milky;
  color+=(stars(d,94.)*2.4+stars(d,184.)*2.+stars(d,292.)*1.4)*vec3(.72,.88,1.37);
  if(d.z<-.25){
    float horizon=.155+.0016*sin(a*3.+t*.43);
    float rim=abs(r-horizon);
    float logR=log(r+.001);
    vec2 swirl=vec2(cos(a-logR*1.63+t*.22),sin(a-logR*1.63+t*.22))*(.6+r*.5);
    float threads=fbm(swirl*6.+vec2(r*7.,t*.14));
    float stream=pow(max(.0,sin(a*6.-logR*10.+threads*8.7+t*1.3)*.5+.5),5.);
    float g=smoothstep(.055,.156,r);
    color+=g*vec3(.095,.081,.8)*exp(-rim*5.1)*(.43*threads+.43*stream);
    color+=g*vec3(.033,.225,1.35)*exp(-rim*16.)*(.19+threads*threads*1.85);
    float fiber=pow(val(vec2(a*121.,logR*3.+t)*.77),7.)*sat((.92-r)*2.);
    color+=vec3(.11,.25,.83)*fiber*(.13+stream);
    float arm=abs(j.y-.087*j.x-.0017*sin(31.*j.x+t));
    float span=sat(1.09-abs(j.x)*1.71);
    float bend=.145*exp(-sq(j.x/.17));
    float farArm=abs(j.y-.087*j.x-bend);
    color+=vec3(.15,.35,1.6)*span*exp(-arm*36.)*(.5+.83*threads);
    color+=vec3(.46,.64,1.34)*span*exp(-farArm*96.);
    color+=vec3(.74,.92,2.74)*span*exp(-arm*248.);
    color=mix(vec3(.00014,.0001,.0017),color,smoothstep(horizon-.003,horizon+.001,r));
    color+=vec3(.12,.55,2.6)*exp(-rim*103.)*(.42+threads);
    color+=vec3(2.9,3.57,5.64)*exp(-rim*487.);
    color+=vec3(.98,1.37,2.58)*pow(span,2.)*exp(-arm*683.);
    color+=vec3(.18,.32,.95)*sline(r-.161-.008*sin(6.*a-.5*t),.00048)*(.13+threads);
  }
  return color;
}
vec3 crimson(vec3 d,vec2 uv,vec2 p){
  float t=clock;
  vec2 stepWind=vec2(t*.028,t*.005);
  float base=fbm(uv*vec2(3.,8.7)+stepWind);
  float ink=fbm(uv*vec2(6.,16.)+base*2.2+stepWind);
  float fire=.27+pow(max(0.,1.-abs(d.y-.29)),3.);
  vec3 col=vec3(.037,.001,.013)+vec3(.88,.007,.024)*fire*pow(base*1.36,3.);
  if(d.z<-.35){
    float r=length(p);
    col+=vec3(1.02,.014,.027)*exp(-abs(r-.22)*12.);
    float pool=fbm(p*14.+base*.5);
    float edge=1.-smoothstep(.217,.219,r);
    vec3 moon=mix(vec3(.67,.003,.015),vec3(2.43,.21,.091),sat(.04+.9*pool+.35*base));
    moon*=.84+.16*sin(11.*p.y+6.*pool);
    col=mix(col,moon,edge);
    col+=vec3(2.6,.32,.13)*sline(r-.218,.001);
  }
  float veil=smoothstep(.45,.73,ink+.16*base-.21*d.y);
  col=mix(col,vec3(.013,.001,.016)+vec3(.3,.005,.008)*sq(ink),veil*.98);
  col+=vec3(.45,.005,.003)*exp(-abs(ink-.49)*36.)*base;
  return col;
}
vec3 lava(vec3 d,vec2 uv){
  float t=clock;
  float scroll=clock*.064;
  float dark=fbm(uv*vec2(5.,4.)-vec2(0.,scroll));
  float plume=fbm(uv*vec2(9.,6.)-vec2(0.,scroll*2.)+dark*2.2);
  float low=pow(max(0.,1.-abs(d.y-.22)),2.);
  float blaze=smoothstep(.25,.91,plume*.6+dark*.5);
  vec3 c=mix(vec3(.041,.009,.019),vec3(1.35,.143,.008),low*blaze);
  c+=vec3(1.29,.34,.01)*low*pow(blaze,3.);
  c+=vec3(1.67,.24,.001)*exp(-abs(d.y-.148)*9.);
  vec2 k=uv*vec2(11.,3.);
  float rim=.09+val(vec2(k.x,4.8))*.14+val(vec2(4.7*k.x,2.4))*.057;
  float h=rim-d.y;
  if(h>0.){
    vec2 v=vec2(k.x*1.7+dark*1.05,k.y+plume*.6);
    float vein=abs(fbm(v*2.6)-.49);
    c=mix(vec3(.035,.005,.009),vec3(.33,.036,.003),plume*.6);
    c+=vec3(1.65,.29,.008)*exp(-vein*72.)*low;
    c+=vec3(1.1,.14,.003)*exp(-h*71.);
  }
  return c;
}
void main(){
  vec3 d=normalize(local);
  float a=atan(d.x,-d.z);
  vec2 sp=vec2(a,d.y);
  vec2 p=d.xy/max(.28,-d.z)-vec2(.0,mode<1.5?.225:.275);
  float opacity=amount;
  vec3 col;
  if(mode<.5){
    float f=hex(sp*7.4);
    float arc=abs(d.y-.36-.11*sin(clock*1.3+a*3.));
    float line=smoothstep(.477,.499,f);
    col=vec3(.015,.19,.22)+vec3(.26,1.43,1.46)*line+vec3(.43,1.25,.77)*exp(-arc*12.)*.42;
    opacity*=.19+.54*line+.19*exp(-arc*9.);
  }else if(mode<1.5)col=abyss(d,p);
  else if(mode<2.5)col=crimson(d,sp,p);
  else col=lava(d,sp);
  gl_FragColor=vec4(max(col,0.),opacity);
  #include <colorspace_fragment>
}`;
const floor=common+`
float crack(vec2 p){
  vec2 id=floor(p),q=fract(p);
  vec2 distances=vec2(8.);
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
    vec2 v=vec2(float(x),float(y));
    vec2 point=v+.18+.64*vec2(hash(id+v),hash(id+v+18.3));
    float d=dot(point-q,point-q);
    distances=vec2(min(distances.x,d),min(distances.y,max(distances.x,d)));
  }
  return sqrt(distances.y)-sqrt(distances.x);
}
void main(){
  vec2 p=local.xz;
  float r=length(p),a=atan(p.y,p.x);
  float t=clock;
  float band=fract(r*.196-t*.34);
  float halo=sline(band-.05,.0027)*exp(-r*.04);
  float light=sline(r-19.45,.038)+sline(r-19.78,.017);
  float f=val(p*1.3);
  vec3 col=vec3(0.);
  float alpha=amount*(1.-smoothstep(21.,23.,r));
  if(mode<.5){
    float edge=smoothstep(.483,.499,hex(.47*p));
    col=vec3(.027,.39,.36)*(1.+.16*cos(t+r))+vec3(.56,1.4,1.72)*(edge*.75+halo);
    alpha*=.26+.49*edge+.2*halo;
  }else if(mode<1.5){
    vec2 uv=mat2(.98,-.21,.21,.98)*p;
    float ripple=sin(p.x*2.4+t+f)*.41+f;
    float n=fbm(vec2(uv.x*.14,uv.y*1.76+.19*t)+ripple*.26);
    float path=exp(-abs(p.x*.19+.28*ripple)*1.57);
    col=vec3(.004,.003,.022)+vec3(.031,.087,.55)*path*pow(n*1.34,3.);
    col+=vec3(.39,.57,1.5)*path*pow(smoothstep(.37,.94,n),3.);
    col+=vec3(.38,.47,.98)*(halo*.43+stars(vec3(p*.12,.128),42.));
    col+=vec3(.068,.099,.42)*exp(-abs(sin(r*.86-.37*t+.17*f))*27.);
  }else if(mode<2.5){
    float water=fbm(p*vec2(.35,4.3)+vec2(.07*t,.5*t+f));
    float shine=exp(-abs(p.x-.53*sin(p.y*4.+f))*.44)*(.29+water*water);
    col=vec3(.038,.001,.014)+vec3(.238,.002,.011)*water+vec3(1.12,.012,.021)*shine;
    col+=vec3(.91,.16,.054)*smoothstep(.62,.88,water)*shine;
    float ripples=exp(-abs(sin(r*1.05-.89*t+f*.14))*38.);
    col+=vec3(.29,.011,.012)*ripples;
  }else{
    float g=fbm(p*.75);
    float f=crack(p*.49+g*.66);
    float glow=smoothstep(.14,.82,g+.11*sin(clock*1.37+g*6.+r*.62));
    col=vec3(.038,.008,.006)+vec3(.235,.014,.002)*g;
    col+=vec3(.79,.056,.002)*exp(-f*10.)*(.24+glow);
    col+=vec3(2.9,.33,.005)*exp(-f*31.)*(.37+.91*glow);
    col+=vec3(.9,.52,.07)*exp(-f*99.)*glow;
  }
  col+=vec3(.73,.46,.21)*light;
  gl_FragColor=vec4(max(col,0.),alpha);
  #include <colorspace_fragment>
}`;
const vertex=`varying vec3 local;
void main(){local=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

export function skin(parent,geometry,mode,isSky){
  const u={mode:{value:mode},clock:{value:0},amount:{value:0}};
  const mat=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:isSky?sky:floor,uniforms:u,
    side:isSky?T.BackSide:T.DoubleSide,transparent:true,depthWrite:false,fog:false,forceSinglePass:true});
  const mesh=new T.Mesh(geometry,mat);
  mesh.renderOrder=isSky?-220:-211;mesh.frustumCulled=false;parent.add(mesh);
  mesh.tick=(t,alpha)=>{u.clock.value=t;u.amount.value=alpha};
  return mesh;
}
