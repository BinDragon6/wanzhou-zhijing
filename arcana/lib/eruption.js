import * as T from 'three';
import {volume} from './fire-volume.js';
import {v3,tint,color,clamp,smooth,PI,TAU,sin,cos,random,rng,mix,ease,pulse} from './utils.js';
import {form,rod,tube,ribbon,aura,spark,needle,ico,sphere,layer,fade,luminous,flame,sigil,disk,shardCloud,flashBeam,electric,vortex,flowOrb} from './vfx-kit.js';
// All clouds use the same mesh and a world-relative animated density field.
// The hot-side highlight changes to cool soot as each lobe loses its heat.
const puff=new T.IcosahedronGeometry(1,3);puff.userData.shared=true;
const uvhash=`
float hash(vec3 p) {
  p=fract(p*.1031);
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
float noise(vec3 v){
  vec3 i=floor(v);vec3 f=fract(v);f=f*f*(3.-2.*f);
  return mix(
    mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),
    f.z);
}
float octave(vec3 v){return .55*noise(v)+.265*noise(v*2.15)+.13*noise(v*4.4)+.065*noise(v*8.88);}
`;
export function gas(g,shade,index){
  const m=new T.ShaderMaterial({
    uniforms:{time:{value:0},heat:{value:1},opacity:{value:1},offset:{value:index*4.13},smoke:{value:shade}},
    transparent:true,depthWrite:false,side:T.FrontSide,
    vertexShader:`
      uniform float time,offset;
      varying vec3 p,N,E;
      `+uvhash+`
      void main(){
        p=position*2.13+vec3(offset,-time*.72,.36*time);
        float bumps=noise(p)+.43*noise(p*2.23);
        vec4 mv=modelViewMatrix*vec4(position*(.72+.37*bumps),1.);
        N=normalMatrix*normal;E=-mv.xyz;
        gl_Position=projectionMatrix*mv;
      }
    `,
    fragmentShader:`
      varying vec3 p,N,E;
      uniform vec3 smoke;
      uniform float heat,time,opacity;
      `+uvhash+`
      void main(){
        vec3 n=normalize(N);
        float f=octave(p*1.35+vec3(.0,-time*.31,0.));
        float f2=noise(p*7.3+f);
        float rim=pow(max(0.,1.-abs(dot(normalize(E),n))),1.35);
        float lum=clamp(.44+.53*dot(n,vec3(-.41,.82,.38))+.21*f2,.0,1.);
        float k=f*1.08+heat-.83+.12*(1.-n.y)+.18*rim;
        vec3 c=smoke*(.28+lum*.93+f*.37);
        c=mix(c,vec3(.41,.032,.012),smoothstep(.08,.33,k));
        c=mix(c,vec3(1.7,.128,.007),smoothstep(.27,.59,k));
        c=mix(c,vec3(3.6,1.,.044),smoothstep(.54,.81,k));
        c=mix(c,vec3(4.4,3.1,.9),smoothstep(.83,1.04,k));
        c+=max(.0,heat-.27)*rim*vec3(1.,.21,.002);
        float vanish=smoothstep(.025,.42,opacity+f*.47-.32);
        vanish*=smoothstep(.01,.78,abs(dot(normalize(E),n))+.53*(f-.53))*.56;
        vanish*=smoothstep(.12,.68,f)*opacity;
        if(vanish<.035)discard;
        gl_FragColor=vec4(c,vanish);
        #include <colorspace_fragment>
      }
    `
  });
  const o=new T.Mesh(puff,m);g.add(o);return o;
}
export function eruption(tl){
  const {s,hit,at,ground,dir,boost=0}=tl.e;
  const nova=s.id==='nova',meteor=s.id==='meteor';
  const base=at.clone();base.y=ground+.05;
  const rand=rng(104+boost),scale=(nova?.96:meteor?.77:.48)*(1+.082*boost);
  if(nova){
    tl.add(0,hit+.49,(g)=>{
      g.position.copy(base);
      const rings=[];
      for(let i=0;i<4;i++){
        const p=layer(g,v3(0,.28+i*2.22,0));
        const r=3.53+.66*i+boost*.25;
        sigil(p,i%2===0?'#ff9b2a':'#ffd27d',r,0,2.65);
        sigil(p,'#ff4221',r*.76,i%2+1,2.0);
        disk(p,'#ff6422',r*1.08,.008,3.5);
        rings.push(p);
      }
      const centre=layer(g,v3(0,4.35,0));
      const circle=sigil(centre,'#ff7632',5.4,0,2.02,.96);circle.rotation.x=0;
      const pentagram=sigil(centre,'#ffb451',4.03,3,2.64,.94);pentagram.rotation.x=0;
      const core=vortex(g,s.light,s.dark,1,9);
      const star=aura(g,'#ff822e',13,2,.72);
      const rays=shardCloud(g,172,285,s.light,s.dark,1.7);
      const rods=[];
      for(let i=0;i<12;i++){
        const a=i*TAU/12;
        const p=v3(4.1*cos(a),.12,4.1*sin(a));
        rods.push(rod(g,p,p.clone().add(v3(0,14,0)),.022,i%3===0?s.light:s.dark,2.92,.89));
      }
      return (q,b,t,cam)=>{
        const prep=clamp(b/hit),release=clamp((b-hit)/.48);
        const fadeOut=1-ease(release);
        for(let i=0;i<rings.length;i++){
          const r=rings[i];r.rotation.y=b*(i%2?1:-1)*(.7+prep*1.54)+i;
          r.scale.setScalar(Math.max(.001,ease(prep*1.85-.18*i))*(1+release*.67));
          r.position.y=.19+i*(1.96+.48*sin(2*prep))+.16*sin(3*t+i);
          r.rotation.x=.05*Math.sin(2*t+i);
          fade(r,fadeOut);
        }
        centre.quaternion.copy(cam.quaternion);
        centre.scale.setScalar(Math.max(.001,ease((prep-.17)*1.75))*(1+.26*release));
        circle.rotation.z=t*1.06;pentagram.rotation.z=-t*1.4;
        fade(centre,fadeOut);
        core.position.set(0,4.25+sin(3*b)*.48,0);core.animate(t*1.58);
        core.scale.setScalar(.02+ease(prep)*1.19+release*2);
        core.visible=release<.21;
        star.position.copy(core.position);star.material.opacity=prep*.67*fadeOut;
        rays.step(t,5.1,9.8,t,'rise');rays.material.opacity=fadeOut;
        for(let i=0;i<rods.length;i++)rods[i].material.opacity=(.21+.61*clamp((prep-.41)*2))*fadeOut*(.61+.39*cos(i+t*5));
      };
    });
    tl.add(hit-.195,1.24,g=>{
      const beams=[];
      for(let j=0;j<4;j++){
        const x=base.x+(j>0?1.8*cos(2.09*j):0),z=base.z+(j>0?1.8*sin(2.09*j):0);
        const p=v3(x,base.y,z),q=v3(x,base.y+50,z);
        const beam=flashBeam(g,p,q,'#fff9ae','#ff4a13',.4);
        beams.push([beam,p,q,j===0?1.42:.19]);
      }
      const bolts=[];
      for(let i=0;i<6;i++){
        const a=TAU*i/6,f=base.clone().add(v3(0,16,0)),end=base.clone().add(v3(5.4*cos(a),0,5.4*sin(a)));
        const bolt=electric(g,f,end,'#ffdb56','#ff5c36',325+i,.052,2.41,3);bolts.push([bolt,f,end]);
      }
      return (q,b,t)=>{
        const u=clamp((b-.18)/.41),rise=clamp(b/.195);
        const opacity=clamp((1-q)*2.3)*rise;
        for(const [beam,p,end,w] of beams)beam.update(p,end,w*(.21+ease(u))*opacity,opacity);
        for(const [bolt,p,end] of bolts){bolt.strike(p,end,t,.065*opacity);fade(bolt,opacity)}
      };
    });
  }
  if(meteor)tl.add(0,hit+.25,g=>{
    const rock=form(g,new T.DodecahedronGeometry(1.33,1),'#5d2820',.86,1,true);
    const edges=new T.LineSegments(new T.WireframeGeometry(rock.geometry),new T.LineBasicMaterial({color:tint(s.light,1.83),transparent:true,opacity:.87}));g.add(edges);
    const glow=aura(g,s.dark,8,2.1,.9);
    const tail=layer(g);
    for(let i=0;i<9;i++){
      const r=rand()*1.05,a=TAU*rand();
      const end=v3(-4.6*cos(.21)+cos(a)*r,8.6+rand()*4.7,-1.5+sin(a)*r);
      rod(tail,v3(cos(a)*r,-.3,sin(a)*r),end,.27+.48*rand(),i%3?s.dark:s.light,2,.55,true);
    }
    return (q,b,t)=>{
      const u=clamp(b/hit);
      g.position.copy(at).add(v3(-9.9,21,-3.2).multiplyScalar(1-u*u));
      rock.rotation.set(b*2.6,b*4.1,t*.87);edges.rotation.copy(rock.rotation);
      g.scale.setScalar(.35+.81*ease(u));fade(g,1-ease((b-hit)/.25));
    };
  });
  tl.add(hit,3.8,g=>{
    g.position.copy(base);g.scale.setScalar(scale);
    const plume=volume(g,nova?1:meteor?.76:.27);
    const core=flowOrb(g,s.light,s.dark,1);core.position.y=1.18;
    const flames=[];
    for(let j=0;j<8;j++){
      const a=j*TAU/8;
      const f=flame(g,s.light,s.dark);
      f.position.set(3.55*cos(a),1.86,3.55*sin(a));
      flames.push(f);
    }
    const embers=shardCloud(g,nova?392:175,934,s.light,s.dark,1.38);
    const fallout=shardCloud(g,119,814,'#ffe985','#ff5913',1.36,1);
    const billow=aura(g,'#ee370c',18,1.43,.66);billow.position.y=2.17;
    return (q,b,t,camera)=>{
      const t0=ease(b/.34),grow=ease(b/1.3);
      plume(b,camera);
      core.material.uniforms.t.value=t*.94;
      core.scale.set(2.52*t0,3.5*t0,2.49*t0);core.position.y=.95+grow*1.7;
      core.visible=b<.29;
      for(let j=0;j<flames.length;j++){
        const f=flames[j];f.quaternion.copy(camera.quaternion);
        const k=ease(b/.3)*clamp((2.26-b)/1.07);
        f.scale.set(2.37*k,(2.33+1.08*cos(j*1.96))*k,1);
        f.material.uniforms.t.value=t*1.5+j;
        f.material.uniforms.fade.value=k;
      }
      embers.step(b/1.81,11,9,0,'burst');fallout.step(b/2.33,8,13,0,'burst');
      billow.material.opacity=.55*clamp((2.68-b)/2.19);
    };
  });
  tl.add(hit+.036,2.35,g=>{
    g.position.copy(base);
    const ripples=[],dust=[];
    for(let j=0;j<4;j++){
      const o=disk(g,j===0?'#fffbd9':j%2?s.light:s.dark,1,j===0?.018:.007,j===0?2.84:2);
      ripples.push(o);
    }
    for(let i=0;i<16;i++){
      const o=gas(g,color(i%2?'#b59478':'#a1846e'),i*3.8);o.material.depthWrite=false;
      dust.push(o);
    }
    return (q,b)=>{
      for(let i=0;i<ripples.length;i++){
        const u=clamp((b-i*.06)/1.54),r=(2+12.55*ease(u))*scale;
        const o=ripples[i];o.scale.setScalar(r);
        o.position.y=.19+i*.41+u*u*(1+i*.42);
        o.material.opacity=clamp((1-u)*1.42)*clamp(u*21);
      }
      for(let i=0;i<dust.length;i++){
        const a=TAU*i/16,bg=dust[i],k=random(i+210),u=clamp((b-.19*k)/1.92);
        const d=(2.25+ease(u)*(5.72+1.51*k))*scale;
        bg.position.set(cos(a)*d,.17+.77*u,sin(a)*d);
        const r=(.85+1.43*k)*scale*ease(u*6);
        bg.scale.set(r,r*(.36+u*.43),r);
        bg.material.uniforms.time.value=b*1.13;
        bg.material.uniforms.heat.value=.29*clamp(1-u*5);
        bg.material.uniforms.opacity.value=.8*clamp((1-u)*1.52);
      }
    };
  });
}
