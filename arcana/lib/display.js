import * as T from 'three';
import {damp,color} from './utils.js';
const VERT=`
varying vec2 uvp;
void main(){uvp=uv;gl_Position=vec4(position.xy,0.,1.);}
`;
const BLUR=`
varying vec2 uvp;
uniform sampler2D tex;
uniform vec2 axis;
uniform float gate;
vec3 readAt(vec2 point){
  vec3 a=texture2D(tex,point).rgb;
  float l=max(a.r,max(a.g,a.b));
  float strength=smoothstep(.82,1.92,l);
  return mix(a, min(a,vec3(4.8))*strength,gate);
}
void main(){
  vec3 col=readAt(uvp)*.22703;
  col+=(readAt(uvp+axis*1.38462)+readAt(uvp-axis*1.38462))*.316216;
  col+=(readAt(uvp+axis*3.23077)+readAt(uvp-axis*3.23077))*.07027;
  gl_FragColor=vec4(col,1.);
}`;
const MIX=`
varying vec2 uvp;
uniform sampler2D tex;
uniform sampler2D lite;
uniform sampler2D broad;
uniform vec2 epicentre;
uniform vec3 hue;
uniform float aspect;
uniform float shock;
uniform float radius;
uniform float power;
uniform float bloom;
uniform float damage;
uniform float focus;
uniform float warp;
uniform float stopTime;
uniform float edge;
void main(){
  vec2 p=uvp-.5;
  vec2 d=uvp-epicentre;
  float dist=length(d*vec2(aspect,1.));
  float ringDistance=(dist-radius)*19.;
  float a=exp(-ringDistance*ringDistance)*shock;
  float fall=clamp(length(p)*1.62,0.,1.);
  vec2 u=clamp(uvp-d*a*.084+d*(.009*warp+.018*stopTime)*sin(dist*35.)/(1.+5.*dist),.001,.999);
  #ifndef MOBILE_LOW
    vec3 light=texture2D(lite,u).rgb*.42+texture2D(broad,u).rgb*.69;
  #endif
  vec3 col=texture2D(tex,u).rgb;
  float split=.013*a+.004*shock*fall+.002*damage;
  if(split>.00012){
    col.r=texture2D(tex,clamp(u+d*split,.0,1.)).r;
    col.b=texture2D(tex,clamp(u-d*split,.0,1.)).b;
  }
  // The 8-bit mobile scene already matches the ungraded direct path.
  #ifndef MOBILE_LOW
  vec3 compress=vec3(.78)+.245*(1.-exp(-(max(col-.78,0.)/.27)));
  col=mix(col,compress,step(vec3(.78),col));
  #endif
  float l=dot(col,vec3(.24,.65,.11));
  #ifndef MOBILE_LOW
  col=mix(vec3(l),col,1.078);
  #endif
  col=mix(col,col*vec3(.26,.26,.48),focus*.74);
  col=mix(col,vec3(l)*vec3(.48,.72,.93),stopTime*.68);
  #ifndef MOBILE_LOW
  col+=light*bloom;
  // Keep coloured cores from losing their hue at the top of the HDR range.
  float hot=max(col.r,max(col.g,col.b));
  if(hot>1.06){
    vec3 h=col/(hot+.0001);
    col=mix(col,vec3(.11)+h*1.03,smoothstep(1.06,1.92,hot)*.88);
  }
  #endif
  col+=hue*power*max(.08,1.-dist*1.53)+hue*a*.21;
  col+=vec3(.112,.003,.006)*damage*(.2+fall*3.);
  col*=1.-edge*pow(fall,2.5);
  col=max(col,0.);
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
}`;
function target(w,h,mode,depth){
  const rt=new T.WebGLRenderTarget(w,h,{type:mode,minFilter:T.LinearFilter,magFilter:T.LinearFilter,format:T.RGBAFormat,depthBuffer:depth,stencilBuffer:false});
  rt.texture.generateMipmaps=false;return rt;
}
export class Display {
  constructor(canvas,quality='high',{mobile=false}={}){
    this.mobile=mobile;this.tracking=false;
    const renderer=this.renderer=new T.WebGLRenderer({canvas,powerPreference:mobile?'default':'high-performance',alpha:false,antialias:false});
    renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.NoToneMapping;
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
    renderer.autoClear=false;renderer.info.autoReset=false;
    this.hdr=renderer.extensions.has('EXT_color_buffer_float');
    const mode=this.hdr?T.HalfFloatType:T.UnsignedByteType;
    this.world=target(1,1,mobile&&quality==='low'?T.UnsignedByteType:mode,true);
    this.a=target(1,1,mode,false);this.b=target(1,1,mode,false);this.c=target(1,1,mode,false);this.d=target(1,1,mode,false);
    this.blur=new T.ShaderMaterial({uniforms:{tex:{value:null},axis:{value:new T.Vector2()},gate:{value:0}},vertexShader:VERT,fragmentShader:BLUR,depthWrite:false,depthTest:false});
    const U=this.u={};const add=(k,v)=>U[k]={value:v};
    for(const name of ['shock','warp','radius','power','bloom','damage','focus','stopTime','aspect','edge'])add(name,0);
    add('tex',this.world.texture);add('lite',this.b.texture);add('broad',this.d.texture);
    add('epicentre',new T.Vector2(.5,.5));add('hue',color('#ffffff'));
    this.mix=new T.ShaderMaterial({uniforms:U,vertexShader:VERT,fragmentShader:MIX,depthWrite:false,depthTest:false});
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,2,0,0,2],2));
    this.tri=new T.Mesh(geo,this.mix);this.tri.frustumCulled=false;
    this.cam=new T.OrthographicCamera(-1,1,1,-1,0,1);
    this.quality=quality;this.damage=0;this.factor=1;
  }
  resize(w,h,quality=this.quality){
    this.w=w;this.h=h;
    this.quality=quality;
    this.u.aspect.value=w/h;
    const low=this.mobile&&quality==='low',lite=this.mobile&&quality==='medium';
    const budget=this.mobile?(low?(this.tracking?.42e6:.58e6):lite?(this.tracking?.65e6:.95e6):1.72e6)
      :quality==='high'?2.6e6:quality==='medium'?1.72e6:1.1e6;
    const maxDpr=this.mobile?(low?1.15:lite?1.35:1.5):1.65;
    const dpr=Math.max(this.mobile?.5:.48,Math.min(devicePixelRatio||1,maxDpr,Math.sqrt(budget/(w*h)))*this.factor);
    const rw=Math.round(w*dpr),rh=Math.round(h*dpr);
    this.renderer.setSize(rw,rh,false);
    const type=this.hdr&&!low?T.HalfFloatType:T.UnsignedByteType;
    const samples=quality==='high'?Math.min(this.renderer.capabilities.maxSamples,4):0;
    if(this.world.texture.type!==type||this.world.samples!==samples){
      this.world.dispose();this.world.texture.type=type;this.world.samples=samples;
    }
    this.world.setSize(rw,rh);
    const k=lite?.25:quality==='high'?.48:.34;
    this.a.setSize(low?1:Math.ceil(k*rw),low?1:Math.ceil(k*rh));this.b.setSize(this.a.width,this.a.height);
    this.c.setSize(low||lite?1:Math.ceil(rw*.151),low||lite?1:Math.ceil(rh*.151));this.d.setSize(this.c.width,this.c.height);
    this.u.broad.value=lite?this.b.texture:this.d.texture;
    if(low!==this.low){
      this.low=low;this.mix.defines=low?{MOBILE_LOW:1}:{};this.mix.needsUpdate=true;
    }
    this.lite=lite;
    this.renderer.shadowMap.enabled=quality!=='low';
    this.u.edge.value=low?0:.18;
    return dpr;
  }
  applyBlur(source,dest,dx,dy,gate=0){
    const r=this.renderer,u=this.blur.uniforms;
    u.tex.value=source.texture;u.axis.value.set(dx/dest.width,dy/dest.height);u.gate.value=gate;
    this.tri.material=this.blur;r.setRenderTarget(dest);r.render(this.tri,this.cam);
  }
  draw(scene,camera,hands,vfx,dt,opts){
    const r=this.renderer,u=this.u;
    this.damage=Math.max(0,this.damage-dt*2.4);
    u.stopTime.value=damp(u.stopTime.value,opts.stopped?1:0,7,dt);
    const direct=this.low&&vfx.shock<=.005&&vfx.warp<=.005&&vfx.focus<=.01&&
      u.stopTime.value<=.01&&this.damage<=.01&&vfx.power<=.01;
    r.info.reset();r.setRenderTarget(direct?null:this.world);r.clear(true,true,true);
    r.render(scene,camera);
    if(hands){r.clearDepth();hands.render(r)}
    if(direct){this.lastMode='direct';return}
    const glow=!this.low&&opts.glow!==false&&this.hdr;
    this.lastMode=!glow?'post-nobloom':this.lite?'post-lite':'hdr-bloom';
    if(glow){
      this.applyBlur(this.world,this.a,1.12,0,1);
      this.applyBlur(this.a,this.b,0,1.12);
      if(!this.lite){
        this.applyBlur(this.b,this.c,1.84,0);
        this.applyBlur(this.c,this.d,0,1.84);
      }
    }
    const intensity=opts.calm?.23:1;
    u.epicentre.value.set(vfx.x,1-vfx.y);
    u.hue.value.copy(vfx.color);u.power.value=vfx.power*intensity;
    u.shock.value=vfx.shock*intensity;u.radius.value=vfx.radius;
    u.bloom.value=glow?(opts.calm?.29:.52)*(opts.bloomScale??1):0;
    u.damage.value=this.damage*intensity;
    u.focus.value=vfx.focus;
    u.warp.value=vfx.warp*intensity;
    this.tri.material=this.mix;r.setRenderTarget(null);r.render(this.tri,this.cam);
  }
}
