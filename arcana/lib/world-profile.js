import {Group} from 'three';

// Only visual layers go here. Colliders, structures and damage stay in the
// persistent world. Build the other detail level only on a quality change.
export function scenery(ctx,build,perQuality=false){
  if(!ctx.mobile)return build(ctx,false);
  const cache=new Map();
  let current,palette;
  ctx.detail(lite=>{
    const key=perQuality?ctx.quality:lite;
    if(current?.key===key)return;
    current?.root.removeFromParent();
    if(!cache.has(key)){
      const layer=Object.assign(Object.create(ctx),{
        key,root:new Group(),updates:[],palettes:[],detail:fn=>fn(lite)
      });
      build(layer,lite);
      cache.set(key,layer);
    }
    current=cache.get(key);
    ctx.root.add(current.root);
    if(palette)for(const fn of current.palettes)fn(palette);
  });
  ctx.updates.push((t,dt,cam)=>{for(const fn of current.updates)fn(t,dt,cam)});
  ctx.palettes.push(p=>{palette=p;for(const fn of current.palettes)fn(p)});
}

// Both realms stay cached. Switch their mobile detail variants in place
// without rebuilding terrain, resetting damage or recreating the arena.
export function worldProfile(mobile,quality){
  const changes=[];
  return {
    mobile,
    get quality(){return quality},
    set quality(next){
      if(quality===next)return;
      quality=next;
      for(const update of changes)update(next==='low');
    },
    detail(update){
      update(mobile&&quality==='low');
      if(mobile)changes.push(update);
    },
    shader(material){
      if(!mobile)return;
      this.detail(low=>{
        material.defines??={};
        if(low)material.defines.MOBILE_LOW=1;
        else delete material.defines.MOBILE_LOW;
        material.needsUpdate=true;
      });
    }
  };
}
