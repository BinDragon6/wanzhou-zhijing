import * as T from 'three';
import {v3,rng,clamp} from './utils.js';
// The TV-like static is generated just once, then trilinearly filtered by
// the GPU. Sampling it at rotated scales gives a continuous 3D density field.
let cells;
function noiseField(){
  if(cells)return cells;
  const n=48,random=rng(88573),data=new Uint8Array(n**3*2);
  for(let i=0;i<data.length;i++)data[i]=random()*256;
  const tex=new T.Data3DTexture(data,n,n,n);
  tex.format=T.RGFormat;tex.type=T.UnsignedByteType;tex.minFilter=tex.magFilter=T.LinearFilter;
  tex.wrapR=tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.unpackAlignment=1;tex.needsUpdate=true;
  cells=tex;return cells;
}
const envelope=new T.BoxGeometry(17,19,17).translate(0,8.9,0);envelope.userData.shared=true;
const vert=`
varying vec3 point;
void main(){
  point=position;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const frag=`
precision highp sampler3D;
uniform sampler3D field;
uniform vec3 eye;
uniform float time;
uniform float strength;
varying vec3 point;
float sat(float n){return clamp(n,0.,1.);}
float outCubic(float n){return 1.-pow(1.-sat(n),3.);}
const mat3 spin=mat3(.00,.80,.60,-.80,.36,-.48,-.60,-.48,.64);
vec2 detail(vec3 p){
  vec2 n=texture(field,p).rg*.59;
  p=spin*p*2.23+.44;
  n+=texture(field,p).rg*.265;
  p=spin*p*2.19;
  n+=texture(field,p).rg*.119;
  n+=texture(field,spin*p*2.37).rg*.053;
  return n;
}
float grain(vec2 p){
  return fract(52.982*(fract(dot(p,vec2(.06711056,.00583715)))));
}
void main(){
  vec3 ray=normalize(point-eye);
  vec3 inv=1./(ray+vec3(.000003));
  vec3 a=(vec3(-8.49,-.57,-8.49)-eye)*inv;
  vec3 b=(vec3( 8.49,18.37,8.49)-eye)*inv;
  vec3 mn=min(a,b),mx=max(a,b);
  float start=max(0.,max(mn.x,max(mn.y,mn.z)));
  float endAt=min(mx.x,min(mx.y,mx.z));
  if(endAt<=start)discard;
  float t=time;
  float blast=outCubic(t/.73);
  float scale=.08+.92*blast;
  float lift=outCubic(t/1.65);
  float stratus=smoothstep(.38,1.62,t);
  float late=smoothstep(.87,3.4,t);
  float width=scale*(4.65+.75*strength+.36*t);
  float colH=scale*(2.79+.55*strength)+t*2.1+lift*1.4;
  float ash=.75*smoothstep(.83,1.94,t)+.51*smoothstep(1.38,2.76,t);
  float scatter=(1.-smoothstep(.89,3.49,t))*(1.-.25*stratus);
  float jump=(endAt-start)/34.;
  float d=start+jump*grain(gl_FragCoord.xy);
  vec4 outCol=vec4(0.);
  for(int i=0;i<34;i++){
    vec3 p=eye+ray*d;
    d+=jump;
    float rad=length(p.xz-vec2(.1,.11)*t);
    float y=(p.y-colH)/(scale+.04);
    float plume=1.-length(vec2(rad/(width+.01),y/(3.2+.65*lift-.95*stratus)));
    float curled=1.-length(vec2((rad-width*.57)/(width*.51),y/(2.37+.42*lift)));
    float v=sat(p.y/(colH+.1));
    float stem=(1.-rad/(width*(.46+.37*pow(1.-v,3.))))*.64;
    stem=min(stem,.88-v*.67);
    stem-=.88*late;
    float dist=max(max(plume,curled*.82),stem);
    dist=min(dist,(colH+3.8*scale+.47-p.y)*.52);
    if(dist<-.34||p.y<-.23||rad>width*1.44)continue;
    // Rising fuel curls over the widening cap and leaves an unsteady stem.
    vec3 flow=vec3(p.x-.27*t,p.y-.79*t,p.z+.15*t);
    vec2 ring=vec2(rad-width*.51,p.y-colH);
    float curve=length(ring);
    float fold=exp(-curve*.48)*(.56+.54*stratus);
    flow.y+=ring.x*fold*2.31;
    flow.xz*=1.-ring.y*fold*.48;
    vec2 n=detail(flow*(.027+.003*strength)+vec3(.93,-.018*t,.11));
    float detailF=n.x-.51;
    float density=dist+detailF*1.48-.086*late+.16*(n.y-.5);
    float alpha=smoothstep(-.055,.24,density)*sat((.79+detailF)*jump*1.77)*scatter;
    alpha*=smoothstep(-.22,.08,p.y)*(1.-smoothstep(6.45,8.3,rad));
    float burning=dist*.54+(n.y-.42)*1.55+(n.x-.52)*.79+1.09-ash-.117*t-.24*v-.28*rad/(width+.1);
    float pyro=burning-.14;
    // Ember undersides, dense purple ash, then a narrow hot orange boundary.
    vec3 smoke=mix(vec3(.021,.016,.029),vec3(.21,.16,.178),
      sat(.14+.43*(n.y+n.x-.55)+.24*v+.14*(p.x-p.z)/width));
    vec3 rgb=mix(smoke,vec3(.39,.036,.009),smoothstep(.17,.44,pyro));
    rgb=mix(rgb,vec3(1.41,.124,.007),smoothstep(.42,.65,pyro));
    rgb=mix(rgb,vec3(2.31,.49,.023),smoothstep(.62,.88,pyro));
    rgb=mix(rgb,vec3(3.8,1.73,.34),smoothstep(.85,1.21,pyro));
    rgb+=vec3(1.13,.49,.16)*pow(sat((pyro-1.07)*1.77),3.);
    rgb+=vec3(1.,.19,.023)*.28*pow(1.-v,2.)*(1.-late);
    float amt=(1.-outCol.a)*alpha;
    outCol+=vec4(rgb*amt,amt);
    if(outCol.a>.984)break;
  }
  if(outCol.a<.008)discard;
  gl_FragColor=vec4(outCol.rgb/max(.001,outCol.a),outCol.a);
  #include <colorspace_fragment>
}`;
export function volume(g,strong){
  const mat=new T.ShaderMaterial({
    vertexShader:vert,fragmentShader:frag,
    uniforms:{eye:{value:v3()},field:{value:noiseField()},time:{value:0},strength:{value:strong}},
    transparent:true,depthWrite:false,side:T.FrontSide,
  });
  const cloud=new T.Mesh(envelope,mat);
  cloud.frustumCulled=false;g.add(cloud);
  return (age,cam)=>{
    const p=mat.uniforms.eye.value.copy(cam.position);cloud.worldToLocal(p);
    const inside=Math.abs(p.x)<8.5&&Math.abs(p.z)<8.5&&p.y>-.6&&p.y<18.4;
    mat.side=inside?T.BackSide:T.FrontSide;
    mat.depthTest=!inside;
    mat.uniforms.time.value=age;
  };
}
