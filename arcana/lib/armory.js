import * as T from 'three';
import {v3,clamp,smooth,mix,ease,cos,sin,PI,TAU,brush,tint} from './utils.js';
import {layer,form,needle,aura,spark,rod,ribbon,shardCloud,electric,flame,ico,disk} from './vfx-kit.js';
import {formIds} from './body-index.js';

// Metered gameplay poses share geometry with the first-person gloves. Blade
// ridges are real facets so the edge, fuller and guard have distinct highlights.
const metal=(c,r=.33,m=.65)=>new T.MeshStandardMaterial({color:c,metalness:m,roughness:r,side:T.DoubleSide});
function faceted(parent,sections,mats){
  const pos=[],index=[],geom=new T.BufferGeometry();
  for(let i=0;i<sections.length-1;i++){
    const cross=([y,x,w,h])=>[[x-w,y,0],[x-w*.61,y,h*.74],[x,y,h],[x+w*.61,y,h*.74],[x+w,y,0],[x,y,-h]];
    const a=cross(sections[i]),b=cross(sections[i+1]);
    for(let j=0;j<a.length;j++){
      const n=(j+1)%a.length,k=pos.length/3;
      pos.push(...a[j],...a[n],...b[n],...b[j]);index.push(k,k+1,k+2,k,k+2,k+3);
      geom.addGroup(index.length-6,6,[0,1,2,0,1,2][j]);
    }
  }
  geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));geom.setIndex(index);geom.computeVertexNormals();
  return brush(parent,geom,mats);
}
function profile(parent,points,depth,m,x=0,y=0,z=0){
  const path=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
  const g=new T.ExtrudeGeometry(path,{depth,bevelEnabled:true,bevelSegments:1,bevelSize:.025,bevelThickness:.027});
  return brush(parent,g,m,x,y,z-depth*.5);
}
export function makeBlade(parent,great){
  const g=layer(parent),gold=metal(0xf7b745,.29,.57),pale=metal(0xffedb6,.24,.56),
    edge=metal(0xe8fbff,.19,.39),silver=metal(0x75a8c3,.28,.55),dusk=metal(0x233650,.29,.62),
    leather=metal(0x201b2a,.65,.24),deep=metal(great?0x164c68:0x82091b,.34,.34);
  const len=great?6.95:6.1;
  const sections=great?[[.73,0,.24,.1],[1.16,0,.36,.13],[1.48,0,.265,.125],[5.85,0,.19,.092],[6.94,0,.001,.006]]:
    [[.55,0,.163,.058],[2.15,-.035,.158,.061],[4.28,-.17,.145,.057],[5.65,-.38,.135,.05],[6.15,-.58,.004,.01]];
  faceted(g,sections,[edge,great?pale:dusk,silver]);
  const radius=great?.147:.116;
  const grip=brush(g,new T.CylinderGeometry(radius,radius+.014,2.18,10),leather);grip.position.y=-.21;
  for(let k=0;k<14;k++){
    const b=brush(g,new T.CylinderGeometry(radius+.022,radius+.022,.067,10),k%6===0?gold:deep);
    b.position.y=-1.19+k*.146;b.rotation.z=(k%2?1:-1)*.21;
  }
  const bands=[[-1.34,.24,.18],[-1.18,.19,.06],[.62,.2,.12],[.82,.2,.1]];
  for(const [y,w,h] of bands){const o=brush(g,new T.CylinderGeometry(w,w,h,10),gold);o.position.y=y}
  if(great){
    for(const side of [-1,1]){
      const wing=layer(g);wing.scale.x=side;
      profile(wing,[[0,.95],[.31,1.16],[.61,.99],[1.12,1.27],[1.42,1.68],[1.32,1.06],[.88,.71],[.38,.64],[0,.32]],.18,gold);
      profile(wing,[[.31,.9],[.93,.98],[1.32,1.45],[1.18,1.02],[.85,.84],[.48,.78]],.05,pale,0,0,.1);
      profile(wing,[[.14,1.01],[.44,1.24],[.26,2.08],[.04,1.69]],.16,gold);
      profile(wing,[[.06,1.11],[.22,1.43],[.13,1.97],[.035,2.58]],.05,pale,0,0,.125);
    }
    profile(g,[[-.36,.86],[0,1.39],[.36,.86],[0,.41]],.25,pale,0,0,.07);
    const gem=brush(g,ico,deep);gem.position.set(0,.89,.265);gem.scale.set(.215,.303,.123);
    const stud=brush(g,ico,gold);stud.position.y=-1.42;stud.scale.set(.21,.25,.21);
  }else{
    const guard=brush(g,new T.CylinderGeometry(.51,.51,.092,16),dusk);guard.position.y=.747;guard.scale.z=.71;
    const rim=brush(g,new T.TorusGeometry(.49,.042,6,25),gold);
    rim.rotation.x=PI*.5;rim.position.y=.753;rim.scale.y=.74;
    for(let i=0;i<7;i++){
      const a=i*TAU/7,jewel=brush(g,ico,gold);jewel.scale.set(.065,.061,.065);
      jewel.position.set(.35*cos(a),.79,.24*sin(a));
    }
  }
  const shine=layer(g),tone=great?'#ffbf32':'#f11646';
  const stop=sections.at(-1);
  const point=(u,side,wide)=>{
    const y=mix(.9,len,u);
    const x=great?0:-.55*Math.pow(u,2.15);
    const width=wide*(.3+.7*sin(PI*u)**.47);
    return v3(x+side*width,y,.178);
  };
  for(const size of [.044,.195,.41]){
    ribbon(shine,(u,s)=>point(u,s,size),size<.1?'#fffbed':tone,size<.1?3.1:1.7,size>.3?.32:.85,26);
  }
  const stoneGlow=spark(shine,great?'#fff096':'#ffcf96',2.6,2.2);
  stoneGlow.position.set(0,.91,.37);
  const tip=spark(shine,'#fffbed',2.75,3.2);tip.position.set(stop[1],stop[0],.14);
  const haze=aura(shine,tone,5.6,1.7,.47);haze.position.set(-.07,3.7,.19);
  const dust=shardCloud(shine,48,91,'#fff4c7',tone,.93);
  g.step=(t,q)=>{
    const k=.14+.86*q;
    for(let i=0;i<3;i++)shine.children[i].material.opacity=k*[.88,.49,.14][i];
    stoneGlow.material.rotation=t*.76;stoneGlow.material.opacity=k;
    tip.material.rotation=-t*.8;tip.material.opacity=k;
    haze.material.opacity=.36*k;dust.step(t,.81*k,6.32,'rise',t*.17);
    dust.material.opacity=k*.86;
  };
  return g;
}
export class Armory{
  constructor(extra,fx){
    this.long=makeBlade(extra,true);this.short=makeBlade(extra,false);
    this.long.visible=this.short.visible=false;
    this.aura=layer(fx);this.aura.visible=false;
    this.arcs=[-1,1].map(side=>{
      const root=layer(this.aura);
      const halo=aura(root,'#ffbe30',5.1,1.25,.45),light=spark(root,'#ffe899',1.25,1,.63);
      const fire=flame(root,'#fff6a1','#ff890a');fire.scale.set(1.55,2.48,1);fire.position.y=.74;
      const sparks=shardCloud(root,33,side+19,'#fff5a2','#fff',.91);
      const bolts=electric(root,v3(),v3(1,1,0),'#bbfaff','#4273ff',53+side,.025,.52,1);
      return {root,halo,light,fire,sparks,bolts,side};
    });
  }
  update(t,{s,cast,charge,aspect,pivot,off,hidden,form,calm}){
    this.long.visible=!hidden&&s.id==='excalibur';this.short.visible=!hidden&&s.id==='shura';
    if(this.long.visible||this.short.visible){
      const sword=this.long.visible?this.long:this.short;
      const u=cast?cast.age:0,slash=cast?smooth((u-.07)/(this.long.visible?.37:.18)):0;
      const rest=cast?smooth((u-.84)/.59):0;
      const k=cast?(1-rest):charge;
      sword.position.copy(pivot);sword.position.z=.41;
      sword.position.y+=.09;sword.position.x-=.1;
      const screen=sword===this.long;
      const angle=screen?mix(.42,.16,k)-slash*(1-rest)*.205:mix(.92,1.41,k)-slash*(1-rest)*2.47;
      sword.rotation.set(screen?-.17-.99*slash*(1-rest):-.23,screen?.24:-.11,angle,'ZXY');
      const scale=clamp(aspect*.89,.64,1);sword.scale.setScalar(scale);
      sword.step(t,clamp(k*1.04));
    }
    const f=form?.s||formIds.includes(s.id)&&charge>.05&&s;
    this.aura.visible=!hidden&&!!f;
    if(!this.aura.visible)return;
    const change=this.last!==f.id;this.last=f.id;
    const life=(form?.s===f?clamp(form.life/.82):charge)*(.75+.1*cos(t*5));
    for(const a of this.arcs){
      if(change){
        a.halo.material.color.copy(tint(f.dark,1.4));a.light.material.color.copy(tint(f.light,1.52));
        const u=a.fire.material.uniforms;u.lo.value.set(f.dark);u.hi.value.set(f.light);
      }
      a.root.visible=a.side===1||!!off;
      if(!a.root.visible)continue;
      a.root.position.copy(a.side===1?pivot:off);a.root.position.z=1.14;
      const q=life*(calm?.44:1);
      a.halo.material.opacity=.34*q;a.light.material.opacity=.39*q;
      a.light.material.rotation=t*a.side;
      a.fire.material.uniforms.fade.value=(f.id==='instinct'?.17:.39)*q;a.fire.material.uniforms.t.value=t*.78+a.side;
      a.sparks.step(t*.87,1.69,3.4,'rise',t*.72);
      a.sparks.material.opacity=.74*q;
      a.bolts.visible=!calm&&['super2','super3','instinct','superBlue'].includes(f.id)&&sin(t*12+a.side*2)>.14;
      if(a.bolts.visible)a.bolts.strike(v3(.6*a.side,-.8,0),v3(-.66*a.side,1.4,0),t,.022);
    }
  }
}
