import * as T from 'three';

// Collapse sub-pixel details to a common vertex. Reuse the original vertex
// buffers and keep a separate index so high detail is always recoverable.
export function clustered(source,cell){
  const {position}=source.attributes,indices=source.index?.array;
  const count=indices?.length??position.count;
  const remap=new Uint32Array(position.count),cells=new Map();
  for(let i=0;i<position.count;i++){
    const key=Math.round(position.getX(i)/cell)+65536*(Math.round(position.getY(i)/cell)+65536*Math.round(position.getZ(i)/cell));
    let id=cells.get(key);
    if(id===undefined){id=i;cells.set(key,id)}
    remap[i]=id;
  }
  const out=new (position.count<65536?Uint16Array:Uint32Array)(count);
  let n=0;
  for(let i=0;i<count;i+=3){
    const a=remap[indices?indices[i]:i],b=remap[indices?indices[i+1]:i+1],c=remap[indices?indices[i+2]:i+2];
    if(a===b||b===c||a===c)continue;
    out[n++]=a;out[n++]=b;out[n++]=c;
  }
  if(!n||n>=count*.95)return source;
  const geo=new T.BufferGeometry();
  for(const [key,attr] of Object.entries(source.attributes))geo.setAttribute(key,attr);
  geo.setIndex(new T.BufferAttribute(out.slice(0,n),1));
  geo.boundingSphere=source.boundingSphere;geo.boundingBox=source.boundingBox;
  return geo;
}

// A batch keeps each source's transform, bounds and visibility, including
// rotating sails, opened lids and destructible houses. Only the draw is shared.
export function makeBatch(root,items,material,name){
  const unique=new Map();
  let vertices=0,indices=0;
  for(const {geo} of items)if(!unique.has(geo)){
    unique.set(geo,0);
    vertices+=geo.attributes.position.count;indices+=geo.index?.count||0;
  }
  const mesh=new T.BatchedMesh(items.length,vertices,indices,material);
  mesh.name=name;mesh.frustumCulled=false;mesh.sortObjects=false;
  for(const geo of unique.keys())unique.set(geo,mesh.addGeometry(geo));
  for(const part of items){
    part.id=mesh.addInstance(unique.get(part.geo));
    if(!part.owner){
      part.o.updateMatrix();
      mesh.setMatrixAt(part.id,part.o.matrix);
    }
  }
  mesh.onBeforeRender=function(...args){
    for(const {id,o,owner,moving} of items){
      const visible=o.visible&&(!owner||owner.visible&&o.parent.visible&&!o.layers.isEnabled(0));
      this.setVisibleAt(id,visible);
      if(visible&&(owner||moving))this.setMatrixAt(id,o.matrixWorld);
    }
    T.BatchedMesh.prototype.onBeforeRender.apply(this,args);
  };
  root.add(mesh);
  return mesh;
}

export function batchScenery(ctx){
  const sources=new T.Group(),batches=new T.Group(),sets=new Map();
  const nodes=ctx.structures.flatMap(b=>b.nodes).concat(ctx.root.children.filter(o=>o.name==='流云浮岛'));
  for(const o of nodes){
    if(!o.isMesh||o.geometry.index||!o.material.vertexColors)continue;
    const m=o.material,key=m.type+'/'+m.side+'/'+(m.isMeshBasicMaterial?m.uuid:'');
    // Houses share one window material. The pillar lights share a plain white tint.
    const group=o.name==='石柱光环'?'halos':key;
    if(!sets.has(group))sets.set(group,[]);
    sets.get(group).push({o,geo:o.geometry,moving:o.name==='流云浮岛'||o.name==='转动风帆'||o.name.startsWith('星环 · ')});
  }
  for(const items of sets.values()){
    if(items.length<2)continue;
    for(const {o} of items)sources.add(o);
    makeBatch(batches,items,items[0].o.material,'建筑 · '+items[0].o.name);
  }
  ctx.root.add(sources,batches);
  ctx.detail(lite=>{sources.visible=!lite;batches.visible=lite});
}

export function batchRigs(arena){
  const groups=new Map(),geometry=new Map(),root=new T.Group();
  for(const a of [...arena.actors,...arena.chests]){
    if(a.boss)continue;
    const owner=a.root||a.o;
    a.batchParts=[];
    owner.traverse(o=>{
      if(!o.isMesh||o===a.ice)return;
      a.batchParts.push(o);
      const m=o.material;
      if(!geometry.has(o.geometry))geometry.set(o.geometry,clustered(o.geometry,a.big?.115:a.o?.066:.075));
      const key=(m.userData.baseEmit||m.emissive).getHex()+'/'+m.side;
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push({o,owner,geo:geometry.get(o.geometry)});
    });
  }
  for(const items of groups.values()){
    const source=items[0].o.material,mat=source.clone();
    // Three serializes Color objects in userData to numbers on clone.
    const {normal,baseEmit,intensity}=source.userData;
    if(normal){
      mat.color.copy(normal);mat.emissive.copy(baseEmit);mat.emissiveIntensity=intensity;
    }
    makeBatch(root,items,mat,'机关与宝箱');
  }
  arena.scene.add(root);
  return lite=>{
    root.visible=lite;
    for(const items of groups.values())for(const {o} of items){
      if(lite&&!o.userData.tintActive)o.layers.disable(0);else o.layers.enable(0);
    }
  };
}