import {scenery} from './world-profile.js';
import * as T from 'three';
import {ambience} from './domain-light.js';
import {sin,cos,abs,max,min,PI,TAU,smooth,mix,clamp,seed,rgb,tint,Shape} from './world-math.js';

// All palettes are sRGB art swatches. Three converts these into lighting space.
const palettes={
  day:{
    sky:['#1962c7','#63bef1','#dbeff9','#91bde3','#fffdf1','#fffcd6'],
    haze:'#a5d1e9', mist:[14,124], sun:'#fff0ce', power:2.22,
    ambient:['#d5edff','#a1999f',1.63], light:[-28,43,20],disk:[-.56,.53,-.78],
    tint:'#ffffff', cliff:'#ffffff',moon:0, lamps:.97
  },
  sunset:{
    sky:['#4d439f','#f68582','#ffd89b','#ae6596','#fff1ba','#fff6af'],
    haze:'#e1a2a4', mist:[13,119],sun:'#ffbf78',power:2.57,
    ambient:['#e8c6ff','#c080a4',1.34],light:[-46,31,8],disk:[-.59,.22,-.89],
    tint:'#ffceaa',cliff:'#e3a6bd',moon:.16, lamps:1.8
  },
  night:{
    sky:['#06093a','#203571','#8c90c1','#2e437f','#7a88bd','#c6f9ff'],
    haze:'#48548a', mist:[8,117],sun:'#8bd3ff',power:1.34,
    ambient:['#8a9bff','#6a5989',1.08],light:[-29,42,17],disk:[-.59,.386,-.86],
    tint:'#7098dc',cliff:'#5268aa',moon:1,lamps:3.5
  }
};

const skyFragment=`
  varying vec3 ray;
  uniform sampler2D clouds;
  uniform vec3 zenith, azure, horizon, cloudGray, cloudGold, orb, solar;
  uniform float t, night;
  float field(vec2 uv){
    return texture2D(clouds,uv/256.).x;
  }
  float fbm(vec2 q){
    mat2 a=mat2(1.65,1.2,-1.2,1.65);
    float n=.53*field(q);
    q=a*q+54.7; n+=.26*field(q);
    #ifdef MOBILE_LOW
    return n/.79;
    #else
    q=a*q+13.3; n+=.124*field(q);
    q=a*q+77.7; n+=.062*field(q);
    return n+.03*field(a*q+19.);
    #endif
  }
  float stars(vec3 d, float k) {
    vec3 id=floor(d*k), a=fract(d*k)-.5;
    float j=fract(sin(dot(id,vec3(39.8,23.2,82.3)))*4123.4);
    return smoothstep(.952,1.,j)*(1.-smoothstep(.01,.135,length(a)))*(.69+.28*sin(.6*t+id.x*61.));
  }
  void main(){
    vec3 d=normalize(ray);
    float h=clamp(d.y,0.,1.);
    vec3 col=mix(horizon,azure,smoothstep(.035,.4,h));
    col=mix(col,zenith,smoothstep(.28,.92,h));
    vec3 s=normalize(solar);
    float e=length(d-s);
    col+=orb*(.085*exp(-e*2.8)+.16*exp(-e*7.)+.33*exp(-e*23.));
    float disc=1.-smoothstep(.036,.038,e);
    col=mix(col,orb*1.4,disc);
    if(night>.04){
      vec3 deep = d + vec3(.032*t*.003,0.,0.);
      float sm=stars(deep,103.);
      #ifndef MOBILE_LOW
      sm+=stars(deep,218.)+.7*stars(deep,312.);
      #endif
      col+=sm*vec3(1.3,1.6,2.1)*night*smoothstep(.09,.26,h);
      vec2 arc=d.xz/(.45+h)*vec2(2.,1.6);
      float shimmer=sin(arc.x*8.+arc.y*4.+.24*t+field(arc*4.)*3.);
      float band=h-.45-.13*sin(arc.y*5.+arc.x*3.+.08*t)-.034*shimmer;
      col+=vec3(.014,.17,.177)*night*night*exp(-abs(band)*14.)*smoothstep(-.35,.25,d.x);
    }
    // Two independent cloud decks, with a wind shear at higher altitude.
    vec2 q=d.xz/(h+.07);
    vec2 a=q*2.62+vec2(t*.015,2.07+t*.004);
    float u=fbm(a);
    float v=fbm(q*4.18-vec2(.015*t,4.5));
    float cover=smoothstep(.539,.615,u)*smoothstep(.01,.17,h);
    #ifdef MOBILE_LOW
    float rim=smoothstep(.41,.71,u);
    #else
    float rim=smoothstep(.41,.71,fbm(a+.18*s.xz-.075));
    #endif
    vec3 cumulus=mix(cloudGray,cloudGold,clamp(1.46-rim*1.14-1.9*(u-.57)+.34*d.y,.12,1.));
    cumulus+=orb*.26*exp(-e*3.);
    col=mix(col,cloudGold,.45*smoothstep(.594,.71,v)*smoothstep(.07,.25,h));
    col=mix(col,cumulus,cover*(1.-night*.72));
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
  }
`;

function skyDome(ctx) {
  const rand=seed(752), data=new Uint8Array(256*256);
  for(let i=0;i<data.length;i++) data[i]=rand()*255;
  const noise=new T.DataTexture(data,256,256,T.RedFormat);
  noise.magFilter=noise.minFilter=T.LinearFilter;
  noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.needsUpdate=true;
  const uniforms={t:ctx.time,clouds:{value:noise},solar:{value:new T.Vector3()},night:ctx.night};
  const names=['zenith','azure','horizon','cloudGray','cloudGold','orb'];
  for(const key of names) uniforms[key]={value:new T.Color()};
  const sky = new T.Mesh(new T.SphereGeometry(2,44,22),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms,
    vertexShader:`
      varying vec3 ray;
      void main() {
        ray=position;
        gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;
      }
    `,fragmentShader:skyFragment
  }));
  ctx.shader(sky.material);
  sky.renderOrder=500;sky.name='风云穹顶';sky.frustumCulled=false;
  ctx.root.add(sky);
  ctx.palettes.push(p=>{
    uniforms.solar.value.fromArray(p.disk);
    for(let i=0;i<names.length;i++)uniforms[names[i]].value.set(p.sky[i]);
  });
}

function distantPeaks(ctx,lite) {
  const rand=seed(9032),merged=lite?new Shape():null;
  for(let row=0;row<3;row++) {
    const shape=merged||new Shape(),count=Math.round((720-row*92)*(lite?.45:1));
    const depth=[210,159,117][row],steps=lite?4:6;
    const contours=[];
    const rock=tint(['#8da9ce','#7496c0','#5d91ab'][row]);
    const sun=tint(['#e5f5fa','#c0deeb','#8fc7d3'][row]);
    const snow=tint('#f8fcff'),ice=tint('#b2d9f2');
    for(let i=0;i<count;i++) {
      const a=i*TAU/count;
      const u=a+row*1.57;
      const v=.5+.5*sin(u*11+.7*sin(u*8));
      const rough=.44*sin(u*22)+.23*sin(u*37)+.21*sin(u*53)+.09*sin(u*113)+.08*(rand()-.5);
      let elev=(.17+.117*v+.071*sin(u*5)+rough*.14)*[1,.78,.555][row];
      if(row===0) elev+=.071*max(0,sin(u*9));
      const radius=depth*(.982+.039*sin(u*7)+.016*cos(u*28));
      const col=[];
      for(let j=0;j<=steps;j++) {
        const t=j/steps;
        const f=radius-(1-t)*(19+.67*depth*elev)+rand()*(1-t)*7.3;
        const y=mix(-3,elev*depth,t)+(1-t)*(rand()-.5)*5;
        const slip=(1-t)*(.087*sin(u*13+row)+.031*cos(u*17.2));
        col.push([sin(a+slip)*f+(rand()-.5)*1.37,y,-cos(a+slip)*f]);
      }
      contours.push(col);
    }
    for(let i=0;i<count;i++)for(let j=0;j<steps;j++){
      const a=contours[i][j], b=contours[i][j+1], c=contours[(i+1)%count][j+1], d=contours[(i+1)%count][j];
      const delta=(c[1]-b[1])*.15+.26*sin(i*TAU/count+1);
      const top=mix(.328,.42,sin(i*.37)*.5+.5)*depth*(row===1?.73:.78);
      const snowy=row<2 && b[1]>top+2*(rand()-.5);
      const front=snowy?ice.clone().lerp(snow,clamp(.48+delta)):rock.clone().lerp(sun,clamp(.21+delta*.45));
      const low=front.clone().multiplyScalar(.94+rand()*.075);
      if(a[1]<top && snowy)low.lerp(rock,.58);
      shape.tri(a,b,c,low,front,front);
      shape.tri(c,d,a,front,low,low);
    }
    if(lite&&row<2)continue;
    const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false});
    const peak=shape.build(ctx.root,mat,false,false,'雪峰 · '+row);
    peak.renderOrder=370;
    mat.onBeforeCompile=s=>{
      s.uniforms.haze={value:ctx.scene.fog.color};
      s.vertexShader='varying vec2 mountain;\n'+s.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        mountain=vec2(position.y,length(mvPosition.xyz));
      `);
      s.fragmentShader='varying vec2 mountain; uniform vec3 haze;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        float fogHeight=1.-smoothstep(-7.,46.,mountain.x);
        float hazeFactor=clamp(.087+fogHeight*.69+(mountain.y-88.)*.0013,.05,.92);
        outgoingLight=mix(outgoingLight,haze,hazeFactor);
        #include <opaque_fragment>
      `);
    };
    ctx.palettes.push(p=>mat.color.set(p.cliff));
  }
}

export function lighting(ctx) {
  const {scene,root,quality}=ctx;
  scene.fog=new T.Fog('#a5d1e9',14,124);
  scene.background=rgb('#a5d1e9');
  const sun=new T.DirectionalLight(),ambient=new T.HemisphereLight();
  sun.name='谷地日光';ambient.name='天空漫反射';
  sun.castShadow=quality!=='low';
  const mapsize=quality==='high'?2048:1024;
  sun.shadow.mapSize.set(mapsize,mapsize);
  const s=28;
  Object.assign(sun.shadow.camera,{left:-s,right:s,top:s,bottom:-s,near:.7,far:119});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias=.036;sun.shadow.bias=-.00036;sun.shadow.radius=2;
  root.add(sun,sun.target,ambient);
  const delta=new T.Vector3(),fog=scene.fog;
  const updateFog=moon=>{
    const lite=ctx.mobile&&ctx.quality==='low';
    [fog.near,fog.far]=moon>.8?(lite?[14,84]:[19,155]):(lite?[18,102]:[28,220]);
  };
  if(ctx.rift)ctx.detail(()=>updateFog(ctx.night.value));
  ctx.palettes.push(p=>{
    ambient.color.set(p.ambient[0]);ambient.groundColor.set(p.ambient[1]);ambient.intensity=p.ambient[2];
    sun.color.set(p.sun);sun.intensity=p.power;
    delta.fromArray(p.light);
    if(ctx.rift&&p===palettes.day){delta.set(-31,41,26);sun.intensity=2.73;ambient.intensity=1.45}
    sun.position.copy(delta).add(sun.target.position);
    scene.background.set(p.haze); scene.fog.color.set(p.haze);
    if(ctx.rift)updateFog(p.moon);else [fog.near,fog.far]=p.mist;
    ctx.night.value=p.moon;
  });
  ctx.updates.push((t,dt,cam)=>{
    if(!cam)return;
    // Stabilize the shadow projection as the player moves.
    const v=sun.target.position;
    const x=Math.round(cam.position.x/2)*2,z=Math.round(cam.position.z/2)*2;
    const y=Math.round(cam.position.y*.5)*2-1;
    if(v.x!==x||v.y!==y||v.z!==z) {
      v.set(x,y,z);sun.position.copy(v).add(delta);
    }
  });
  ctx.ambience=ambience(ctx,sun,ambient);
  skyDome(ctx);
  if(!ctx.rift)scenery(ctx,distantPeaks);
  return name=>{
    const p=palettes[name]||palettes.day;
    for(const fn of ctx.palettes)fn(p);
    return p===palettes.night?'night':p===palettes.sunset?'sunset':'day';
  };
}


