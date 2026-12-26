import {MeshLambertMaterial} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {assetUrl,fetchBytes,inflateBytes} from './assets.js';
const names=['dummy','wand','sentinel','chest','eclipse-owl'];
function decode(data){
  const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(data):Uint8Array.from(atob(data),c=>c.charCodeAt(0));
  return inflateBytes(bytes);
}
// Keep paired materials so a live quality change can restore the original PBR.
const pairs=new WeakMap();
export function modelMaterial(m,lite){
  if(!m.isMeshStandardMaterial&&!pairs.has(m))return m;
  if(lite===!!m.isMeshLambertMaterial)return m;
  let next=pairs.get(m);
  if(!next){
    const {color,emissive,emissiveIntensity,map,vertexColors,flatShading,transparent,opacity,side,name,alphaTest,depthWrite}=m;
    next=new MeshLambertMaterial({color,emissive,emissiveIntensity,map,vertexColors,flatShading,transparent,opacity,side,name,alphaTest,depthWrite});
    pairs.set(m,next);pairs.set(next,m);
  }
  next.color.copy(m.color);next.emissive.copy(m.emissive);next.emissiveIntensity=m.emissiveIntensity;
  next.userData=m.userData;
  return next;
}
export function cloneRigMaterial(m){
  return m.isMeshLambertMaterial&&pairs.has(m)?modelMaterial(pairs.get(m).clone(),true):m.clone();
}
export function setModelDetail(root,lite,materials){
  root.traverse(o=>{
    if(!o.isMesh||o.material.isMeshPhysicalMaterial||!pairs.has(o.material)&&!o.material.isMeshStandardMaterial)return;
    const m=o.material;
    o.material=modelMaterial(m,lite);
    if(materials&&m!==o.material){
      const i=materials.indexOf(m);
      if(i>=0)materials[i]=o.material;
    }
  });
}
export async function loadModels(progress=()=>{},{lite=false}={}){
  const models={};
  const loader=new GLTFLoader();
  let count=0;
  await Promise.all(names.map(async name=>{
    const packed=window.__ARCANA_ART__?.[name];
    try{
      const b=packed?await decode(packed):await fetchBytes(assetUrl('art/'+name));
      const buffer=b.byteOffset===0&&b.byteLength===b.buffer.byteLength?b.buffer:b.slice().buffer;
      const obj=await loader.parseAsync(buffer,'');
      const group=obj.scene;
      group.traverse(m=>{
        if(!m.isMesh)return;
        m.castShadow=m.receiveShadow=true;
        m.geometry.computeBoundingSphere();
        const mat=m.material;
        if(mat.metalness>.48){mat.metalness=.49;mat.roughness=Math.max(.31,mat.roughness)}
      });
      if(lite)setModelDetail(group,true);
      models[name]=group;
    }catch(e){
      throw Error('模型未能加载 · '+name+' · '+e.message);
    }
    progress(++count/names.length);
  }));
  return models;
}
