import {batchScenery} from './mobile-geometry.js';
import {life} from './world-life.js';
import {monuments} from './world-landmarks.js';
import {forest} from './world-flora.js';
import {town} from './world-town.js';
import {river} from './world-water.js';
import * as T from 'three';
import {ground,land,isWater,waterLevel,bounds,locations,bridges,riverX,riverWidth,path,nearestLocation,areaName} from './world-math.js';
import {lighting} from './world-sky.js';
import {terrain} from './world-ground.js';
import {worldProfile,scenery} from './world-profile.js';

export function createWorld(scene,{quality='high',mobile=false}={}) {
  const root=new T.Group();root.name='风行原野';scene.add(root);
  const ctx=Object.assign(worldProfile(mobile,quality),{root,scene,time:{value:0},night:{value:0},colliders:[],palettes:[],updates:[]});
  ctx.structures=[];ctx.canopies=[];
  // A block owns exactly the meshes and the collision volumes built between
  // these two calls. Window lights, blades and glow cease with their source.
  ctx.block=(kind,name)=>{
    const start=root.children.length,solid=ctx.colliders.length;
    return ()=>ctx.structures.push({kind,name,nodes:root.children.slice(start),solids:ctx.colliders.slice(solid)});
  };
  ctx.solid=(x,z,r,height,kind,y=land(x,z))=>ctx.colliders.push({x,z,r,height,kind,y});
  const setTimeOfDay=lighting(ctx);
  scenery(ctx,terrain,true);river(ctx);town(ctx);monuments(ctx);forest(ctx);life(ctx);
  if(mobile)batchScenery(ctx);
  setTimeOfDay('day');
  return {id:'plains',name:'风行原野',spawn:'court',root,ground,land,isWater,waterLevel,bounds,locations,bridges,riverX,riverWidth,path,nearestLocation,areaName,
    mobile,get quality(){return ctx.quality},set quality(next){ctx.quality=next},
    colliders:ctx.colliders,canopies:ctx.canopies,structures:ctx.structures,setTimeOfDay,ambience:ctx.ambience,
    update(t,dt,camera) {
      ctx.time.value=t;
      for(const fn of ctx.updates)fn(t,dt,camera);
    }};
}
