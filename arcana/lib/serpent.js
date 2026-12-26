import * as T from 'three';
import {v3,tint,TAU,cos,sin,clamp,smooth} from './utils.js';
import {ribbon} from './vfx-kit.js';

// A skinned spine follows the *continuous* projectile curve. Parallel transport
// keeps the fins, whiskers and dorsal ridge stable through almost vertical dives.
export function serpentSpine(parent,head,s,thunder){
  const steps=90,sides=16,stride=sides+1;
  const geo=new T.BufferGeometry();
  const pos=new T.BufferAttribute(new Float32Array((steps+1)*stride*3),3).setUsage(T.DynamicDrawUsage);
  const normal=new T.BufferAttribute(new Float32Array((steps+1)*stride*3),3).setUsage(T.DynamicDrawUsage);
  const uv=[],indices=[];
  for(let i=0;i<=steps;i++)for(let j=0;j<=sides;j++){
    uv.push(i/steps,j/sides);
    const a=i*stride+j;
    if(i<steps&&j<sides)indices.push(a,a+1,a+stride,a+stride,a+1,a+stride+1);
  }
  geo.setAttribute('position',pos);geo.setAttribute('normal',normal);
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:true,toneMapped:false,
    uniforms:{a:{value:tint(s.light,1.17)},b:{value:tint(s.dark,.69)},travel:{value:0},fade:{value:1},bolt:{value:thunder?1:0}},
    vertexShader:`
      varying vec2 xy;
      varying vec3 N,V;
      void main(){
        xy=uv;N=normalMatrix*normal;
        vec4 p=modelViewMatrix*vec4(position,1.0);V=-p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 xy;
      varying vec3 N,V;
      uniform vec3 a,b;
      uniform float travel,fade,bolt;
      void main(){
        vec3 n=normalize(N),v=normalize(V);
        float rim=pow(1.-abs(dot(n,v)),2.6);
        float phi=xy.y*6.283185;
        float w=phi+xy.x*6.-travel*4.;
        float t=xy.x*27.-travel*3.;
        float repeatY=xy.y*11.+.19*sin(t*.64);
        float cell=fract(repeatY)-.5;
        float arc=fract(t-.28*cos(repeatY*3.14159)-1.42*cell*cell);
        float line=(1.-smoothstep(.018,.101,abs(arc-.46)))*(.42+cell*cell);
        float crest=pow(.5+.5*cos(w*4.+sin(w*3.+travel*10.)+xy.x*5.),8.);
        float light=.16+.37*max(0.,n.y)+.1*cos(phi);
        vec3 base=mix(b*.68,a,clamp(light+line*.54+crest*.37,0.,1.));
        vec3 shine=(.55*line+rim*1.35+.36*crest)*a;
        shine+=vec3(.74,.86,1.)*pow(rim,3.)*(.54+bolt*.41);
        gl_FragColor=vec4(base+shine,fade*(.92-.36*pow(xy.x,6.)));
      }`,
  });
  const body=new T.Mesh(geo,mat);body.frustumCulled=false;parent.add(body);
  const joints=Array.from({length:steps+1},()=>({p:v3(),up:v3(),across:v3(),forward:v3(),r:0}));
  const strands=[];
  for(let i=0;i<6;i++){
    const edge=ribbon(parent,()=>v3(),i===0||i===3?'#e7ffff':s.light,i===0?1.48:2.1,i===0?.72:.67,steps);
    edge.frustumCulled=false;strands.push(edge);
  }
  const basis=new T.Matrix4(),N=v3(),p=v3(),d=v3(),sky=v3(0,1,0);
  const unit=Array.from({length:sides+1},(_,j)=>[cos(TAU*j/sides),sin(TAU*j/sides)]);
  return (curve,u,drain=0)=>{
    const trail=(thunder?.57:.65)*(1-.93*drain);
    // Clamp positions to the emergence point. Rings hidden below it have
    // zero radius. This avoids geometry behind the camera and a cut-off tail.
    for(let i=0;i<=steps;i++){
      const f=i/steps,q=u-f*trail,node=joints[i];
      node.p.copy(curve(clamp(q)));
      node.r=(thunder?.77:.61)*Math.pow(1-f,.62)*smooth((q+.01)*10)*(.93+.07*cos(8.4*f-u*6.5));
    }
    for(let i=0;i<=steps;i++){
      const node=joints[i],{p:at,up,across,forward,r}=node;
      d.copy(joints[Math.max(i-1,0)].p).sub(joints[Math.min(i+1,steps)].p);
      if(d.lengthSq()<1e-9)d.copy(i?joints[i-1].forward:curve(u+.001).sub(at));
      forward.copy(d).normalize();
      if(!i){
        across.crossVectors(sky,forward);
        if(across.lengthSq()<1e-6)across.set(1,0,0);
        across.normalize();up.crossVectors(forward,across).normalize();
        basis.makeBasis(across,up,forward);head.quaternion.setFromRotationMatrix(basis);
        head.position.copy(at);head.scale.setScalar((thunder?1.3:1.03)*(.41+.59*smooth(u*8))*(1-.84*drain));
      }else{
        across.copy(joints[i-1].across);across.addScaledVector(forward,-across.dot(forward)).normalize();
        up.crossVectors(forward,across).normalize();
      }
      for(let j=0;j<=sides;j++){
        const [x,y]=unit[j],idx=stride*i+j;
        N.copy(up).multiplyScalar(x).addScaledVector(across,y);
        p.copy(at).addScaledVector(N,r);
        pos.setXYZ(idx,p.x,p.y,p.z);normal.setXYZ(idx,N.x,N.y,N.z);
      }
    }
    mat.uniforms.travel.value=u+drain*.42;
    pos.needsUpdate=normal.needsUpdate=true;
    for(let m=0;m<strands.length;m++){
      const sign=m%2?-1:1;
      strands[m].rebuild((f,edge)=>{
        const i=Math.round(f*steps),node=joints[i],radius=node.r;
        const n=node.p.clone();
        if(m===0){
          const crest=(i%5)/5;
          const scale=edge>0?1.42+.58*crest:.94;
          return n.addScaledVector(node.up,radius*scale).addScaledVector(node.forward,-.75*radius*(scale-.94));
        }
        const angle=m<3?sign*.96:sign*(1.52+f*(m===3?7.3:10.9)-u*3.91+m*.81);
        const extent=radius*(m<3?1.04:1.34+.26*sin(f*11+m+u*7))+.05*radius*edge;
        return n.addScaledVector(node.up,extent*cos(angle)+edge*radius*.041).addScaledVector(node.across,extent*sin(angle));
      });
    }
  };
}
