import * as T from 'three';
import {modelMaterial,setModelDetail} from './loader.js';
import * as C from 'cannon-es';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {clamp,flatDist,mix,range,v3,vec,PI,TAU,cos,sin,rng} from './utils.js';
const cv=(v)=>new C.Vec3(v.x,v.y,v.z);
const solid=(x,y,z)=>new C.Box(new C.Vec3(x,y,z));
const tempV=v3();
const timber=new T.MeshStandardMaterial({color:0xbc7545,roughness:.85});
const plank=new T.MeshStandardMaterial({color:0xe4a865,roughness:.73});
const metal=new T.MeshStandardMaterial({color:0x536886,metalness:.38,roughness:.54});
const stone=new T.MeshStandardMaterial({color:0x857266,roughness:.92});
const shapes=[new T.DodecahedronGeometry(.77),new T.BoxGeometry(1,1,1),new T.IcosahedronGeometry(.76)];
const standardBox=new T.BoxGeometry(1,1,1);
const chestWood=[];
function crate(){
  if(!chestWood.length){
    const root=new T.Group();
    const part=(mat,x,y,z,w,h,d,r=0)=>{
      const o=new T.Mesh(standardBox,mat);o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.z=r;o.castShadow=true;o.receiveShadow=true;root.add(o);
    };
    part(timber,0,0,0,.91,.91,.91);
    for(let i=-1;i<=1;i+=2){
      for(let j=-1;j<=1;j+=2){
        part(plank,.438*i,.438*j,0,.11,.11,.985);
        part(plank,0,.438*i,.438*j,.88,.11,.105);
        part(metal,.438*i,0,.438*j,.106,.868,.11);
      }
      part(plank,0,0,.46*i,1.13,.105,.05,PI/4);
      part(plank,0,0,.462*i,1.13,.105,.05,-PI/4);
    }
    const parts=root.children.map(o=>{
      o.updateMatrix();
      const shape=standardBox.clone().applyMatrix4(o.matrix);
      const count=shape.attributes.position.count;
      const paint=new Float32Array(count*3);
      for(let j=0;j<count;j++)o.material.color.toArray(paint,j*3);
      shape.setAttribute('color',new T.BufferAttribute(paint,3));return shape;
    });
    const batch=new T.Mesh(mergeGeometries(parts,false),new T.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:.036}));
    batch.castShadow=batch.receiveShadow=true;
    for(const p of parts)p.dispose();
    chestWood.push(batch);
  }
  return chestWood[0].clone();
}
// Cannon handles rigid body rotation, ground contacts, sleeping and collision
// impulses. The player and the moving training rigs use their own motor.
export class Dynamics{
  constructor(scene,world,onKnock,{lite=false}={}){
    this.lite=lite;
    this.mobile=world.mobile;
    this.scene=scene;this.environment=world;this.onKnock=onKnock;
    this.running=new C.World({gravity:new C.Vec3(0,-18.5,0),allowSleep:true});
    this.running.solver.iterations=7;
    this.running.broadphase=new C.SAPBroadphase(this.running);
    this.running.defaultContactMaterial.friction=.58;
    this.running.defaultContactMaterial.restitution=.27;
    this.live=[];this.fields=[];this.time=0;this.lastNoise=0;
    const n=world.rift?136:90,mat=[];this.limit=n-1;this.bottom=world.rift?-18:-8;
    for(let x=-n;x<=n;x++){
      const row=[];
      for(let z=n;z>=-n;z--)row.push(world.ground(x,z));
      mat.push(row);
    }
    this.ground=new C.Body({mass:0,shape:new C.Heightfield(mat,{elementSize:1})});
    this.ground.position.set(-n,0,n);this.ground.quaternion.setFromEuler(-PI/2,0,0);
    this.running.addBody(this.ground);
    this.wall=new C.Body({mass:0,shape:solid(4.1,3.2,2.93),position:new C.Vec3(0,3.14,-10)});
    this.wall.quaternion.setFromEuler(0,.15,0);this.running.addBody(this.wall);
    // A few low rigid bodies at the training field's edges let the impact
    // direction and the radius of each spell be judged at a glance.
    this.reset();
  }
  setLite(lite){
    this.lite=lite;
    if(this.crateBatch)this.crateBatch.visible=lite;
    for(const {mesh,kind} of this.live)if(kind==='crate')this.batchCrate(mesh);
    for(const {mesh,kind} of this.live)if(kind==='crate'||kind==='stone')setModelDetail(mesh,lite);
  }
  spawn(mesh,kind,at,half,mass,{duration=10,rot,sound=false,shape,owner}={}){
    if(this.live.length>=92){
      const discard=this.live.findIndex(l=>l.kind==='stone');
      this.remove(discard<0?0:discard);
    }
    const body=new C.Body({mass,shape:shape||solid(...half),position:cv(at),
      linearDamping:.15,angularDamping:.28,allowSleep:true,sleepSpeedLimit:.24,sleepTimeLimit:.48});
    if(rot)body.quaternion.copy(rot);
    body.collisionFilterGroup=kind==='stone'?2:1;
    if(kind==='stone')body.collisionFilterMask=1;
    this.running.addBody(body);
    mesh.position.copy(at);if(rot)mesh.quaternion.copy(rot);
    this.scene.add(mesh);
    const item={mesh,kind,body,age:0,life:duration,scale:mesh.scale.clone(),owner,stasis:0,hold:null};
    if(sound)body.addEventListener('collide',e=>{
      if(this.time-this.lastNoise<.074||item.age<.14)return;
      const speed=Math.abs(e.contact.getImpactVelocityAlongNormal());
      if(speed>2.8){this.lastNoise=this.time;this.onKnock?.(kind,speed,mesh.position)}
    });
    this.live.push(item);return item;
  }
  batchCrate(o){
    if(!this.lite){o.layers.enable(0);return}
    if(!this.crateBatch){
      const batch=this.crateBatch=new T.InstancedMesh(o.geometry,modelMaterial(o.material,true),92);
      batch.name='木箱';batch.frustumCulled=false;
      this.scene.add(batch);
    }
    o.layers.disable(0);
  }
  crate(x,z,lift=0,size=.8){
    const o=crate();o.material=modelMaterial(o.material,this.lite);o.scale.setScalar(size);
    const a=new T.Quaternion().setFromAxisAngle(v3(0,1,0),.04+sin(x*z)*.11);
    const at=v3(x,this.environment.ground(x,z)+size*.5+lift+.015,z),half=Array(3).fill(.49*size);
    const item=this.spawn(o,'crate',at,half,4.5,{duration:Infinity,rot:a,sound:true});
    if(this.lite){
      this.batchCrate(o);
      // Placed stacks are at rest. Contacts, spells and fields wake them.
      item.body.sleep();
    }
    return item;
  }
  remove(i){
    const obj=this.live.splice(i,1)[0];
    if(obj){obj.mesh.removeFromParent();this.running.removeBody(obj.body)}
  }
  clearOwner(owner){
    for(let i=this.live.length-1;i>=0;i--)if(this.live[i].owner===owner)this.remove(i);
  }
  reset(){
    for(let i=this.live.length-1;i>=0;i--)this.remove(i);
    this.fields.length=0;
    this.wall.collisionFilterMask=this.environment.rift?0:-1;
    if(this.environment.crateAnchors){
      for(const [x,z,m,h] of this.environment.crateAnchors)this.crate(x,z,h,m);
      return;
    }
    for(const [x,z,m,h] of [[-5.3,.75,.82,0],[-6.19,.79,.85,0],[-5.83,.78,.78,.86],[5.9,-3,.86,0],[5.08,-2.77,.8,0],[5.5,-2.8,.72,.87],[2.62,-3.79,.62,0],[-2.54,-3.85,.65,0]])this.crate(x,z,h,m);
  }
  piecesFrom(node,owner,velocity,onlyDirect=false,kind='part'){
    node.updateWorldMatrix(true,true);
    const tree=new T.Group(),sprite=new T.Group();
    const worldPos=node.getWorldPosition(v3()),worldRot=node.getWorldQuaternion(new T.Quaternion());
    const worldScale=node.getWorldScale(v3());
    const copy=node.clone(true);
    if(this.mobile)copy.traverse(o=>o.layers.enable(0));
    copy.position.set(0,0,0);copy.quaternion.identity();copy.scale.copy(worldScale);copy.visible=true;
    if(onlyDirect){
      for(const child of copy.children.slice())if(!child.isMesh)copy.remove(child);
    }
    if(!copy.children.length&&!copy.isMesh)return;
    sprite.add(copy);sprite.updateMatrixWorld(true);
    const box=new T.Box3().setFromObject(sprite);
    if(box.isEmpty())return;
    const center=box.getCenter(v3()),size=box.getSize(v3()).multiplyScalar(.47);
    sprite.position.copy(center).negate();tree.add(sprite);
    const pos=center.applyQuaternion(worldRot).add(worldPos);
    const half=size.toArray().map(q=>clamp(q,.07,1.35));
    const item=this.spawn(tree,kind,pos,half,kind==='sword'?.75:2.6,{rot:worldRot,duration:kind==='sword'?18:8,sound:true,owner});
    item.body.velocity.copy(velocity);
    item.body.angularVelocity.set(range(2,9),range(-9,9),range(-8,8));
    if(kind==='sword')item.body.angularVelocity.z=15;
    return item;
  }
  scatter(at,count,strength,direction,scale=1){
    const ground=this.environment.ground(at.x,at.z);
    for(let i=0;i<count;i++){
      const size=range(.065,.27)*(1+strength*.28)*scale;
      const o=new T.Mesh(shapes[i%3],modelMaterial(i%7===1?timber:stone,this.lite));o.scale.set(size,size*range(.47,1.2),size*.93);o.castShadow=size>.15;
      const a=TAU*i/count+range(-.38,.38),r=range(.25,.85)*(1+strength);
      const pos=v3(at.x+cos(a)*r,ground+range(.12,.58),at.z+sin(a)*r);
      const {body}=this.spawn(o,'stone',pos,[size*.46,size*.37,size*.44],.45,{duration:range(2.2,4.9)});
      const v=range(2.1,5.3)*(1+strength*.34);
      body.velocity.set(v*cos(a)+direction.x*strength,range(2.1,6.9)*(1+.22*strength),v*sin(a)+direction.z*strength);
      body.angularVelocity.set(range(-11,11),range(-10,10),range(-10,10));
    }
  }
  effect(s,at,dir,player,mult=1){
    const id=s.id, radius=s.radius*mult;
    const duration={gravity:5.2,blue:3.7,rift:2.2,cyclone:4.4,lift:4.4,fetch:1.75}[id];
    if(duration)this.fields.push({id,at:at.clone(),age:0,duration,radius,player});
    for(const item of this.live){
      const p=item.body.position;
      const dist=flatDist(p,at);
      if(dist>radius||!radius||duration)continue;
      if(id==='frost'||id==='stone'){
        if(!item.hold)item.hold=vec(p);
        item.stasis=3.5;continue;
      }
      if(!s.force)continue;
      const a=Math.atan2(p.z-at.z,p.x-at.x);
      const push=(.43+.64*(1-dist/radius))*s.force*mult*(item.kind==='stone'?.6:1);
      const near=id==='repel'||s.radius>7?.86:.45;
      const impulse=v3(mix(dir.x,cos(a),near),(.23+Math.random()*.32)+(id==='lotus'?.75:0),mix(dir.z,sin(a),near)).normalize();
      impulse.multiplyScalar(push*item.body.mass);
      item.body.wakeUp();
      item.body.applyImpulse(cv(impulse),new C.Vec3(range(-.23,.23),range(-.25,.26),range(-.2,.2)));
    }
  }
  update(dt){
    if(!dt)return;
    this.time+=dt;
    for(const f of this.fields)f.age+=dt;
    if(this.fields.length)this.fields=this.fields.filter(f=>f.age<=f.duration);
    let simulate=this.fields.length>0;
    for(const item of this.live){
      const b=item.body,p=b.position;
      if(b.sleepState!==C.Body.SLEEPING||item.recalled||item.stasis>0)simulate=true;
      if(item.recalled){
        const f=item.recalled;
        const u=clamp((f.age+=dt)/.87),k=1-u;
        const point=vec(f.u).multiplyScalar(k*k).addScaledVector(f.ctrl,2*u*k).addScaledVector(f.near,u*u);
        b.wakeUp();
        b.velocity.set((point.x-p.x)/dt,(point.y-p.y)/dt,(point.z-p.z)/dt);
        b.angularVelocity.set(2,10,17);
        if(u>=1){item.recalled=null;b.velocity.set(0,1.14,0);b.angularVelocity.set(.26,.83,1.58)}
        continue;
      }
      if(item.stasis>0){
        item.stasis-=dt;b.sleep();b.position.copy(item.hold);
        if(item.stasis<=0){item.hold=null;b.wakeUp()}
        continue;
      }
      for(const f of this.fields){
        const d=flatDist(f.at,p);
        if(d>f.radius&&f.id!=='fetch'&&item.bound!==f)continue;
        if(f.id==='fetch'&&item.bound!==f&&(d>f.radius||item.kind==='stone'))continue;
        if(!item.bound||item.bound!==f)item.bound=f;
        let target=f.at,angular=0;
        const ground=this.environment.ground(p.x,p.z);
        if(f.id==='fetch')target=f.player;
        const dx=target.x-p.x,dz=target.z-p.z;
        const ax=clamp(dx*3.7,-16,16),az=clamp(dz*3.7,-16,16);
        if(f.id==='lift'){
          const h=(ground+3.3+sin(this.time*3+item.age)*.26);
          b.wakeUp();b.velocity.y=(h-p.y)*4+.31;b.angularVelocity.y=.9;continue;
        }
        if(f.id==='rift'||f.id==='cyclone')angular=f.id==='rift'?4:2.35;
        const y=f.id==='blue'?Math.max(ground+1.28,f.at.y):f.id==='fetch'?ground+.45:ground+(f.id==='gravity'?2.15:1.5+Math.min(4.3,f.age*2.2));
        b.wakeUp();
        const k=Math.min(1,dt*8);
        b.velocity.x=mix(b.velocity.x,ax-.96*angular*dz,k);
        b.velocity.z=mix(b.velocity.z,az+.96*angular*dx,k);
        b.velocity.y=mix(b.velocity.y,clamp((y-p.y)*4,-8,12)+.79,k);
        if(f.id==='rift'&&f.duration-f.age<.22)b.velocity.y=11;
        b.angularVelocity.y=angular+2;
      }
    }
    const batch=this.lite&&this.crateBatch;
    if(batch)batch.count=0;
    // Sleeping fragments still age, shrink and expire below.
    if(simulate)this.running.step(1/60,Math.min(.067,dt),this.mobile?2:5);
    for(let i=this.live.length-1;i>=0;i--){
      const a=this.live[i],p=a.body.position;a.age+=dt;
      if(a.age>a.life||p.y<this.bottom||Math.abs(p.x)>this.limit||Math.abs(p.z)>this.limit){this.remove(i);continue}
      a.mesh.position.copy(p);a.mesh.quaternion.copy(a.body.quaternion);
      if(batch&&a.kind==='crate'){
        a.mesh.updateMatrix();batch.setMatrixAt(batch.count++,a.mesh.matrix);
      }
      const remain=a.life-a.age;
      if(remain<.62)a.mesh.scale.copy(a.scale).multiplyScalar(clamp(remain/.62));
      if(a.bound&&a.bound.age>=a.bound.duration)a.bound=null;
    }
    if(batch)batch.instanceMatrix.needsUpdate=true;
  }
}
