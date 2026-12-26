import * as T from 'three';
import {v3,clamp,ease,smooth,PI,TAU,sin,cos,rng,tint,mix,unproject} from './utils.js';
import {layer,form,spark,aura,needle,ico,sphere,ribbon,disk,shardCloud,fade,electric,orientedQuat,flashBeam} from './vfx-kit.js';
import {domainFx} from './domain-fx.js';

const up=v3(0,1,0),ice='#a3fcff',cyan='#0691ff',ruby='#ff1535',peach='#ffb28d',purple='#9c28ff',pearl='#f3caff';
const safe=x=>Math.max(.0001,x);
const vertex=`
varying vec3 local,normalEye,viewToEye;
void main(){
  local=position;
  normalEye=normalMatrix*normal;
  vec4 view=modelViewMatrix*vec4(position,1.);
  viewToEye=-view.xyz;
  gl_Position=projectionMatrix*view;
}`;
const fragment=`
uniform vec3 hot,shadow;
uniform float t,mode,fade;
varying vec3 local,normalEye,viewToEye;
float waves(vec3 p){
  float a=0.,f=.5;
  for(int i=0;i<4;i++){
    a+=f*dot(sin(p.yzx),cos(p.zxy+.46));
    p=mat3(.0,.8,.6,-.8,.36,-.48,-.6,-.48,.64)*p*1.89+2.14;
    f*=.51;
  }
  return a;
}
void main(){
  vec3 n=normalize(local);
  float facing=clamp(dot(normalize(normalEye),normalize(viewToEye)),0.,1.);
  float f=pow(1.-facing,2.4);
  vec3 u=n*2.74+vec3(t*.54,-t*.57,t*.43);
  float a=waves(u);
  float b=waves(u*1.52+1.44*a+t*.39);
  float f1=pow(1.-min(1.,abs(a+.31*b)),8.);
  float f2=pow(1.-min(1.,abs(b-.1)),18.);
  vec3 col=shadow*(.45+.23*b)+hot*.09;
  if(mode<.5){col*=.035+.45*pow(1.-facing,1.5);f1*=.31;}
  else if(mode<1.5){col+=shadow*1.1+hot*.08/(.088+1.-facing);}
  else{col+=mix(vec3(.12,.018,.5),vec3(.95,.016,.44),n.x*.43+.5)*(.62+.4*a);}
  col+=shadow*(f1*1.7+f2*.7)+hot*(f1*.43+f2*.23+f*2.7);
  col+=vec3(1.,.88,1.)*(pow(f1,4.)*.86+pow(f2,4.)*.46+f*f*1.98);
  gl_FragColor=vec4(col,fade);
  #include <colorspace_fragment>
}`;
function charge(parent,mode,seed=17){
  const g=layer(parent),rand=rng(seed);
  const [hot,low]=mode===0?[ice,cyan]:mode===1?[peach,ruby]:[pearl,purple];
  const m=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:true,
    uniforms:{hot:{value:tint(hot,1)},shadow:{value:tint(low,1)},t:{value:0},mode:{value:mode},fade:{value:1}}});
  const core=new T.Mesh(sphere,m);g.add(core);
  core.renderOrder=-2;
  const glow=aura(g,low,6.3,1.43,.62),streak=aura(g,hot,4,1.91,.32);
  const loops=[],count=mode===2?14:8;
  for(let i=0;i<count;i++){
    const a=i*2.399,turn=rand(),radius=1.04+.43*turn,rot=rand()*6.28;
    const ink=i%3===0?hot:mode===2&&i%3===2?(i%2?ruby:cyan):low;
    const part=ribbon(g,(u,d)=>{
      const q=a+u*(2.73+turn*2.43),w=sin(u*PI)*(.018+.051*turn);
      const r=radius+d*w+.044*sin(q*5+rot);
      return v3(cos(q)*r,sin(q)*r,.13*sin(3*q)+d*w*.5);
    },ink,2.78,.88,44);
    part.rotation.set((i%2===0?1:-1)*(.34+.9*turn),rot,.4);
    loops.push({part,speed:2.8+turn*3.5,rot});
  }
  const stones=new T.InstancedMesh(ico,new T.MeshBasicMaterial({color:0x10091b,transparent:true,depthWrite:true,fog:false}),31);
  stones.frustumCulled=false;g.add(stones);
  const o=new T.Object3D();
  g.tick=(t,k=1)=>{
    m.uniforms.t.value=t;m.uniforms.fade.value=k;
    core.rotation.set(t*.24,-t*.66,t*.24);
    glow.material.opacity=k*(.43+.14*sin(9*t));
    streak.material.opacity=k*.39;streak.scale.set(6.1,.17+.12*sin(t*4),1);
    for(const {part,speed,rot} of loops){
      part.rotation.z=rot+t*speed*(mode===1?-1:1);part.material.opacity=k*.86;
    }
    stones.material.opacity=k;
    for(let i=0;i<31;i++){
      const a=i*2.399+t*(.59+.08*(i%6)),r=1.35+(i%4)*.23+.16*sin(t+i);
      o.position.set(cos(a)*r,sin(a)*r,.71*cos(i*5.1+t*2));
      o.rotation.set(t+i,t*3+i*5,i*2.7);o.scale.setScalar(.017+.018*(i%4));
      o.updateMatrix();stones.setMatrixAt(i,o.matrix);
    }
    stones.instanceMatrix.needsUpdate=true;
  };
  return g;
}
function orientation(at,from){
  const a=from.clone().sub(at);
  return orientedQuat(a.lengthSq()<.0001?v3(0,0,1):a.normalize());
}
function polarity(tl,blue){
  const {s,at,hit,player,ground}=tl.e;
  const center=at.clone();center.y=Math.max(ground+1.19,at.y);
  const start=tl.start.clone(),life=blue?3.7:1.07;
  tl.add(0,hit+life,g=>{
    const orb=charge(g,blue?0:1);
    const burst=layer(g,center);
    burst.quaternion.copy(orientation(center,player));
    const rings=[];
    for(let j=0;j<6;j++){
      const ring=disk(burst,j%2?s.light:s.dark,1,.009+j*.0014,j%2?2.28:3.78);
      ring.rotation.set(.12*sin(j*1.72),.17*cos(j*1.51),.21*j);
      rings.push(ring);
    }
    const filaments=[];
    for(let j=0;j<12;j++){
      const a=j*2.39994;
      const branch=ribbon(burst,(u,d)=>{
        const r=.74+u*(3.5+(j%4)*1.3),q=a+u*(blue?2.5:.48);
        const w=(.02+.09*(j%3))*sin(u*PI)**.76;
        return v3(cos(q)*r-sin(q)*d*w,sin(q)*r+cos(q)*d*w,(2.8*sin(a*3.2)-.21)*u);
      },j%4===1?s.light:s.dark,2.2,.8,35);
      filaments.push(branch);
    }
    const chips=shardCloud(burst,126,995,s.light,s.dark,1.46);
    const bolt=flashBeam(g,start,center,s.light,s.dark,.032);
    return (q,b,t)=>{
      const w=b-hit,p=clamp(b/hit),f=blue?1-smooth((w-3.05)/.65):1-ease(w/.72);
      orb.position.copy(start).lerp(center,p*p);
      orb.position.y+=.34*sin(PI*p);
      const size=blue?.89+.36*ease(w/.33)+.052*sin(t*7):.42+.73*ease(w/.101);
      orb.scale.setScalar(safe(size*(.35+.65*p)*f));
      orb.tick(b,f);
      bolt.visible=w<.18;bolt.update(start,orb.position,.016+.031*p,(1-smooth((w+.01)/.18))*.53);
      burst.visible=w>-.06;
      if(!burst.visible)return;
      const open=ease((w+.06)/.31);
      for(const [j,o] of rings.entries()){
        const x=blue?((Math.max(0,w)*.67+j/6)%1):clamp((w+.02-.06*j)/.71);
        const r=blue?1.15+6.4*(1-x)**1.68:1.08+ease(x)*9.94;
        o.scale.setScalar(r);o.material.opacity=sin(x*PI)**.62*open*(blue?.46*f:.87);
        o.rotation.z=t*.43+j;
      }
      for(const [i,o] of filaments.entries()){
        o.rotation.z=blue?w*1.6:0;
        o.scale.setScalar(safe(blue?.84+.13*sin(t*4.7+i):.15+1.94*ease(w/.4)));
        o.material.opacity=blue?open*f*(.3+.19*sin(t*5+i)):(1-ease(w/.52))*.88;
      }
      if(blue){
        chips.step(Math.max(w,0)*.71,6.6,4.5,t*.51,'spiral');
        chips.rotation.x=-Math.PI/2;chips.position.z=2.45;chips.material.opacity=f;
      }else chips.step(clamp(w),8,5.5);
    };
  });
}
function convergence(tl){
  const {s,at,player,hit,path,enhanced,ground}=tl.e;
  const aim=path?.aim||at.clone().sub(player).normalize(),dist=player.distanceTo(at);
  const right=aim.clone().cross(up).normalize(),vertical=right.clone().cross(aim).normalize();
  const near=Math.min(5.95,dist*.46),meet=player.clone().addScaledVector(aim,near).addScaledVector(vertical,.22);
  const launch=hit-clamp((dist-near)/31,.23,.61),fuse=Math.min(.86,launch-.14);
  const extra=((path?.reach||38)-dist)/38,life=hit+Math.max(.04,extra);
  const strength=enhanced?1.34:1;
  tl.add(0,life+.55,g=>{
    const poles=[charge(g,0,47),charge(g,1,163)],core=charge(g,2,102);
    const cradle=layer(g,meet);cradle.quaternion.copy(orientation(meet,player));
    const lens=aura(cradle,pearl,4.4,1.52,.47),burst=spark(cradle,'#fff4ff',5.3,3.18,.9);
    const track=[];
    for(let j=0;j<4;j++){
      const ring=disk(cradle,j%2?pearl:purple,1,.008+j*.003,2.48);
      ring.rotation.set(.24*sin(j*5.1),.24*cos(j*3.9),0);track.push(ring);
    }
    const leads=[electric(g,meet,at,ice,cyan,43,.022,.47,1),electric(g,meet,at,peach,ruby,644,.022,.47,1)];
    const tails=[-1,1,-1,1,-1,1].map((side,i)=>{
      const o=ribbon(g,()=>v3(),i<2?(i?cyan:ruby):i%2?purple:pearl,2.29,.81,42);
      return {o,side,i};
    });
    const discharge=flashBeam(g,meet,at,pearl,purple,.11);
    const glow=aura(g,purple,7.8,2.36,.81);
    const z=v3();
    return (q,b,t)=>{
      const closing=smooth((b-.32)/(fuse-.32)),birth=clamp((b-fuse+.074)/.24);
      const raising=ease(b/.4),w=b-hit,finish=1-smooth((b-life)/.36);
      for(let i=0;i<2;i++){
        const sign=i?1:-1,o=poles[i],ang=.6*Math.sin(b*2.7)-.28;
        const spread=near*.365*(1-closing);
        o.position.copy(meet).addScaledVector(right,sign*spread*cos(ang)).addScaledVector(vertical,sign*spread*sin(ang)-.41*(1-raising));
        o.scale.setScalar(safe(near*(.06+.044*raising)*(1-smooth(birth))));
        o.visible=birth<1;o.tick(b*1.4,1-birth);
        const arc=leads[i];arc.visible=b>.09&&b<fuse+.035;
        if(arc.visible)arc.strike(o.position,meet,b,.017+.022*closing);
      }
      const flying=clamp((b-launch)/(hit-launch));
      const travel=clamp((b-hit)/Math.max(.04,extra));
      core.position.copy(meet).lerp(at,flying*flying).addScaledVector(aim,travel*Math.max(0,extra)*38);
      const size=near*.176*(1+flying*.97+travel*.36)*strength;
      core.visible=birth>0;core.scale.setScalar(safe(ease(birth)*finish*size));
      core.tick(b,finish);
      glow.position.copy(core.position);glow.scale.setScalar(6.72*size);glow.material.opacity=.38*birth*finish;
      const flare=Math.exp(-Math.abs(b-fuse)*7.4);
      burst.material.opacity=flare;burst.material.rotation=.23*b;
      lens.scale.set(9.21*(.38+flare),.23+.08*flare,1);lens.material.opacity=.8*flare;
      for(const [j,o] of track.entries()){
        const k=clamp((b-fuse+.22-.083*j)/.74);
        o.material.opacity=sin(k*PI)*.8;o.scale.setScalar(.02+ease(k)*5.6);
      }
      discharge.visible=b>launch;
      discharge.update(meet,core.position,.065+.21*ease(flying),clamp((life-b+.06)*2.06)*.72);
      for(const {o,i} of tails){
        o.visible=b>launch;
        if(!o.visible)continue;
        o.rebuild((u,d)=>{
          const p=b*6+i*2.399+u*(5.71+i*.39),w=sin(u*PI)**.61;
          const r=(.25+u*1.21+sin(PI*u)*.5+d*.081*w)*strength;
          return z.copy(meet).lerp(core.position,u).addScaledVector(right,r*cos(p)).addScaledVector(vertical,r*sin(p)).clone();
        });
        o.material.opacity=clamp((life-b+.21)*1.86)*.78;
      }
    };
  });
  tl.add(hit-.06,1.85,g=>{
    const o=layer(g,at),rays=[];
    o.quaternion.copy(orientation(at,player));
    const bits=shardCloud(o,171,914,pearl,purple,1.46),glow=aura(o,purple,13,1.78);
    for(let i=0;i<15;i++){
      const a=i*2.399;
      const line=ribbon(o,(u,d)=>{
        const r=1.4+u*(6+i%5),q=a-.23*u+.47*u*u,w=.36*sin(u*PI)**1.64;
        return v3(r*cos(q)-d*w*sin(q),r*sin(q)+d*w*cos(q),u*(i%4-1.5)*1.45);
      },i%3===0?pearl:purple,2.2,.81,25);rays.push(line);
    }
    const scar=disk(g,purple,1,.026,2.41);scar.position.set(at.x,ground+.14,at.z);
    return (q,b)=>{
      const k=ease(b/.64),a=1-ease(b/1.64);
      glow.material.opacity=a*.46;bits.step(q,9*strength,7);
      for(const o of rays){o.scale.setScalar(safe(k*strength));o.material.opacity=.72*a}
      scar.scale.setScalar(safe(k*8*strength));scar.material.opacity=a;
    };
  });
}

// A thin hot edge and an opaque dark stroke are paired on both sides of
// every tear. The silhouettes stay readable against a bright outdoor sky.
export function slashMarks(parent,seed,count,ink,storm=false){
  const rand=rng(seed),marks=[];
  const g=layer(parent);
  for(let i=0;i<count;i++){
    const o=layer(g),a=storm?TAU*i/count+.36*rand():(i%2?-.87:.57)+.16*(rand()-.5);
    const length=storm?2.8+4.97*rand():6.4+3.1*rand(),curvature=.31+rand()*.78;
    const jitter=Float32Array.from({length:23},(_,j)=>storm&&j>0&&j<22?(rand()-.5)*.94:0);
    o.rotation.z=a;
    if(!storm)o.position.set((rand()-.5)*2.1,(i-count/2)*.76,(rand()-.5)*.37);
    for(let k=0;k<3;k++){
      const w=(storm?[.47,.24,.061]:[.23,.086,.016])[k];
      const blade=ribbon(o,(u,d)=>{
        const shape=storm?(1-u)**1.32:.91*sin(PI*u)**.69;
        const ripple=jitter[Math.round(u*22)];
        return v3((u-(storm?0:.5))*length,curvature*u*(u-.76)+ripple*shape+w*shape*d,.015*k);
      },k===0?ruby:k===1?ink:storm?'#190512':'#ffffff',k===0?3.18:k===1&&storm?.12:1.32,k===0?.72:1,22,k===1||storm&&k===2);
      blade.renderOrder=5+k;
    }
    marks.push(o);
  }
  g.tick=(age,duration,scale=1)=>{
    for(const [i,o] of marks.entries()){
      const p=clamp((age-i*(storm?.003:.032))/duration);
      o.visible=p>0&&p<1;
      if(!o.visible)continue;
      const k=ease(p*5);
      o.scale.set(safe(k*scale),safe(scale*(1-smooth((p-.19)/.8))),scale);
      fade(o,1-smooth((p-.32)/.65));
    }
  };
  return g;
}
function rupture(tl,storm){
  const {hit,at,player,s}=tl.e,origin=tl.start;
  tl.add(0,hit+1.14,g=>{
    const mount=layer(g,at);mount.quaternion.copy(orientation(at,player));
    const slash=slashMarks(mount,storm?571:961,storm?14:7,storm?'#100812':'#fff7df',storm);
    const blow=layer(mount),core=form(blow,ico,'#060309',.19,1,true);
    core.renderOrder=8;const lit=aura(blow,ruby,6,2.95);
    const trail=flashBeam(g,origin,at,storm?ruby:pearl,storm?'#ff0106':'#edfaff',.033);
    const point=v3();
    const sparks=shardCloud(mount,93,47,'#fff1cf',ruby,1.32);
    return (q,b)=>{
      const w=b-hit;
      slash.tick(w+.088,storm?.73:.84,clamp(.29+player.distanceTo(at)*.061,.71,1.44));
      const k=ease((w+.032)/.116)*(1-ease(w/.64));
      blow.scale.setScalar(safe(k*1.22));blow.visible=storm&&w>-.032;
      core.rotation.set(b,b*4,b*3);lit.material.opacity=k;
      point.copy(origin).lerp(at,clamp(b/hit)**2);
      trail.update(origin,point,.014+.076*clamp(b/hit),1-ease(w/.28));
      sparks.step(clamp(w),5.4,4.8);
    };
  });
}
export function curseFx(tl){
  const {s}=tl.e;
  if(s.domain)return domainFx(tl,slashMarks);
  if(s.id==='purple')return convergence(tl);
  if(s.id==='blackFlash'||s.id==='dismantle')return rupture(tl,s.id==='blackFlash');
  return polarity(tl,s.id==='blue');
}
