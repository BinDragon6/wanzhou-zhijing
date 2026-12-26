import * as T from 'three';
import {Shape} from './world-math.js';
import {v3,clamp,ease,smooth,PI,TAU,sin,cos,mix,tint,rng,flatDist} from './utils.js';
import {layer,form,luminous,sigil,spark,aura,ico,needle,ribbon,disk,rod,fade,shardCloud,orientedQuat} from './vfx-kit.js';
import {domainIndex,skin} from './domain-light.js';

const shared=g=>{g.userData.shared=true;return g};
const globe=shared(new T.SphereGeometry(1,88,58));
const up=v3(0,1,0);
const safe=a=>Math.max(.0001,a);
const silhouettes=new Map();
const skyRed='#ff1c28',lavaGold='#ffbc2c',white='#fff3c2',lightBlue='#9aeaff';
function crown(q,x,y,z,r,h){
  const bronze='#641223',coal='#140715',edge=tint('#ff5419',1.6);
  q.column(x,y+h*.5,z,r*.45,r,h,coal,8);
  for(let i=0;i<5;i++){
    const height=y+h*(.09+.16*i);
    q.column(x,height,z,r*(1.6-i*.17),r*(1.16-i*.14),r*.67,bronze,8);
    q.column(x,height+r*.42,z,r*(1.62-i*.17),r*(1.56-i*.17),r*.11,edge,8);
  }
  q.column(x,y+h+r*.8,z,.015,.87*r,r*3.8,'#160913',8);
}
function palace(){
  if(silhouettes.has(2))return silhouettes.get(2);
  const q=new Shape(),red='#921427',black='#120817',lips='#540c22',gold=tint('#f46023',1.23);
  const glow=tint('#ff4816',2.55);
  const base='#210a18';
  for(let i=0;i<6;i++){
    const w=11.5-i*.49;
    q.box(0,-.16+.2*i,0,w,.3,6.3-.27*i,base);
    q.box(0,-.028+.2*i,0,w+.02,.032,6.32-.27*i,i===5?gold:lips);
  }
  for(let i=0;i<8;i++){
    q.box(0,.09+i*.137,4.51-i*.32,3.31,.24,.46,'#2a0916');
    q.box(0,.204+i*.137,4.73-i*.32,3.22,.027,.05,red);
  }
  function pavilion(y,w,d,h,n){
    q.box(0,y+h*.52,-.29,w*1.46,h,d*1.38,black);
    for(const side of [-1,1]){
      for(let i=-n;i<=n;i++){
        const x=i*w/n;
        q.column(x,y+h*.5,side*d,.082,.124,h,red,9);
        for(const y0 of [.14,h-.31,h-.15]){
          q.column(x,y+y0,side*d,.162,.16,.095,y0===.14?lips:gold,8);
        }
        if(i<n&&side===1){
          const u=x+w/(n*2),span=w/n;
          q.box(u,y+h*.47,d-.18,span*.74,h*.81,.14,lips);
          q.box(u,y+h*.52,d-.08,span*.45,h*.68,.085,i===-1||i===0?glow:red);
          for(let j=-1;j<=1;j++)q.box(u+span*j*.156,y+h*.5,d-.014,.033,h*.83,.045,black);
          for(let j=1;j<=3;j++)q.box(u,y+h*(.19+j*.16),d-.012,span*.64,.036,.043,black);
        }
        q.beam([x,y+h*.73,side*d],[x+Math.sign(x||1)*.59,y+h,side*d],.065,.13,lips);
      }
      q.box(0,y+h-.13,side*d,w*2.34,.22,.29,black);
      q.box(0,y+h-.24,side*d,w*2.35,.031,.32,gold);
    }
    const roof=y+h,half=w*1.42,span=d*1.69;
    const tile=(i,j,side)=>{
      const u=2*i/38-1,v=j/7;
      return [half*u*(1-.37*v),roof+1.47*v*v+.17*v+.89*Math.abs(u)**3.75*(1-.61*v),side*span*(1-v)];
    };
    for(const side of [-1,1]){
      for(let i=0;i<38;i++)for(let j=0;j<7;j++){
        const a=tile(i,j,side),b=tile(i+1,j,side),c=tile(i+1,j+1,side),d=tile(i,j+1,side);
        q.quad(a,b,c,d,i%2?'#210b1e':'#170b18');
        if(i%2===0)q.beam(a,d,.045,.055,j%2===0?'#641027':'#3a0b22');
        if(j===0){
          q.beam(a,b,.153,.15,black);q.beam([a[0],a[1]-.071,a[2]],[b[0],b[1]-.071,b[2]],.037,.048,gold);
        }
      }
      for(const v of [-1,1]){
        const x=v*half,z=side*span;
        q.beam([x,roof+.84,z],[x*1.05,roof+1.39,z+.09*side],.085,.085,black);
        q.beam([x*1.05,roof+1.39,z+.09*side],[x*1.054,roof+1.63,z+.11*side],.037,.046,gold);
        q.column(x*.91,roof+.025,z,.015,.015,1.13,'#330a1b',6);
        q.rock(x*.91,roof-.48,z,.119,.235,.119,glow);
        q.column(x*.91,roof-.79,z,.021,.003,.47,gold,6);
      }
    }
    q.box(0,roof+1.71,0,half*1.42,.13,.18,black);
    q.box(0,roof+1.84,0,half*1.37,.022,.055,gold);
  }
  pavilion(1.05,4.07,1.94,2.36,5);
  pavilion(4.27,2.71,1.22,1.33,4);
  crown(q,0,7.32,0,.154,1.68);
  for(const side of [-1,1]){
    const x=4.41*side;
    crown(q,x,2,-.4,.29,6.16);
    for(let j=0;j<6;j++){
      const r=(3.3+.51*j)*side;
      q.beam([r,.61,2.8],[r+(j+2)*.18*side,1.47+j*.42,3.3],.148,.16,j%2===0?lips:black);
    }
    q.beam([side*1.92,.49,4.82],[side*1.92,1.56,2.38],.14,.16,red);
  }
  const geo=shared(q.geometry());silhouettes.set(2,geo);return geo;
}
function caldera(){
  if(silhouettes.has(3))return silhouettes.get(3);
  const q=new Shape(),rand=rng(34217);
  const dark=['#140d19','#27101c','#30141a','#4b1b18','#18101b'];
  for(let i=0;i<155;i++){
    const a=TAU*i/155+.051*rand(),r=18.9+rand()*4.3;
    const h=2.28+rand()*5.3+1.28*sin(7*a)+.42*sin(19*a);
    const x=r*cos(a),z=r*sin(a),w=.57+rand()*1.77;
    q.rock(x,h*.28-1.05,z,w,h*.69,w*1.34,dark[i%5],.19*rand(),rand()*3,.06+rand()*.32,0);
    q.rock(x*.92,.67,z*.92,w*.86,.83+1.04*rand(),w*.91,dark[(i+1)%5],.08,rand()*3,.4,0);
    if(i%3===1){
      const a0=[x*.94,h*.84-1.3,z*.94],a1=[x*.89,h*.48,z*.9],a2=[x*.883,.12,z*.89];
      q.beam(a0,a1,.05,.11,tint('#ff5a11',1.9));q.beam(a1,a2,.09,.14,tint('#ff7c0a',1.47));
    }
  }
  const geo=shared(q.geometry());silhouettes.set(3,geo);return geo;
}
function buildFloor(tl,yaw){
  const {at,ground}=tl.e,grid=48,width=47.2;
  const geo=new T.PlaneGeometry(width,width,grid,grid).rotateX(-Math.PI/2);
  const xyz=geo.attributes.position,c=cos(yaw),s=sin(yaw);
  const heights=tl.env.ground;
  for(let i=0;i<xyz.count;i++){
    const x=xyz.getX(i),z=xyz.getZ(i);
    const X=at.x+x*c+z*s,Z=at.z+z*c-x*s;
    const level=heights(X,Z);
    xyz.setY(i,Math.max(tl.env.waterLevel+.02,level)-ground+.068);
  }
  return geo;
}
function shroud(tl,mode){
  const {hit,at,player,s}=tl.e;
  const anchor=player.clone().addScaledVector(tl.e.dir,4.57);
  tl.add(0,hit+.47,g=>{
    const disc=layer(g,anchor);disc.quaternion.copy(orientationFrom(anchor,player));
    const gem=sigil(disc,s.light,1,mode,2.13,.8);gem.rotation.x=0;
    const rims=[0,1,2].map((j)=>{
      const arc=disk(disc,j===0?s.light:s.dark,1,.0037+.001*j,3.39);
      arc.rotation.set(0,0,0);return arc;
    });
    const orb=spark(disc,s.light,2.38,2.31),glow=aura(disc,s.dark,5.17,1.8,.55);
    const lines=[];
    for(let i=0;i<12;i++){
      const a=TAU*i/12;
      const w=i%2?.023:.047;
      const o=ribbon(disc,(u,d)=>{
        const angle=a+.76*u,r=1.72*u+.48;
        return v3(cos(angle)*r-w*d*sin(angle)*sin(PI*u),sin(angle)*r+w*d*cos(angle)*sin(PI*u),.37*(1-u));
      },i%3?s.dark:s.light,2.13,.85,28);lines.push(o);
    }
    return (q,b)=>{
      const u=clamp(b/hit),k=ease(u),w=b-hit,alpha=1-ease(w/.41);
      const r=.1+1.16*k+ease(w/.53)*5.88;
      gem.scale.setScalar(r);gem.rotation.z=b*1.34;gem.material.opacity=k*alpha*.91;
      for(const [i,o] of rims.entries()){
        o.scale.setScalar(safe(r*(1.09+.13*i)));o.material.opacity=alpha*k*.88;
        o.rotation.y=(1-k)*(.91+i*.17);o.rotation.z=.2*i+b*.59;
      }
      for(const [i,o] of lines.entries()){
        o.scale.setScalar(.42+r*.88);o.rotation.z=b*1.2;o.material.opacity=k*alpha*.83;
      }
      glow.material.opacity=k*alpha*.62;orb.material.opacity=k*alpha;orb.material.rotation=b*2.3;
    };
  });
}
function orientationFrom(at,from){return orientedQuat(from.clone().sub(at).normalize())}
function particles(root,mode,s){
  const rand=rng(9819+mode);
  const n=mode===1?684:mode===0?104:390;
  const geo=mode===1?needle:ico;
  const m=luminous('#ffffff',1,1);m.side=T.FrontSide;
  const stars=new T.InstancedMesh(geo,m,n),o=new T.Object3D();stars.frustumCulled=false;root.add(stars);
  const list=[];
  for(let i=0;i<n;i++){
    const radius=3+rand()*19,theta=TAU*rand(),height=rand(),speed=.57+rand()*.97;
    list.push({radius,theta,height,speed,size:.39+rand()*.9});
    stars.setColorAt(i,tint(i%5===0?'#fff7e5':i%2?s.light:s.dark,.77+2.73*rand()));
  }
  return (t,k)=>{
    for(const [i,p] of list.entries()){
      const phase=(p.height+t*(mode===1?.12:.157)*p.speed)%1;
      const a=p.theta+t*(mode===1?.051:.114),r=p.radius;
      const u=sin(PI*phase)**.5;
      let w=p.size*u*.026,h=w;
      if(mode===1){
        const j=i%6===0;
        const curve=(1-phase)*(1-phase),flight=.6+curve*1.1;
        const x=cos(a)*r*flight,y=sin(a)*r*flight*.69;
        o.position.set(x,5.51+y,-18.8+curve*34);
        o.rotation.set(.89+cos(a)*.27,0,a+.3);
        h=w*(j?5.9:1.36);w*=j?.87:.55;
      }else{
        o.position.set(cos(a)*r,(mode===2?1-phase:phase)*14,sin(a)*r);
        o.rotation.set(.42+t*p.speed,p.theta,.31);
        h*=mode===2?3.5:1.2;
      }
      o.scale.set(w,h,w);o.updateMatrix();stars.setMatrixAt(i,o.matrix);
    }
    stars.instanceMatrix.needsUpdate=true;m.opacity=k;
  };
}
function orbits(root){
  const g=layer(root,v3(0,5.48,-15.1));
  const paths=[];
  for(let i=0;i<12;i++){
    const angle=i*2.39,r=2.49+.51*(i%4)+i*.24;
    const o=ribbon(g,(u,d)=>{
      const a=angle+u*(1.3+.54*(i%4)),w=(.012+.017*(i%3))*sin(u*PI)**.8;
      const v=r+w*d+.96*u;
      return v3(cos(a)*v,sin(a)*v*.19,1.41*sin(a)+.06*d);
    },i%3?'#4a78ff':lightBlue,i%3?1.9:2.4,.72,64);
    o.rotation.set(i%3===0?-.16:.49,0,i%3===0?.11:.58*sin(i*.77));
    paths.push(o);
  }
  const fireflies=shardCloud(root,96,136,'#b1e7ff','#3342ff',1.02,1);
  return (t,k)=>{
    for(const [i,o] of paths.entries()){
      o.rotation.z=.108+(i%3===0?.024:.28)*sin(i*1.3+t*.52);
      o.material.opacity=k*(.27+.17*sin(t*2+i));
    }
    g.rotation.y=.08*sin(t*.7);
    fireflies.step(t*.24,17,8.7,t*.17,'spiral');fireflies.material.opacity=k*.65;
  };
}
function architecture(root,mode){
  if(mode<2)return ()=>{};
  const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:true,fog:false,forceSinglePass:true});
  const mesh=new T.Mesh(mode===2?palace():caldera(),mat);
  mesh.position.z=mode===2?-18.4:0;mesh.renderOrder=-200;root.add(mesh);
  const candles=[];
  if(mode===2){
    for(let i=-4;i<=4;i++){
      const o=aura(root,skyRed,1.89,1.57,.51);o.position.set(i*.77,2.13,-16.1);candles.push(o);
    }
    const light=aura(root,'#f72c18',8,1.84,.5);light.position.set(0,2.96,-16.12);candles.push(light);
  }else{
    for(let j=0;j<24;j++){
      const a=j*2.399,o=aura(root,j%3?skyRed:lavaGold,4.6,1.37,.5);
      o.position.set(cos(a)*16,1.1,sin(a)*16);candles.push(o);
    }
  }
  return (t,k)=>{
    mat.opacity=k;mesh.position.y=-(1-ease(t/.86))*5.6;
    for(const [i,o] of candles.entries())o.material.opacity=k*ease(t/.86)*(.39+.16*sin(t*4.7+i));
  };
}
function tide(tl,z,mode,slashMarks){
  const {s,hit}=tl.e;
  if(mode<2)return;
  // Preallocate a small pool, retarget it only on a new pulse. The arena
  // records world positions before the damage can remove a rig.
  tl.add(hit,z.duration,g=>{
    const set=[];
    for(let i=0;i<6;i++){
      const o=layer(g);
      const slashes=mode===2?slashMarks(o,43+i*61,3,'#ffddaa'):null;
      const sparks=shardCloud(o,mode===2?12:28,421+i,s.light,s.dark,.91);
      const flare=spark(o,s.light,1.15,2.43);
      const ring=mode===3?disk(o,lavaGold,1,.021,2.27):null;
      const plume=mode===3?form(o,needle,'#ff5a00',2,.65):null;
      set.push({o,slashes,sparks,flare,ring,plume});
    }
    let last=-1,since=0;
    return (q,t,clock,camera)=>{
      if(last!==z.count){
        since=t;last=z.count;
        for(const [i,c] of set.entries()){
          const p=z.targets[i];
          c.o.visible=!!p;
          if(!p)continue;
          c.o.position.copy(p);
          if(c.slashes)c.o.quaternion.copy(orientationFrom(p,camera.position));
        }
      }
      const dt=t-since,vent=z.count%3===0;
      for(const {o,slashes,sparks,flare,ring,plume} of set){
        if(!o.visible)continue;
        const f=1-smooth(dt/.61);
        if(slashes)slashes.tick(dt,.47,.74);
        flare.material.opacity=1-ease(dt/.34);
        sparks.step(clamp(dt/.66),1.71,vent?4.9:2.1);
        if(ring){
          ring.scale.setScalar(.18+1.95*ease(dt/.52));ring.position.y=-.97;ring.material.opacity=f;
          plume.scale.set(.39*f,(vent?4.5:1.5)*f,.39*f);plume.position.y=.71*(vent?1:.2);
          plume.material.opacity=f*.74;
        }
      }
    };
  });
}
export function domainFx(tl,slashMarks){
  const {s,hit,at,dir,ground}=tl.e,mode=domainIndex(s.id);
  const z=tl.e.zone||{s,life:s.domain,duration:s.domain,targets:[],count:0};
  const yaw=Math.atan2(-dir.x,-dir.z);
  shroud(tl,mode);
  tl.add(hit-.095,z.duration+.1,g=>{
    g.position.set(at.x,ground,at.z);g.rotation.y=yaw;
    const shell=skin(g,globe,mode,true);
    const terrain=skin(g,buildFloor(tl,yaw),mode,false);
    const stars=particles(g,mode,s),house=architecture(g,mode),hole=mode===1?orbits(g):null;
    const border=layer(g);border.position.y=.122;
    const outer=disk(border,s.light,20.04,.003,1.84);
    const inner=disk(border,s.dark,19.61,.009,1.75);
    const emblem=sigil(border,s.light,8.1,mode,1.66,.46);
    const wall=layer(g),pillars=[];
    if(mode===0)for(let i=0;i<18;i++){
      const a=TAU*(i+.5)/18,anchor=layer(wall,v3(cos(a)*19.53,0,sin(a)*19.53));
      const p=form(anchor,needle,i%2?s.dark:s.light,2.32);p.scale.set(.23,1.88,.23);
      const bead=spark(anchor,s.light,1.18,2.45,.81);
      pillars.push(anchor);
    }
    return (q,t,clock,camera)=>{
      const open=ease(t/.67),k=smooth(t/.43)*smooth((z.duration+.09-t)/.84);
      const distance=flatDist(camera.position,at);
      const inside=k*smooth((s.radius+1-distance)/3.82);
      shell.scale.setScalar(2.87+(mode===1?13.42:20.9)*open);
      if(mode===1){
        // Keep the lens behind nearby combatants yet in front of the distant
        // scenery. Follow part of the viewer's movement inside the sphere.
        const dx=camera.position.x-at.x,dz=camera.position.z-at.z;
        shell.position.set((dx*cos(yaw)-dz*sin(yaw))*.62,2.08+(camera.position.y-ground-2.08)*.35,
          (dx*sin(yaw)+dz*cos(yaw))*.62);
      }
      shell.tick(t,inside);terrain.tick(t,inside);
      const outward=1-smooth((distance-s.radius)/14);
      stars(t,inside);house(t,k*outward);hole?.(t,inside);
      border.scale.setScalar(safe(.03+.97*open));
      outer.material.opacity=k*.9;inner.material.opacity=k*.49;
      emblem.rotation.z=t*(mode===0?.09:-.04);
      emblem.material.opacity=inside*(mode===0?.58:mode===1?.12:.075);
      for(const [i,o] of pillars.entries()){
        o.position.y=2.4+.42*sin(t*2.1+i);o.rotation.y=t+i;o.scale.setScalar(safe(k));
      }
    };
  });
  tide(tl,z,mode,slashMarks);
}
