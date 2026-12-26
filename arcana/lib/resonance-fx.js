import * as T from 'three';
import {v3,tint,rng,clamp,PI,TAU,ease,mix,cos,sin,random} from './utils.js';
import {layer,disk,shardCloud,flame,electric,sigil,fade,ribbon,aura,spark,needle,ico,rod,form,flowOrb,luminous} from './vfx-kit.js';

function fragments(g,info,stone=false){
  const rand=rng(stone?201:555);
  const shape=stone?ico:needle;
  const m=new T.MeshStandardMaterial({flatShading:true,roughness:.23,metalness:.24,emissive:new T.Color(info.dark),emissiveIntensity:.38});
  const shards=new T.InstancedMesh(shape,m,54);
  shards.frustumCulled=false;g.add(shards);
  const tmp=new T.Object3D();
  const data=[];
  for(let j=0;j<shards.count;j++){
    const r=.53+rand()*1.43,q=rand()*TAU,h=.13+rand()*.16;
    data.push({x:r*cos(q),z:r*sin(q),k:3.4+rand()*4.2,h,y:rand()*.8,spin:rand()*6});
    shards.setColorAt(j,tint(rand()<.53?info.dark:info.light,.76+rand()*.56));
  }
  return b=>{
    for(let j=0;j<data.length;j++){
      const {x,z,k,h,y,spin}=data[j],d=1+2.8*ease(b/1.4);
      tmp.position.set(x*d,Math.max(-1.13,y+b*k-8.91*b*b),z*d);
      tmp.rotation.set(spin+b*6.5,y+b*spin,k*b);
      const s=h*(1-ease((b-.69)/.82));
      tmp.scale.set(s*.52,s*(stone?.96:2.14),s*.54);tmp.updateMatrix();shards.setMatrixAt(j,tmp.matrix);
    }
    shards.instanceMatrix.needsUpdate=true;
  };
}
function iceBurst(tl,stone){
  const {targets,info}=tl.e;
  for(const p of targets.slice(0,6)){
    tl.add(0,1.58,g=>{
      g.position.copy(p);
      const pieces=fragments(g,info,stone),bits=shardCloud(g,62,580,info.light,info.dark,.85);
      const r=sigil(g,info.light,2.14,stone?3:2,1.47,.83);r.rotation.x=0;
      return (q,b,t,camera)=>{
        pieces(b);bits.step(q*1.6,4.61,2.8);
        r.quaternion.copy(camera.quaternion);r.rotateZ(b*2.48);
        r.scale.setScalar(.37+ease(b/.51)*3.56);
        r.material.opacity=1-ease(q*2.86);
      };
    });
  }
}
function chains(tl,fire){
  const {targets,info,at,ground}=tl.e;
  const pairs=[];
  for(const [i,p] of targets.slice(0,6).entries()){
    if(i===0&&targets.length===1||fire){
      for(let k=0;k<7;k++){
        const a=k*TAU/7;
        pairs.push([p.clone().add(v3(0,.5,0)),v3(p.x+5.97*cos(a),ground+.2,p.z+5.97*sin(a))]);
      }
    }else{
      const after=targets[(i+1)%targets.length];
      if(after.distanceTo(p)>.3)pairs.push([p,after]);
    }
  }
  for(let j=0;j<pairs.length;j++){
    const [a,b]=pairs[j];const seed=j*138+41;
    tl.add(.14+(j%7)*.05,1.18,g=>{
      const volt=electric(g,a,b,info.light,info.dark,seed,.056,1.88,2);
      const core=layer(g,b);
      const light=spark(core,info.light,2.49,1.73,.91);
      const ash=shardCloud(core,19,seed,info.light,info.dark,1.23);
      const boltRing=disk(core,info.dark,1,.03,1.96);
      return (q,m,t)=>{
        const k=clamp((1-q)*3);
        volt.strike(a,b,t,.042*k*(1+.34*cos(t*18)));
        fade(volt,(1-q)*.84);
        light.material.opacity=k;light.material.rotation=t*3.7;
        boltRing.scale.setScalar(ease(q)*2.7);boltRing.material.opacity=(1-q)**2;
        ash.step(q,2.38,3.4);
      };
    });
  }
  tl.add(.02,1.16,g=>{
    g.position.copy(at);
    const g1=flowOrb(g,info.light,info.dark,fire?1:0);
    const r=disk(g,info.light,1,.025,2.4);
    return(q,b,t)=>{
      g1.material.uniforms.t.value=t;
      g1.scale.setScalar(.94*sin(PI*q));r.scale.setScalar(ease(q)*6.4);r.material.opacity=(1-q)**2;
    };
  });
}
function firestorm(tl){
  const {focus,ground,info}=tl.e;
  tl.add(.08,4.36,g=>{
    g.position.copy(focus);g.position.y=ground;
    const stream=shardCloud(g,192,317,info.light,info.dark,1.44);
    const fire=[];
    for(let i=0;i<17;i++){
      const f=flame(g,info.light,info.dark,i%5===1);
      fire.push(f);
    }
    const halo=aura(g,info.dark,11.55,1.59,.68);halo.position.y=2.2;
    return(q,b,t,camera)=>{
      const rise=ease(b/.37)*clamp((1-q)*4.3);
      for(let i=0;i<fire.length;i++){
        const f=fire[i],u=(b*(.29+.2*random(i+2))+i*.18)%1;
        const a=i*2.4-3.72*b+u*PI*2.4;
        const r=1.08+3.17*u*u;
        f.position.set(cos(a)*r,.82+6.47*u,sin(a)*r);
        f.quaternion.copy(camera.quaternion);f.rotateZ(-.59*cos(a));
        const k=rise*(.18+.86*Math.pow(sin(PI*u),.53));
        f.scale.set(1.48*k,2.63*k,1);
        f.material.uniforms.t.value=t*1.41+i;f.material.uniforms.fade.value=k;
      }
      stream.step(t,4.73,7.5,-3.5*t,'spiral');stream.material.opacity=rise;halo.material.opacity=rise*.59;
    };
  });
}
function collapse(tl){
  const {focus,ground,info}=tl.e;
  tl.add(0,2.64,g=>{
    g.position.copy(focus);g.position.y=ground+3.36;
    const shells=[];
    for(let i=0;i<7;i++){
      const track=layer(g);
      track.rotation.set((i*.34-.86),i*.41,(i-.2)*.618);
      const r=sigil(track,i%2?info.dark:info.light,1,i%3,i%2?3:1.72,.93);r.rotation.x=0;
      const disk1=disk(track,info.dark,1,.013,2.2);disk1.rotation.x=0;
      shells.push(track);
    }
    const embers=shardCloud(g,185,27,info.light,info.dark,1.79);
    return(q,b,t)=>{
      const out=ease((b-.28)/.71);
      for(let j=0;j<shells.length;j++){
        const k=shells[j];k.scale.setScalar((5.38-4.48*ease(b/.29)+out*(5.4+j*.97)));
        k.rotation.y=t*1.2+j;k.rotation.z=b*(j%2?-1:1)*(2.14+q*2);
        fade(k,clamp((1-q)*1.82)*(j%2?.77:.52));
      }
      embers.step(q,13,9);
    };
  });
}
function blades(tl){
  const {info,group}=tl.e;
  for(const {at,ctrl,near} of group){
    tl.add(0,1.37,g=>{
      const glow=aura(g,info.dark,2.57,2.1,.78);
      const silk=ribbon(g,()=>v3(),info.light,2.06,.8,52);
      const slices=[];
      for(let i=0;i<3;i++)slices.push(disk(g,i%2?info.dark:info.light,1,.022,1.78));
      return(q,b,t,cam)=>{
        const u=clamp(b/.87),release=1-ease((b-.86)/.46);
        const p=k=>at.clone().multiplyScalar((1-k)**2).addScaledVector(ctrl,2*k*(1-k)).addScaledVector(near,k*k);
        const point=p(u);glow.position.copy(point);glow.material.opacity=.78*release;
        silk.rebuild((r,j)=>{
          const v=clamp(u-.56*(1-r));
          const a=p(v);a.y+=sin(r*PI)*j*.19;return a;
        });
        silk.material.opacity=release;
        for(let i=0;i<3;i++){
          const ring=slices[i];ring.position.copy(point);ring.rotation.set(b*9+i*1.21,t*3.1,i*.64);
          ring.scale.setScalar((.86-i*.19)*release);
        }
      };
    });
  }
}
export function reactionFx(tl){
  switch(tl.e.id){
    case 'crystal':return iceBurst(tl,true);
    case 'shatter':return iceBurst(tl,false);
    case 'recall':return blades(tl);
    case 'firestorm':return firestorm(tl);
    case 'thunderfire':return chains(tl,true);
    case 'conduit':return chains(tl,false);
    case 'implosion':return collapse(tl);
  }
}
