import * as T from 'three';
import {clamp,ease,range,random,tex,PI,TAU,cos,sin,v3,tint,color,rng,brush,release} from './utils.js';
const VERT=`
varying vec2 vUv;
varying vec3 vLocal;
varying vec3 vEye;
varying vec3 vN;
void main(){
  vUv=uv;
  vLocal=position;
  vec4 p=modelViewMatrix*vec4(position,1.);
  vEye=normalize(-p.xyz);
  vN=normalize(normalMatrix*normal);
  gl_Position=projectionMatrix*p;
}`;
const noiseGLSL=`
float hash(vec2 x){
  vec3 p=fract(vec3(x.xyx)*.1031);
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
float noise(vec2 p){
  vec2 i=floor(p);vec2 f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
}
float fbm(vec2 p){
  float f=0., a=.56;
  #ifdef LITE_ORB
  const int octaves=2;
  #else
  const int octaves=4;
  #endif
  for(int i=0;i<octaves;++i){f+=noise(p)*a;p=mat2(1.57,1.25,-1.25,1.57)*p+vec2(3.23,5.04);a*=.5;}
  return f;
}
`;
function shared(geometry){geometry.userData.shared=true;return geometry}
export const cube=shared(new T.BoxGeometry(1,1,1)),sphere=shared(new T.SphereGeometry(1,44,28)),ico=shared(new T.IcosahedronGeometry(1,1));
export const plane=shared(new T.PlaneGeometry(2,2)),needle=shared(new T.OctahedronGeometry(1,0));
const cylinder=shared(new T.CylinderGeometry(1,1,1,12,1,true));
const cone=shared(new T.ConeGeometry(1,1,9,1,false));
const ring=shared(new T.RingGeometry(.984,1,116));
const mask=tex(256,(c,r)=>{
  const g=c.createRadialGradient(0,0,0,0,0,r);
  for(const [x,a] of [[0,1],[.065,.91],[.165,.61],[.32,.28],[.59,.075],[.8,.019],[1,0]])g.addColorStop(x,'rgba(255,255,255,'+a+')');
  c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);
});
export const starTex=tex(256,(c,r)=>{
  for(let i=0;i<8;i++){
    c.rotate(PI/4);c.fillStyle='white';c.globalAlpha=i%2?.96:.62;
    const k=i%2?1:.45;
    c.beginPath();c.moveTo(-13*k,0);c.quadraticCurveTo(-2*k,-.18*r*k,0,-r*k);c.quadraticCurveTo(2*k,-.18*r*k,13*k,0);c.closePath();c.fill();
  }
});
function circle(c,r,a=0,b=TAU){c.beginPath();c.arc(0,0,r,a,b);c.stroke()}
function poly(c,p,close=false,fill=false){
  c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);if(close)c.closePath();fill?c.fill():c.stroke();
}
function sealTex(mode){
  return tex(1024,(c,r)=>{
    c.lineCap='round';c.lineJoin='round';c.fillStyle=c.strokeStyle='#ffffff';c.lineWidth=2.5;
    const rand=rng(mode+13);
    if(mode===0){
      c.lineWidth=3.7;circle(c,482);circle(c,469);circle(c,377);
      c.lineWidth=1.8;circle(c,459);circle(c,385);circle(c,368);
      c.lineWidth=2.7;
      for(let i=0;i<144;i++){
        c.rotate(TAU/144);
        poly(c,[0,482,0,i%12===0?508:i%3===0?496:488]);
        if(i%12===0){
          poly(c,[-18,468,0,447,18,468,0,503],true);
          poly(c,[-8,473,0,461,8,473,0,490],true,true);
        }
      }
      for(let i=0;i<60;i++){
        c.save();c.rotate((i+.5)*TAU/60);c.translate(0,-422);c.lineWidth=3.95;
        const w=12;
        if(i%5===0){
          poly(c,[-13,0,0,20,13,0,0,-20],true);
          circle(c,5);c.restore();continue;
        }
        poly(c,[0,19,0,-20]);
        const pick=Math.floor(rand()*7);
        if(pick%2===0)poly(c,[-w,-14,w,4,-w,16]);
        if(pick%3===0)poly(c,[w,-12,-w,6,0,15]);
        if(pick===1||pick===5)poly(c,[-w,6,-w,-5,0,-18,w,-5,w,6]);
        if(pick===3||pick===5)poly(c,[-w,-9,0,3,w,-9]);
        c.restore();
      }
    }else{
      const n=mode===1?8:mode===2?6:5;
      c.lineWidth=2.6;circle(c,482);circle(c,477);circle(c,357);circle(c,351);
      for(let i=0;i<n;i++){
        c.rotate(TAU/n);
        const wide=mode===1?102:161;
        c.lineWidth=3;
        poly(c,[0,-472,wide,-205,0,-53,-wide,-205],true);
        poly(c,[0,-472,wide*.44,-243,0,-294,-wide*.44,-243],true);
        poly(c,[0,-466,0,-369]);poly(c,[-31,-331,0,-372,31,-331,0,-299],true);
        poly(c,[-8,-334,0,-351,8,-334,0,-315],true,true);
        circle(c,409,.04,.75*TAU/n);
        c.save();c.translate(0,-139);circle(c,19);circle(c,13);c.restore();
        c.lineWidth=1.5;
        for(let j=0;j<6;j++){
          c.save();c.rotate((j-3)*.039);
          poly(c,[0,-235,0,j%3===0?-167:-220]);c.restore();
        }
      }
      for(let i=0;i<2;i++){
        c.rotate(PI/n);
        const p=[];
        for(let j=0;j<n;j++){const a=j*TAU/n;p.push(sin(a)*388,cos(a)*388)}
        poly(c,p,true);
      }
      c.lineWidth=2;circle(c,250);circle(c,195);circle(c,98);circle(c,83);
    }
  });
}
const runeTextures=[0,1,2,3].map(sealTex);
export const layer=(parent,at)=>{
  const g=new T.Group();
  if(at)g.position.copy(at);
  parent.add(g);return g;
};
export function luminous(c,power=1,opacity=1,normal=false){
  return new T.MeshBasicMaterial({color:tint(c,power),opacity,transparent:true,
    blending:normal?T.NormalBlending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false,fog:false});
}
export function form(parent,geo,c,power=1,opacity=1,normal=false){
  return brush(parent,geo,luminous(c,power,opacity,normal));
}
export function aura(parent,c,size,power=1,opacity=1,texImg=mask){
  const mat=new T.SpriteMaterial({map:texImg,color:tint(c,power),blending:T.AdditiveBlending,opacity,transparent:true,depthWrite:false,fog:false,toneMapped:false});
  const sprite=new T.Sprite(mat);sprite.scale.setScalar(size);parent.add(sprite);return sprite;
}
export function spark(parent,c,size,power=1,opacity=1){return aura(parent,c,size,power,opacity,starTex)}
export function disk(parent,c,radius,width=.015,power=2){
  const o=form(parent,width===.016?ring:new T.RingGeometry(1-width,1,100),c,power);
  o.scale.setScalar(radius);o.rotation.x=-PI*.5;return o;
}
export function sigil(parent,c,radius,kind=0,power=2,opacity=.92){
  const o=form(parent,plane,c,power,opacity);
  o.material.map=runeTextures[kind];o.scale.setScalar(radius);o.rotation.x=-PI*.5;return o;
}
export function placeLine(o,p,q,width,end=width){
  o.position.copy(p).lerp(q,.5);
  const delta=v3().subVectors(q,p);
  const d=delta.length();
  o.scale.set(width,Math.max(.0001,d),end);
  if(d>.001)o.quaternion.setFromUnitVectors(UP,delta.divideScalar(d));
  return o;
}
const UP=v3(0,1,0);
export function rod(parent,p,q,r,c,power=2,opacity=.9,taper=false){
  return placeLine(form(parent,taper?cone:cylinder,c,power,opacity),p,q,r);
}
export function tube(parent,pts,r,c,power=1.6,opacity=1,steps=30,sides=5,closed=false){
  const curve=new T.CatmullRomCurve3(pts,closed);
  return form(parent,new T.TubeGeometry(curve,steps,r,sides,closed),c,power,opacity);
}
export function fade(group,value){
  group.traverse(o=>{
    if(!o.material||!o.material.transparent)return;
    const m=o.material;m.userData.initial??=m.opacity;
    m.opacity=m.userData.initial*clamp(value);
    if(m.uniforms?.fade)m.uniforms.fade.value=clamp(value);
  });
}
// Variable-width ribbon. The two vertices at each station are authored on
// opposing sides of the trajectory. The arc has a natural taper at both ends.
export function ribbon(parent,path,c,power=2,opacity=1,steps=54,normal=false){
  const geo=new T.BufferGeometry(),pos=[],index=[],uv=[];
  for(let i=0;i<=steps;i++){
    const u=i/steps;
    for(let j=0;j<2;j++){
      const p=path(u,j*2-1);pos.push(p.x,p.y,p.z);uv.push(u,j);
    }
    const k=i*2;
    if(i>0)index.push(k-2,k-1,k,k,k-1,k+1);
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(index);
  const o=form(parent,geo,c,power,opacity,normal);
  o.frustumCulled=false;
  o.rebuild=fn=>{
    const a=geo.attributes.position;
    for(let i=0;i<=steps;i++)for(let j=0;j<2;j++){
      const p=fn(i/steps,j*2-1);
      a.setXYZ(i*2+j,p.x,p.y,p.z);
    }
    a.needsUpdate=true;
  };
  return o;
}
export function flowOrb(parent,light,dark,variant=0,lite=false){
  const mat=new T.ShaderMaterial({
    defines:lite?{LITE_ORB:1}:{},
    uniforms:{hi:{value:color(light)},lo:{value:color(dark)},t:{value:0},mode:{value:variant},fade:{value:1}},
    vertexShader:VERT,transparent:true,depthWrite:true,
    fragmentShader:`
    uniform vec3 hi,lo;uniform float t,mode,fade;
    varying vec2 vUv;varying vec3 vLocal,vEye,vN;
    `+noiseGLSL+`
    void main(){
      vec3 n=normalize(vN);
      vec2 q=n.xy;
      float r=length(q);
      float fres=pow(max(0.,1.-abs(dot(normalize(vEye),n))),1.7);
      float a=atan(q.y,q.x)-1.8*t-6.*r;
      vec2 u=vec2(sin(a),cos(a))*r;
      float str=fbm(u*4.2-vec2(.9*t,.44*t));
      float ridges=pow(max(0.,1.-abs(str-.53)*10.),2.);
      float vortex=pow(.5+.5*cos(a*5.+12.*str),5.)*(.14+r*.76);
      float core=pow(max(0.,1.-r),3.);
      float glint=pow(abs(sin(a*2.+str*12.)),18.)*.28;
      vec3 col=mix(lo,hi,clamp(.66*str-.14+.3*fres,0.,1.))*(.18+.7*str);
      col+=hi*(ridges*1.45+vortex+glint+fres*1.4);
      col+=vec3(1.,1.,1.)*(core*1.7+ridges*.21+fres*.04);
      if(mode>0.5&&mode<1.5){
        col=mix(lo,hi,clamp(.22+str*str+fres*.36,0.,1.))*(.57+2.*str)+vec3(1.,.88,.5)*(vortex*.67+core*2.5);
      }
      if(mode>1.5){
        col=vec3(.003,.002,.011)+lo*.11*str+hi*pow(fres,1.15)*1.95+hi*ridges*.12;
      }
      gl_FragColor=vec4(col,fade);
      #include <colorspace_fragment>
    }`,
  });
  const orb=brush(parent,sphere,mat);
  return orb;
}
// A rotating bundle of 3-D streamlines. Local axis changes keep arcs in front
// of and behind the luminous core, even when viewed from another direction.
export function vortex(parent,light,dark,variant=0,amount=12,lite=false){
  const g=layer(parent),core=flowOrb(g,light,dark,variant,lite);
  const halo=aura(g,light,4.9,1,.54),ray=spark(g,light,3.1,1,.38);
  const pieces=[];
  for(let i=0;i<amount;i++){
    const f=random(i+9),ang=TAU*random(i+181);
    const distance=1.025+.29*f,thickness=(.013+.042*random(i+7));
    const span=TAU*(.35+random(i+32)*.54);
    const strip=ribbon(g,(u,s)=>{
      const a=u*span+ang,w=thickness*Math.pow(sin(PI*u),.67);
      const r=distance+w*s+.135*u;
      return v3(cos(a)*r,sin(a)*r,.19*sin(a*2)+s*w*.53);
    },i%4===0?'#f8ffff':i%3===1?dark:light,2.05+f,.87,38);
    strip.rotation.x=f*PI;strip.rotation.y=ang;
    pieces.push(strip);
  }
  const temp=spark(g,'#e0ffff',.89,1.8,.63);temp.position.set(-.45,.26,.98);
  g.animate=(t)=>{
    core.material.uniforms.t.value=t;
    ray.material.rotation=t*.22;
    temp.material.rotation=-t*.45;
    halo.material.opacity=.48+.09*sin(5*t);
    for(let i=0;i<pieces.length;i++)pieces[i].rotation.z=t*(i%2===0?1:-1)*(1.7+random(42+i)*3.2);
  };
  return g;
}
export function flame(parent,light,dark,isBlack=false){
  const mat=new T.ShaderMaterial({
    uniforms:{hi:{value:color(light)},lo:{value:color(dark)},t:{value:range(0,7)},eclipse:{value:isBlack?1:0},fade:{value:1}},
    vertexShader:VERT,transparent:true,depthWrite:false,side:T.DoubleSide,
    fragmentShader:`
    uniform vec3 hi,lo;uniform float t,eclipse,fade;varying vec2 vUv;
    `+noiseGLSL+`
    void main(){
      vec2 p=vUv;
      float y=p.y;
      p.x+=.09*sin(y*6.-t*2.2)*y;
      vec2 uv=vec2(p.x*4.8,p.y*3.-t*2.4);
      float n=fbm(uv+vec2(noise(uv*.54+t*.22),.2));
      float d=abs(p.x-.5)*2.1;
      float body=.89-y*.84-d*d*1.6+(n-.46)*1.26;
      float opacity=smoothstep(.02,.16,body)*smoothstep(0.,.17,y)*(1.-smoothstep(.79,1.,y));
      vec3 c=mix(lo,hi,smoothstep(.02,.64,body))*1.58+vec3(1.,.81,.28)*pow(max(body,0.),3.)*2.;
      if(eclipse>.5){
        c=mix(hi*2.1,lo,smoothstep(.05,.2,body));
        c=mix(c,vec3(.014,.006,.028),smoothstep(.14,.44,body));
      }
      if(opacity<.006)discard;
      gl_FragColor=vec4(c,opacity*fade);
      #include <colorspace_fragment>
    }`,
  });
  return brush(parent,plane,mat);
}
export function shardCloud(parent,count,seed,light,dark,size=1,shape=0){
  const rand=rng(seed+54),geom=shape===1?ico:needle;
  const m=luminous('#ffffff',1,1);m.side=T.FrontSide;
  const obj=new T.InstancedMesh(geom,m,count);
  obj.frustumCulled=false;obj.instanceMatrix.setUsage(T.DynamicDrawUsage);parent.add(obj);
  const particles=[];
  for(let i=0;i<count;i++){
    const a=TAU*rand(),b=rand(),h=rand(),k=rand(),s=rand();
    particles.push({a,b,h,k,s,x:cos(a),z:sin(a)});
    obj.setColorAt(i,tint(i%4===0?'#ffeccb':i%3===1?dark:light,1.3+1.9*k));
  }
  const helper=new T.Object3D();helper.matrixAutoUpdate=false;
  obj.step=(t,r,height,phase=0,mode='burst')=>{
    for(let i=0;i<count;i++){
      const p=particles[i],q=clamp((t-p.s*.185)/(.6+p.b*.52));
      let yaw=p.a,dist=(p.h*.82+.24)*ease(q)*r,y=(p.b*.9+.28)*height*(3.02*q-3.15*q*q);
      let w=(.018+.043*p.k)*size*(1-q)*clamp(q*22);
      const scale=shape===1?1:3.6+5.6*p.h;
      if(mode==='rise'||mode==='fall'){
        const v=(p.h+t*(.36+p.b*.68))%1;
        yaw=phase+p.a+v*.94;dist=r*(.28+.79*p.k)*(1-.5*v);
        y=height*(mode==='rise'?v:1-v);
        w=(.012+.026*p.k)*Math.sin(v*PI)*size;
        helper.rotation.set(.23*p.k,yaw,.33*p.s);
      }else if(mode==='spiral'){
        const v=(p.h+t*(.15+p.b*.32))%1;
        yaw=phase+p.a+v*8.2;dist=r*(.32+p.k*.69)*(.38+v*.7);y=height*v;
        w=(.012+.029*p.k)*Math.sin(v*PI)*size;
        helper.rotation.set(PI*.5-yaw,.23*yaw,-1.24+.2*p.s);
      }else{
        const vx=p.x*r*(p.h+.2)*3*(1-q)**2,vz=p.z*r*(p.h+.2)*3*(1-q)**2,vy=(p.b+.2)*height*(3.02-6.3*q);
        helper.quaternion.setFromUnitVectors(UP,tempDir.set(vx,vy,vz).normalize());
      }
      helper.position.set(cos(yaw)*dist,y,sin(yaw)*dist);
      helper.scale.set(w,Math.max(.00001,w*scale),w);helper.updateMatrix();obj.setMatrixAt(i,helper.matrix);
    }
    obj.instanceMatrix.needsUpdate=true;
  };
  return obj;
}
const tempDir=v3();
export function flashBeam(parent,a,b,c,accent,thickness=.055){
  const g=layer(parent);
  const beams=[];
  for(const [s,col,power,opacity] of [[4.7,accent,1.12,.15],[2.4,accent,1.34,.48],[1,c,2.3,.94],[.46,'#fffdf6',2.6,.96]]){
    const o=rod(g,a,b,s*thickness,col,power,opacity);beams.push([o,s,opacity]);
  }
  g.update=(start,end,width=thickness,alpha=1)=>{
    for(const [o,s,op] of beams){placeLine(o,start,end,width*s);o.material.opacity=op*alpha}
  };
  return g;
}
export function electric(parent,from,to,c,accent,seed=0,width=.045,bend=1,branches=3){
  const group=layer(parent),segments=[];
  const rand=rng(seed+4752);
  for(let k=0;k<=branches;k++){
    const material=luminous(k===0?c:k%2?c:accent,k===0?3.18:2.12,k===0?.94:.82);
    material.side=T.FrontSide;
    const obj=new T.InstancedMesh(cylinder,material,k===0?30:14);
    obj.frustumCulled=false;group.add(obj);
    segments.push({obj,start:k===0?0:rand()*.77,angle:rand()*TAU,w:k===0?1:.27+.36*rand()});
  }
  const tmp=new T.Object3D();
  let tick=-1;
  group.strike=(a,b,t,size=width)=>{
    const n=Math.floor(t*22);
    if(tick===n&&a===from&&b===to)return;
    tick=n;
    const random=rng(73691+seed*107+n*307);
    const axis=v3().subVectors(b,a),len=axis.length(),normal=axis.clone().normalize();
    const side=normal.clone().cross(Math.abs(normal.y)>.86?v3(1,0,0):UP).normalize();
    const other=normal.clone().cross(side).normalize();
    const fullPath=[];
    for(let k=0;k<segments.length;k++){
      const {obj,start,angle,w}=segments[k];
      const begin=k?fullPath[Math.floor(start*30)]:a;
      const end=k?vecFrom(begin).addScaledVector(axis,.13+random()*.24).addScaledVector(side,cos(angle)*bend*(.57+random())).addScaledVector(other,sin(angle)*bend):b;
      const amp=Math.min(len*.14,bend)*(k?.24:.52);
      let last=begin;
      if(k===0)fullPath.push(last);
      for(let i=0;i<obj.count;i++){
        const u=(i+1)/obj.count,off=amp*(sin(PI*u)**.37);
        const pt=begin.clone().lerp(end,u).addScaledVector(side,off*(random()-.5+.43*sin(9*u+n))).addScaledVector(other,off*(random()-.5));
        if(k===0)fullPath.push(pt);
        placeLine(tmp,last,pt,size*w*(k===0?.78+.38*random():1-u*.8));tmp.updateMatrix();obj.setMatrixAt(i,tmp.matrix);
        last=pt;
      }
      obj.instanceMatrix.needsUpdate=true;
    }
  };
  group.strike(from,to,0);return group;
}
const vecFrom=v=>v.clone();
export function orientedQuat(normal){return new T.Quaternion().setFromUnitVectors(v3(0,0,1),normal.clone().normalize())}
export function planeAlong(parent,normal){
  const o=layer(parent);o.quaternion.copy(orientedQuat(normal));return o;
}
export function disposeFx(group){
  const mats=new Set(),geos=new Set();
  group.traverse(o=>{
    if(o.isInstancedMesh)o.dispose();
    if(!o.isSprite&&o.geometry&&!o.geometry.userData.shared)geos.add(o.geometry);
    if(o.material&&!o.material.userData.shared)mats.add(o.material);
  });
  for(const g of geos)g.dispose();
  for(const m of mats)m.dispose();
  group.removeFromParent();
}
