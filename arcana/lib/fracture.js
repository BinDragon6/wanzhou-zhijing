// Split the original coloured triangles along three oblique families of
// planes. This runs once while the level loads; no polygon cuts or GL buffers
// are allocated by an explosion. The vertex shader moves an entire building's
// fragments with two RGBA texels per rigid body, including in the shadow pass.
import * as T from 'three';

const scaleByKind={castle:.79,shrine:.91,torii:.72,house:.87,mill:.88,stall:.59,arch:1.08,pillar:.67,lamp:.42,crystal:.73};
const pt=new T.Vector3(),v=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion();
const box=new T.Box3();
const aFloor=Math.floor,abs=Math.abs;
const header=`
attribute float rubbleIndex;
uniform highp sampler2D rubblePose;
vec3 rubbleRotate(vec4 q, vec3 v){
  return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);
}
vec4 rubbleQ(){return texelFetch(rubblePose,ivec2(1,int(rubbleIndex+.5)),0);}
vec3 rubblePoint(vec3 p){
  vec4 loc=texelFetch(rubblePose,ivec2(0,int(rubbleIndex+.5)),0);
  return loc.xyz+rubbleRotate(rubbleQ(),p*loc.w);
}
`;
function driven(material,tex){
  material.onBeforeCompile=shader=>{
    shader.uniforms.rubblePose={value:tex};
    shader.vertexShader=header+shader.vertexShader.replace('#include <begin_vertex>','vec3 transformed=rubblePoint(position);')
      .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=rubbleRotate(rubbleQ(),objectNormal);');
  };
  material.customProgramCacheKey=()=> 'rubble3';
  return material;
}
function interpolate(a,b,t){
  return a.map((x,i)=>x+(b[i]-x)*t);
}
function slice(poly,i,d){
  const minus=[],plus=[];let a=poly.at(-1);
  for(const b of poly){
    const da=a[i]-d,db=b[i]-d;
    if((da<0)!==(db<0)){
      const p=interpolate(a,b,da/(da-db));
      plus.push(p);minus.push(p);
    }
    (db<0?minus:plus).push(b);
    a=b;
  }
  return [minus,plus];
}
function fragment(node,span,parts){
  const g=node.geometry,{position:p,color:c}=g.attributes,index=g.index;
  const n=index?index.count:p.count;
  const base=node.material.color||new T.Color(1,1,1);
  const size=span/Math.max(.1,node.getWorldScale(s).x);
  const bins=new Map();
  function vertex(i){
    if(index)i=index.getX(i);
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    // Skewed planes make different silhouettes at roof, wall and tower cuts.
    return [x,y,z,c?c.getX(i):base.r,c?c.getY(i):base.g,c?c.getZ(i):base.b,
      (x+.17*y-.134*z)/size+.19,(y-.09*x+.145*z)/(size*.81)+.45,(z+.093*y+.18*x)/(size*1.055)+.36];
  }
  function divide(poly,axis,key,split){
    if(poly.length<3)return;
    if(axis<9){
      let lo=poly[0][axis],hi=lo;
      for(let i=1;i<poly.length;i++){
        const m=poly[i][axis];if(m<lo)lo=m;if(m>hi)hi=m;
      }
      const j=aFloor(lo+1e-6),k=aFloor(hi-1e-6);
      if(k>j){
        const [l,r]=slice(poly,axis,aFloor((j+k)*.5)+1);
        divide(l,axis,key,true);divide(r,axis,key,true);return;
      }
      return divide(poly,axis+1,key*1024+j+512,split);
    }
    let part=bins.get(key);
    if(!part){
      part={src:node,data:[],center:new T.Vector3(),lo:new T.Vector3(Infinity,Infinity,Infinity),
        hi:new T.Vector3(-Infinity,-Infinity,-Infinity),scale:1,active:false,sleep:false,
        p:new T.Vector3(),v:new T.Vector3(),spin:new T.Vector3(),r:new T.Quaternion()};
      bins.set(key,part);parts.push(part);
    }
    const add=a=>{
      part.data.push(a[0],a[1],a[2],a[3],a[4],a[5]);
      pt.set(a[0],a[1],a[2]);part.lo.min(pt);part.hi.max(pt);
    };
    const a=poly[0];
    for(let i=2;i<poly.length;i++){add(a);add(poly[i-1]);add(poly[i])}
    // Give cut wall/roof boundaries a dark, rough cross-section. Fine trim
    // and intact uncut solids already have their own side walls.
    if(!split)return;
    const b=poly[1],d=poly[2];
    v.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).cross(pt.set(d[0]-a[0],d[1]-a[1],d[2]-a[2]));
    if(v.lengthSq()<.00001)return;
    v.setLength(-size*.105);
    for(let j=0;j<poly.length;j++){
      const u=poly[j],w=poly[(j+1)%poly.length];
      if((w[0]-u[0])**2+(w[1]-u[1])**2+(w[2]-u[2])**2<size*size*.022)continue;
      let edge=false;
      for(let k=6;k<9;k++)if(abs(u[k]-Math.round(u[k]))<.000001&&abs(u[k]-w[k])<.000002){edge=true;break}
      if(!edge)continue;
      const back=p=>[p[0]+v.x,p[1]+v.y,p[2]+v.z,p[3]*.53,p[4]*.48,p[5]*.46];
      const ua=back(u),wa=back(w);
      add(u);add(w);add(wa);add(u);add(wa);add(ua);
    }
  }
  for(let i=0;i<n;i+=3)divide([vertex(i),vertex(i+1),vertex(i+2)],6,0,false);
}
export function fracture(scene,block){
  const parts=[];
  for(const mesh of block.meshes)fragment(mesh,scaleByKind[block.kind]||.78,parts);
  if(!parts.length)throw Error('No triangles in '+block.name);
  let n=0;
  for(const part of parts)n+=part.data.length/6;
  const pos=new Float32Array(n*3),rgb=new Float32Array(n*3),ids=new Float32Array(n);
  let j=0;
  for(let i=0;i<parts.length;i++){
    const f=parts[i],a=f.data,center=f.center.copy(f.lo).add(f.hi).multiplyScalar(.5);
    f.extent=f.hi.sub(f.lo).multiplyScalar(.5);
    f.extent.set(Math.max(.035,f.extent.x),Math.max(.035,f.extent.y),Math.max(.035,f.extent.z));
    f.weight=Math.max(.008,f.extent.x*f.extent.y*f.extent.z);
    f.index=i;
    for(let t=0;t<a.length;t+=6){
      const k=j*3;
      pos[k]=a[t]-center.x;pos[k+1]=a[t+1]-center.y;pos[k+2]=a[t+2]-center.z;
      rgb[k]=a[t+3];rgb[k+1]=a[t+4];rgb[k+2]=a[t+5];ids[j++]=i;
    }
    f.data=f.lo=f.hi=null;
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(pos,3));
  g.setAttribute('color',new T.BufferAttribute(rgb,3));
  g.setAttribute('rubbleIndex',new T.BufferAttribute(ids,1));
  g.computeVertexNormals();
  const values=new Float32Array(parts.length*8);
  const tex=new T.DataTexture(values,2,parts.length,T.RGBAFormat,T.FloatType);tex.needsUpdate=true;
  const mat=driven(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),tex);
  const mesh=new T.Mesh(g,mat);
  mesh.customDepthMaterial=driven(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide}),tex);
  mesh.name=block.name+' · 残片';mesh.visible=false;mesh.castShadow=mesh.receiveShadow=true;
  g.boundingSphere=block.box.getBoundingSphere(new T.Sphere());g.boundingSphere.radius+=32;
  scene.add(mesh);
  let mass=0;
  function write(f){
    const i=f.index*8;
    f.p.toArray(values,i);values[i+3]=f.scale;f.r.toArray(values,i+4);
  }
  function home(){
    let owner;
    for(const f of parts){
      if(owner!==f.src){
        owner=f.src;owner.updateWorldMatrix(true,false);owner.matrixWorld.decompose(pt,q,s);
      }
      f.active=false;f.sleep=false;f.scale=s.x;
      f.p.copy(f.center).applyMatrix4(owner.matrixWorld);f.r.copy(q);f.v.set(0,0,0);
      write(f);
    }
    tex.needsUpdate=true;
  }
  for(const f of parts)mass+=f.weight;
  home();
  return {mesh,tex,parts,write,home,mass};
}
