import * as T from 'three';
import {Champion} from '../lib/champion.js';
import {formIds} from '../lib/body-index.js';
import {byId} from '../lib/grimoire.js';
import {sequence} from './sequence.js';
const V=(...a)=>new T.Vector3(...a),up=V(0,1,0),TAU=2*Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const gold=0xffd491,ice=0x76ebf3;
function bone(mesh,a,b){
 const line=b.clone().sub(a);
 mesh.position.copy(a);mesh.scale.y=line.length();
 mesh.quaternion.setFromUnitVectors(up,line.normalize());
}
function reach(leg,to){
 const start=leg.shoulder.position,d=to.clone().sub(start);
 const length=clamp(d.length(),.098,.885);d.normalize();to.copy(start).addScaledVector(d,length);
 const mid=(length*length+.451**2-.434**2)/(2*length);
 const hint=V(leg.sign*.95,-.68,.415);
 hint.addScaledVector(d,-hint.dot(d)).normalize();
 const elbow=start.clone().addScaledVector(d,mid).addScaledVector(hint,Math.sqrt(Math.max(0,.451**2-mid**2)));
 leg.elbow.position.copy(elbow);leg.hand.position.copy(to);
 bone(leg.arm,start,elbow);bone(leg.gauntlet,elbow,to);
}
function dial(scene){
 const deck=new T.Group();scene.add(deck);
 const disk=(radius,y,shade,opacity)=>{
   const m=new T.Mesh(new T.CircleGeometry(radius,144),new T.MeshBasicMaterial({color:shade,transparent:true,opacity,depthWrite:false}));
   m.rotation.x=-Math.PI/2;m.position.y=y;deck.add(m);
 };
 disk(2.12,-.04,0x051119,.82);disk(1.72,-.035,0x112936,.79);disk(1.31,-.03,0x0b1b28,.82);
 const ring=(r,w,c,o,start=0,len=TAU)=>{
   const m=new T.Mesh(new T.RingGeometry(r-w,r,144,1,start,len),new T.MeshBasicMaterial({color:c,transparent:true,opacity:o,side:T.DoubleSide,depthWrite:false}));
   m.position.y=-.022;m.rotation.x=-Math.PI/2;deck.add(m);return m;
 };
 for(const [r,w,c,o] of [[2.14,.008,ice,.29],[2.1,.012,ice,.13],[1.73,.016,gold,.36],[1.67,.003,ice,.4],[1.45,.008,ice,.43],[1.3,.009,gold,.52],[.97,.004,ice,.18],[.82,.009,ice,.18]])ring(r,w,c,o);
 const outer=[],detail=[];
 function seg(a,b,c,d,minor=false){(minor?detail:outer).push(a,-.014,b,c,-.014,d)}
 for(let i=0;i<144;i++){
   const a=i*TAU/144,x=Math.cos(a),y=Math.sin(a);
   const r=i%12===0?1.78:i%3===0?1.94:2.01;
   seg(r*x,r*y,2.065*x,2.065*y,i%3!==0);
   if(i%18===0){
     const points=[[1.16,0],[1.42,.056],[1.63,0],[1.42,-.056]];
     for(let j=0;j<4;j++){
       const [p,q]=points[j],[u,v]=points[(j+1)%4];
       seg(x*p-y*q,y*p+x*q,x*u-y*v,y*u+x*v);
     }
   }
 }
 for(const [points,color,opacity] of [[outer,gold,.72],[detail,ice,.36]]){
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
   deck.add(new T.LineSegments(geo,new T.LineBasicMaterial({color,transparent:true,opacity})));
 }
 const cursor=ring(1.617,.026,ice,.94,0,TAU);
 return {cursor,deck};
}
function tracer(scene,color){
 const point=new T.Group();scene.add(point);
 const halo=new T.Mesh(new T.RingGeometry(.098,.109,40),new T.MeshBasicMaterial({color,transparent:true,opacity:.88,side:T.DoubleSide,depthTest:false,depthWrite:false}));
 const pin=new T.Mesh(new T.CircleGeometry(.024,20),new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthTest:false,depthWrite:false}));
 point.add(halo,pin);halo.renderOrder=903;pin.renderOrder=904;
 const geom=new T.BufferGeometry(),track=new T.BufferAttribute(new Float32Array(42*3),3).setUsage(T.DynamicDrawUsage);
 const alpha=new Float32Array(42*3),tint=new T.Color(color);
 for(let i=0;i<42;i++)tint.clone().multiplyScalar(.03+.96*(i/41)**1.7).toArray(alpha,i*3);
 geom.setAttribute('position',track);geom.setAttribute('color',new T.BufferAttribute(alpha,3));
 const trace=new T.Line(geom,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.88,depthWrite:false,depthTest:false,blending:T.AdditiveBlending}));
 scene.add(trace);trace.frustumCulled=false;trace.renderOrder=902;
 return {point,trace,track,halo};
}
export function createStage(canvas){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.025,50);
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
 renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.13;
 scene.add(new T.HemisphereLight(0xfff4e0,0x4d6481,2.0));
 const sun=(p,c,i)=>{const light=new T.DirectionalLight(c,i);light.position.copy(p);scene.add(light)};
 sun(V(-3,4,-3),0xffefcc,2.59);sun(V(4,1,-2),0x8dcfff,1.84);sun(V(1,4,3),0x70e6ff,3.57);
 const hero=new Champion(scene);hero.root.visible=true;
 const {cursor,deck}=dial(scene);
 const trails=[tracer(scene,ice),tracer(scene,gold)];
 const home=V(0,1.288,0),aim=V(),tmp=V();
 let cached='',paths=[],span=6.1;
 function resize(){
   const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
   renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.7));
   renderer.setSize(w,h,false);camera.aspect=w/h;
   span=Math.max(5.84,5.11/camera.aspect);
   camera.updateProjectionMatrix();
 }
 function pose(id,t,view){
   const f=sequence(id,t),s=byId[id],power=formIds.includes(id);
   const age=t>=f.go?(t-f.go)*(.23/(f.hit-f.go)):-1;
   const inv=1-f.back;
   hero.pose(t,s,age,f.lift*.65,view,true);
   hero.charge.visible=false;hero.katana.visible=false;hero.sword.visible=false;
   hero.ember.visible=power&&age>=0&&f.back<.07;
   const side=id==='kame'||id==='galick'||id==='shura';
   // Turn the torso toward the hands. Keep the feet planted and the face
   // toward the camera. Re-solve the true two-bone chains after the turn.
   const twist=side?(.30*(1-f.drive)-(id==='shura'?.41:.035)*f.drive)*f.lift:0;
   hero.body.rotation.y=twist;hero.waist.rotation.y=twist*.55;hero.head.rotation.y=-.86*twist;
   hero.body.rotation.x=.025*f.lift+(power?-.07:.074)*f.drive*inv;
   hero.body.updateMatrix();
   const mid=V(0,.55,.006).applyMatrix4(hero.body.matrix);
   for(let i=0;i<2;i++){
     const limb=hero.limbs[i],sign=limb.sign;
     limb.shoulder.position.set(.352*sign,.55,.006).applyMatrix4(hero.body.matrix);
     const [x,y,z]=f.hands[i];
     const target=V(x,-y,z).multiplyScalar(.704).add(mid);
     reach(limb,target);
     limb.hand.rotation.set(-.25-.92*f.lift,sign*.21,sign*(.17+.58*f.lift));
   }
   return f;
 }
 function sample(id){
   const at=sequence(id,0),q=new T.Quaternion();paths=[];
   for(let i=0;i<=Math.ceil(at.end*60);i++){
     pose(id,i/60,q);
     paths.push(hero.limbs.map(l=>l.hand.position.clone()));
   }
   cached=id;
 }
 function frame(id,t,{yaw=0,elev=.10,tracking=true}={}){
   if(cached!==id)sample(id);
   aim.copy(home);
   camera.position.set(Math.sin(yaw)*span*Math.cos(elev),Math.sin(elev)*span,-Math.cos(yaw)*span*Math.cos(elev)).add(aim);
   camera.lookAt(aim);camera.updateMatrixWorld();
   const f=pose(id,t,camera.quaternion);
   deck.rotation.y=-yaw*.09;
   cursor.visible=f.stage===1||f.stage===2;
   cursor.geometry.setDrawRange(0,Math.floor(f.progress*144)*6);
   cursor.material.color.set(f.progress>=.99?gold:ice);
   for(let k=0;k<2;k++){
      const {point,trace,track,halo}=trails[k];
      const hand=hero.limbs[k].hand.position;
      point.position.copy(hand);point.quaternion.copy(camera.quaternion);
      point.visible=tracking;trace.visible=tracking;
      halo.scale.setScalar(1+.055*Math.sin(t*7));
      if(!tracking)continue;
      for(let i=0;i<42;i++){
        const p=Math.max(0,t*60-(41-i)*.82),a=Math.floor(p);
        tmp.copy(paths[a][k]).lerp(paths[Math.min(paths.length-1,a+1)][k],p-a);
        track.setXYZ(i,tmp.x,tmp.y,tmp.z);
      }
      track.needsUpdate=true;
   }
   renderer.render(scene,camera);return f;
 }
 // Return the same normalized upper-body landmarks a level front camera
 // would see. Used solely by the regression test for the illustrated moves.
 function projection(id,t,mirror=false){
   pose(id,t,new T.Quaternion());
   const p=Array.from({length:25},()=>({x:.5,y:.5,visibility:1}));
   const set=(i,pos)=>p[i]={x:.5+(mirror?-1:1)*pos.x/3.95,y:.5-(pos.y-1.44)/2.9625,visibility:1};
   set(0,hero.head.position.clone().applyMatrix4(hero.body.matrix));
   hero.limbs.forEach((l,k)=>{set(11+k,l.shoulder.position);set(13+k,l.elbow.position);set(15+k,l.hand.position)});
   return {time:Math.round(t*1000),aspect:4/3,pose:p,mode:'body'};
 }
 resize();return {resize,frame,projection,hero,camera,renderer};
}
