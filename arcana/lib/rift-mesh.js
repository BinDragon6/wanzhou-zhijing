import * as T from 'three';
import {v3} from './utils.js';

const drive=`
attribute float piece;
varying float broken;
uniform highp sampler2D poses;
vec3 movePiece(vec3 p){
  int i=int(piece+.5);
  ivec2 uv=ivec2(3*(i%256),i/256);
  vec4 a=texelFetch(poses,uv,0);
  broken=a.w;
  if(a.w==0.)return p;
  vec4 q=texelFetch(poses,uv+ivec2(1,0),0);
  vec4 home=texelFetch(poses,uv+ivec2(2,0),0);
  vec3 u=p-home.xyz;
  #ifdef VIEW_CLEARANCE
    // Frozen rubble and an over-the-shoulder camera can cross each other
    // even though the walker deflects active pieces. Fade whole fragments
    // near the lens, keeping the pose texture and the shadow pass intact.
    float edge=length(a.xyz-cameraPosition)-home.w;
    broken+=smoothstep(.11,.59,edge);
  #endif
  return a.xyz+u+2.*cross(q.xyz,cross(q.xyz,u)+q.w*u);
}
`;
function materialFor(ctx,dynamic,depth=false,water=false,street=false){
  const mat=depth?new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide}):
    new T.MeshLambertMaterial({side:T.DoubleSide,flatShading:true});
  mat.customProgramCacheKey=()=>['starforge7',+dynamic,+depth,+water,+street].join('/');
  if(!depth&&(street||dynamic))ctx.shader(mat);
  mat.onBeforeCompile=s=>{
    if(dynamic){
      s.uniforms.poses={value:ctx.texture};
      s.vertexShader=(depth?'':'#define VIEW_CLEARANCE\n')+drive+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=movePiece(position);');
    }
    if(depth)return;
    // Flat shading derives the face normal in the fragment stage. Give
    // shadow coordinates a finite offset even for meshes without normals.
    s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(0.,1.,0.);');
    s.uniforms.nightTone=ctx.night;s.uniforms.clock=ctx.time;
    if(street)s.uniforms.cityLight={value:ctx.cityLight};
    s.vertexShader='attribute vec4 pigment; varying vec4 tint; varying vec3 site;\n'+s.vertexShader
      .replace('#include <color_vertex>','#include <color_vertex>\ntint=vec4(pigment.rgb*pigment.rgb,pigment.a);site=position;');
    s.fragmentShader=(dynamic?'varying float broken;\n':'')+(street?'uniform sampler2D cityLight;\n':'')+'varying vec4 tint; varying vec3 site; uniform float nightTone; uniform float clock;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`
        diffuseColor.rgb*=tint.rgb;
        float glow=tint.a*4.;
        ${dynamic?`
          if(broken>.5){
            // Only screen very close debris in front of the eyes. Unbroken
            // geometry and the separate shadow pass remain fully opaque.
            float front=1.-smoothstep(.10,.37,length(vViewPosition.xy)/max(.05,vViewPosition.z));
            float nearEye=min(broken-1.,smoothstep(.82+front*1.38,1.22+front*1.62,length(vViewPosition)));
            float screen=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.005831))));
            if(nearEye<.999&&nearEye<=screen)discard;
            glow*=.126;
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.299,.587,.114))),.14)*.87;
          }
        `:''}
        totalEmissiveRadiance+=tint.rgb*glow*(.50+.69*nightTone);
        ${street?`
          vec2 lux=texture2D(cityLight,site.xz/288.2+.5).rg;
          diffuseColor.rgb*=lux.x;
          #ifndef MOBILE_LOW
          float bricks=step(.0001,tint.g)*step(tint.r,tint.b*1.09)*step(tint.g,.53);
          vec2 uv=site.xz*vec2(.88,.88);
          vec2 cell=floor(uv);
          float worn=fract(sin(dot(cell,vec2(47.314,94.66)))*2331.6);
          vec2 edge=abs(fract(uv)-.5);
          float cut=1.-smoothstep(.010,.018,.5-max(edge.x,edge.y));
          vec2 px=floor(site.xz*7.);
          float grit=fract(sin(dot(px,vec2(12.732,9.17)))*3643.22);
          float range=1.-smoothstep(12.,47.,length(cameraPosition-site));
          float surface=(.99+(worn-.45)*.093-.107*cut+(grit-.5)*.085);
          diffuseColor.rgb*=mix(1.,surface,range*bricks);
          #endif
          totalEmissiveRadiance+=vec3(1.,.426,.095)*lux.y*(.035+.57*nightTone);
        `:''}
        ${dynamic?`
          #ifndef MOBILE_LOW
          // Painted courses, masonry, and light behind the window glass.
          vec3 vox=floor(site*6.25);
          float chip=fract(sin(dot(vox,vec3(28.39,33.31,12.551)))*17891.25);
          float range=1.-smoothstep(14.,42.,length(cameraPosition-site));
          float shade=.965+.055*fract(site.y*.372-.055);
          diffuseColor.rgb*=shade+(chip-.5)*.09*range;
          if(glow>.08&&glow<1.45){
            float reflection=1.-smoothstep(.06,.094,abs(fract((site.x+site.z)*.81-site.y*1.37)-.51));
            totalEmissiveRadiance+=tint.rgb*glow*(.17*reflection+.09)*range;
          }
          #endif
        `:''}
        ${water?`
          float k=sin(site.x*2.4+clock*2.27)+sin((site.z+.2*site.x)*5.4-clock*1.65)+sin(site.x*.65+site.z*3.1+clock*1.09);
          diffuseColor.rgb*=1.+.064*k;
          totalEmissiveRadiance+=vec3(.23,.56,.62)*smoothstep(2.32,2.69,k)*(.7-nightTone*.53);
        `:''}
      `);
  };
  return mat;
}
export function makeRenderer(ctx,data,buf,base){
  const count=data.report.pieces;
  if(!count||count>=65535)throw Error('熔城分块数量异常');
  // One shared pose texture keeps the intact and damaged meshes on the same
  // vertex/index buffers, with the same windows, signs and directional shadows.
  const rows=Math.ceil(count/256),pose=new Float32Array(rows*768*4);
  const tex=ctx.texture=new T.DataTexture(pose,768,rows,T.RGBAFormat,T.FloatType);
  tex.needsUpdate=true;
  const ao=new Uint8Array(buf,base+data.exposure,data.wide*data.wide*2).slice();
  const light=ctx.cityLight=new T.DataTexture(ao,data.wide,data.wide,T.RGFormat);
  light.magFilter=light.minFilter=T.LinearFilter;light.needsUpdate=true;
  const paving=materialFor(ctx,false,false,false,true);
  const solid=materialFor(ctx,false),moving=materialFor(ctx,true),water=materialFor(ctx,false,false,true),shadow=materialFor(ctx,true,true);
  const colors=data.colors.map(([r,g,b,e])=>[Math.sqrt(r),Math.sqrt(g),Math.sqrt(b),e/4].map(x=>Math.max(0,Math.min(255,Math.round(x*255)))));
  let countSoFar=0;
  return (a,buf,base)=>{
    const pos=new Float32Array(a.count*3),tint=new Uint8Array(a.count*4);
    const delta=new Int16Array(buf,base+a.start,a.count*3);
    const swatch=new Uint8Array(buf,base+a.start+((a.count*6+3)&~3),a.count);
    const offset=swatch.byteOffset+((a.count+3)&~3);
    const Id=a.count>=65536?Uint32Array:Uint16Array;
    const index=new Id(a.n),ids=new Id(buf,offset,a.n);
    for(let j=0;j<3;j++){
      for(let i=0,x=0;i<a.count;i++){
        x=((x+delta[j*a.count+i])<<16)>>16;
        pos[i*3+j]=a.center[j]+a.scale*x;
      }
    }
    for(let i=0;i<a.count;i++){
      const c=colors[swatch[i]];
      tint[i*4]=c[0];tint[i*4+1]=c[1];tint[i*4+2]=c[2];tint[i*4+3]=c[3];
    }
    for(let i=0,last=0;i<a.n;i++){
      index[i]=last+ids[i];last=index[i];
      if(last>=a.count)throw Error('熔城网格索引异常');
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.BufferAttribute(pos,3));
    geo.setAttribute('pigment',new T.BufferAttribute(tint,4,true));
    geo.setIndex(new T.BufferAttribute(index,1));
    geo.boundingBox=new T.Box3(v3(...a.box.slice(0,3)),v3(...a.box.slice(3)));
    geo.boundingBox.expandByScalar(.004);
    geo.boundingSphere=geo.boundingBox.getBoundingSphere(new T.Sphere());
    const mesh=new T.Mesh(geo,a.parts?moving:a.type==='water'?water:['terrain','paving'].includes(a.type)?paving:solid);
    mesh.name=a.name;mesh.castShadow=a.parts>0||['steel','trees','rocks'].includes(a.type);
    mesh.receiveShadow=!['horizon','small'].includes(a.type);
    if(a.type==='paving')mesh.renderOrder=1;
    const center=geo.boundingSphere.center,radius=geo.boundingSphere.radius;
    ctx.root.add(mesh);
    const batch={mesh,center,radius,kind:a.type,block:null};
    ctx.batches.push(batch);
    if(!a.parts)return;
    mesh.customDepthMaterial=shadow;
    const pieces=new Float32Array(buf,offset+((ids.byteLength+3)&~3),a.parts*7);
    const attr=new Uint16Array(a.count),parts=[],start=countSoFar;
    let first=0,mass=0;
    for(let i=0;i<a.parts;i++){
      const k=7*i,end=pieces[k],id=countSoFar++;
      const lo=v3(pieces[k+1],pieces[k+2],pieces[k+3]),hi=v3(pieces[k+4],pieces[k+5],pieces[k+6]);
      const center=lo.clone().add(hi).multiplyScalar(.5),extent=hi.sub(lo).multiplyScalar(.5);
      extent.set(Math.max(.03,extent.x),Math.max(.03,extent.y),Math.max(.03,extent.z));
      const weight=Math.max(.007,Math.min(2.1,extent.x*extent.y*extent.z));
      center.toArray(pose,id*12+8);
      pose[id*12+11]=Math.min(4.6,extent.length()*.89);
      parts.push({index:i,id,center,extent,weight,scale:1,p:center.clone(),r:new T.Quaternion(),spin:v3(),v:v3(),active:false,sleep:false});
      attr.fill(id,first,end);first=end;mass+=weight;
    }
    if(first!==a.count)throw Error('熔城碎块与模型不匹配');
    geo.setAttribute('piece',new T.BufferAttribute(attr,1));
    function write(f){
      const at=f.id*12;
      f.p.toArray(pose,at);pose[at+3]=1;f.r.toArray(pose,at+4);
    }
    function home(){
      for(const f of parts){
        f.p.copy(f.center);f.r.identity();f.active=false;f.sleep=false;
        f.v.set(0,0,0);f.spin.set(0,0,0);pose[12*f.id+3]=0;
      }
      tex.needsUpdate=true;
    }
    const debris={mesh,parts,tex,write,home,mass,driven:true,hitIndex:hit=>attr[hit.face.a]-start};
    const solids=a.contacts.map(rect=>ctx.rect(rect));
    if(a.levels){
      const [off,count]=a.levels;
      ctx.layers.add(new Int16Array(buf,base+off,count*6),a.type==='span',ctx.rect,solids);
    }
    const block={name:a.name,kind:a.type,nodes:[mesh],meshes:[mesh],solids,debris};
    ctx.structures.push(block);batch.block=block;
  };
}
