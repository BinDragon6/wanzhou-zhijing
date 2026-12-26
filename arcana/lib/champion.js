// Articulated astral armour. +Y is vertical, the visor looks down -Z.
// Static panels on each bone share a single vertex-coloured draw call.
import * as T from 'three';
import {v3,PI,TAU,cos,sin,clamp,smooth,ease,mix,brush,damp} from './utils.js';
import {layer,aura,spark,vortex,shardCloud,disk,electric,ribbon} from './vfx-kit.js';
import {makeBlade} from './armory.js';
import {formIds} from './body-index.js';
const boot=0x142241,cloth=0x26345e,shade=0x0b1836,blue=0x11568b,sea=0x1e8f9f;
const light=0xfff3d9,ivory=0xe5e6dc,silver=0xadc6c8,gold=0xe5a441,trim=0xffd881;
const prism=0x40f5ff,yAxis=v3(0,1,0),nil=v3(),white=0xfff7d6;
function workshop(){
 const metal=new T.MeshStandardMaterial({flatShading:true,vertexColors:true,side:T.DoubleSide,roughness:.49,metalness:.18});
 const enamel=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 const cache=new Map();
 const make=(parent,name,build)=>{
   if(!cache.has(name)){
     const normal=[],bright=[];
     const mat=new T.Matrix4(),q=new T.Quaternion();
     function piece(geo,c,p=[0,0,0],scale=[1,1,1],rot=[0,0,0],lit=false){
       q.setFromEuler(new T.Euler(...rot));mat.compose(v3(...p),q,v3(...scale));
       const attribute=geo.attributes.position,ids=geo.index?.array;
       const color=new T.Color(c);if(lit)color.multiplyScalar(1.72);
       const dst=lit?bright:normal,at=v3();
       for(let i=0;i<(ids?.length||attribute.count);i++){
         at.fromBufferAttribute(attribute,ids?ids[i]:i).applyMatrix4(mat);
         dst.push(at.x,at.y,at.z,color.r,color.g,color.b);
       }
       geo.dispose();
     }
     const gem=(c,p,scale,turn=[0,0,0],lit=false)=>piece(new T.OctahedronGeometry(1),c,p,scale,turn,lit);
     const oval=(c,p,scale,r=[0,0,0],lit=false)=>piece(new T.SphereGeometry(1,12,8),c,p,scale,r,lit);
     const band=(c,y,r,R,h,z=1,off=0)=>piece(new T.CylinderGeometry(R,r,h,12),c,[0,y,off],[1,1,z]);
     const beam=(c,a,b,r,d=r,lit=false)=>{
       const A=v3(...a),B=v3(...b),D=B.clone().sub(A);
       const rot=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(yAxis,D.clone().normalize()));
       piece(new T.CylinderGeometry(d,r,D.length(),7),c,A.lerp(B,.5).toArray(),[1,1,1],[rot.x,rot.y,rot.z],lit);
     };
     const plate=(c,pts,depth=.023)=>{
       const positions=[],z=v3(0,0,depth);
       const a=pts.map(p=>v3(...p)),b=a.map(p=>p.clone().add(z));
       const tri=(x,y,z)=>positions.push(...x.toArray(),...y.toArray(),...z.toArray());
       for(let i=2;i<a.length;i++){tri(a[0],a[i],a[i-1]);tri(b[0],b[i-1],b[i])}
       for(let i=0;i<a.length;i++){const j=(i+1)%a.length;tri(a[i],a[j],b[i]);tri(b[i],a[j],b[j])}
       const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
       piece(geo,c);
     };
     build({gem,oval,band,beam,plate,piece});
     const batch=[];
     for(const rows of [normal,bright]){
       if(!rows.length)continue;
       const p=[],c=[];
       for(let i=0;i<rows.length;i+=6){p.push(rows[i],rows[i+1],rows[i+2]);c.push(rows[i+3],rows[i+4],rows[i+5])}
       const geo=new T.BufferGeometry();
       geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('color',new T.Float32BufferAttribute(c,3));
       geo.computeVertexNormals();geo.computeBoundingSphere();
       batch.push([geo,rows===bright?enamel:metal]);
     }
     cache.set(name,batch);
   }
   const g=layer(parent);g.name=name;
   for(const [geo,m] of cache.get(name)){
     const o=brush(g,geo,m);o.castShadow=m===metal;o.receiveShadow=true;
   }
   return g;
 };
 return make;
}
function shell(root,part){
 const waist=part(root,'星铠 · 腰封',({band,gem,plate,beam})=>{
   band(boot,-.04,.255,.215,.26,.72);band(gold,.058,.23,.214,.043,.76);
   band(blue,.004,.242,.227,.067,.76);band(trim,-.04,.246,.241,.016,.76);
   gem(gold,[0,.008,-.19],[.098,.115,.045]);gem(prism,[0,.008,-.224],[.055,.073,.027],undefined,true);
   for(const d of [-1,1]){
     plate(blue,[[.025*d,-.028,-.19],[d*.222,-.036,-.104],[.317*d,-.34,-.082],[.147*d,-.461,-.203],[.04*d,-.33,-.23]]);
     beam(trim,[.147*d,-.461,-.21],[.311*d,-.339,-.098],.014,.008);
     beam(gold,[.147*d,-.461,-.21],[.041*d,-.328,-.24],.012,.009);
   }
 });
 const body=part(root,'星铠 · 胸甲',({band,gem,oval,plate,beam})=>{
   band(cloth,.325,.183,.32,.56,.72);band(boot,.592,.321,.19,.134,.71);
   for(let i=0;i<3;i++){
     const y=.16+.084*i,r=.224+.015*i;
     band(i===1?ivory:silver,y,r-.016,r,.082,.75);
     band(gold,y+.043,r+.002,r+.006,.018,.75);
   }
   oval(blue,[0,.485,-.035],[.32,.231,.21]);
   for(const d of [-1,1]){
     plate(ivory,[[.015*d,.539,-.247],[.269*d,.637,-.141],[.343*d,.483,-.13],[.19*d,.336,-.16],[0,.277,-.232]]);
     beam(trim,[0,.28,-.243],[.22*d,.383,-.166],.021,.012);
     beam(gold,[0,.345,-.25],[.263*d,.517,-.179],.013,.007);
     beam(trim,[.04*d,.54,-.258],[.301*d,.642,-.134],.017,.01);
     gem(gold,[.235*d,.612,-.168],[.066,.071,.042]);
     gem(sea,[.235*d,.612,-.198],[.037,.044,.026]);
     beam(gold,[0,.26,.166],[.262*d,.52,.164],.01,.015);
   }
   gem(gold,[0,.479,-.255],[.132,.176,.053]);
   gem(shade,[0,.479,-.303],[.09,.129,.038]);
   gem(prism,[0,.479,-.337],[.057,.095,.029],undefined,true);
   band(shade,.687,.157,.143,.186,.94);
   band(blue,.648,.225,.24,.103,.92);band(trim,.702,.235,.236,.018,.93);
 });
 const head=part(body,'星铠 · 星冠',({oval,band,beam,plate,gem})=>{
   oval(cloth,[0,.115,.011],[.215,.267,.224]);oval(shade,[0,.088,-.092],[.185,.186,.163]);
   oval(ivory,[0,.208,.03],[.223,.197,.216]);
   for(const d of [-1,1]){
     plate(light,[[0,.247,-.208],[.175*d,.244,-.13],[.175*d,.15,-.176],[.081*d,.156,-.233],[0,.059,-.269]]);
     plate(gold,[[0,.222,-.223],[d*.223,.26,-.114],[d*.16,.166,-.196],[d*.043,.142,-.254],[0,.088,-.269]]);
     plate(ivory,[[.212*d,.208,-.118],[.137*d,.109,-.195],[.122*d,-.021,-.183],[.218*d,-.124,-.035],[.215*d,.01,.033]]);
     beam(trim,[d*.18,.157,-.181],[d*.121,-.024,-.184],.015,.007);
     beam(prism,[d*.037,.07,-.25],[d*.15,.116,-.204],.014,.009,true);
     gem(gold,[d*.202,.131,.016],[.052,.105,.103]);gem(blue,[d*.241,.129,.016],[.022,.058,.061]);
     // Paired swept cheek fins echo the archivists' feather emblem.
     for(let i=0;i<3;i++){
       const a=d*(.176+.015*i),h=.19-.047*i;
       plate(i===1?light:gold,[[a,h,-.016],[d*.247,h+.068,.045],[d*(.315+.018*i),h+.261-.04*i,.175+i*.054],[d*.235,h+.08,.156],[a,h-.018,.118]],.017);
     }
   }
   plate(gold,[[0,.448,.117],[.058,.294,-.139],[0,.117,-.264],[-.058,.294,-.139]]);
   gem(prism,[0,.254,-.224],[.035,.068,.029],undefined,true);
   for(const d of [-1,1]){
     beam(trim,[.19*d,.19,.135],[0,.036,.233],.022,.011);
     beam(gold,[.181*d,.14,.142],[0,-.014,.194],.014,.01);
   }
   gem(gold,[0,.125,.223],[.071,.123,.034]);
   gem(prism,[0,.129,.252],[.036,.072,.02],undefined,true);
   band(gold,-.089,.104,.145,.032,1.02,-.032);
 });
 return {body,head,waist};
}
function limbs(root,part,sign){
 const shoulder=part(root,'流金肩甲',({oval,band,gem})=>{
   oval(cloth,[0,0,0],[.193,.203,.202]);
   band(gold,-.036,.204,.187,.051,.99);
   oval(ivory,[0,.032,0],[.198,.158,.198]);
   band(trim,.036,.203,.197,.026);
   gem(gold,[0,.114,0],[.145,.121,.152]);
   gem(sea,[0,.04,-.189],[.076,.08,.04]);
 });
 const arm=part(root,'臂袖',({band})=>{
   band(ivory,.49,.103,.12,.97);
   for(const y of [.24,.41,.68])band(silver,y,.11+.016*y,.112+.016*y,.024);
   band(trim,.948,.109,.107,.053);
 });
 const gauntlet=part(root,'刻纹臂铠',({band,gem,beam})=>{
   band(boot,.53,.098,.073,.98);band(blue,.42,.118,.083,.68);
   band(trim,.088,.121,.121,.071);band(gold,.75,.086,.088,.058);
   band(silver,.812,.084,.085,.033);
   for(const d of [-1,1]){
     beam(trim,[d*.084,.124,-.075],[0,.471,-.104],.013,.009);
     beam(gold,[d*.084,.124,.074],[0,.471,.104],.012,.006);
   }
   gem(trim,[0,.47,-.1],[.062,.207,.031]);gem(prism,[0,.465,-.123],[.033,.127,.02],undefined,true);
 });
 const elbow=part(root,'关节',({oval})=>oval(cloth,[0,0,0],[.108,.117,.113]));
 const hand=part(root,'握拳',({oval,band,gem})=>{
   oval(boot,[0,.005,0],[.099,.12,.097]);
   for(let i=0;i<4;i++)oval(cloth,[(i-1.5)*.041,.024,-.052],[.031,.087,.053]);
   band(gold,-.056,.102,.104,.019,.92);
   gem(blue,[0,.011,.083],[.058,.083,.024]);gem(prism,[0,.014,.098],[.031,.049,.016],undefined,true);
 });
 const thigh=part(root,'裤甲',({band})=>{
   band(boot,.49,.14,.118,.98);band(blue,.76,.138,.135,.119);
   band(gold,.697,.138,.138,.033);
 });
 const shin=part(root,'胫甲',({band,gem})=>{
   band(cloth,.5,.111,.1,.991);band(ivory,.46,.126,.092,.614);
   band(gold,.18,.127,.129,.048);band(trim,.77,.097,.098,.067);
   gem(gold,[0,.388,-.091],[.077,.378,.053]);gem(blue,[0,.371,-.132],[.049,.272,.031]);
 });
 const foot=part(root,'足甲',({oval,band})=>{
   oval(shade,[0,.041,-.07],[.137,.066,.241]);oval(boot,[0,.089,-.069],[.139,.101,.235]);
   oval(gold,[0,.09,-.224],[.12,.071,.089]);band(trim,.19,.113,.112,.039,.97);
 });
 return {sign,shoulder,arm,gauntlet,elbow,hand,thigh,shin,foot};
}
function link(mesh,p,q){
 const dir=q.clone().sub(p),length=dir.length();
 mesh.position.copy(p);mesh.scale.y=Math.max(.001,length);
 if(length>.0001)mesh.quaternion.setFromUnitVectors(yAxis,dir.multiplyScalar(1/length));
}
function bend(a,b,normal,l,m){
 const d=b.clone().sub(a),span=Math.max(.0001,d.length());
 d.multiplyScalar(1/span);
 const mid=clamp((span*span+l*l-m*m)/(2*span),.007,l);
 const arm=normal.addScaledVector(d,-normal.dot(d)).normalize();
 return a.clone().addScaledVector(d,mid).addScaledVector(arm,Math.sqrt(Math.max(.001,l*l-mid*mid)));
}
// A stitched compass rose follows the deforming fabric in UV space.
function embroidery(){
 const el=document.createElement('canvas');el.width=512;el.height=768;
 const c=el.getContext('2d'),gold=c.createLinearGradient(54,0,463,768);
 for(const [k,col] of [[0,'#fff4be'],[.33,'#f7b248'],[.52,'#fff0a5'],[.73,'#cb7c1e'],[1,'#ffda80']])gold.addColorStop(k,col);
 const bg=c.createLinearGradient(0,0,0,768);
 bg.addColorStop(0,'#17315b');bg.addColorStop(.5,'#144485');bg.addColorStop(1,'#0a2452');
 c.fillStyle=bg;c.fillRect(0,0,512,768);c.lineJoin='round';c.lineCap='round';
 const trace=(d,col=gold,w=3,fill=false)=>{
   c.strokeStyle=c.fillStyle=col;c.lineWidth=w;
   const p=new Path2D(d);if(fill)c.fill(p);else c.stroke(p);
 };
 const disc=(r,col,w)=>{
   c.beginPath();c.arc(256,282,r,0,2*PI);c.strokeStyle=col;c.lineWidth=w;c.stroke();
 };
 for(let side=0;side<2;side++){
   c.save();if(side){c.translate(512,0);c.scale(-1,1)}
   trace('M0 0H48L55 514Q63 639 256 728V768H0Z','#19718c',1,true);
   trace('M8 0L12 661L256 760',gold,12);
   trace('M42 0L48 544Q66 637 256 718',gold,6);
   trace('M55 0L62 521Q72 610 223 675','#94d8d5',3);
   trace('M92 53Q87 118 148 180M83 90Q78 137 129 188',gold,4);
   trace('M76 375Q97 489 168 532L142 501Q180 536 225 550Q128 468 106 351L114 427Z',gold,1,true);
   trace('M106 512Q134 588 222 618Q152 568 106 512Z',gold,1,true);
   trace('M44 629L56 658L42 683L30 657Z',gold,1,true);
   c.restore();
 }
 trace('M0 740H512',gold,4);trace('M0 761H512',gold,12);
 disc(127,gold,6);disc(119,'#95daca',2);disc(86,'#378fae',3);
 c.setLineDash([2,13.13]);disc(106,'#e1bb71',4);c.setLineDash([]);
 for(let i=0;i<8;i++){
   c.save();c.translate(256,282);c.rotate(i*PI/4);
   const peak=i===4?-233:i===0?-173:i%2?-114:-156;
   trace('M0 '+peak+'L24 -26L0 -5L-24 -26Z',gold,1,true);
   trace('M0 '+peak+'L0 -5L-24 -26Z','#e09934',1,true);
   c.restore();
 }
 trace('M256 209L291 282L256 355L221 282Z','#102749',1,true);
 trace('M256 235L277 282L256 329L235 282Z','#82f8ff',1,true);
 trace('M256 235L277 282L256 329L235 282Z','#fff5c0',5);
 trace('M256 529L269 559L256 594L243 559Z',gold,1,true);
 const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
}
function mantle(root){
 const geo=new T.BufferGeometry(),n=20,k=19,indices=[],uv=[],weights=[];
 for(let j=0;j<=k;j++)for(let i=0;i<=n;i++){
   const a=j/k,u=i/n*2-1;
   uv.push(i/n,1-a);weights.push([u,a]);
   const v=j*(n+1)+i;
   if(j&&i)indices.push(v-n-2,v-1,v,v-n-2,v,v-n-1);
 }
 const position=new T.BufferAttribute(new Float32Array(weights.length*3),3).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('position',position);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);
 const cape=brush(root,geo,new T.MeshStandardMaterial({map:embroidery(),side:T.DoubleSide,roughness:.81}));
 cape.frustumCulled=false;
 cape.wave=(t,power,flight=0)=>{
   for(let i=0;i<weights.length;i++){
     const [u,s]=weights[i];
     const flex=sin(t*4.83-s*5.1+2*u);
     const x=u*(.27+s*.253)+s*s*(.088*flex+.113*power);
     const y=.639-s*(1.414-Math.abs(u)*.176)+s*s*(flex*.06+power*.322-flight*.31);
     const z=.167+s*(.356+.076*sin(12*u+s*4-t*4.1))+s*s*(.128*flex+.67*power-flight*.39);
     position.setXYZ(i,x,y,z);
   }
   position.needsUpdate=true;geo.computeVertexNormals();
 };
 return cape;
}
// A thin rim faces the lens behind the silhouette. Signed distance profiles
// keep the outer arcs vivid even in daylight without covering the armour.
function spiritFire(parent){
 const geometry=new T.PlaneGeometry(1,1);
 const mat=new T.ShaderMaterial({
   transparent:true,side:T.DoubleSide,depthWrite:false,
   uniforms:{hi:{value:new T.Color()},lo:{value:new T.Color()},fade:{value:0},t:{value:0},style:{value:0}},
   vertexShader:`varying vec2 p;
   void main(){
     p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
   fragmentShader:`
   varying vec2 p;
   uniform float fade,t,style;
   uniform vec3 hi,lo;
   float h(vec2 p){
     vec3 p3=fract(p.xyx*.1031);
     p3+=dot(p3,p3.yzx+33.33);
     return fract((p3.x+p3.y)*p3.z);
   }
   float vnoise(vec2 p){
     vec2 b=floor(p),f=fract(p);f=f*f*(3.-2.*f);
     return mix(mix(h(b),h(b+vec2(1.,0.)),f.x),
       mix(h(b+vec2(0.,1.)),h(b+1.),f.x),f.y);
   }
   void main(){
     float y=p.y,x=p.x*2.-1.;
     vec2 q=vec2(x*3.1,y*3.8-t*2.);
     float n=.59*vnoise(q)+.28*vnoise(2.3*q+1.4)+.13*vnoise(4.7*q);
     x+=y*(.24*sin(7.2*y+t*2.)+.59*(n-.5));
     float d=.84-.86*y-abs(x)*.91+(n-.43)*.98;
     float rim=1.-smoothstep(.018,.103,abs(d-.071));
     float plume=smoothstep(.0,.088,d)*smoothstep(0.,.105,y)*(1.-smoothstep(.76,1.,y));
     float vein=pow(.5+.5*cos(x*14.+4.1*n+y*6.-t*2.),6.);
     vec3 col=mix(lo,hi,smoothstep(.075,.57,d)*.8)*1.25;
     col+=hi*(.91*rim+.68*vein);
     if(style==1.)col=mix(vec3(.091,.003,.026),lo*1.78,(1.-smoothstep(.04,.48,d)))+
       hi*(rim*1.83+vein*.43);
     if(style==2.)col=mix(vec3(.073,.117,.43),vec3(.78,1.,1.3),rim+.66*vein);
     gl_FragColor=vec4(col,fade*plume*min(1.,.74+rim));
     #include <colorspace_fragment>
   }`
 });
 return brush(parent,geometry,mat);
}
// A short world-space wake bends around a turn instead of rotating like a
// rigid prop. Sample the recent flight path and taper both glowing edges.
class FlightWake{
  constructor(root){
    this.nodes=[];this.pool=Array.from({length:28},()=>({}));
    this.point=v3();
    this.rays=[-1,1].flatMap(side=>[0,1].map(core=>{
      const strip=ribbon(root,()=>this.point,'#ffffff',1,.5,21);
      strip.visible=false;
      return {side,core,strip};
    }));
  }
  update(t,nav,form,calm){
    const p=nav?.position,h=this.nodes;
    if(!nav?.flying||!form||calm){
      for(const r of this.rays)r.strip.visible=false;
      while(h.length)this.pool.push(h.pop());
      return;
    }
    if(h.length&&(t<h[0].t||t-h[0].t>.12||Math.hypot(h[0].x-p.x,h[0].z-p.z)>3)){
      while(h.length)this.pool.push(h.pop());
    }
    if(!h.length||t-h[0].t>=.009){
      const q=this.pool.pop()||h.pop();
      q.x=p.x;q.y=p.y;q.z=p.z;q.t=t;q.a=nav.heading;
      h.unshift(q);
    }
    const c=cos(nav.heading),s=sin(nav.heading);
    const a=clamp((nav.cruise-.13)*1.28),dt=Math.min(.205,t-h.at(-1).t);
    for(const {strip,side,core} of this.rays){
      strip.visible=a>.035&&h.length>2;
      if(!strip.visible)continue;
      strip.material.color.set(core?form.s.light:form.s.dark).multiplyScalar(core?2.2:1.85);
      strip.material.opacity=a*(core?.78:.47);
      let i=0;
      strip.rebuild((u,j)=>{
        const at=t-dt*u;
        while(i<h.length-2&&h[i+1].t>at)i++;
        const f=h[i],g=h[i+1],k=clamp((f.t-at)/Math.max(1e-5,f.t-g.t));
        const span=side*(.365+.25*u+.05*sin(t*9-u*3+side));
        const dx=mix(f.x,g.x,k)-p.x+span*cos(f.a),dz=mix(f.z,g.z,k)-p.z-span*sin(f.a);
        const size=(core?.022:.072)*(1-u)*(.84+.22*sin(t*21-u*8))*j;
        return this.point.set(c*dx-s*dz+side*size*.6,.84+mix(f.y,g.y,k)-p.y+size+.084*sin(t*8-u*5+side),s*dx+c*dz+.25);
      });
    }
  }
}
export class Champion{
 constructor(scene,wandModel){
   const root=this.root=layer(scene);root.name='星铠术士';root.visible=false;
   const part=workshop();
   Object.assign(this,shell(root,part));this.cape=mantle(this.body);
   this.limbs=[limbs(root,part,-1),limbs(root,part,1)];
   this.sword=makeBlade(root,true);this.katana=makeBlade(root,false);
   this.wand=wandModel?.clone(true);
   this.emitter=layer(root);this.muzzle=v3();
   if(this.wand){
     this.wand.scale.setScalar(1.82);root.add(this.wand);
     this.wand.visible=false;this.wandTip=this.wand.getObjectByName('Tip');
   }
   this.pin=spark(this.emitter,'#d7ffff',.229,2.3,.8);
   this.halo=aura(this.emitter,'#139dff',.48,2,.58);
   this.emitter.visible=false;
   this.pace=0;this.phase=0;this.air=0;this.vx=0;this.vz=0;
   this.wake=new FlightWake(root);
   const shadow=brush(root,new T.CircleGeometry(.63,28),new T.MeshBasicMaterial({color:0x122145,transparent:true,opacity:.23,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
   shadow.rotation.x=-PI*.5;shadow.position.y=.021;shadow.scale.y=.61;
   this.shadow=shadow;
   this.charge=layer(root);this.orb=vortex(this.charge,'#dcffff','#1085ff',0,7);
   this.sun=spark(this.charge,'#e4ffff',2.34,1.34,.4);this.glow=aura(this.charge,'#1296ff',3.82,1.97,.44);
   this.fragments=shardCloud(this.charge,59,843,'#ffffff','#75e8ff',.63);
   this.ember=layer(root);
   this.wings=Array.from({length:9},(_,i)=>{
     const a=i*TAU/9,p=layer(this.ember);
     const jet=spiritFire(p);jet.position.y=1.24;
     jet.scale.set(.94,2.65+.67*sin(4.22*i),1);
     const bolt=electric(p,v3(),v3(.1,2,0),i%2?'#edffff':'#249eff',i%2?'#268bff':'#525afe',i+73,.018,.86,2);
     return {p,jet,bolt,a};
   });
   this.circle=disk(this.ember,'#ffae27',.86,.022,2.4);
   this.circle.position.y=.057;
   this.seal=disk(this.ember,'#effaff',.72,.012,2.1);this.seal.position.y=.096;
   this.streams=Array.from({length:7},(_,i)=>{
     const pivot=layer(this.ember),width=i%2?.016:.032;
     const strip=ribbon(pivot,(u,j)=>{
       const r=(.7+.18*i/7+.41*sin(PI*u))+.21*u;
       const a=u*(1.4+i*.13)*PI;
       return v3(r*cos(a),.051+u*2.16+j*width*sin(PI*u),r*sin(a));
     },'#ccf6ff',1.61,.73,47);
     return {strip,pivot};
   });
 }
 pose(t,s,age,charge,view,calm=false,play=null){
   const id=s.id,live=age>=0,sword=id==='excalibur',fast=id==='shura',disc=id==='kiDisc';
   const beam=['kame','galick','finalFlash'].includes(id),final=id==='finalFlash';
   const power=formIds.includes(id),bomb=id==='spiritBomb',clock=id==='worldStop',high=sword||bomb||power||clock;
   const nav=play?.nav,roaming=!!nav,wield=!!play?.wand;
   const gait=roaming&&(!play.action||play.moving);
   const breath=roaming&&!calm?.018*sin(t*2.7):0;
   if(roaming){
     const dx=nav.position.x-this.ox,dz=nav.position.z-this.oz;
     const moved=Math.hypot(dx,dz),a=nav.heading,dt=play.dt;
     const speed=moved>0&&moved<1&&dt>0?moved/dt:0;
     const pace=nav.grounded?clamp(speed/7.51):0;
     this.pace=damp(this.pace,pace,14,dt);
     if(speed>.09){
       this.vx=damp(this.vx,(dx*cos(a)-dz*sin(a))/moved,15,dt);
       this.vz=damp(this.vz,(dx*sin(a)+dz*cos(a))/moved,15,dt);
     }
     this.ox=nav.position.x;this.oz=nav.position.z;
     this.phase+=Math.min(.62,speed*dt*mix(2.91,1.79,pace));
     this.air=damp(this.air,nav.grounded?0:1,17,dt);
   }
   const pace=gait?this.pace:0,air=roaming?this.air:0;
   const walking=roaming&&!play.action,swim=cos(this.phase),tread=sin(this.phase);
   this.charging=!walking;
   const cast=walking&&age>=0?smooth(age/.09)*(1-smooth((age-Math.min(s.hit+.04,.49))/.37)):0;
   const aim=walking?Math.max(cast,charge*.72,play.tracked?.65:0):0;
   const wandAim=wield?.35+.65*aim:0;
   const pitch=nav?.pitch||0;
   const flight=walking?(nav.flightBlend||0):0,cruise=flight*(nav?.cruise||0);
   const rush=cruise*clamp(-this.vz,0,1)*(1-aim*.72);
   this.wake.update(t,nav,play?.form,calm);
   const raise=walking?0:live?1:smooth(Math.min(1,charge*1.65));
   const strike=walking?0:live?smooth((age-.022)/(sword?.352:fast?.158:.217)):0;
   const settle=live?smooth((age-(beam?1.67:1.09))/.65):0;
   const wind=raise*(1-strike),release=strike*(1-settle),lean=beam||fast?release*.23:power?-.097*release:release*.155;
   const bendK=.89*wind+.53*release;
   const lift=power?.11*release:0;
   const hip=v3(.046*tread*pace,1.032-.13*bendK+lift+breath+.068*pace*(Math.abs(swim)-.79)-air*.092,.086*wind-.111*release);
   hip.y+=flight*(.088+(calm?0:.037*sin(t*3.35)));
   const twist=(fast?wind*-.69+release*.94:beam&&!final?-.58*wind:0)+.16*swim*pace+.227*aim+.1*rush;
   this.waist.position.copy(hip);this.waist.rotation.y=twist*.5;
   this.body.position.copy(hip);this.body.rotation.set(lean+pace*.145+cast*.094+air*.087-.83*rush-.076*flight,twist,
     (fast?-.071*wind:0)-this.vx*(.072*pace+.49*cruise),'YXZ');
   this.cape.wave(t,Math.min(1.2,release+.81*pace+.6*air+.53*cruise+(play?.form ? .13:0)),rush);this.head.position.set(0,.787,-.036);
   this.head.rotation.set(-.052-.07*wind+.52*pitch-.088*pace+.59*rush,-.89*twist,.18*this.vx*cruise);
   this.shadow.material.opacity=(.28-lift)*(1-air);
   this.shadow.position.y=.021-(play?.height||0);
   this.body.updateMatrix();
   const swordUp=v3(0,2.36,-.16),swordEnd=v3(.055,1.087,-.881);
   const great=swordUp.clone().lerp(swordEnd,strike).lerp(v3(.37,1.2,-.41),settle);
   const gripPos=great.clone().lerp(v3(.34,1.23,-.56),1-raise);
   const angle=live?mix(-.13,1.83,strike)-.8*settle:mix(1.12,-.13,raise);
   const katanaStart=v3(-.38,1.04,-.411),katanaEnd=v3(.836,1.744,-.501);
   const arc=katanaStart.clone().lerp(katanaEnd,strike);arc.z-=sin(PI*strike)*.622;
   const prep=final?v3(.02,1.512,-.345):v3(.612,1.193,-.445);
   const center=prep.clone().lerp(v3(0,1.537,-1.095),strike);
   this.sword.visible=sword;this.katana.visible=fast;
   if(this.wand)this.wand.visible=wield;
   this.emitter.visible=false;
   if(sword){
      this.sword.position.copy(gripPos);this.sword.scale.setScalar(.264);
      this.sword.rotation.set(-angle,0,-.04-.14*settle,'YXZ');
      this.sword.step(t,raise*(1-settle));
   }
   if(fast){
      this.katana.position.copy(arc);this.katana.scale.setScalar(.234);
      const theta=mix(1.71,-1.04,strike);
      this.katana.rotation.set(-.21,-.58+.82*strike,theta,'YXZ');
      this.katana.step(t,raise*(1-settle));
   }
   for(const leg of this.limbs){
     const {sign:d,shoulder,arm,gauntlet,elbow,hand,thigh,shin,foot}=leg;
     const footP=v3(d*(.29+.143*bendK),.153+lift,d*(.14+.18*bendK));
     if(roaming){
       const step=d*swim*.49*pace;
       const raiseFoot=Math.max(0,d*tread)*pace*.314;
       const stand=v3(.215*d+step*this.vx,.153+raiseFoot,step*this.vz+d*.054*(1-pace));
       stand.y+=air*(d>0?.337:.095);stand.z-=air*(d>0?.286:-.29);
       if(flight>0){
         stand.lerp(v3(.206*d-.25*this.vx*cruise,.225+(d>0?.13:.035)+.23*rush,
           .16+(d>0?-.2:.068)+.58*rush),flight);
       }
       footP.lerp(stand,walking?1:Math.max(pace,air));
       if(nav.grounded&&!play.fluid){
         const c=cos(nav.heading),s=sin(nav.heading),p=nav.position;
         const gx=p.x+footP.x*c+footP.z*s,gz=p.z-footP.x*s+footP.z*c;
         const gy=nav.world.ground(gx,gz,p.y);
         footP.y+=clamp(gy-p.y,-.15,.17);
       }
     }
     const startP=hip.clone().add(v3(.142*d,-.035,0));
     const knee=bend(startP,footP,v3(.33*d,.19,-1),.461,.457);
     link(thigh,startP,knee);link(shin,knee,footP);
     foot.position.copy(footP);foot.position.y=footP.y-.153;foot.rotation.set(.28*pace*Math.max(0,d*tread)-.1*air,-d*mix(.31,.055,pace),0);
     const upper=v3(.352*d,.55,.006).applyMatrix4(this.body.matrix);
     shoulder.position.copy(upper);shoulder.rotation.z=d*(-.14+.17*wind);
     const palm=v3(.438*d,.971,-.276),neutral=palm.clone();
     if(walking){
       const lift=Math.max(0,-d*swim)*pace;
       palm.set(d*(.428+.035*pace+.197*air),.946+breath+.257*pace+.083*lift+air*(d>0?.24:.38),-.149-.44*d*swim*pace-.091*pace);
       if(flight>0){
         palm.lerp(v3(.595*d,1.03+breath+.07*d,.083),flight);
         palm.lerp(d>0?v3(.31,1.66,-1.124):v3(-.55,1.015,.185),rush);
       }
       if(d>0){
         const extent=wield?wandAim:aim;
         const aimHand=v3(.364-.15*extent,1.264+.287*extent+.54*sin(pitch),-.496-.393*extent*cos(pitch));
         palm.lerp(aimHand,Math.max(extent,wield?.78:0));
       }else if(aim&&s.school!=='wand')palm.lerp(v3(-.326,1.32,-.582),aim*.84);
     }else if(beam){
       palm.copy(center);palm.x+=d*(.175+.037*wind);palm.y+=d*.114*(1-.6*release);
       palm.z+=.146;
       if(final)palm.lerp(v3(d*1.133,1.52,.047),wind);
       palm.lerp(neutral,1-raise);
     }else if(sword){
       palm.copy(gripPos).add(v3(0,d*.115,0).applyQuaternion(this.sword.quaternion));
     }else if(fast){
       palm.copy(d>0?arc:katanaStart);if(d<0)palm.x-=.115;
     }else if(high){
       const top=v3((clock?.943:bomb?.794:.26)*d,clock?2.171:2.365,bomb?-.28:-.207);
       const end=power?v3(.655*d,.973,.017):v3(.305*d,1.01,-.792);
       palm.lerp(top,wind).lerp(end,release);
     }else if(d===1){
       const a=disc?v3(.45,2.422,-.14):id==='hakai'?v3(.294,1.55,-.84):v3(.254,1.932,-.232);
       palm.lerp(a,wind).lerp(v3(.125,1.58,-.929),release);
     }
     const joint=bend(upper,palm,v3(d*.88,-.74,.7),.451,.434);
     link(arm,upper,joint);link(gauntlet,joint,palm);elbow.position.copy(joint);
     hand.position.copy(palm);hand.rotation.set(-.31-wind*.64,d*.31,d*(.41+release*.38));
     if(walking&&d>0){
       this.muzzle.copy(palm);
       if(wield&&this.wand){
         const rod=this.wand,axis=v3(.082*(1-aim),.703*(1-aim)+sin(pitch)*.83,-(.69+.31*aim)*cos(pitch)).normalize();
         if(play.wandRay){
           const direction=play.wandRay.clone().sub(palm);
           if(direction.lengthSq()>.01&&direction.z<-.05)axis.copy(direction).normalize();
         }
         rod.position.copy(palm);rod.quaternion.setFromUnitVectors(yAxis,axis);
         this.muzzle.addScaledVector(axis,(this.wandTip?.position.y||.46)*rod.scale.y);
       }else this.muzzle.y+=.154;
       this.emitter.visible=wield||aim>.061;
       if(this.emitter.visible){
         this.emitter.position.copy(this.muzzle);
         this.emitter.scale.setScalar((wield?.79:1.06)+aim*1.15+.1*sin(t*4));
         this.pin.material.color.set(s.light).multiplyScalar(2.36);
         this.pin.material.rotation=t*.9;
         this.halo.material.color.set(s.dark).multiplyScalar(1.83);
       }
     }
   }
   const ball=beam||bomb||id==='hakai'||id==='beamCannon';
   this.charge.visible=ball&&age<.287&&charge>.01;
   if(this.charge.visible){
     const c=this.charge,c0=bomb?v3(0,3.16,-.027):beam?center:v3(.26,1.712,-.91);
     c.position.copy(c0);c.scale.setScalar((bomb?.71:beam?.268:.167)*(.32+.68*charge)*(1-strike));
     if(this.tint!==id){
       this.tint=id;
       this.glow.material.color.set(s.dark).multiplyScalar(1.72);
       this.sun.material.color.set(s.light).multiplyScalar(1.49);
       this.orb.traverse(o=>{
         const u=o.material?.uniforms;if(u?.hi)u.hi.value.set(s.light);if(u?.lo)u.lo.value.set(s.dark);
       });
     }
     this.orb.animate(t*1.42);this.sun.material.rotation=t*.95;
     this.fragments.step(t,1.68,2.56,'spiral',t*.77);
   }
   const aura=power?s:play?.form?.s;
   this.ember.visible=!!aura;
   if(aura){
     const level=power?(live?.71+.29*release:charge*.63):
       (.58+.08*sin(t*3.23)+.081*pace+.105*cruise)*smooth(play.form.life/.82)*(play.action?.78:1);
     this.flare(t,aura,view,calm,level);
   }
 }
 flare(t,s,view,calm,level){
     const id=s.id;
     const silver=id==='instinct',storm=id==='super2',rip=id==='super4',hot=id==='super3';
     const fill=silver?'#7485fe':storm?'#ffb011':s.dark;
     this.circle.material.color.set(fill).multiplyScalar(2.11);
     this.circle.scale.setScalar(.73+.41*level);this.circle.material.opacity=level;
     this.seal.scale.setScalar(.95+.13*level);this.seal.material.opacity=level;
     for(const {p,jet,bolt,a} of this.wings){
       const r=.63+.22*level+.11*sin(a*5+t*3.45);
       const lateral=cos(a)*r,depth=-.38-.47*(.5+.5*sin(a));
       p.position.set(lateral,.067,depth).applyQuaternion(view);
       p.position.y=.058;
       p.quaternion.copy(view);jet.rotation.z=cos(a)*-.09+.042*cos(a*3+t);
       const u=jet.material.uniforms;
       u.hi.value.set(s.light);u.lo.value.set(fill);
       u.style.value=rip?1:silver?2:0;
       u.fade.value=(.63+.37*Math.abs(cos(a)))*level*(silver?.63:rip?.92:.87);u.t.value=t*(silver?.67:1.57)+a*1.37;
       p.scale.set(.886,(.69+.35*level)*(hot?1.43:silver?.84:1),1);
       bolt.visible=!calm&&(storm||silver||rip)&&Math.sin(t*(silver?6:21)+3.4*a)>(storm?.06:.68);
       if(bolt.visible){
         const target=v3(.251*cos(a*3.13),1.54+sin(3*a)*.56,0);
         bolt.position.z=.87;bolt.strike(nil,target,t,(storm?.024:.013)*level);
       }
     }
     for(const [i,{strip,pivot}] of this.streams.entries()){
       const n=silver?7:rip?5:hot?4:storm?1:id==='super1'?0:3;
       pivot.visible=i<n;
       if(!pivot.visible)continue;
       pivot.rotation.y=i*TAU/n+t*(silver?1.73:rip?-5.1:3.3);
       pivot.scale.setScalar((.83+.21*level)*(1+.027*sin(t*2.3+i*2.4)));
       pivot.scale.y*=.9+.38*sin(i*1.51)+.1*sin(t*4+i);
       strip.material.color.set(i%2?s.light:rip?'#fa1435':silver?'#4a89ff':s.dark).multiplyScalar(1.96);
       strip.material.opacity=(silver?.86:.53)*level;
     }
 }
}
