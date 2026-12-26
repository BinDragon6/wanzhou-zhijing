import * as T from 'three';
import {PI,TAU,cos,sin,rng,random,clamp,mix,pulse,ease,smooth,v3,vec,tint,unproject} from './utils.js';
import {form,rod,tube,ribbon,aura,spark,sigil,disk,layer,fade,ico,sphere,needle,flame,flowOrb,vortex,flashBeam,shardCloud,electric,orientedQuat,luminous} from './vfx-kit.js';
import {tree,magicClock,makeShield} from './conjure.js';
export function blackFlame(tl){
  const {s,at,hit,ground}=tl.e;
  const centre=at.clone();centre.y=ground+.08;
  tl.add(.01,1.17,g=>{
    g.position.copy(at);
    const outer=sigil(g,s.dark,2.8,0,1.62,.88);outer.rotation.x=0;
    const o=flowOrb(g,s.light,s.dark,2);o.scale.setScalar(.63);
    const rays=[];
    for(let i=0;i<5;i++){
      const pair=layer(g);pair.rotation.z=i*TAU/5;
      for(const side of [1,-1]){
        const r=ribbon(pair,(u,k)=>{
          const a=.24+u*1.65,rad=.31+u*2.12,dr=Math.pow(Math.max(0,sin(PI*u)),.56)*k*.26;
          return v3(cos(a)*rad,sin(a)*rad+dr,-.21);
        },side>0?'#1a071a':s.light,side>0?1:1.83,.98,34,side>0);
        if(side<0){r.scale.y=1.07;r.position.z=-.015}
      }
      rays.push(pair);
    }
    return(q,b,t,camera)=>{
      g.quaternion.copy(camera.quaternion);g.rotateZ(b*4.3);
      g.scale.setScalar(.14+ease(b/.38)*1.26);fade(g,1-ease((b-.36)/.63));
      o.material.uniforms.t.value=t;
    };
  });
  tl.add(hit,4.95,g=>{
    g.position.copy(centre);
    const particles=shardCloud(g,174,61,s.light,s.dark,1.41);
    const arms=[];
    for(let i=0;i<18;i++){
      const th=i*2.4,r=(i===0?0:1.04+random(51+i)*3.06);
      const f=flame(g,s.light,s.dark,true);
      f.position.set(cos(th)*r,1.42,sin(th)*r);arms.push(f);
    }
    const ash=disk(g,s.light,4.35,.012,1.89);
    const dark=form(g,new T.CircleGeometry(4.1,94),'#301332',1,.84,true);dark.rotation.x=-PI/2;
    const ring=sigil(g,s.light,3.92,2,1.4,.72);
    ring.position.y=.09;
    return(q,b,t,camera)=>{
      const scale=ease(b/.29)*clamp((1-q)*3.5);
      ring.rotation.z=b*.47;ring.material.opacity=.58*scale;
      ash.scale.setScalar(4.15*scale);dark.scale.setScalar(scale);
      for(let i=0;i<arms.length;i++){
        const f=arms[i],k=ease((b-random(5+i)*.32)/.32)*scale;
        f.quaternion.copy(camera.quaternion);f.rotateZ(.19*sin(i+2*t));
        f.scale.set((1.39+random(i+817)*.97)*k,(1.54+random(i+23)*1.27)*k,1);
        f.position.y=.82*f.scale.y;
        f.material.uniforms.t.value=t*.94+i*7.3;
        f.material.uniforms.fade.value=k;
      }
      particles.step(t*.68,5.6,5.9,t*.7,'rise');particles.material.opacity=scale;
    };
  });
}
export function chasm(tl){
  const {s,at,hit,ground}=tl.e,id=s.id,cyclone=id==='cyclone',suck=id==='gravity',push=id==='repel';
  const d=cyclone?4.55:suck?5.4:push?1.36:2.57;
  tl.add(hit-.25,d+.25,g=>{
    g.position.copy(at);g.position.y=ground+(push?.35:cyclone?.25:2.25);
    const ring=disk(g,s.light,1,.014,2.5);
    const cloud=shardCloud(g,236,913,s.light,s.dark,1.56);
    const trails=[];
    const core=(push||cyclone)?null:vortex(g,s.light,s.dark,2,9);
    const rand=rng(402);
    const count=push?9:cyclone?24:14;
    for(let i=0;i<count;i++){
      const z=rand(),a=rand()*TAU;
      const row=layer(g);
      const width=rand()*.068+.028;
      const o=ribbon(row,(u,k)=>{
        const theta=a+u*TAU*(cyclone?1.25:.75);
        const y=cyclone?u*7.6+.38*z:push?u*.68:sin(theta*1.8)*.12;
        const r=push?1:cyclone?.76+(u*u+.06)*3.14+z:1+u*u*4.76*z;
        const dr=sin(PI*u)*width*k*(1+u);
        return v3(cos(theta)*(r+dr),y+dr,sin(theta)*(r+dr));
      },i%2===0?s.light:s.dark,1.93,.9,48);
      row.rotation.z=push?.17*i:cyclone?.09*(z-.5):.37+z*.68;
      row.rotation.x=push?1.21*i:cyclone?0:sin(i)*.47;
      trails.push(row);
    }
    const a=push?null:aura(g,s.dark,7,1.3,.54);
    return(q,b,t,camera)=>{
      const r=ease(b/.47)*clamp((1-q)*4.1);
      if(core){core.animate(t*1.6);core.scale.setScalar(r*(suck?1.37:1.77))}
      if(a)a.material.opacity=r*.47;
      const radius=push?ease(q)*16:r*(cyclone?3:5.9);
      ring.scale.setScalar(radius);ring.position.y=cyclone?.35:push?.14:-2.02;
      ring.material.opacity=(push?1-ease(q):r)*.89;
      for(let i=0;i<trails.length;i++){
        const row=trails[i];
        row.rotation.y=(i*.71+t*(1.54+random(i+112)*2.13))*(cyclone?-1:1);
        row.scale.setScalar(push?ease((b-.1*i)/.76)*8.7:r);
        if(!cyclone)row.rotation.x+=.003*sin(t*2+i);
        row.children[0].material.opacity=(push?1-ease(q):r)*(.52+random(i)*.36);
      }
      if(push)cloud.step(q,15,4);
      else if(cyclone)cloud.step(t,4,8.16,t*2,'spiral');
      else{cloud.step(1-((t*.75)%1),7.5,3.4,t,'burst');cloud.position.y=-1.32}
      cloud.material.opacity=r;
    };
  });
}
export function monument(tl){
  const {s,at,ground,hit,dir}=tl.e;
  const wall=s.id==='wall',ice=s.id==='frost',stone=s.id==='stone',lotus=s.id==='lotus';
  const duration=wall?6.6:ice?4.9:lotus?2.14:4.9;
  tl.add(hit-.18,duration+.18,g=>{
    g.position.copy(at);g.position.y=ground;
    const rand=rng(453),items=[];
    if(wall)g.rotation.y=Math.atan2(-dir.x,-dir.z);
    const n=wall?9:lotus?27:stone?11:33;
    const dust=shardCloud(g,141,36,s.light,s.dark,1.34);
    for(let i=0;i<n;i++){
      const a=i*2.39996,k=rand(),p=layer(g);
      const radial=ice?1.5+rand()*5.3:stone?.76+rand()*.51:1.15+rand()*1.52;
      const height=ice?.91+rand()*2.89:wall?2.96+.65*k:lotus?1.6+k*2.66:1.02+k*1.4;
      if(wall){
        p.position.x=(i-4)*.835;p.position.z=.17*sin(i*1.78);
        const body=new T.Mesh(new T.CylinderGeometry(.46,.62,height,6),new T.MeshStandardMaterial({color:i%2?'#9d6544':'#af7856',roughness:.84,flatShading:true}));
        body.position.y=height*.45;p.add(body);body.castShadow=true;
        const cap=form(p,new T.ConeGeometry(.475,.67,6),'#abff92',1.36,.94,true);cap.position.y=height*.95+.25;
        for(let j=0;j<3;j++){
          const r=form(p,new T.CylinderGeometry(.489+.048*j,.502+.048*j,.034,6,true),j===0?'#9bffb0':s.light,2.3);
          r.position.y=height*(.83-.22*j);
        }
        p.rotation.y=.25*rand();p.rotation.z=.085*sin(i-3);
      }else{
        const x=cos(a)*radial,z=sin(a)*radial;
        p.position.set(x,tl.env.ground(at.x+x,at.z+z)-ground,z);
        p.rotation.y=-a;
        const shard=layer(p);
        shard.rotation.z=lotus?-.41-1.04*k:-(ice?.17+rand()*.46:.19);
        const m=lotus?form(shard,needle,i%2?s.light:s.dark,1.16,.78,true):form(shard,new T.CylinderGeometry(.1,.61,1,5),ice?i%2?s.dark:s.light:'#807594',ice?.98:.75,.86,true);
        if(lotus){m.material.side=T.FrontSide;m.material.depthWrite=true}
        const w=lotus?.57+rand()*.42:ice?.55+rand()*.57:.47;
        m.scale.set(w,lotus?.58*height:height,lotus?.22:w*.82);m.position.y=height*.47;
        const edge=rod(shard,v3(0,0,0),v3(.06,height*1.03,.01),.04,s.light,2.28,.91,true);
        if(ice||stone){
          const cap=form(shard,needle,s.light,1.34,.84);cap.position.y=height*.89;
          cap.scale.set(.29*w,.22*height,.29*w);
        }
      }
      items.push({p,delay:wall?Math.abs(i-4)*.043:radial*.096,height});
    }
    const runes=sigil(g,s.light,wall?4.4:ice?7.8:lotus?4.24:2.71,ice?2:1,1.96,.7);runes.position.y=.14;
    return(q,b,t)=>{
      const alpha=clamp((duration-b)/.75);
      for(let i=0;i<items.length;i++){
        const {p,delay,height}=items[i];
        const k=ease((b-delay)/.33)*alpha;
        p.scale.set(.43+.57*k,Math.max(.001,k),.46+.54*k);p.visible=k>.003;
        if(lotus)p.rotation.z=.37*sin(4*t+i);
      }
      runes.rotation.z=t*.37;runes.material.opacity=.59*alpha;
      dust.step(t*.86,ice?8:4.1,ice?5.3:4,t*.55,ice?'fall':'rise');
      dust.material.opacity=.83*alpha;dust.position.y=ice?.3:0;
    };
  });
}
export function support(tl){
  const {s,at,ground,hit,dir,player}=tl.e,id=s.id;
  if(id==='light'){
    tl.add(.01,30,g=>{
      const ball=flowOrb(g,s.light,s.dark,1);ball.scale.setScalar(.114);
      const glint=spark(g,s.light,1.18,1.44,.75),soft=aura(g,s.light,1.41,1.64,.64);
      const glitter=shardCloud(g,15,188,s.light,s.dark,.33);
      return (q,b,t,cam)=>{
        const pos=unproject({x:.227,y:.366+sin(t*1.46)*.028},2.48,cam);
        g.position.copy(pos);glint.material.rotation=t*.55;ball.material.uniforms.t.value=t;
        g.scale.setScalar(ease(b/.36)*clamp((1-q)*11));
        glitter.step(t,.34,.78,t,'rise');glitter.position.y=-.3;
      };
    });
  }else if(id==='heal'){
    tl.add(0,3.21,g=>{
      const origin=player.clone().addScaledVector(dir,8.91);origin.y=tl.env.ground(origin.x,origin.z);g.position.copy(origin);
      const trunk=tree(g,s);
      const emblem=sigil(g,s.dark,4.65,2,2.3,.8);emblem.position.y=.16;
      const pollen=shardCloud(g,164,98,s.light,s.dark,1.44);
      return(q,b,t)=>{
        trunk.scale.setScalar(Math.max(.001,ease(b/.92)));
        trunk.rotation.y=t*.28;emblem.rotation.z=b*.59;
        pollen.step(t*.62,4.98,6.1,t,'rise');
        fade(g,clamp((1-q)*3.6));
      };
    });
  }else if(id==='gate'){
    tl.add(0,2.75,g=>{
      const o=layer(g,at);
      o.quaternion.copy(orientedQuat(v3(-dir.x,0,-dir.z).normalize()));
      const gate=flowOrb(o,s.light,s.dark,2);gate.scale.set(1.36,1.81,.16);
      const outer=sigil(o,s.light,2.16,0,2.14,.95);outer.rotation.x=0;
      const inner=sigil(o,s.dark,1.72,2,1.82,.82);inner.rotation.x=0;
      const dots=shardCloud(o,79,829,s.light,s.dark,.91);dots.position.y=-1.73;
      return(q,b,t)=>{
        gate.material.uniforms.t.value=t;
        o.scale.setScalar(Math.max(.001,ease(b/.43))*(1+ease((b-.61)/.61)*.6));
        outer.rotation.z=t*.9;inner.rotation.z=-t*1.56;
        dots.step(t,1.94,4.2,t*.55,'rise');fade(o,clamp((1-q)*2.27));
      };
    });
  }else if(id==='time'){
    tl.add(.02,5.91,g=>{
      const face=magicClock(g,s);
      g.position.copy(player).addScaledVector(dir,10.17);
      g.quaternion.copy(tl.camera.quaternion);
      const dust=shardCloud(g,96,563,s.light,s.dark,1.12);
      return(q,b,t,cam)=>{
        const appear=ease(b/.32);
        const shrink=ease((b-.91)/.82);
        face.spin(b);face.scale.setScalar(appear*(1-.77*shrink));
        g.position.copy(unproject({x:.5-.29*shrink,y:.5-.27*shrink},11.2,cam));
        g.quaternion.copy(cam.quaternion);
        dust.step(Math.min(b*.46,.38),6,4.35);
        fade(g,clamp((1-q)*5.11)*(.95-.59*shrink));
      };
    });
  }else if(id==='shield'||id==='guardian'){
    const duration=id==='shield'?8:5.3;
    tl.add(hit-.12,duration,g=>{
      makeShield(g,s);
      const ring=sigil(g,s.light,1.84,1,2,.74);ring.position.y=-1.13;
      return(q,b,t,cam)=>{
        g.position.copy(cam.position);g.position.y-=.41;
        g.rotation.y=t*.18;
        g.scale.setScalar(.38+.9*ease(b/.48));
        fade(g,clamp((1-q)*7)*(.53+.47*clamp(1-b)));
      };
    });
  }
}
export function raise(tl){
  const {s,hit,at}=tl.e;
  const duration=s.id==='lift'?4.68:1.81;
  tl.add(hit-.12,duration,g=>{
    g.position.copy(at);g.position.y=tl.e.ground;
    const rings=[];
    for(let i=0;i<3;i++){
      rings.push(sigil(g,i%2?s.dark:s.light,1.4+.48*i,i%2,1.82,.81));
    }
    const light=shardCloud(g,55,491,s.light,s.dark,.88);
    return(q,b,t)=>{
      const r=clamp((1-q)*5);
      for(let i=0;i<3;i++){
        rings[i].position.y=.14+ease(b/.83)*(i===0?.09:i*1.53)+.06*sin(t*2.1+i);
        rings[i].rotation.z=(i%2?1:-1)*t*1.02;
      }
      light.step(t*.54,1.8,5.43,t,'rise');fade(g,r);
    };
  });
}
