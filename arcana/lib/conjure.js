import * as T from 'three';
import {serpentSpine} from './serpent.js';
import {v3,tint,color,clamp,smooth,PI,TAU,sin,cos,random,rng,mix,ease,pulse} from './utils.js';
import {form,rod,tube,ribbon,aura,spark,needle,ico,sphere,layer,fade,luminous,flame,sigil,disk,shardCloud} from './vfx-kit.js';
function gem(g,c,x,y,z,w,h,d,p=1.65,detail=ico){
  const large=w*h*d>.002;
  const m=form(g,detail,c,large?p*.68:p*.95,large?.82:.88,large);
  m.material.side=T.FrontSide;
  if(large)m.material.depthWrite=true;
  m.scale.set(w,h,d);m.position.set(x,y,z);return m;
}
function stroke(g,c,start,end,r,p=1.8){
  const a=v3(...start),b=v3(...end);
  return rod(g,a,b,r,c,p,.87,true);
}
export function makeStag(g,s){
  const a=layer(g),b=s.dark,c=s.light;
  const body=gem(a,b,0,1.17,0,.42,.49,.93,1.22);body.rotation.x=-.12;
  gem(a,c,0,1.3,.28,.32,.44,.52,1.1);
  const neck=gem(a,b,0,1.68,.57,.3,.62,.29,1.3);neck.rotation.x=.48;
  gem(a,c,0,2.17,.9,.29,.28,.4);
  gem(a,b,0,2.10,1.14,.18,.16,.33,1.5);
  const legs=[];
  for(const x of [-1,1]){
    const ear=gem(a,c,.26*x,2.34,.76,.1,.27,.09,1.5,needle);ear.rotation.z=-.73*x;
    const brow=gem(a,'#ffffff',.217*x,2.235,1.056,.065,.034,.08,2.6);brow.rotation.y=.36*x;
    const chain=[[x*.16,2.31,.78],[x*.31,2.65,.6],[x*.78,2.9,.45],[x*1.04,3.26,.28],[x*.92,3.58,.32]];
    tube(a,chain.map(p=>v3(...p)),.044,c,1.85,.92,17);
    for(let i=1;i<=3;i++){
      const p=chain[i];
      stroke(a,c,p,[p[0]+x*(i===1?-.12:.11),p[1]+.38,p[2]+.24],.048,2.32);
      if(i>1)stroke(a,c,p,[p[0]+x*.31,p[1]+.17,p[2]-.15],.04,2);
    }
    for(const z of [-.58,.55]){
      const leg=layer(a,v3(.22*x,1.13,z));legs.push(leg);
      const k=z>0?1:-1;
      gem(leg,b,0,-.21,0,.137,.34,.17,1.36);
      stroke(leg,c,[0,-.1,0],[0,-.66,k*.17],.12);
      stroke(leg,c,[0,-.61,k*.16],[0,-1.16,.18],.069);
      gem(leg,c,0,-1.1,.18,.068,.087,.13,1.6);
    }
  }
  const mane=aura(a,b,3.6,1,.52);mane.position.set(0,1.47,.18);
  const flares=shardCloud(a,108,345,c,b,.91);
  a.animate=t=>{
    for(let k=0;k<legs.length;k++)legs[k].rotation.x=.53*sin(t*10+k*3.14)+.07;
    a.position.y=.17*Math.abs(sin(10*t));flares.step(t,1.5,3.1,t*2,'rise');
  };
  return a;
}
export function makePhoenix(g,s){
  const main=layer(g),wings=[];
  const a=s.light,b=s.dark;
  gem(main,'#ff9627',0,0,.09,.28,.32,.91,1.32);
  gem(main,a,0,.32,.68,.19,.27,.32,1.26);
  gem(main,'#ffbb35',0,.22,.41,.17,.32,.34,1.26);
  stroke(main,a,[0,.29,.91],[0,.19,1.32],.082,1.14);
  const tails=[];
  for(let i=-2;i<=2;i++){
    stroke(main,i%2?b:a,[0,.42,.77],[i*.107,.94-Math.abs(i)*.115,-.07],.048,1.28);
    const tail=ribbon(main,()=>v3(),i===0?'#fff06a':Math.abs(i)===1?'#ff8c18':'#ff3213',1.46,.85,35,true);
    tails.push([i,tail]);
  }
  for(let side of [-1,1]){
    const wing=layer(main);wings.push(wing);
    for(let j=0;j<14;j++){
      const f=j/13;
      const shape=(u,k)=>{
        const span=Math.pow(Math.max(0,sin(PI*u)),.75);
        const x=.10+u*(3.45-f*2.15)+sin(u*PI)*.65;
        return v3(side*x,.39*sin(u*PI)+u*(1.19-1.89*f)+.184*k*span+.19*sin(u*6+f),.49-f*.61-u*(.33+f*1.27)+.216*k*span);
      };
      const feather=ribbon(wing,shape,'#ffffff',1,.97,26,true);
      const colors=[];
      for(let k=0;k<=26;k++){
        const h=k/26;
        const root=color('#ffbe3b'),base=color(j%2?'#ff3509':'#ff5918'),tip=tint(j%2?'#ffcf2e':'#fff692',1.67);
        root.lerp(base,clamp(h*1.76)).lerp(tip,Math.pow(h,3.9));
        colors.push(...root.toArray(),...root.multiplyScalar(.64).toArray());
      }
      feather.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      feather.material.vertexColors=true;feather.material.depthWrite=true;
      const vein=ribbon(wing,(u,k)=>shape(u,.85+k*.096),j%2?'#ffbf3c':a,1.3,.81,20);
    }
  }
  const flare=aura(main,b,4.6,1.41,.38);
  main.animate=t=>{
    wings[0].rotation.z=-.38*sin(t*7-.7);wings[1].rotation.z=.38*sin(t*7-.7);
    main.position.y=.17+.17*sin(t*6);
    flare.material.opacity=.31+.16*sin(t*9);
    for(const [i,o] of tails)o.rebuild((u,k)=>v3(i*(.034+u*.47)+k*.17*sin(PI*u)+u*.35*sin(t*5-u*4),.19*sin(u*7-t*4)*u-.93*u-.015*i*i,-.64-u*(3.42-.47*Math.abs(i))));
  };
  return main;
}
// A long water or lightning familiar follows the same spatial curve as its
// particle wake. The head gets its orientation from the curve's tangent.
export function makeDragon(g,s,thunder=false){
  const head=layer(g),a=s.light,b=s.dark;
  gem(head,b,0,.1,0,.74,.64,.87,1.31);
  gem(head,a,0,.08,.54,.54,.38,.86,1.22);
  gem(head,b,0,-.3,.69,.48,.16,.68,1.62);
  for(const side of [-1,1]){
    const brow=gem(head,a,.48*side,.37,.57,.16,.24,.31,1.82);
    brow.rotation.z=-side*.53;
    gem(head,'#fff6c3',side*.46,.226,.85,.115,.083,.16,3.24);
    const horn=[[.36*side,.39,-.08],[.62*side,.97,-.61],[.88*side,1.19,-1.24]];
    tube(head,horn.map(p=>v3(...p)),.081,a,2.25,1,11);
    stroke(head,a,horn[1],[.47*side,1.25,-.8],.078);
    for(let j=0;j<4;j++){
      stroke(head,j%2?a:b,[side*.51,.11-j*.13,-.15],[side*(.91+.12*j),.87-.38*j,-1.38],.145);
      stroke(head,'#f7ffff',[side*.32,-.085,.48+j*.17],[side*.31,-.36,.56+j*.17],.052,2.1);
    }
    tube(head,[v3(side*.37,.04,1.1),v3(1.08*side,-.06,.93),v3(1.51*side,.39,.03),v3(1.36*side,.71,-.85)],.024,a,2.34,.84,20);
  }
  aura(head,a,3.4,1,.33);
  return serpentSpine(g,head,s,thunder);
}
export function makeSpirit(g,s){
  const ghost=layer(g),c=s.dark,a=s.light;
  const cloak=form(ghost,new T.CylinderGeometry(.26,.61,1.29,7),c,1.22,.69);cloak.position.y=.78;
  gem(ghost,c,0,1.52,0,.36,.43,.34,1.38);
  gem(ghost,a,0,1.49,.3,.18,.04,.04,2.3);
  for(let side of [-1,1]){
    const arm=gem(ghost,c,.39*side,1.06,.25,.16,.16,.54,1.32);arm.rotation.x=-.25;
    gem(ghost,a,.39*side,1.25,.71,.16,.16,.15,2.24);
    const trail=ribbon(ghost,(u,k)=>v3(side*(.14+u*.65)+.19*k*sin(PI*u),.83-u+.14*sin(u*5),-u*1.57),c,1.62,.6,21);
  }
  return ghost;
}
export function tree(g,s){
  const core=layer(g),rand=rng(7123);
  const trunk=[v3(),v3(-.16,1.07,.1),v3(.18,2.23,0),v3(.06,3.42,-.23),v3(.32,4.53,-.3)];
  tube(core,trunk,.125,s.light,2.47,.98,32,7);
  const foliage=luminous('#ffffff',1.02,.92,true);
  foliage.side=T.FrontSide;foliage.depthWrite=true;
  const leaves=new T.InstancedMesh(needle,foliage,195);
  leaves.frustumCulled=false;core.add(leaves);
  const tmp=new T.Object3D();
  let k=0;
  for(let i=0;i<13;i++){
    const a=i*2.4,ax=cos(a),az=sin(a),level=i%3;
    const r=2.98-.57*level;
    const start=trunk[level+1],end=v3(ax*r,3.18+.61*level+rand()*.46,az*r);
    tube(core,[start,start.clone().add(v3(ax*.87,.22,az*.84)),end.clone().add(v3(-ax*.41,-.7,-az*.42)),end],.069,s.light,1.84,.91,16);
    for(let j=0;j<15;j++){
      const theta=rand()*TAU;
      tmp.position.copy(end).add(v3(cos(theta)*rand()*.99,rand()*.74-.33,sin(theta)*rand()*.98));
      tmp.scale.set(.14+rand()*.18,.35+rand()*.14,.16);tmp.rotation.set(rand(),rand()*3,theta);tmp.updateMatrix();
      leaves.setMatrixAt(k,tmp.matrix);leaves.setColorAt(k++,tint(rand()>.37?s.dark:s.light,1.08));
    }
  }
  return core;
}
export function magicClock(parent,s){
  const g=layer(parent);
  sigil(g,s.dark,5.6,0,1.84,.94).rotation.x=0;
  for(let i=0;i<60;i++){
    const a=i*TAU/60;
    const tick=gem(g,s.light,cos(a)*4.17,sin(a)*4.17,0,i%5===0?.058:.028,i%5===0?.31:.122,.045,2.4,needle);
    tick.rotation.z=a-PI*.5;
  }
  const hour=layer(g),minute=layer(g);
  gem(hour,s.light,0,1.16,0,.093,1.52,.057,2.75,needle);
  gem(minute,'#fff9e4',0,1.37,.07,.067,2.21,.06,2.34,needle);
  gem(g,s.light,0,0,.13,.18,.18,.18,2.38);
  g.spin=(t)=>{
    hour.rotation.z=-Math.min(t,.78)*4.4;minute.rotation.z=-Math.min(t,.78)*15.3;
  };
  return g;
}
export function makeShield(g,s){
  const dome=new T.IcosahedronGeometry(1.7,2);
  const n=dome.attributes.position,edges=new Map();
  const globe=form(g,dome,s.dark,.65,.073);
  globe.material.side=T.DoubleSide;
  // Use the dual of the triangles to construct a mostly hexagonal barrier.
  const vertices=[],key=v=>[v.x,v.y,v.z].map(x=>Math.round(x*1000)).join(',');
  for(let i=0;i<n.count;i+=3){
    let corners=[0,1,2].map(j=>v3().fromBufferAttribute(n,i+j));
    const face=corners[0].clone().add(corners[1]).add(corners[2]).multiplyScalar(1/3);
    for(let j=0;j<3;j++){
      const k=[key(corners[j]),key(corners[(j+1)%3])].sort().join('/');
      if(edges.has(k))vertices.push(...edges.get(k).toArray(),...face.toArray());
      else edges.set(k,face);
    }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  const mat=new T.LineBasicMaterial({color:tint(s.light,1.48),transparent:true,opacity:.3,blending:T.AdditiveBlending,depthWrite:false});
  g.add(new T.LineSegments(geo,mat));
  return g;
}
