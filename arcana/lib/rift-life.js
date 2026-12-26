import * as T from 'three';
import {rng} from './utils.js';

// Pools are placed once. If a smokestack ruptures, its plume stops at the
// same time as the source. A time stop freezes both sparks and slow smoke.
export function riftLife(ctx,data,world){
  const rand=rng(9561),origins=[],properties=[],source=[];
  const lookup=new Map(ctx.structures.map(b=>[b.name.split(' ')[0],b]));
  function plume(x,y,z,tag,count,type){
    const b=lookup.get(tag);
    for(let j=0;j<count;j++){
      origins.push(x,y,z);properties.push(rand(),rand(),rand(),type);source.push(b);
    }
  }
  for(const [x,y,z,tag] of data.stacks){
    plume(x,y,z,tag,7,0);plume(x,y,z,tag,8,1);
  }
  for(const [x,y,z,tag] of data.beacons)plume(x,y,z,tag,10,2);
  for(const k of [-1,1]){
    plume(-70.5+k*7.65,33.1,-80,'F01',19,0);
    plume(-70.5+k*7.65,32.6,-80,'F01',48,1);
    for(const i of [0,1])plume(-70.5+k*(6+i*4.77),4.38,-77.4,'F01',37,1);
    plume(81.91+k*6.11,9,-57.42,'D01',48,2);
  }
  const geo=new T.BufferGeometry(),flags=new T.BufferAttribute(new Uint8Array(source.length).fill(1),1);
  geo.setAttribute('position',new T.Float32BufferAttribute(origins,3));
  geo.setAttribute('seed',new T.Float32BufferAttribute(properties,4));
  geo.setAttribute('activeFlue',flags);
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{t:ctx.time,night:ctx.night},
    vertexShader:`
      attribute vec4 seed;
      attribute float activeFlue;
      uniform float t,night;
      varying vec4 vTint;
      void main(){
        float kind=seed.w;
        float age=fract(seed.x+t*(kind<.5?.18:(kind>1.5?.31:.56))*(.81+.34*seed.z));
        float a=seed.y*6.283+age*(seed.z-.5)*3.2;
        float r=(kind<.5?.16:kind<1.5?.36:.18)+(kind>1.5?.94:1.48)*age;
        vec3 p=position+vec3(cos(a)*r,age*(2.2+seed.z*4.35),sin(a)*r);
        p.x+=age*age*(kind<.5?3.32:1.64);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        float d=-mv.z;
        float size=kind<.5?.57+age*1.23:.046+.071*seed.y;
        gl_PointSize=clamp(842.*size/max(.05,d),1.,78.);
        float opacity=smoothstep(.0,.11,age)*(1.-smoothstep(.43,1.,age))*activeFlue*(1.-smoothstep(44.,115.,d));
        vec3 smoke=mix(vec3(.41,.39,.38),vec3(.057,.065,.12),night);
        vTint=vec4(kind<.5?smoke:kind<1.5?vec3(3.4,.79,.08):vec3(.28,2.3,3.4),opacity*(kind<.5?.16:.97));
      }`,
    fragmentShader:`
      varying vec4 vTint;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float alpha=1.-smoothstep(.23,1.,dot(p,p));
        if(alpha*vTint.a<.012)discard;
        gl_FragColor=vec4(vTint.rgb,alpha*vTint.a);
      }`
  });
  const plumeMesh=new T.Points(geo,material);plumeMesh.frustumCulled=false;plumeMesh.name='烟道与星火';
  ctx.root.add(plumeMesh);
  ctx.updates.push(()=>{
    plumeMesh.visible=world.quality!=='low';
    if(!plumeMesh.visible)return;
    let changed=false;
    for(let i=0;i<source.length;i++){
      const state=source[i]?.ruined?0:1;
      if(state!==flags.array[i]){flags.array[i]=state;changed=true}
    }
    if(changed)flags.needsUpdate=true;
  });
}
