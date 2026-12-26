import * as T from 'three';
import {v3,PI,TAU,sin,cos,clamp,ease,smooth,mix,rng,tint,brush,tex,unproject} from './utils.js';
import {layer,form,plane,disk,ribbon,shardCloud,ico,sphere,spark,aura,flashBeam,vortex,fade,electric,orientedQuat,needle,flame,rod,placeLine} from './vfx-kit.js';
import {blast,impactFan,skyBomb,erasure} from './ki-fx.js';
import {formIds} from './body-index.js';

const cardinal=v3(0,1,0);
const flat=v3(0,0,1);
let clockTexture;
// A hand-painted astronomical dial, laid out once in polar coordinates.
function clockFace(){
 if(clockTexture)return clockTexture;
 clockTexture=tex(1024,(c,r)=>{
   c.lineCap='round';c.textAlign='center';c.textBaseline='middle';
   const ring=(r,w)=>{c.beginPath();c.arc(0,0,r,0,TAU);c.lineWidth=w;c.stroke()};
   const mark=(a,b,k=0)=>{c.beginPath();c.moveTo(-k,a);c.lineTo(k,b);c.stroke()};
   c.strokeStyle='#fff1c2';c.fillStyle='#fffbea';
   for(const [x,w] of [[492,4],[483,2],[461,7],[450,1.8],[365,2.6],[353,5.2],[313,1.6],[300,1.1],[137,2.2],[113,5],[63,3]])ring(x,w);
   const nums=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
   for(let i=0;i<120;i++){
     c.save();c.rotate(i*TAU/120);
     c.lineWidth=i%10===0?8:i%2===0?3.5:1.5;
     mark(-480,i%10===0?-450:i%2===0?-461:-472);
     if(i%10===0){
       c.font='bold 56px Georgia,serif';
       c.fillText(nums[i/10],0,-408);
       c.lineWidth=4;c.beginPath();c.moveTo(0,-353);c.lineTo(18,-316);c.lineTo(0,-268);c.lineTo(-18,-316);c.closePath();c.stroke();
       c.beginPath();c.arc(0,-317,5.5,0,TAU);c.fill();
       c.lineWidth=2;mark(-264,-149);
       c.beginPath();c.arc(0,-197,60,0,TAU);c.stroke();
     }
     if(i%2===0){c.lineWidth=2.7;mark(-348,i%5===0?-319:-336)}
     c.restore();
   }
   c.lineWidth=4;
   for(let i=0;i<8;i++){
     c.rotate(PI/4);c.beginPath();c.moveTo(0,-112);c.lineTo(24,-51);c.lineTo(0,-12);c.lineTo(-24,-51);c.closePath();c.stroke();
   }
 });
 clockTexture.userData.shared=true;return clockTexture;
}
function stopTime(tl){
 const {s,hit,player}=tl.e,cam=tl.camera;
 const center=unproject({x:.5,y:.443},9.8,cam),quat=cam.quaternion.clone();
 tl.add(0,3.33,g=>{
   g.position.copy(center);g.quaternion.copy(quat);
   const face=form(g,plane,'#ffcf61',1.82,.95);face.material.map=clockFace();face.material.depthTest=false;face.renderOrder=21;
   const backing=form(g,new T.CircleGeometry(1,90),'#071328',1,.45,true);backing.material.depthTest=false;backing.renderOrder=19;
   const halo=aura(g,'#ffd447',11.5,1.57,.47);halo.position.z=-.22;
   const dial=layer(g);
   const hand=(length,width,tone)=>{
     const base=layer(dial);
     const blade=form(base,needle,tone,2.19,.94);blade.position.y=length*.41;blade.scale.set(width,length*.66,width*.52);
     const rim=rod(base,v3(0,-.43,0),v3(0,length,0),width*.27,'#fff6bf',2.15);
     for(const o of [blade,rim]){o.material.depthTest=false;o.renderOrder=22}
     return base;
   };
   const short=hand(2.47,.128,'#ffed93'),long=hand(3.57,.076,'#fff7d7'),seconds=hand(4.2,.042,'#77fffb');
   const centerStar=spark(g,'#fff2bf',2.13,2.79);centerStar.renderOrder=23;
   const shards=[];
   const r=rng(413);
   for(let i=0;i<27;i++){
     const a=i*TAU/27,scale=.04+r()*.18;
     const o=form(g,needle,i%3?'#ffde85':'#6bffff',1.77,.77);
     o.scale.set(scale,scale*(1.42+r()*1.47),scale*.38);shards.push({a,o,d:4.55+r()*2.16,v:r()});
   }
   return(q,b,t)=>{
     const f=ease(b/.38),draw=1-smooth((b-1.35)/1.73),lead=smooth(b/hit);
     const size=.17+.834*f;
     face.scale.setScalar(4.61*size);backing.scale.setScalar(4.26*size);dial.scale.setScalar(size);
     face.rotation.z=-1.79*(1-lead);face.material.opacity=.84*draw*f;
     backing.material.opacity=.53*draw*f;halo.material.opacity=.34*draw;
     short.rotation.z=.96+1.2*(1-lead);long.rotation.z=-.78+4.5*(1-lead);
     seconds.rotation.z=TAU*(1-lead);fade(dial,draw*f);
     centerStar.material.opacity=draw;centerStar.material.rotation=lead*2.94;
     for(const {a,o,d,v} of shards){
       const radius=d*(.43+.57*f)+smooth(q)*v*3.73;
       o.position.set(radius*cos(a),radius*sin(a),v*1.5);
       o.rotation.set(v*11,t*.22,-a+lead*1.7);
       o.material.opacity=draw*f*.91;
     }
   };
 });
 tl.add(hit-.07,1.44,g=>{
   g.position.copy(player);
   const walls=Array.from({length:3},(_,i)=>form(g,sphere,i===1?'#ffdf81':'#5db7da',1.9,.18));
   const hoops=[disk(g,s.light,1,.031,3),disk(g,'#aefbff',1,.019,2)];
   const dust=shardCloud(g,156,11,'#ffdc5e','#beffff',1.3);
   return(q,b,t)=>{
     for(const [i,w] of walls.entries()){
       w.material.side=T.BackSide;
       const u=clamp((b-i*.078)/1.22);
       w.scale.setScalar(.05+u*46);w.material.opacity=.14*sin(u*PI)**2;
     }
     for(const [i,o] of hoops.entries()){
       const u=clamp((b-i*.12)/1.18);
       o.position.y=-1.47;o.scale.setScalar(.1+u*49);o.material.opacity=1-u;
     }
     dust.step(q,13,6.3);
   };
 });
}
function swordWave(tl){
 const {s,hit,at,player,path,ground,plane:cut}=tl.e;
 const exc=s.id==='excalibur',disc=s.id==='kiDisc',cam=tl.camera;
 const u=path.aim.clone(),right=u.clone().cross(cardinal).normalize(),up=right.clone().cross(u).normalize();
 const start=tl.e.directed?.socket.clone()||unproject(exc?{x:.51,y:.79}:disc?{x:.72,y:.4}:{x:.27,y:.76},2.8,cam);
 const near=v3(),far=v3();
 if(exc){
   tl.add(0,hit+1.13,g=>{
     const base=layer(g,player),focus=at.clone().sub(player);
     const glyph=layer(base),lights=[];
     for(const q of [-1,-.57,.57,1]){
       const o=flashBeam(g,player,at,'#ffd775','#ff790b',.062);
       lights.push({o,q});
     }
     const heart=flashBeam(g,start,at,'#fffbdc','#ff9e18',.21);
     const annuli=Array.from({length:5},(_,i)=>{
       const circle=disk(g,i%2?'#fcad25':'#fff2a1',1,.013,2.69);
       circle.quaternion.copy(orientedQuat(u));return circle;
     });
     const sun=spark(g,s.light,11,2.38,.69),halo=aura(g,s.dark,10,1.67);
     const floorLight=layer(g);floorLight.position.copy(player);
     const slash=[];
     for(let i=0;i<4;i++){
       const side=i<2?1:-1;
       const o=ribbon(floorLight,(t,j)=>{
         const d=side*(.29+t*(i%2?1.65:2.3))+.084*j*sin(PI*t);
         return v3(d,-1.83+.11*sin(t*PI),-t*path.reach);
       },i%2?'#fff2bd':'#ffb534',2.65,.8,49);
       slash.push(o);
     }
     floorLight.rotation.y=Math.atan2(-u.x,-u.z);
     return(q,b,t)=>{
       const p=smooth((b-.035)/(hit*.77)),launch=clamp((b-.22)/(hit-.22)),tail=1-smooth((b-hit-.13)/.8);
       const top=up.clone().multiplyScalar(1-p).addScaledVector(u,p+.15).normalize();
       const len=6+ease(b/.39)*13+ease(launch)*Math.max(0,path.reach-19);
       near.copy(start).lerp(player,tl.e.directed?0:.11*p).addScaledVector(u,tl.e.directed?.085:1.02);
       far.copy(near).addScaledVector(top,len);
       const intensity=(.18+ease(b/.34)*.82)*tail;
       const width=(.043+.143*ease(b/.54))*tail;
       heart.update(near,far,width,intensity*.83);
       for(const {o,q:x} of lights){
         const w=(1-Math.abs(x)*.27)*width;
         const a=near.clone().addScaledVector(right,x*.29);
         const dest=far.clone().addScaledVector(right,x*(.32+p*2.63)).addScaledVector(up,Math.abs(x)*1.14);
         o.update(a,dest,Math.max(.006,w*.13),intensity*(.48-.12*Math.abs(x)));
       }
       const end=near.clone().lerp(far,.26);
       sun.position.copy(end);sun.material.rotation=t*.88;sun.material.opacity=intensity*.32;
       halo.position.copy(end);halo.material.opacity=intensity*.32;
       for(const [i,o] of annuli.entries()){
         const time=clamp((b-.21-i*.036)/.86);
         o.position.copy(near).lerp(far,ease(time));o.scale.setScalar(.01+(1.04+i*1.03)*sin(time*PI));
         o.material.opacity=sin(PI*time)*tail;
       }
       floorLight.scale.z=.001+ease(launch);
       for(const o of slash)o.material.opacity=tail*launch;
     };
   });
   tl.add(hit-.24,1.81,g=>{
     const out=[];
     for(let i=0;i<19;i++){
       const sign=i%2?1:-1,l=i/19;
       const p=player.clone().addScaledVector(u,4+path.reach*.69*l).addScaledVector(right,sign*(.52+1.99*l));
       p.y=tl.env.ground(p.x,p.z);
       const o=form(g,needle,i%3===1?'#ffa224':'#fff4b1',2.42,.95);
       o.rotation.z=.23*sign;out.push({o,p,l,sign});
     }
     return(q,b,t)=>{
       for(const {o,p,l,sign} of out){
         const v=clamp((b-l*.51)/1.1),k=sin(PI*v);
         const h=k*(1.14+l*2.79+.38*sin(l*43));
         o.position.copy(p);o.position.y+=h*.87;
         o.scale.set(.39*k,h,.41*k);o.material.opacity=.73*k;
       }
     };
   });
   impactFan(tl,.92);return;
 }
 if(disc){
   tl.add(0,hit+.6,g=>{
     const blade=layer(g),core=form(blade,sphere,'#fff4ad',2.18),glow=aura(blade,s.light,5.1,1.96,.44);
     core.scale.set(1.76,.081,1.76);
     for(let i=0;i<5;i++){
       const ring=disk(blade,i%2?'#ffb632':'#fff9a4',1.61+i*.14,.035,2.7);ring.position.y=i*.014;
       const strip=ribbon(blade,(q,s)=>{
         const a=i*TAU/5+q*2.14,r=1.42+q*.83+s*.34*sin(PI*q);
         return v3(cos(a)*r,.02*i,sin(a)*r);
       },i%2?'#ffb727':'#fff4ac',2.74,.8,27);
     }
     return (q,b,t)=>{
       const v=clamp(b/hit),out=1-smooth((b-hit)/.53);
       blade.position.copy(start).lerp(at,v).addScaledVector(u,Math.max(0,b-hit)*19);
       blade.position.y+=sin(v*PI)*1.29;
       blade.rotation.set(.22+.23*sin(t*7),t*13,.18);
       blade.scale.setScalar(.01+ease(v*3.4)*out);
     };
   });
 }
 const slope=disc?.015:cut?.slope??.37,side=cut?.dir||1;
 tl.add(disc?hit-.11:.025,disc?.91:1.52,g=>{
   g.position.copy(at);
   const width=disc?6.9:11.7;
   const axis=right.clone().addScaledVector(up,slope).normalize().multiplyScalar(side);
   const edge=axis.clone().cross(u).normalize(),base=layer(g);
   const lines=[],trails=[];
   for(const [i,m] of [1,.47,.084].entries()){
     const o=ribbon(base,(q,j)=>{
       const x=q*2-1,taper=Math.pow(Math.max(0,sin(PI*q)),.68);
       return v3().addScaledVector(axis,x*width).addScaledVector(u,1.44-4.11*x*x)
         .addScaledVector(edge,(i===0?-.17:0)+j*taper*m*.42);
     },i===2?'#fffef6':i===0?s.dark:s.light,i===1?1.9:3.1,i===0?.8:1,74);
     lines.push(o);
   }
   for(let i=0;i<9;i++){
     const o=ribbon(base,(q,j)=>{
       const x=q*2-1,offset=(i%2?1:-1)*(.24+.15*i);
       return v3().addScaledVector(axis,x*width*.93).addScaledVector(u,1.32-3.44*x*x+.06*i)
         .addScaledVector(edge,(offset+.17*sin(6*q+i)+j*.034)*sin(PI*q));
     },i%3?s.dark:s.light,2.4,.77,48);trails.push(o);
   }
   const star=spark(g,s.light,5.7,3),head=aura(g,s.dark,8.5,2.1,.71);
   const rain=shardCloud(g,106,513,s.light,s.dark,1.32);
   return (q,b,t)=>{
     const v=ease(b/(disc?.17:.28)),cutTime=disc?.09:hit-.02;
     const p=clamp((b-cutTime)/.81),out=1-smooth((b-cutTime-.12)/.7);
     const len=.018+.982*v;
     base.scale.setScalar(len);
     base.position.copy(axis).multiplyScalar((-1+v)*width);
     base.position.addScaledVector(u,-(1-v)*at.distanceTo(start)*.71);
     for(const [i,line] of lines.entries())line.material.opacity=out*(i===0?.67:.98);
     for(const [i,o] of trails.entries())o.material.opacity=(i%2?.43:.78)*(1-smooth(b/.84));
     star.position.copy(axis).multiplyScalar((v*2-1)*width*.77);star.material.rotation=t*2.82;
     star.material.opacity=out*(1-smooth(v));head.position.copy(star.position);head.material.opacity=star.material.opacity*.5;
     rain.visible=p>0;if(p>0)rain.step(p,7.2,4.1);
   };
 });
 if(!disc)tl.add(hit-.04,.6,g=>{
   const arc=flashBeam(g,at,at,s.light,s.dark,.034);
   return (q,b,t)=>{
     const u=right.clone().addScaledVector(up,slope).normalize().multiplyScalar(15);
     arc.update(at.clone().sub(u),at.clone().add(u),.032+.068*(1-q),1-ease(q));
   };
 });
}
function transform(tl){
 const {s,hit,player}=tl.e;
 const idx=formIds.indexOf(s.id),silver=idx===4,deep=idx===3||idx===6;
 const sparks=idx!==0&&idx!==6;
 const count=[9,11,17,15,11,13,12][idx];
 const intensity=[.84,.98,1.18,1.24,1.04,1.09,.94][idx];
 const cam=tl.camera;
 const center=tl.e.directed?player.clone().add(v3(0,-1.125,0)):unproject({x:.5,y:.63},3.68,cam);
 const right=v3(1,0,0).applyQuaternion(cam.quaternion);
 const forward=cam.getWorldDirection(v3());
 // Expanding shell starts behind the gloves and moves downrange. The quiet
 // central region keeps both hands and the intended target readable.
 tl.add(0,hit+1.94,g=>{
   const ring=layer(g,player);ring.position.y-=1.76;
   const under=layer(g,center);
   const walls=[],rays=[],bolts=[],flares=[];
   const pieces=shardCloud(under,110,372,s.light,s.dark,1.3),wind=shardCloud(under,54,771,s.light,s.dark,.89,1);
   const glow=aura(under,s.dark,9,1.9,.55);
   for(let i=0;i<(tl.e.directed?0:count);i++){
     const a=i*TAU/count+.193;
     const p=player.clone().addScaledVector(right,cos(a)*(tl.e.directed?.59:2.47)).addScaledVector(forward,(tl.e.directed?0:2.38)+sin(a)*(tl.e.directed?.67:2.1));
     p.y-=2.1;
     const jet=layer(g,p);
     const cold=flame(jet,s.light,s.dark);
     cold.rotation.z=cos(a)*-.28;cold.position.y=2.19;
     cold.scale.set(1.01+sin(a)*.27,3.7+sin(a*3)*1.46,1);
     const arc=ribbon(jet,(q,j)=>{
       const w=.12*sin(PI*q);
       return v3((.34*sin(q*4.7+a)+w*j)*(1-q)+cos(a)*q,7*q,0);
     },i%3?s.light:s.dark,1.78,.53,24);
     walls.push({jet,cold,a,arc,p});
   }
   for(let k=0;k<6;k++){
     const o=disk(ring,k%2?s.light:s.dark,1,k%3?.016:.038,2.26);
     rays.push(o);
   }
   for(const side of [-1,1]){
     const origin=center.clone().addScaledVector(right,2.16*side);origin.y-=1.32;
     const hi=origin.clone().addScaledVector(right,.44*side);hi.y+=4.68;
     if(sparks){
       const bolt=electric(g,origin,hi,silver?'#fbfcff':deep?'#ffb05e':'#cfffff',
         idx===1?'#487aff':s.dark,77+side,.031,.96,2);
       bolts.push({bolt,hi,origin,side});
     }
     const o=spark(g,s.light,4.5,2.21,.75);o.position.copy(origin);o.position.y+=1.43;flares.push(o);
   }
   return(q,b,t,cam)=>{
     const build=ease(b/hit),d=clamp((b-hit)/1.5),surge=ease(d*3.7);
     const live=(.23+.77*build)*(1-smooth((q-.42)/.58));
     glow.material.opacity=(tl.e.directed?.062:.23)*live;
     for(const {jet,cold,a,arc,p} of walls){
       const side=Math.abs(cos(a)),strong=.21+.79*side;
       const radius=tl.e.directed?.37+surge*2.9:1.17+surge*3.73;
       jet.position.copy(p).addScaledVector(right,cos(a)*radius).addScaledVector(forward,sin(a)*radius*.31);
       jet.quaternion.copy(cam.quaternion);if(tl.e.directed)jet.rotation.y+=PI;
       const h=(.29+.72*build+.5*surge)*(.85+.14*sin(a*81+t*5.7));
       jet.scale.set(1.36*intensity,h*intensity,1);
       cold.material.uniforms.t.value=t*(silver?.74:1.25)+a*4.1;
       cold.material.uniforms.fade.value=strong*live*(tl.e.directed?.37:silver?.39:.76);
       arc.material.opacity=live*strong*.84;
     }
     for(const [i,o] of rays.entries()){
       const u=clamp((b-hit*.77-i*.088)/1.14);
       o.scale.setScalar(.1+ease(u)*(.8+.22*i)*s.radius*1.26);
       o.position.y=.28+u*(i%2?.53:1.46);
       o.material.opacity=(1-u)*clamp(u*8)*.87;
     }
     for(const {bolt,hi,origin,side} of bolts){
       bolt.visible=!tl.e.directed&&live>.17&&sin(t*16+side*3.71)>.03;
       if(bolt.visible)bolt.strike(origin,hi,t,.046*live);
     }
     for(const [i,o] of flares.entries()){o.material.rotation=t+i;o.material.opacity=live*(tl.e.directed?.12:.55)}
     pieces.step(t*.82,4.12,5.3,'rise',t*.43);pieces.material.opacity=live*(tl.e.directed?.68:1);
     wind.step(t*.6,4.93,4.8,'spiral',t*.74);wind.material.opacity=live*.63;
   };
 });
}
function blink(tl){
 const {s,player,dir,hit}=tl.e;
 tl.add(0,.83,g=>{
   const axis=dir.clone(),right=axis.clone().cross(cardinal).normalize(),up=right.clone().cross(axis).normalize();
   const rays=[];
   for(let i=0;i<27;i++){
     const a=i*TAU/27,p=player.clone().addScaledVector(right,cos(a)*2.14).addScaledVector(up,sin(a)*1.59);
     const line=rod(g,p,p.clone().addScaledVector(axis,9.1),.014,s.light,2.76,.62);
     rays.push({p,line});
   }
   const mark=spark(g,s.light,4.5,2.52);mark.position.copy(player).addScaledVector(axis,10.6);
   return(q,b,t)=>{
     mark.material.rotation=t*2;mark.material.opacity=1-q;
     for(const [i,{line,p}] of rays.entries()){
       const v=(i*.37+b*2.35)%1,k=clamp(b/hit)*(1-smooth(q));
       const a=p.clone().addScaledVector(axis,14*v);
       placeLine(line,a,a.clone().addScaledVector(axis,3.9),(.006+.035*v)*k);line.material.opacity=.77*k;
     }
   };
 });
}
export function ultimateFx(tl){
 const id=tl.e.s.id;
 if(formIds.includes(id))return transform(tl);
 if(id==='worldStop')return stopTime(tl);
 if(id==='spiritBomb')return skyBomb(tl);
 if(id==='hakai')return erasure(tl);
 if(id==='blink')return blink(tl);
 if(['excalibur','shura','kiDisc'].includes(id))return swordWave(tl);
 return blast(tl);
}
