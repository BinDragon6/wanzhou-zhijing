// The physical eye remains the origin for movement and combat. This camera
// inspects the avatar, or aims over a shoulder without moving that origin.
import * as T from 'three';
import {v3,damp,clamp,sin,cos,PI,smooth,mix} from './utils.js';

const court=new T.Box3(v3(-4.89,-2,-13.67),v3(4.89,10,-6.77));
export class ChaseCamera{
  constructor(g){
    this.g=g;this.distance=1;this.yaw=0;this.tilt=0;this.tour=0;
    this.orbiting=false;this.returning=false;this.clear=true;
    this.center=v3();this.desired=v3();this.look=v3();this.dir=v3();
    this.ray=new T.Ray();this.p=v3();this.contact=v3();this.prev=v3(1e4,1e4,1e4);
    this.facing=new T.Quaternion();this.probe=v3();this.alt=v3();this.lean=1;
    this.setRealm();
  }
  setRealm(){
    const g=this.g;
    this.reset();this.fringe=new Map();
    for(const v of g.world.canopies){
      const r=v.r+.52;
      for(let x=Math.floor((v.x-r)/5);x<=Math.floor((v.x+r)/5);x++)
        for(let z=Math.floor((v.z-r)/5);z<=Math.floor((v.z+r)/5);z++){
          const k=x+z*1000;
          if(!this.fringe.has(k))this.fringe.set(k,[]);
          this.fringe.get(k).push(v);
        }
    }
  }
  get inspecting(){return this.orbiting||this.tour>0||this.returning}
  get enabled(){return this.g.settings.perspective==='third'}
  reset(){
    this.cancel();this.distance=1;this.clear=true;this.lean=1;this.prev.set(1e4,1e4,1e4);
  }
  cancel(){this.tour=this.yaw=this.tilt=0;this.orbiting=this.returning=false}
  begin(){
    if(!this.enabled)return;
    this.orbiting=true;this.tour=0;this.returning=false;
  }
  orbit(x,y){
    if(!this.orbiting)return;
    this.yaw-=x;this.tilt=clamp(this.tilt-y,-.74,.73);
  }
  end(){
    if(!this.orbiting)return;
    this.orbiting=false;this.returning=true;
    this.yaw=Math.atan2(sin(this.yaw),cos(this.yaw));
  }
  inspect(){
    if(this.inspecting){this.cancel();return}
    if(!this.enabled)return;
    this.tour=.0001;this.yaw=0;this.tilt=0;
  }
  limit(from,to){
    const {nav,world,arena}=this.g;
    const axis=this.dir.copy(to).sub(from),range=axis.length();
    if(range<.02)return 1;
    axis.divideScalar(range);
    let safe=range;
    // Sphere sweep against nearby trunks, roofs, walls and terrain. The
    // navigation grid already marks structures that fall away in an impact.
    const ray=this.ray.set(from,axis);
    if(!world.rift&&!arena.broken&&!arena.ruins.sliced&&ray.intersectBox(court,this.contact)&&!court.containsPoint(from)){
      safe=Math.min(safe,Math.max(0,this.contact.distanceTo(from)-.18));
    }
    let previous=NaN;
    for(let d=.06;d<=safe+.219;d+=.22){
      const q=this.p.copy(from).addScaledVector(axis,Math.min(safe,d));
      if(q.y<world.ground(q.x,q.z,nav.position.y)+.26||world.solidAt?.(q.x,q.y-.33,q.z,.23,.55)){safe=Math.max(0,d-.27);break}
      const cell=Math.floor(q.x/5)+Math.floor(q.z/5)*1000;
      if(previous===cell)continue;
      previous=cell;
      const overhangs=this.fringe.get(cell);
      if(overhangs)for(const c of overhangs){
        const x=c.x-from.x,y=c.y-from.y,z=c.z-from.z;
        const along=x*axis.x+y*axis.y+z*axis.z;
        if(along<0||along>safe+c.r+.3)continue;
        const delta=(c.r+.25)**2-(x*x+y*y+z*z-along*along);
        if(delta>0)safe=Math.min(safe,Math.max(0,along-Math.sqrt(delta)));
      }
      const bin=nav.bins.get(cell);
      if(!bin)continue;
      const a=axis.x*axis.x+axis.z*axis.z;
      for(const c of bin){
        if(c.disabled)continue;
        const x=from.x-c.x,z=from.z-c.z,r=c.r+.23,b=x*axis.x+z*axis.z;
        const delta=b*b-a*(x*x+z*z-r*r);
        if(delta<0||a<1e-6)continue;
        const root=Math.sqrt(delta);
        let t0=(-b-root)/a,t1=(-b+root)/a;
        if(Math.abs(axis.y)>.00001){
          const a0=(c.y-.2-from.y)/axis.y,a1=(c.y+c.height+.18-from.y)/axis.y;
          t0=Math.max(t0,Math.min(a0,a1));t1=Math.min(t1,Math.max(a0,a1));
        }else if(from.y<c.y-.2||from.y>c.y+c.height+.18)continue;
        // Leave a cylinder we are already inside (e.g. just beneath an
        // overhanging beam) instead of latching the camera to that surface.
        if(t0>0&&t1>=t0)safe=Math.min(safe,Math.max(.001,t0-.06));
      }
    }
    return clamp(safe/range);
  }
  update(camera,dt){
    const {g}=this,{nav,camera:eye}=g;
    if(!this.enabled)return false;
    const dx=nav.position.distanceToSquared(this.prev);
    this.prev.copy(nav.position);
    if(this.tour){
      if(nav.keys.size||!nav.grounded&&!nav.flying||nav.moving||g.press){this.cancel()}
      else{
        this.tour+=dt;
        const k=clamp(this.tour/6);
        this.yaw=2*PI*(k-.32*sin(2*PI*k)/(2*PI));
        this.tilt=.135*sin(PI*k);
        if(k>=1)this.cancel();
      }
    }
    if(this.returning){
      this.yaw=damp(this.yaw,0,13,dt);this.tilt=damp(this.tilt,0,13,dt);
      if(Math.abs(this.yaw)+Math.abs(this.tilt)<.003)this.cancel();
    }
    const inspect=this.inspecting;
    const narrow=clamp((1.3-eye.aspect)/.81);
    const dist=Number(g.settings.chaseDistance)||4.85;
    const reach=clamp(dist,3.6,6.5)+narrow*.89+.54+(nav.cruise||0)*.75;
    const az=nav.heading+this.yaw;
    const shoulder=(g.settings.shoulder==='left'?-1:1)*mix(1.54,.78,narrow);
    const pitch=clamp(nav.pitch+this.tilt,-1.26,1.22);
    const tilt=pitch;
    const k=inspect?Math.min(1,Math.abs(sin(this.yaw*.5))*4+Math.abs(this.tilt)*3):0;
    const front=this.facing.setFromEuler(camera.rotation.set(tilt,az,0,'YXZ'));
    this.center.set(nav.position.x,nav.smoothY+nav.eye,nav.position.z);
    const offset=shoulder*(1-k);
    const height=mix(.52+.08*narrow,-.24,k);
    const follow=reach*(1-k*.186);
    const cam=this.desired.set(offset,height,follow).applyQuaternion(front).add(this.center);
    const floor=g.world.ground(cam.x,cam.z,g.nav.position.y)+.45;
    cam.y=Math.max(floor,cam.y);
    this.look.set(0,mix(-1.76,-1.01,k),-(1-k)*14.9).applyQuaternion(front).add(this.center);
    // Sweep through the head and sternum. A roof corner or leaning shard
    // can cover the torso even when the eye-to-camera segment is clear.
    const clearance=to=>{
      const head=this.limit(this.center,to);
      if(head<.28)return head;
      this.probe.copy(this.center);this.probe.y-=.81;
      return Math.min(head,this.limit(this.probe,to));
    };
    let ratio=clearance(cam),lean=1;
    if(!inspect&&ratio<.78){
      // Prefer a nearly centered rear view to a camera embedded in foliage.
      for(const side of [.31,-.56,-1]){
        this.alt.set(offset*side,height+.22*(1-side),follow).applyQuaternion(front).add(this.center);
        this.alt.y=Math.max(this.alt.y,g.world.ground(this.alt.x,this.alt.z,g.nav.position.y)+.45);
        const free=clearance(this.alt);
        if(free>ratio+.157){ratio=free;lean=side}
        if(ratio>.958)break;
      }
    }
    if(!inspect&&(lean!==1||Math.abs(this.lean-1)>.001)){
      this.lean=dx>6?lean:damp(this.lean,lean,lean===1?4:15,dt);
      cam.set(offset*this.lean,height+.22*(1-this.lean),follow).applyQuaternion(front).add(this.center);
      cam.y=Math.max(cam.y,g.world.ground(cam.x,cam.z,g.nav.position.y)+.45);
      ratio=clearance(cam);
    }else this.lean=1;
    this.distance=dx>6||ratio<this.distance?ratio:damp(this.distance,ratio,5.8,dt);
    const length=this.center.distanceTo(cam)*this.distance;
    // At point blank range the player's back would fill the frame. Fall
    // through to the physical eye, then return when there is room again.
    this.clear=length>(this.clear?1.47:1.88);
    if(!this.clear)return false;
    camera.position.copy(this.center).lerp(cam,this.distance);
    camera.aspect=eye.aspect;
    camera.fov=eye.fov+3.75+1.35*smooth((4.54-reach)/.95)+2.45*narrow;
    camera.updateProjectionMatrix();camera.lookAt(this.look);
    const shake=g.settings.calm?0:g.fx.post.shake;
    if(shake){camera.rotateZ(.005*shake*cos(g.t*47.4));camera.position.y+=.031*shake*sin(g.t*84)}
    camera.updateMatrixWorld(true);
    return true;
  }
}
