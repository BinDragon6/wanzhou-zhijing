import * as T from 'three';
import {v3,PI,TAU,sin,cos,clamp,ease,smooth,mix,unproject,rng,tint,brush} from './utils.js';
import {layer,disk,form,ribbon,shardCloud,ico,spark,aura,flashBeam,vortex,fade,electric,orientedQuat,flowOrb,needle,cube} from './vfx-kit.js';
const norm=v3(0,0,1);
const vShader=`
varying vec2 v;
varying vec3 N,E;
uniform float tick,skin,twist;
void main(){
 v=uv;
 vec3 p=position;
 float a=atan(p.y,p.x);
 float ripple=sin(a*5.+tick*6.+v.y*18.)*.031+sin(a*11.+tick*8.-v.y*32.)*.019;
 p.xy*=1.+ripple*(1.+skin*2.)+.043*sin(tick*19.-v.y*30.);
 vec4 view=modelViewMatrix*vec4(p,1.);
 N=normalize(normalMatrix*normal); E=-view.xyz;
 gl_Position=projectionMatrix*view;
}`;
const fShader=`
varying vec2 v;varying vec3 N,E;
uniform float tick,skin,twist,fade;
uniform vec3 lo,hi;
void main(){
 float d=clamp(abs(dot(normalize(N),normalize(E))),0.,1.);
 float a=v.x*6.2831853;
 float z=v.y*5.5-tick*4.;
 float f=sin(a*8.+v.y*twist-tick*6.+sin(a*3.+z)*.72);
 float g=sin(a*19.-z*1.5+sin(a*5.+v.y*6.-tick*4.6)*1.17);
 float streak=pow(max(0.,f*.68+g*.32),4.);
 float bands=pow(max(0.,cos(z*3.4+sin(a*5.)*.31)),5.);
 float bright=pow(d,.72)*.78+.053+streak*.56+bands*.12;
 vec3 col=mix(lo*.85,hi*1.52,smoothstep(.38,1.05,bright));
 col+=hi*(streak*1.31+bands*.29)+vec3(1.)*smoothstep(.72,1.05,bright)*.88;
 float alpha=1.;
 if(skin>.5){
    col=lo*1.8+hi*(.1+streak*1.86+bands*.28);
    alpha=.07+streak*.43+bands*.081;
 }
 gl_FragColor=vec4(col,fade*alpha);
 #include <colorspace_fragment>
}`;
const coreGeo=new T.CylinderGeometry(1,.47,1,48,16,true).rotateX(PI*.5).translate(0,0,.5);
coreGeo.userData.shared=true;
function stream(g,s,skin,twist){
 const mat=new T.ShaderMaterial({uniforms:{tick:{value:0},skin:{value:skin},twist:{value:twist},fade:{value:1},
   lo:{value:tint(s.dark,1)},hi:{value:tint(s.light,1)}},vertexShader:vShader,fragmentShader:fShader,
   side:T.DoubleSide,transparent:true,depthWrite:!skin,blending:skin?T.AdditiveBlending:T.NormalBlending,toneMapped:false,fog:false});
 const m=brush(g,coreGeo,mat);m.frustumCulled=false;
 return m;
}
export function blast(tl){
 const {s,hit,at,path}=tl.e,cam=tl.camera;
 const final=s.id==='finalFlash',purple=s.id==='galick',needleBeam=s.id==='beamCannon';
 const radius=(needleBeam?.219:purple?1.01:final?1.39:1.07)*(tl.e.directed?1:.72);
 const start=tl.e.directed?.socket.clone()||unproject(needleBeam?{x:.685,y:.585}:final?{x:.5,y:.742}:{x:tl.e.motionDir===-1?.36:.64,y:.695},3.08,cam);
 const dir=at.clone().sub(start).normalize(),dist=at.distanceTo(start);
 const travel=Math.max(path?.reach||35,dist+4);
 const axis=new T.Quaternion().setFromUnitVectors(norm,dir);
 const duration=hit+(needleBeam?1.08:1.79);
 tl.add(0,duration,g=>{
  const base=layer(g,start);base.quaternion.copy(axis);
  const muzzle=vortex(base,s.light,s.dark,final?1:0,7);
  const glow=aura(base,s.dark,5,2,.5),star=spark(base,s.light,4.5,2.4,.84);
  const spine=layer(base),core=stream(spine,s,0,purple?48:2),halo=stream(spine,s,1,purple?46:7);
  const hoops=[],strands=[],coils=needleBeam?1:purple?2:5;
  for(let k=0;k<coils;k++){
    const a=k*TAU/coils;
    const path=(u,j)=>{
      const ang=a+u*(needleBeam?TAU*8:purple?TAU*5:TAU*1.25);
      const d=needleBeam?(.41+u*.37)*(2.76+j*.42):purple?(.57+u*.56)*(1.1+.23*j):
        (.51+.64*u)*(1.25+.025*j+.07*sin(u*15+k));
      return v3(d*cos(ang),d*sin(ang),u);
    };
    const stripe=ribbon(spine,path,needleBeam?'#ffb23b':k%2?s.dark:s.light,needleBeam?3.5:purple?2.2:1.85,.8,needleBeam?150:94);
    strands.push(stripe);
  }
  for(let i=0;i<8;i++){
    const ring=disk(base,i%2?s.light:s.dark,1,i%3===0?.036:.014,2.3);ring.rotation.x=0;
    hoops.push(ring);
  }
  const bolts=[];
  if(final||purple)for(let k=0;k<3;k++)bolts.push(electric(base,v3(),v3(0,0,1),s.light,s.dark,k*177,.033,.8,1));
  const temp=v3(),origin=v3();
  return (q,b,t)=>{
    const prep=clamp(b/(hit*.48)),u=clamp((b-hit*.31)/(hit*.69));
    const life=1-smooth((b-duration+.52)/.52);
    const reach=b<hit?dist*smooth(u):dist+(travel-dist)*ease((b-hit)/.57);
    const size=radius*life*(.87+.14*sin(t*15))*(.2+.8*ease(u*2.6));
    muzzle.animate(t*1.56);muzzle.rotation.z=t*.9;
    muzzle.scale.setScalar(Math.max(.001,(.058+.42*ease(prep))*(1-.55*u)*life*(needleBeam?.39:1)));
    glow.material.opacity=.29*life*(.35+.65*prep);star.material.rotation=t*1.6;
    star.material.opacity=life*(.21+.26*prep);star.scale.setScalar((needleBeam?1.04:2.18)*(.77+.23*sin(t*9)));
    spine.visible=reach>.015&&size>.004;
    if(!spine.visible){for(const h of hoops)h.visible=false;for(const bolt of bolts)bolt.visible=false;return}
    spine.scale.set(size,size,Math.max(.01,reach));
    halo.scale.set(1.36,1.36,1);
    for(const f of [core,halo]){
      f.material.uniforms.tick.value=t;f.material.uniforms.fade.value=life;
    }
    for(let i=0;i<strands.length;i++){
      strands[i].rotation.z=t*(purple?-6.3:needleBeam?-12.6:5.31);strands[i].material.opacity=(purple?.61:.81)*life;
    }
    for(const [i,h] of hoops.entries()){
      const t0=(i/8+b*.87)%1,along=.35+travel*t0;
      h.visible=along<reach;h.position.z=along;
      h.scale.setScalar((.65+2.86*t0)*size*(needleBeam?3.5:1.31));
      h.material.opacity=life*(1-t0)*.47;
    }
    for(const [i,line] of bolts.entries()){
      const a=i*2.09+t*4.5;line.visible=true;
      temp.set(size*1.89*cos(a),size*1.89*sin(a),reach*.78);
      line.strike(origin,temp,t,.037*life);
    }
  };
 });
 impactFan(tl,needleBeam?.67:final?1.26:1);
}
export function impactFan(tl,magnitude=1){
 const {s,hit,at,ground,dir}=tl.e;
 tl.add(Math.max(0,hit-.025),1.79,g=>{
  g.position.copy(at);
  const rng1=rng(863+s.index),spokes=[];
  const dust=shardCloud(g,144,733,s.light,s.dark,magnitude*1.36);
  const ball=flowOrb(g,s.light,s.dark,s.id==='hakai'?2:0);
  const shine=spark(g,s.light,10,2.69,.85),soft=aura(g,s.dark,19,2,.66);
  const rings=Array.from({length:4},(_,i)=>{
    const hoop=disk(g,i%2?s.dark:s.light,1,i===0?.051:.014,2.33);
    hoop.position.y=ground-at.y+.21+.22*i;
    if(i===2){hoop.position.y=.5;hoop.quaternion.copy(orientedQuat(dir))}
    return hoop;
  });
  for(let i=0;i<15;i++){
    const a=i*TAU/15,k=rng1(),w=.06+rng1()*.135;
    const p=form(g,needle,i%4===0?'#ffffff':i%3?s.light:s.dark,2.56,.68);
    const d=v3(cos(a),rng1()*1.65-.25,sin(a)).normalize();
    p.quaternion.setFromUnitVectors(v3(0,1,0),d);spokes.push({p,k,w,d});
  }
  return (q,b,t)=>{
    const size=magnitude*ease(q*4),out=1-smooth((q-.17)/.6);
    shine.material.rotation=t*.57;shine.material.opacity=(1-ease(q*2.35))*.57;
    shine.scale.setScalar((3.2+6.9*size)*magnitude);
    soft.material.opacity=out*.39;
    ball.material.uniforms.t.value=t*1.2;ball.material.uniforms.fade.value=out*.57;
    ball.scale.setScalar(.01+size*(1.2+.51*sin(b*8)));
    for(const [i,o] of rings.entries()){
      const d=clamp((b-.091*i)/(.91+.067*i));
      o.scale.setScalar(.01+ease(d)*(7.3+i*1.22)*magnitude);o.material.opacity=(1-d)*.89*clamp(d*9);
    }
    for(const {p,k,w,d} of spokes){
      const u=ease(q*1.9),len=u*(1.9+3.71*k)*out*magnitude;
      p.position.copy(d).multiplyScalar(u*(.51+k*3.3)*magnitude);
      p.scale.set(w*out,len,w*out);p.material.opacity=out*.55;
    }
    dust.step(q,7.2*magnitude,8.51*magnitude);
  };
 });
}

export function skyBomb(tl){
 const {s,hit,at}=tl.e;
 const start=at.clone().add(v3(-3.5,10.5,-3.8));
 const rand=rng(551);
 tl.add(0,hit+.7,g=>{
   const core=layer(g,start),globe=vortex(core,s.light,s.dark,0,14);
   const light=aura(core,s.dark,24,2.33,.68),rays=[];
   for(let k=0;k<13;k++){
     const angle=k*TAU/13,r=6.8+rand()*3.6;
     const yarn=ribbon(core,(x,j)=>{
       const a=angle+2.67*x,d=r*x+.031*j*(.4+sin(x*PI));
       return v3(cos(a)*d,(x-.53)*sin(angle*3.73)*11,sin(a)*d);
     },k%3?s.light:'#3c86ff',2.35,.87,42);
     rays.push(yarn);
   }
   return(q,b,t)=>{
     const u=clamp(b/hit),fade=1-smooth((b-hit)/.5),rise=ease(u*2.31);
     core.position.copy(start).lerp(at,u**3);
     core.scale.setScalar((.39+.61*rise)*fade+.001);
     globe.scale.setScalar(3.75+.69*rise);globe.animate(t*1.46);globe.rotation.y=t*.57;
     light.material.opacity=.79*fade;
     for(const [i,o] of rays.entries()){o.rotation.y=t*(i%2?1.4:-1.1);o.material.opacity=fade*.67}
   };
 });
 impactFan(tl,1.69);
}

export function erasure(tl){
 const {s,hit,at}=tl.e;
 tl.add(0,hit+1.25,g=>{
   g.position.copy(at);
   const voidCore=vortex(g,s.light,s.dark,2,9);
   const pieces=new T.InstancedMesh(cube,new T.MeshBasicMaterial({vertexColors:false,transparent:true,depthWrite:true}),120);
   pieces.frustumCulled=false;g.add(pieces);
   const r=rng(346),seeds=[],helper=new T.Object3D();
   for(let i=0;i<120;i++){
     const a=r()*TAU,d=1.82+r()*3.11,h=(r()-.49)*6;
     seeds.push({x:sin(a)*d,z:cos(a)*d,h,size:.07+r()*.38,speed:r()});
     pieces.setColorAt(i,tint(i%5===0?s.light:i%3===0?s.dark:'#2a093c',i%5===0?2.5:1));
   }
   const hoop=disk(g,s.light,1,.026,2.82);hoop.rotation.z=.29;
   return(q,b,t)=>{
     const c=clamp(b/hit),gone=clamp((b-hit)/1.12),k=1-smooth(gone*1.3);
     voidCore.animate(t);voidCore.scale.setScalar(.001+(.4+1.2*ease(c))*(1-smooth(c))*1.66+sin(PI*gone)*.4);
     hoop.scale.setScalar(.01+4.82*(1-c)**.75+ease(gone)*7);hoop.material.opacity=k;
     for(const [i,o] of seeds.entries()){
       const m=(1-c)*(1.19-o.speed*.21)+ease(gone)*1.75;
       helper.position.set(o.x*m,o.h*m,o.z*m);helper.rotation.set(i+t*.93,i*1.7-b*2.5,t+o.speed);
       helper.scale.setScalar(o.size*k*(.22+sin(PI*c)+gone));helper.updateMatrix();pieces.setMatrixAt(i,helper.matrix);
     }
     pieces.rotation.y=t*.72;pieces.instanceMatrix.needsUpdate=true;pieces.material.opacity=k;
   };
 });
 impactFan(tl,.79);
}
