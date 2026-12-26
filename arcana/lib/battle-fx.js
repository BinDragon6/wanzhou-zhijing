import * as T from 'three';
import {barrages} from './barrage.js';
import {PI,TAU,cos,sin,rng,random,clamp,mix,pulse,ease,smooth,v3,vec,tint,unproject} from './utils.js';
import {form,rod,tube,ribbon,aura,spark,sigil,disk,layer,fade,ico,sphere,needle,flame,flowOrb,vortex,flashBeam,shardCloud,electric,orientedQuat,luminous} from './vfx-kit.js';
import {makeDragon,makeStag,makePhoenix,makeSpirit} from './conjure.js';
const X=v3(1,0,0),Y=v3(0,1,0);
export function commonImpact(tl){
  const {s,at,ground,boost=0,player}=tl.e,id=s.id;
  if(['light','gate','heal','time','shield','wall'].includes(id))return;
  const epic=id==='nova'||id==='meteor',subtle=['stone','stun','lift','fetch','gravity','eclipse'].includes(id);
  const radius=clamp(s.radius*.7,1.45,7.3)*(1+.17*boost);
  const strength=epic?2:subtle?.48:1;
  const center=at.clone();center.y=Math.max(ground+.59,at.y);
  const base=at.clone();base.y=ground+.11;
  tl.add(s.hit-.025,.88+(epic?.61:0),g=>{
    g.position.copy(center);
    const glow=aura(g,s.dark,7*strength,2.14,.9);
    const halo=aura(g,s.light,4*strength,2.38,.91);
    const white=spark(g,'#fffff0',4*strength,4.1,.83);
    const streak=aura(g,s.light,2,2.76,.96);
    const ring=disk(g,s.light,1,.036,1.84);
    const dots=shardCloud(g,epic?132:76,36+s.index,s.light,s.dark,strength*1.38);
    return (q,b,t,camera)=>{
      const f=1-ease(b/(epic?.71:.41)),a=.06+ease(b/.11);
      white.material.opacity=.94*f;white.material.rotation=PI*.23+q*.31;
      glow.material.opacity=.86*f;glow.scale.setScalar(a*6.75*strength);
      halo.material.opacity=.91*f;halo.scale.setScalar(a*4.6*strength);
      streak.scale.set(a*12*strength,.32*strength,1);streak.material.opacity=f;
      ring.quaternion.copy(camera.quaternion);
      ring.scale.setScalar((.25+ease(b/.46)*2.35)*strength);
      ring.material.opacity=f*.9;
      dots.step(q,radius*1.09,radius*.76);
    };
  });
  tl.add(s.hit,.92,g=>{
    g.position.copy(base);
    const r=disk(g,s.light,1,.029,2.4);
    const r2=disk(g,s.dark,1,.046,2);
    const runes=sigil(g,s.light,1,0,1.68,.71);
    return (q,b)=>{
      r.scale.setScalar(radius*(.38+ease(q)*.78));r.material.opacity=(1-q)*.84;
      r2.scale.setScalar(radius*(.14+ease(q)));r2.material.opacity=(1-q)**2;r2.position.y=.06;
      runes.scale.setScalar(radius*(.41+ease(q)*.45));runes.material.opacity=pulse(q,0,.76)*.56;runes.rotation.z=b*1.6;
    };
  });
}
export function goldSlash(tl){
  const {s,at,hit,dir,player,plane}=tl.e;
  const centre=at.clone();
  centre.y=plane?.height??2.24;
  if(tl.e.keep||dir.z<-.7&&Math.abs(centre.x)<6.8&&Math.abs(centre.z+8)<8){centre.x=0;centre.z=-6.37}
  const side=v3(-dir.z,0,dir.x).normalize();
  const sl=plane?.slope||.01;
  side.y=sl;side.normalize();
  const origin=centre.clone(),k=plane?.dir||1;
  tl.add(0,1.08,g=>{
    const glyph=layer(g,origin);
    const outer=sigil(glyph,s.light,6.36,0,2.1,.92),n=sigil(glyph,s.dark,4.87,1,1.98,.95);
    const f=disk(glyph,s.light,6.85,.006,2.8);
    for(const o of [outer,n,f])o.rotation.x=0;
    const flash=flashBeam(g,centre,centre,s.light,s.dark,.055);
    const filament=[];
    for(let j=0;j<13;j++){
      const start=centre.clone().addScaledVector(side.clone(),-15);
      const end=centre.clone().addScaledVector(side,15);
      const h=(random(78+j)-.5);
      start.y+=h*.3;end.y+=h*1.22;
      const p=rod(g,start,end,.012+random(j+7)*.009,j%3===0?'#fff8c3':s.light,2.2,.91);
      filament.push(p);
    }
    const debris=shardCloud(g,182,782,s.light,s.dark,1.48);debris.position.copy(centre);
    return(q,b,t,camera)=>{
      const show=ease(b/.31),alpha=clamp((1.025-b)*1.74);
      glyph.quaternion.copy(camera.quaternion);glyph.rotateZ(Math.atan(sl));
      glyph.scale.set(.42+.64*show+.27*q,(.38+.59*show)*(1-.88*ease((b-.29)/.55)),1);
      outer.rotation.z=t*1.23*k;n.rotation.z=-t*.86*k;
      fade(glyph,alpha);
      const start=centre.clone().addScaledVector(side,-k*13.5);
      const end=centre.clone().addScaledVector(side,k*(-11+show*28.5));
      flash.update(start,end,.073*(1+.44*sin(q*PI))*alpha,alpha);
      for(let j=0;j<filament.length;j++){
        filament[j].material.opacity=.65*alpha*show;filament[j].position.y=centre.y+(random(78+j)-.5)*(.84+q*5.1);
      }
      debris.step(q,11,4.6);
    };
  });
}
export function projectiles(tl){
  const {s,at,hit,dir,origin,other,player}=tl.e,id=s.id;
  const shift=v3(-dir.z,0,dir.x).normalize();
  const count=barrages[id]?.count||1;
  const falling=id==='stars',multiple=count>1;
  if(id==='echo'){
    for(let i=0;i<2;i++){
      tl.add(.01,1.92,g=>{
        g.position.copy(player).addScaledVector(dir,5.15).addScaledVector(shift,i===0?-2.51:2.51);
        g.position.y=tl.env.ground(g.position.x,g.position.z);
        const spirit=makeSpirit(g,s);spirit.rotation.y=Math.atan2(dir.x,dir.z);
        const bits=shardCloud(g,46,88+i,s.light,s.dark,.82);
        const ring=sigil(g,s.light,1.19,2,1.56,.87);ring.position.y=.12;
        return (q,b,t)=>{
          const a=ease(b/.25)*clamp((1-q)*2.66);
          spirit.scale.setScalar(1.18*a);
          spirit.position.y=.21+.11*sin(t*3.8);bits.step(t*.63,1.3,2.86,t,'rise');ring.rotation.z=t;
          fade(g,a);
        };
      });
    }
  }
  for(let j=0;j<count;j++){
    const end=multiple&&other.length?other[j%other.length].clone():at.clone();
    if(falling&&j>1){end.x+=1.55*sin(j*2.4);end.z+=1.55*cos(j*2.4)}
    const start=tl.start.clone();
    const time=hit;
    const delay=multiple?j*barrages[id].step:0;
    if(falling)start.copy(end).add(v3(-8+random(512+j)*5,17+random(517+j)*5,-.85+random(j+86)*6));
    if(id==='echo'){
      start.copy(player).addScaledVector(dir,5.15).addScaledVector(shift,j%2?-2.51:2.51);
      start.y=tl.env.ground(start.x,start.z)+1.28;
    }
    const arc=multiple&&!falling?3.92*(j/(count-1)-.5):id==='fireball'?.38:0;
    const upwards=falling?.18:multiple?1.2+random(j+644)*.71:.76;
    const pos=u=>{
      const a=sin(clamp(u)*PI);
      const p=start.clone().lerp(end,u);
      p.addScaledVector(shift,a*arc);p.y+=a*upwards;
      return p;
    };
    tl.add(delay,time+.56,g=>{
      const core=layer(g);
      const rad=multiple?.14:id==='shuriken'?.42:id==='fireball'?.65:.55;
      let orb;
      if(!multiple){
        orb=vortex(core,s.light,s.dark,id==='fireball'?1:0,11);
      }else{
        form(core,sphere,s.light,3.75,.98);aura(core,s.dark,8,2.4,.88);spark(core,s.light,7.2,2.18,.77);
      }
      let blades;
      if(id==='shuriken'){
        blades=layer(core);
        for(let k=0;k<4;k++){
          const petal=ribbon(blades,(u,d)=>{
            const a=u*.86,r=.63+u*3.72;
            return v3(cos(a)*r,sin(a)*r+d*.63*sin(PI*u),0);
          },s.light,2.2,.91,24);
          petal.rotation.z=k*PI*.5;
        }
      }
      const trails=[];
      const trailCount=multiple?2:6;
      for(let i=0;i<trailCount;i++){
        const path=(u,d)=>v3();
        trails.push(ribbon(g,path,i%2===0?s.light:s.dark,i%2===0?2.28:1.37,i%3===0?.92:.58,22));
      }
      return(q,b,t,camera)=>{
        const u=clamp(b/time),after=clamp((b-time)/.35),alpha=1-ease(after);
        core.position.copy(pos(u));core.scale.setScalar(rad*(.39+.75*ease(u))*Math.max(.02,alpha));
        if(orb)orb.animate(t*2.2);
        if(blades){
          blades.quaternion.copy(camera.quaternion);blades.rotateX(.64);blades.rotateZ(t*12.8);
        }
        for(let i=0;i<trails.length;i++){
          const k=i*TAU/trails.length;
          trails[i].material.opacity=alpha*(i%2?.64:.91);
          trails[i].rebuild((r,d)=>{
            const frac=clamp(u-(1-r)*(multiple?.55:.74)*(1-after));
            const a=k+r*7.48+t*8;
            const p=pos(frac),radial=rad*(.14+.52*r)*sin(PI*frac)*1.2;
            const side=(multiple?.061:.14)*(i%2===0?1:.6)*d*sin(PI*r);
            p.addScaledVector(shift,cos(a)*radial+side);
            p.y+=sin(a)*radial+side*.7;
            return p;
          });
        }
      };
    });
    if(multiple)tl.add(delay+time,.47,g=>{
      g.position.copy(end);
      const fire=aura(g,s.light,2.7,2.4,.94),star=spark(g,'#fffde9',2.1,2.4,.9);
      const fx=shardCloud(g,16,361+j,s.light,s.dark,.92);
      return(q,b,t)=>{fire.material.opacity=star.material.opacity=1-ease(q);star.material.rotation=t;fx.step(q,2.2,1.67)};
    });
  }
}
export function beamMagic(tl){
  const {s,at,hit,other,player,dir}=tl.e;
  const id=s.id,a=tl.start.clone(),b=at.clone();
  const lightning=['chidori','verdant','storm'].includes(id),shower=['ember','tide'].includes(id);
  const collection=[];
  const side=v3(-dir.z,0,dir.x).normalize();
  if(id==='storm'){
    const {count,step}=barrages.storm;
    for(let j=0;j<count;j++){
      const end=(other[j%Math.max(1,other.length)]||at).clone();
      if(j>=other.length&&j){end.x+=Math.sin(j*2.4)*4;end.z+=Math.cos(j*2.4)*4}
      collection.push([v3(end.x+sin(j)*3,end.y+18,end.z-2),end,j*step]);
      if(j>0)collection.push([end,other[(j-1)%Math.max(1,other.length)]?.clone()||at.clone(),j*step+.1]);
    }
  }else collection.push([a,b,0]);
  for(const [index,[u,v,delay]] of collection.entries()){
    const span=lightning?.82:shower?1.11:.49;
    tl.add(delay,hit+span,g=>{
      const core=flashBeam(g,u,v,s.light,s.dark);
      const l=lightning?electric(g,u,v,s.light,s.dark,index*606+2,.043,1.66,5):null;
      const halo=aura(g,s.dark,3.2,2.45,.81);
      const tip=spark(g,s.light,1.48,3,.96);
      const threads=[];
      for(let i=0;i<(shower?12:3);i++){
        const o=ribbon(g,()=>v3(),i%3?s.dark:s.light,i%2?1.8:2.18,.71,29);
        threads.push(o);
      }
      return(q,b,t)=>{
        const f=clamp(b/hit);
        const p=v3().lerpVectors(u,v,f);
        const scale=clamp((hit+span-b)/(span*.73));
        const opacity=scale*(lightning?.69+.27*Math.sin(t*57+index):.94);
        const origin=index===0&&id!=='storm'?u.clone().lerp(v,clamp((b-hit)/span)*.98):u;
        core.update(origin,p,(shower?.064:lightning?.037:.049)*scale,opacity);
        if(l){
          l.strike(u,p,t,.046*scale);fade(l,opacity);
        }
        halo.position.copy(p);tip.position.copy(p);tip.material.rotation=t*2;
        halo.material.opacity=.7*scale;tip.material.opacity=scale;
        for(let i=0;i<threads.length;i++){
          const k=TAU*i/threads.length;
          const h=shower?.073:.036;
          threads[i].rebuild((m,d)=>{
            const w=Math.sin(m*PI),angle=k+m*(shower?17:10.2)-t*(shower?14:9.2);
            const width=w*(shower?(m*.61+.22):id==='verdant'?.27:.116);
            const pt=v3().lerpVectors(origin,p,m);
            pt.addScaledVector(side,cos(angle)*width+d*w*h);
            pt.y+=sin(angle)*width+d*w*h+.14*w;
            return pt;
          });
          threads[i].material.opacity=scale*(i%2?.57:.85);
        }
      };
    });
  }
}
export function beast(tl){
  const {s,hit,player,at,dir,ground}=tl.e;
  const id=s.id;
  const side=v3(-dir.z,0,dir.x).normalize();
  if(id==='dragon'||id==='kirin'){
    const k=id==='kirin';
    const origin=k?at.clone().addScaledVector(side,-7).add(v3(0,13,0)):player.clone().addScaledVector(side,-3.62).addScaledVector(dir,5.18);
    const path=u=>{
      const p=origin.clone().lerp(at,u),q=sin(PI*u);
      p.y+=q*(k?1.36:3.27)+sin(u*PI*3.6)*q*1.12;
      p.addScaledVector(side,sin(2.23*PI*u)*q*3.47+q*1.97);
      return p;
    };
    tl.add(0,hit+.68,g=>{
      const update=makeDragon(g,s,k),glints=shardCloud(g,97,936,s.light,s.dark,1.2);
      return(q,b,t)=>{
        const age=clamp(b/hit),pt=path(age);
        update(path,age,smooth((b-hit)/.43));
        glints.position.copy(pt);glints.position.y-=.6;glints.step(t,2,2.2,t,'rise');
        fade(g,clamp((hit+.4-b)/.4));
      };
    });
    if(k){
      for(let i=0;i<6;i++){
        const p=at.clone().add(v3(-1.64,15.4,-.77)),end=at.clone().add(v3(3.66*cos(i*1.6),-.45,3.66*sin(i*1.6)));
        tl.add(hit-.21+.05*i,.87,g=>{
          const bolt=electric(g,p,end,s.light,s.dark,i*71,.091,3.8,3);
          return (q,b,t)=>{bolt.strike(p,end,t,.081*(1-q));fade(g,clamp((1-q)*2))};
        });
      }
    }
  }else{
    const phoenix=id==='phoenix';
    tl.add(0,hit+1.06,g=>{
      const parent=layer(g);
      const creature=phoenix?makePhoenix(parent,s):makeStag(parent,s);
      const start=player.clone().addScaledVector(side,phoenix?-2.65:-3.22).addScaledVector(dir,phoenix?8.53:5.31);
      const particles=shardCloud(parent,88,421,s.light,s.dark,.91);
      return(q,b,t)=>{
        const u=clamp(b/(hit+.63)),pos=start.clone().lerp(at,u*1.28);
        if(phoenix){
          const travel=clamp(b/(hit+.17)),rise=smooth((b-hit-.15)/.79);
          const range=Math.min(18,Math.max(8,player.distanceTo(at)));
          const centre=player.clone().addScaledVector(dir,range);
          pos.copy(start).lerp(centre,.83*travel*travel);
          pos.addScaledVector(side,.71*sin(PI*travel)+3.84*rise);
          pos.y=Math.max(tl.env.ground(pos.x,pos.z)+1.78,player.y+.16+1.08*sin(PI*travel)+4.36*rise);
        }else pos.y=tl.env.ground(pos.x,pos.z)+.06;
        parent.position.copy(pos);
        const scale=ease(b/.29)*(1-ease((b-hit-.41)/.54));
        parent.scale.setScalar(Math.max(.0001,scale)*(phoenix?1.14:1.02));
        const travel=v3().subVectors(at,start);
        parent.rotation.y=phoenix?Math.atan2(dir.x,dir.z)-.39*cos(u*4.13):Math.atan2(travel.x,travel.z)-.24;
        if(phoenix){
          parent.rotation.x=-.48+.16*sin(u*5.3);
          parent.rotation.z=.27*cos(u*4.76);
        }
        creature.animate(t);
        particles.step(t,2.65,2.18,t*.67,'rise');
      };
    });
  }
}
