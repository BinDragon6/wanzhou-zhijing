import {makeBatch} from './mobile-geometry.js';
import * as T from 'three';
import {sin,cos,max,min,abs,clamp,smooth,mix,TAU,seed,tint,land,path,riverEdge,zoneGrove,zoneShrine,waterLevel,scatter,deck} from './world-math.js';

const extent=100;
export function terrain(ctx,lite){
  const high=ctx.quality==='high';
  const n=lite?128:high?368:ctx.quality==='low'?248:304, size=n+1, unit=extent*2/n;
  const data=new Float32Array(size*size*4), colors=new Float32Array(size*size*3);
  const rand=seed(638);
  const moss=tint('#569758'), grass=tint('#a7cc5a'),gold=tint('#c5d863');
  const grove=tint('#447c80'),plum=tint('#59638e'),petal=tint('#bf9a62');
  const loam=tint('#d7ad73'),stone=tint('#f4d594'),sand=tint('#d4c387');
  const c=new T.Color();
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++) {
    const x=i*unit-extent,z=j*unit-extent,k=i+j*size,y=land(x,z);
    const bank=riverEdge(x,z),d=path(x,z),crystal=zoneGrove(x,z),sakura=zoneShrine(x,z);
    const waves=.5+.246*sin(x*.97+z*.46)+.26*cos(x*.37-z*.62)+.115*sin(x*2.16-z*1.14);
    const inner=smooth(24,10,Math.hypot(x,z));
    c.copy(moss).lerp(grass,clamp(.02+.86*waves+inner*.15)).lerp(gold,clamp(waves-.65)*.77);
    c.lerp(grove,smooth(.08,.55,crystal)).lerp(plum,smooth(.5,.87,crystal)*(.52+.26*waves));
    c.lerp(petal,smooth(.34,.92,sakura)*(.41+.3*waves));
    c.lerp(sand,smooth(1.7,-.35,bank));
    c.lerp(loam,smooth(.39,-.05,d)).lerp(stone,.77*smooth(-.05,-.85,d));
    c.multiplyScalar(.93+.11*rand());
    c.toArray(colors,k*3);
    data[k*4]=y;
    const ring=Math.hypot(x-8,z+63);
    const paved=smooth(6.5,7.17,ring)*smooth(2.28,3.44,Math.hypot(x+52,z-22.35));
    if(ring<6.82){
      c.lerp(tint('#aca997'),.77*smooth(6.82,6.11,ring));
      c.toArray(colors,k*3);
    }
    data[k*4+1]=deck(x,z)>-10?0:paved*smooth(-.17,.29,d)*smooth(.32,1.8,bank)*smooth(-.55,-.04,y);
    data[k*4+2]=crystal-sakura;
    data[k*4+3]=waves;
  }
  const field=new T.DataTexture(data,size,size,T.RGBAFormat,T.FloatType);
  field.minFilter=field.magFilter=T.NearestFilter;field.needsUpdate=true;
  // Small, seamless soil flecks and brush-like strokes sit over the biome map.
  const rough=new Uint8Array(256*256*4);
  for(let i=0;i<256*256;i++){
    const u=i&255, v=i>>>8;
    const a=235+10*rand()+6*sin(TAU*(u*6+v*11)/256)+3*cos(TAU*(u*37-v*17)/256);
    rough.set([a,a,Math.min(255,a+1),255],i*4);
  }
  for(let i=0;i<1450;i++) {
    const x=Math.floor(rand()*256),z=Math.floor(rand()*256),length=1+Math.floor(rand()*7),dir=rand()-.58;
    const a=rand()<.54?205+rand()*23:253;
    for(let k=0;k<length;k++) {
      const p=(((x+Math.round(k*dir))&255)+((z+k)&255)*256)*4;
      rough[p]=rough[p+1]=rough[p+2]=a;
    }
  }
  const pat=new T.DataTexture(rough,256,256,T.RGBAFormat);
  pat.minFilter=T.LinearMipMapLinearFilter;pat.magFilter=T.LinearFilter;
  pat.wrapS=pat.wrapT=T.RepeatWrapping;pat.generateMipmaps=true;pat.needsUpdate=true;
  pat.anisotropy=4;
  const m=new T.MeshLambertMaterial({vertexColors:true,map:pat});
  // Chunks share normals at their borders to keep the path continuous.
  const chunks=lite?4:8,stride=n/chunks,tiles=[];
  for(let iz=0;iz<chunks;iz++)for(let ix=0;ix<chunks;ix++){
    const geom=new T.PlaneGeometry(1,1,stride,stride);
    const {position,normal,uv}=geom.attributes;
    const cols=new Float32Array(position.count*3);
    let p=0;
    const normalVector=new T.Vector3();
    for(let b=0;b<=stride;b++)for(let a=0;a<=stride;a++){
      const i=ix*stride+a,j=iz*stride+b,k=i+j*size;
      const x=i*unit-extent,z=j*unit-extent;
      const dx=data[(i===0?k:k-1)*4]-data[(i===n?k:k+1)*4];
      const dz=data[(j===0?k:k-size)*4]-data[(j===n?k:k+size)*4];
      normalVector.set(dx,unit*2,dz).normalize();
      normal.setXYZ(p,normalVector.x,normalVector.y,normalVector.z);
      position.setXYZ(p,x,data[k*4],z);
      uv.setXY(p,x*.15,z*.15);
      cols[p*3]=colors[k*3];cols[p*3+1]=colors[k*3+1];cols[p*3+2]=colors[k*3+2];
      p++;
    }
    geom.setAttribute('color',new T.BufferAttribute(cols,3));
    const tile=new T.Mesh(geom,m);
    tile.name='山谷 · '+ix+'-'+iz;tile.receiveShadow=true;
    if(lite)tiles.push({o:tile,geo:geom});else ctx.root.add(tile);
  }
  if(lite){
    // A sphere around a 50 m tile reaches far behind the camera.
    const frustum=new T.Frustum(),clip=new T.Matrix4();
    for(const {geo} of tiles)geo.computeBoundingBox();
    const batch=makeBatch(ctx.root,tiles,m,'山谷');
    batch.receiveShadow=true;
    ctx.updates.push((t,dt,cam)=>{
      frustum.setFromProjectionMatrix(clip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
      for(const {o,geo} of tiles)o.visible=frustum.intersectsBox(geo.boundingBox);
    });
  }
  meadow(ctx,field,n);
  const stones=[];
  for(let i=0;i<(lite?3400:13600);i++){
    const x=rand()*140-70,z=rand()*145-72,d=path(x,z),shore=riverEdge(x,z);
    if((d<-.9||d>.4)&&(shore<-.5||shore>1.45))continue;
    if(deck(x,z)>-10)continue;
    const s=shore<1.5?.05+.47*rand()**2:.022+.14*rand()**3;
    stones.push([x,land(x,z)+.009,z,s*1.3,s*(shore<1.5?.7:.27),s,
      tint(shore<1.5?'#abb4aa':'#cbb591',.8+.39*rand()),TAU*rand(),.25*(rand()-.5)]);
  }
  scatter(ctx.root,new T.IcosahedronGeometry(1,0),new T.MeshLambertMaterial(),stones,false,true,'河滩与路石');
}

function blades(rand) {
  const vertices=[],colors=[],indices=[];
  const base=tint('#468433'),top=tint('#ddf57a');
  for(let i=0;i<7;i++){
    const a=rand()*TAU, r=rand()*.21,x=cos(a)*r,z=sin(a)*r;
    const u=rand()*TAU,dx=cos(u)*.032,dz=sin(u)*.032,h=.16+rand()*.22;
    const curl=(rand()-.48)*.22;
    const k=vertices.length/3;
    vertices.push(x-dx,-.049,z-dz,x+dx,-.049,z+dz);
    const emit=c=>colors.push(c.r,c.g,c.b);
    emit(base);emit(base);
    if(i===0) {
      vertices.push(x+dx*.73+curl*.22,h*.58,z+dz*.73,x-dx*.73+curl*.22,h*.58,z-dz*.73);
      emit(tint('#9ccc46'));emit(tint('#9ccc46'));
      indices.push(k,k+1,k+2,k,k+2,k+3,k+3,k+2,k+4);
    }else indices.push(k,k+1,k+2);
    vertices.push(x+curl,h,z+rand()*.08);emit(top);
  }
  return createMesh(vertices,colors,indices);
}

function flowers() {
  const vertices=[],colors=[],indices=[];
  function pt(x,y,z,col) {vertices.push(x,y,z); const c=tint(col);colors.push(c.r,c.g,c.b);}
  pt(-.009,-.025,0,'#699535');pt(.009,-.025,0,'#699535');pt(.008,.4,0,'#91c84e');pt(-.008,.4,0,'#91c84e');
  indices.push(0,1,2,0,2,3);
  for(let i=0;i<5;i++) {
    const a=i*TAU/5, idx=vertices.length/3;
    const point=(rad,u,h,c)=>pt(rad*cos(u),.39+rad*sin(u)*.467+h,-rad*sin(u)*.871,c);
    point(.005,a,0,'#e5ac55');point(.046,a-.54,.008,'#ffeded');
    point(.075,a-.24,.023,'#ffffff');point(.075,a+.24,.023,'#ffffff');point(.046,a+.54,.008,'#ffeded');
    indices.push(idx,idx+1,idx+2,idx,idx+2,idx+3,idx,idx+3,idx+4);
    const v=idx+5;
    point(0,a,.024,'#fff394');point(.023,a,.012,'#ffbb2f');point(.023,a+TAU/5,.012,'#ffbb2f');
    indices.push(v,v+1,v+2);
  }
  return createMesh(vertices,colors,indices);
}
function createMesh(vertices,colors,indices) {
  const g=new T.InstancedBufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(indices);
  return g;
}

function meadow(ctx,field,n) {
  const rand=seed(74);
  // A camera-centred clipmap keeps the same density on the far side of the
  // valley. Positions wrap on fixed world cells, never in camera space.
  for(const bloom of [false,true]) {
    const g=bloom?flowers():blades(rand);
    const span=bloom?30:ctx.quality==='high'?35:29;
    ctx.detail(lite=>{
      const high=ctx.quality==='high';
      const side=bloom?(lite?11:high?47:36):(lite?29:high?133:ctx.quality==='low'?77:112);
      const count=side*side, offsets=new Float32Array(count*4);
      if(g.hasAttribute('grassCell'))g.dispose();
      for(let i=0;i<count;i++){
        offsets.set([((i%side)+rand())/side,((i/side|0)+rand())/side,rand(),rand()],i*4);
      }
      g.setAttribute('grassCell',new T.InstancedBufferAttribute(offsets,4));
      g.instanceCount=count;
    });
    const m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
    if(!bloom)ctx.shader(m);
    const sampler={value:field};
    const center={value:new T.Vector2(0,10)};
    m.customProgramCacheKey=()=> 'meadow'+n+'-'+span+'-'+bloom;
    m.onBeforeCompile=s=>{
      Object.assign(s.uniforms,{heightField:sampler,clock:ctx.time,fieldCenter:center,zoneMask:ctx.domainMask});
      s.vertexShader=`
        attribute vec4 grassCell;
        uniform vec4 zoneMask;
        uniform sampler2D heightField;
        uniform float clock;
        uniform vec2 fieldCenter;
        vec4 groundAt(vec2 loc) {
          vec2 uv=clamp((loc+100.)*${(n/200).toFixed(4)},vec2(0.),vec2(${n-1}.0));
          ivec2 i=ivec2(uv);
          vec2 f=fract(uv);
          return mix(mix(texelFetch(heightField,i,0),texelFetch(heightField,i+ivec2(1,0),0),f.x),
               mix(texelFetch(heightField,i+ivec2(0,1),0),texelFetch(heightField,i+ivec2(1,1),0),f.x),f.y);
        }
      `+s.vertexShader.replace('#include <begin_vertex>',`
        vec2 anchor=(grassCell.xy+floor(fieldCenter/${span}.0-grassCell.xy+.5))*${span}.0;
        vec4 fields=groundAt(anchor);
        float radius=length(anchor-fieldCenter);
        float grow=fields.y*(1.-smoothstep(${(span*.36).toFixed(3)},${(span*.496).toFixed(3)},radius));
        float accel=sin(anchor.x*1.31+anchor.y*.84+clock*1.89)+.46*sin(anchor.y*2.9-anchor.x*.68+clock*3.7);
        float phase=grassCell.z*6.283185;
        mat2 rot=mat2(cos(phase),sin(phase),-sin(phase),cos(phase));
        float dissolve=zoneMask.w*(1.-smoothstep(zoneMask.z-3.,zoneMask.z,length(anchor-zoneMask.xy)));
        vec3 transformed=position*grow*(.68+.65*grassCell.w)*(1.-dissolve);
        #ifdef MOBILE_LOW
        transformed*=1.22;
        #endif
        transformed.xz=rot*transformed.xz;
        transformed.x+=max(0.,transformed.y)*(.17+.165*accel);
        transformed+=vec3(anchor.x,fields.x-.012,anchor.y);
        float grove=smoothstep(.13,.64,fields.z),shrine=smoothstep(.25,.84,-fields.z);
        float variation=.5+.29*cos(anchor.x*1.46+anchor.y*1.68)+.21*sin(anchor.y*3.67+anchor.x*.73);
        ${bloom?`
          float seed=fract(.73*grassCell.w+.34*variation+grassCell.z*.24);
          vec3 petal=seed<.34?vec3(1.,.971,.81):seed<.55?vec3(1.,.32,.61):
            seed<.79?vec3(.65,.48,1.):seed<.91?vec3(1.,.68,.18):vec3(.99,.14,.23);
          petal=mix(petal,vec3(.31+.58*seed,.89-.41*seed,1.2),grove);
          petal=mix(petal,vec3(1.,.43+.4*seed,.72),shrine);
          if(position.y>.3 && color.b>.4) vColor.rgb*=petal;
          if(variation<.17) transformed=vec3(anchor.x,fields.x-.12,anchor.y);
        `:`
          vec3 hue=mix(vec3(.42,.79,.76),vec3(1.04,1.,.4),clamp(fields.w*.52+grassCell.z*.53,0.,1.));
          vColor.rgb*=hue*(.86+variation*.18);
          vColor.rgb=mix(vColor.rgb,vec3(.14+.09*grassCell.z,.30+.33*color.g,.24+.74*grassCell.w)*(.58+color.g*.49),grove);
          vColor.rgb=mix(vColor.rgb,vec3(.88*color.r,.74*color.g,.31*color.g),shrine*.72);
        `}
      `);
    };
    const mesh=new T.Mesh(g,m);
    mesh.name=bloom?'谷地野花':'随风草浪';mesh.frustumCulled=false;
    ctx.root.add(mesh);
    ctx.updates.push((t,dt,cam)=>{if(cam)center.value.set(cam.position.x,cam.position.z);});
    ctx.palettes.push(p=>m.color.set(p.tint));
  }
}


