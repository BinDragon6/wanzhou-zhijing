// Three rites requiring a live two-hand pose and a spoken keyword. Build in
// a local coordinate system facing the caster, then leave the world effect
// where it was cast so the player can walk around it.
import * as T from 'three';
import {v3,clamp,mix,smooth,ease,pulse,PI,TAU,sin,cos,tint,rng} from './utils.js';
import {layer,form,luminous,spark,aura,ico,sphere,needle,ribbon,rod,sigil,disk,shardCloud,fade,electric,flashBeam} from './vfx-kit.js';
import {barrages} from './barrage.js';

const up=v3(0,1,0),gold='#ffb232',ivory='#fff5b1',red='#ff5309',blue='#2ba1ff',cyan='#acfcff';
const clampScale=x=>Math.max(.0001,x);
export function secretFx(tl){
  if(tl.e.s.id==='jian')return flyingSwords(tl);
  if(tl.e.s.id==='thunderCage')return thunderPrison(tl);
  return conjunction(tl);
}

function space(tl,root){
  const {at,player,ground}=tl.e;
  root.position.set(at.x,ground+.06,at.z);
  root.rotation.y=Math.atan2(player.x-at.x,player.z-at.z);
  const radius=clamp(player.distanceTo(at)/12,.48,1.54);
  root.scale.setScalar(radius);root.updateMatrixWorld(true);
  return radius;
}
function starRing(root,count,radius,material,large){
  const mesh=new T.InstancedMesh(needle,material,count),dummy=new T.Object3D();
  for(let i=0;i<count;i++){
    const t=i*TAU/count;
    const k=large&&i%4===0?1.85:1;
    dummy.position.set(cos(t)*radius,sin(t)*radius,0);
    dummy.rotation.z=t-PI*.5;
    dummy.scale.set(.038*k,.16*k,.045);
    dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
  }
  root.add(mesh);return mesh;
}
function radial(g,c,n=0,r=5.5){
  const k=layer(g);k.position.y=.05;
  const base=sigil(k,c,r,n,1.84,.66),outer=disk(k,c,r*1.05,.005,2.1);
  const small=sigil(k,c,r*.61,(n+2)%4,1.63,.45);
  small.position.y=.04;
  return (t,a)=>{
    base.rotation.z=t*.32;small.rotation.z=-t*.74;outer.material.opacity=.47*a;
    k.scale.setScalar(clampScale(ease(t/.54))*(.86+.14*a));
    base.material.opacity=a*.76;small.material.opacity=a*.68;
  };
}
function swordGeometry(){
  // Multiple bevels are painted directly onto a single small triangulated
  // object. All sixteen swords share it, including their guards and gems.
  const points=[],colours=[];
  function tri(a,b,c,tone,w=1){
    const colour=tint(tone,w);
    for(const p of [a,b,c]){points.push(...p);colours.push(...colour.toArray())}
  }
  function quad(a,b,c,d,tone,w=1){tri(a,b,c,tone,w);tri(a,c,d,tone,w)}
  function crystal(x,y,width,h,depth,cols){
    const p=[x,y+h,0],q=[x,y-h,0],l=[x-width,y,0],r=[x+width,y,0];
    for(const side of [1,-1]){
      const m=[x,y,depth*side];
      tri(p,l,m,cols[0],2.11);tri(p,m,r,cols[1],1.59);
      tri(q,l,m,cols[2],1.22);tri(q,m,r,cols[3],1.33);
    }
  }
  const w=.127;
  for(const face of [-1,1]){
    const z=.046*face;
    const tip=[0,1.97,0],p=[0,1.47,z],q=[0,.02,z];
    for(const side of [-1,1]){
      const x=side*w;
      const a=[x,1.42,0],b=[x*1.12,.05,0];
      const m=[x*.68,1.42,z*.34],n=[x*.74,.05,z*.34];
      const lit=face===side;
      quad(m,p,q,n,lit?'#fffbd1':'#ffb521',lit?2.31:1.25);
      tri(tip,p,m,ivory,2.3);
      quad(a,m,n,b,'#fff8ac',2.88);tri(tip,m,a,'#ffcd4e',2.06);
      quad([0,.36,z*1.09],[.034*side,.21,z*1.09],[0,.12,z*1.09],[-.018*side,.21,z*1.09],'#e9830b');
      const c=[side*.11,.094,0],d=[side*.21,.015,0],e=[side*.4,.125,0],f=[side*.32,-.057,0],h=[side*.11,-.09,0];
      tri(d,c,e,'#fff099',2.39);tri(e,f,d,'#ff8f09',1.81);
      tri(c,h,d,'#fff1b3',1.82);tri(d,h,f,'#a54a08',1.79);
    }
    quad([-.047,-.025,z],[.047,-.025,z],[.046,-.47,z],[-.046,-.47,z],'#cc540c',1.22);
    for(let i=0;i<5;i++){
      const y=-.132-i*.066;
      quad([-.063,y,z*1.1],[.063,y-.038,z*1.1],[.063,y-.054,z*1.1],[-.063,y-.018,z*1.1],'#ffcf52',1.94);
    }
  }
  crystal(0,0,.154,.207,.13,['#ffea8e','#ffb514','#f88c03','#ffca51']);
  crystal(0,-.5,.08,.104,.079,['#fff3ba','#ffd22f','#f99808','#ffaf19']);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colours,3));
  geo.userData.shared=true;
  return geo;
}
const jianGeo=swordGeometry();
function swordBody(g){
  const mat=luminous('#ffffff',1,1,true);mat.vertexColors=true;
  const body=new T.Mesh(jianGeo,mat);g.add(body);
  const haze=aura(g,gold,1.58,1.21,.45);haze.position.y=.64;
  const stone=spark(g,'#ffffe7',.87,2.21,.83);stone.position.z=.14;
  return body;
}

function flyingSwords(tl){
  const {s,other}=tl.e,{count,step}=barrages.jian;
  const last=s.hit+(count-1)*step;
  tl.add(0,3.72,root=>{
    space(tl,root);
    const floor=radial(root,gold,3,5.43);
    const burst=shardCloud(root,166,6771,ivory,gold,1.37);
    const crest=layer(root,v3(0,1.41,-.44));
    const crestCircle=sigil(crest,gold,3.92,3,1.91,.63);crestCircle.rotation.x=0;
    const rim=starRing(crest,48,4.05,luminous(ivory,1.97,.8),true);
    const grace=aura(crest,red,9,1.1,.46);
    const set=[];
    for(let j=0;j<count;j++){
      const k=j===count-1?0:j%2?Math.ceil((count-1-j)/2):-Math.ceil((count-1-j)/2);
      const f=k/7,ang=f*1.455;
      const g=layer(root),base=v3(4.21*sin(ang),1.3+2.01*cos(ang),.92+.51*cos(ang));
      const dest=other.length?root.worldToLocal(other[j%other.length].clone()):v3(f*1.49,.74,.49*cos(j*2.31));
      const main=j===count-1;
      const start=base.clone().add(v3(f*.71,main?2.63:2.05+.71*cos(j*.6),.4));
      const path=new T.QuadraticBezierCurve3(start,v3(start.x*1.09,start.y-.32,2.69),dest.clone());
      const initial=new T.Quaternion().setFromAxisAngle(v3(0,0,1),-ang*.86);
      const edge=ribbon(root,()=>v3(),j%2?ivory:gold,2.16,.87,21);
      const beam=ribbon(root,()=>v3(),gold,1.52,.41,21);
      const body=swordBody(g);
      const flash=spark(root,ivory,2.55,2.8,.94);
      flash.position.copy(dest);
      const impact=s.hit+step*j;
      set.push({j,g,initial,base,body,path,edge,beam,main,impact,flash,k});
    }
    const final=layer(root);
    const gem=flashBeam(final,v3(),v3(0,13,0),ivory,gold,.094);
    const ring=disk(final,ivory,1,.026,2.4),streaks=shardCloud(final,168,553,gold,ivory,1.39);
    return (q,t,time)=>{
      const charge=ease(t/.51),a=charge*clamp((last+.71-t)*1.4);
      floor(t,a);burst.step(t*.48,5.45,5.8,t,'rise');burst.material.opacity=a*.88;
      crest.scale.setScalar(.86+charge*.14);crestCircle.rotation.z=-.53*t;rim.rotation.z=t*.48;
      crestCircle.material.opacity=a*.62;rim.material.opacity=a*.84;grace.material.opacity=a*.37;
      for(const x of set){
        const {g,j,impact,main,k,path,initial,body}=x;
        const entered=ease((t-.047*Math.abs(k))/.29);
        const t0=impact-(main?.56:.37),flight=clamp((t-t0)/(impact-t0)),wind=smooth((t-t0+.43)/.43);
        const age=t-impact,exit=1-ease(age/.226);
        const scale=entered*exit*(main?1.14+wind*1.24:.81+.085*cos(j*1.76));
        g.visible=scale>.001;
        if(g.visible){
          if(t<t0){
            g.position.copy(x.base).lerp(path.v0,wind);
            g.position.y-=(1-entered)*1.49;g.position.y+=.071*sin(time*3.41+j);
          }else g.position.copy(path.getPoint(flight));
          const toward=path.getTangent(flight);
          const turn=new T.Quaternion().setFromUnitVectors(up,toward);
          g.quaternion.copy(initial).slerp(turn,smooth((t-t0+.33)/.4));
          g.scale.setScalar(clampScale(scale));body.rotation.y=.19*sin(t*3.61+j);
          // The tip instead of the guard reaches the target on the hit frame.
          g.position.addScaledVector(toward,-1.89*scale*wind);
          if(main&&t>t0-.43){
            const fall=flight**3;
            g.position.copy(x.base).lerp(path.v0,wind);
            const end=path.v2.clone().addScaledVector(up,1.89*scale);
            g.position.lerp(end,fall);
            g.quaternion.setFromAxisAngle(v3(0,0,1),PI*wind);
          }
        }
        x.flash.material.opacity=age<0?0:1-ease(age/.32);
        x.edge.visible=x.beam.visible=t>t0&&t<impact+.17;
        if(x.edge.visible){
          const back=clamp((t-t0)/(impact-t0)-.69);
          const trace=w=>(u,d)=>{
            const p=path.getPoint(mix(back,flight,u));
            p.x+=d*w*(main?2.5:1)*sin(PI*u)**.38*clamp((impact+.17-t)*5.9);return p;
          };
          x.edge.rebuild(trace(.035));x.beam.rebuild(trace(.165));
        }
      }
      const dt=t-last,burstK=clamp(dt/.91);final.visible=dt>-.04;
      if(final.visible){
        streaks.step(burstK,8.4,5.1);
        ring.scale.setScalar(.16+ease(burstK)*8);ring.material.opacity=1-ease(burstK);
        gem.update(v3(),v3(0,14,0),.24*(1-ease(burstK))+.002,clamp((.75-burstK)*2.7));
      }
    };
  });
}

function thunderPrison(tl){
  const {s}=tl.e,amethyst='#bb60ff',lilac='#ffe9ff';
  tl.add(0,3.75,root=>{
    space(tl,root);
    const base=radial(root,amethyst,2,5.97);
    const columns=[],links=[];
    for(let i=0;i<9;i++){
      const angle=TAU*i/9+.21,side=v3(sin(angle),0,cos(angle)),p=side.clone().multiplyScalar(4.49);
      const h=2.62-1.18*cos(angle);
      const g=layer(root,p);g.rotation.y=angle;
      const needleTop=layer(g);needleTop.rotation.x=-.107;
      const prism=form(needleTop,needle,'#140e36',1.06,1,true);
      prism.scale.set(.46,h*.82,.36);prism.position.y=h*.24;
      for(const j of [-1,1]){
        const panel=ribbon(needleTop,(u,d)=>{
          const w=(1-u)*.39*j,x=w+d*.036;
          return v3(x,h*(.24+u*.82),.061*(1-u));
        },amethyst,2.06,.97,12);
        panel.rotation.y=j*.29;
      }
      const face=form(needleTop,needle,'#39206d',1.29,.85,true);
      face.position.set(0,.33*h,.21);face.scale.set(.21,.73*h,.171);
      for(let j=0;j<3;j++){
        const rune=form(needleTop,needle,j===0?lilac:amethyst,2.33);
        rune.position.set(0,(.59-j*.113)*h,.321+j*.031);rune.scale.set(.07,.14,.038);
      }
      const jewel=form(needleTop,needle,amethyst,2.44);jewel.position.y=h+.21;jewel.scale.set(.11,.28,.11);
      const tip=spark(needleTop,lilac,1.53,2.83,.85);tip.position.y=h+.12;
      const top=p.clone().add(v3(0,h+.12,0)).addScaledVector(side,-h*.105);
      const ray=electric(root,top,v3(0,2.73,0),lilac,amethyst,788+i,.032,.89,1);
      columns.push({g,i,h,p,tip,top,ray,jewel});
    }
    for(let i=0;i<9;i++){
      const a=columns[i].top,b=columns[(i+1)%9].top;
      links.push(electric(root,a,b,amethyst,lilac,i*16+88,.039,.76,1));
    }
    const crown=layer(root,v3(0,4.62,0));
    const circle=sigil(crown,amethyst,3.9,1,2.04,.73);
    const rim=disk(crown,lilac,3.67,.009,1.74);
    const a=v3(-.48,17,-.3),b=v3(0,.15,0);
    const flash=electric(root,a,b,'#fffaff',amethyst,213,.117,3.53,11);
    const flash2=electric(root,v3(2.45,13,2.14),b,'#ead3ff','#8c44ff',121,.083,2.14,7);
    const blur=flashBeam(root,a,b,amethyst,'#7010ff',.17);
    const sphereGlow=aura(root,amethyst,8.49,2.51,.8);sphereGlow.position.y=2.08;
    const dust=shardCloud(root,150,4936,lilac,amethyst,1.44);
    return (q,t,world)=>{
      const tail=clamp((3.63-t)*1.32);
      const phase=clamp((t-s.hit)/1.64),before=clamp(t/s.hit);
      base(t,tail);dust.step(t*.56,5.1,4.03,t,'rise');dust.material.opacity=.87*tail;
      const c=v3(.13*sin(world*7.5),2.66-.73*phase,.12*cos(world*7));
      for(const x of columns){
        const k=ease((t-.058*x.i)/.47)*smooth((3.64-t-.03*x.i)/.6);
        x.g.scale.setScalar(clampScale(k));x.g.position.y=-.69*(1-k);
        x.jewel.rotation.y=t*3.95;
        const arc=links[x.i];
        arc.visible=t>.57+.044*x.i&&t<2.91;
        if(arc.visible)arc.strike(x.top,columns[(x.i+1)%9].top,world,.027+.015*(.5+.5*cos(world*11+x.i)));
        x.ray.visible=t>1.05+.048*x.i&&t<2.93;
        if(x.ray.visible)x.ray.strike(x.top,c,world,.014+.02*(.5+.5*sin(x.i*5+world*22)));
      }
      crown.scale.setScalar(clampScale(ease((t-.15)/.82)*tail));crown.rotation.set(.13*sin(t*3),.41*t,0);
      circle.rotation.z=1.04*t;rim.material.opacity=.62*tail;
      const impact=t-s.hit;
      const hot=impact<0?0:clamp(Math.exp(-impact*3.25)+.78*pulse(impact,.4,.69)+.67*pulse(impact,.85,1.02));
      sphereGlow.material.opacity=(.32*before+hot*.53)*tail;
      flash.visible=blur.visible=hot>.035;
      if(flash.visible){
        a.x=-.61+sin(t*26)*1.3;flash.strike(a,b,world,.067+.114*hot);
        blur.update(a,b,.067+.17*hot,hot*.78);
      }
      flash2.visible=impact>.03&&impact<1.27&&hot>.09;
      if(flash2.visible)flash2.strike(v3(2.4,13,.72),b,world,.076*hot);
    };
  });
}

// Animated surface turbulence is computed in object space on two real
// spheres. The close moon crosses in front of the sun at conjunction.
function celestialBody(parent,moon){
  const body=layer(parent);
  const surface=new T.ShaderMaterial({
    uniforms:{time:{value:0},moon:{value:moon?1:0}},
    vertexShader:`
      varying vec3 axis;
      varying vec3 face;
      void main(){
        axis=position;
        face=normalize(normalMatrix*normal);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 axis;
      varying vec3 face;
      uniform float time,moon;
      float hash(vec3 p){
        p=fract(p*vec3(.1031,.1030,.0973));
        p+=dot(p,p.yzx+31.32);
        return fract((p.x+p.y)*p.z);
      }
      float noise(vec3 p){
        vec3 u=fract(p);u=u*u*(3.-2.*u);
        vec3 a=floor(p),b=a+1.;
        return mix(mix(mix(hash(a),hash(vec3(b.x,a.yz)),u.x),
          mix(hash(vec3(a.x,b.y,a.z)),hash(vec3(b.xy,a.z)),u.x),u.y),
          mix(mix(hash(vec3(a.xy,b.z)),hash(vec3(b.x,a.y,b.z)),u.x),
          mix(hash(vec3(a.x,b.yz)),hash(b),u.x),u.y),u.z);
      }
      void main(){
        vec3 p=normalize(axis)*4.1+vec3(time*.091,0.,0.);
        float f=noise(p)*.59+noise(p*2.32)*.25+noise(p*5.5)*.16;
        float swirl=noise(3.*p+2.54*f+vec3(0.,-time*.53,0.));
        float edge=pow(clamp(1.-face.z,0.,1.),1.31);
        vec3 sun=mix(vec3(1.06,.074,.009),vec3(4.2,1.55,.13),smoothstep(.17,.81,swirl*f+f*.54));
        sun+=vec3(3.62,2.02,.38)*(edge+.32*smoothstep(.56,.91,swirl));
        float day=dot(normalize(face),normalize(vec3(.74,-.36,-.10)));
        vec3 rock=mix(vec3(.002,.013,.046),vec3(.019,.143,.38),f);
        rock+=vec3(.32,.95,1.26)*smoothstep(.14,.59,day)*(.63+f);
        rock+=vec3(.56,1.57,2.59)*edge;
        gl_FragColor=vec4(mix(sun,rock,moon),1.);
      }`,
  });
  const ball=new T.Mesh(sphere,surface);body.add(ball);
  const glow=aura(body,moon?blue:red,5.34,2.47,.68);glow.position.z=-.31;
  const edge=disk(body,moon?cyan:ivory,1.016,.026,2.79);edge.rotation.x=0;
  const flares=[];
  for(let i=0;i<(moon?4:12);i++){
    const k=TAU*i/(moon?4:12),seed=i*.79;
    const o=ribbon(body,(u,d)=>{
      const a=k+u*.79;
      const r=.951+(.26+.12*cos(seed))*sin(PI*u)+.047*sin(19*u+i)+.042*d*sin(u*PI);
      return v3(r*cos(a),r*sin(a),-.18+.12*sin(u*PI*2+i));
    },moon?cyan:i%2?gold:red,2.01,moon?.49:.89,33);
    flares.push(o);
  }
  return {body,step(t){
    ball.rotation.y=t*(moon?.31:-.52);surface.uniforms.time.value=t;
    glow.material.opacity=.57+.078*sin(t*5.3);
    for(const [i,o] of flares.entries()){
      o.rotation.z=t*(.62+.26*cos(2.7*i))*(moon?-1:1);
      o.scale.setScalar(1+.054*sin(t*4.91+i*1.33));
    }
  }};
}

function conjunction(tl){
  const {s}=tl.e;
  tl.add(0,4.42,root=>{
    space(tl,root);
    const base=radial(root,cyan,1,5.94);
    const sky=layer(root,v3(0,2.51,.42));
    const sun=celestialBody(sky,false),moon=celestialBody(sky,true);
    const mainRing=sigil(sky,gold,3.65,1,1.79,.73);mainRing.rotation.x=0;
    const glyph=sigil(sky,blue,3.16,3,1.71,.8);glyph.rotation.x=0;
    const orbit=starRing(sky,56,3.79,luminous(ivory,2.76,.73),true);
    const ribbons=[];
    for(let i=0;i<8;i++){
      const colour=i%2===0?(i%4===0?ivory:gold):(i%4===1?cyan:blue);
      const o=ribbon(sky,()=>v3(),colour,2.14,i<2?.88:.57,80);
      ribbons.push(o);
    }
    const dust=shardCloud(root,324,1982,gold,cyan,1.18,1);
    const splash=shardCloud(sky,189,410,gold,cyan,1.43);
    const corona=layer(sky,v3(0,0,-.63));
    const diamond=spark(corona,ivory,6.78,3.14,.93);diamond.position.set(1.24,.62,.97);
    const shine=aura(corona,red,11,2.16,.72),lunar=aura(corona,blue,13,1.96,.56);
    const ring=disk(corona,ivory,1.66,.024,3.7);ring.rotation.x=0;
    const rays=[];
    for(let i=0;i<57;i++){
      const theta=i*TAU/57;
      const amp=1.53+.53*cos(i*3.65)+.75*sin(i*1.29);
      const ray=ribbon(corona,(u,d)=>{
        const a=theta+u*.21+.011*d*(1-u);
        const r=1.27+amp*u;
        return v3(cos(a)*r,sin(a)*r,-.23-.59*u);
      },i%3?gold:cyan,1.74,.76,13);
      rays.push(ray);
    }
    const blastOrigin=v3(0,3.6,.45),beam=flashBeam(root,blastOrigin,v3(),cyan,gold,.107);
    return (q,t,world)=>{
      const lead=clamp(t/s.hit),m=smooth((t-.96)/(s.hit-.96));
      const tail=1-smooth((t-s.hit-.78)/1.24);
      const rise=ease(t/.57),power=rise*tail;
      base(t,power);dust.step(t*.72,5.23,5.2,world*.53,'spiral');dust.material.opacity=power*.78;
      sky.position.y=1.61+1.02*rise+.36*m-.36*smooth((t-s.hit)*1.15);
      const radius=(3.38+.16*sin(t*3))*(1-m);
      const angle=.65-1.42*lead-2.22*lead*lead;
      const dt=t-s.hit;
      const step=clamp(dt/1.51),contract=1-smooth((dt-.63)/.54);
      for(const [j,x] of [sun,moon].entries()){
        const a=angle+PI*j;
        x.body.position.set(cos(a)*radius,sin(a)*radius*.59,m*(j===1?.53:-.64)-.05*j);
        x.body.scale.setScalar(clampScale(rise*contract*(1.02+.57*m)*(j===1?.841:1)));
        x.step(world);
      }
      mainRing.rotation.z=t*.32;glyph.rotation.z=-t*.51;orbit.rotation.z=-t*.28;
      mainRing.material.opacity=power*.46;glyph.material.opacity=power*.41;orbit.material.opacity=power*.86;
      for(const [i,o] of ribbons.entries()){
        const j=i%2,a0=angle+PI*j;
        o.material.opacity=power*(i<2?.87:.64);
        o.rebuild((u,d)=>{
          const past=u*(i<2?2.11:2.94);
          const a=a0+past+(.093*i)*u-t*.49*step;
          const width=(i<2?.19:.078)*sin(u*PI)**.53;
          const r=radius+u*(.34+i*.09+3.3*m)+step*(7.63+.5*i)+width*d;
          return v3(cos(a)*r,sin(a)*r*(.59+.36*m)+.17*u*cos(i*1.46+u*3.4),.86*u*sin(a+i*.51)-.43-.1*step);
        });
      }
      const burst=ease((t-s.hit+.24)/.25)*contract;
      corona.visible=burst>.002;corona.scale.setScalar(.89+.11*burst);corona.rotation.z=world*.46;
      if(corona.visible){
        rays.forEach((o,i)=>{o.material.opacity=burst*(.54+.33*sin(world*3.45+i));o.scale.setScalar(1+.12*sin(i*3.5+t*4))});
        shine.material.opacity=.72*burst;lunar.material.opacity=.67*burst;ring.material.opacity=.92*burst;
        diamond.material.opacity=.96*burst;diamond.material.rotation=-world*.56;
      }
      beam.visible=dt>=0&&dt<1.19;
      if(beam.visible)beam.update(blastOrigin,v3(),.24*(1-ease(step))+.044,clamp(1.56-step*2));
      splash.visible=dt>=0;
      if(splash.visible)splash.step(step,7.93,3.96);
    };
  });
}
