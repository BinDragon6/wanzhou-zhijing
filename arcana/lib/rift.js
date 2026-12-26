import {clustered} from './mobile-geometry.js';
import * as T from 'three';
import {assetUrl,fetchBytes,inflateBytes} from './assets.js';
import {lighting} from './world-sky.js';
import {WalkLayers} from './traversal.js';
import {makeRenderer} from './rift-mesh.js';
import {v3,clamp} from './utils.js';
import {riftLife} from './rift-life.js';
import {worldProfile} from './world-profile.js';

export const riftLocations=[
  {id:'meridian',name:'铸星大桥',x:-10.08,z:20.1,lookX:-10.08,lookZ:-23,pitch:.174,note:'沿桥进入铸星门，试试用一束气功波打穿城门和街边的工坊。'},
  {id:'clock',name:'星钟市街',x:19.6,z:-57.6,lookX:30.3,lookZ:-43.3,pitch:.17,note:'店招、钟楼和铜管沿街排开。先打掉墙角，再用爆裂魔法震开整面外墙。'},
  {id:'kiln',name:'赤焰熔炉',x:-70.5,z:-44.1,lookX:-70.57,lookZ:-79,pitch:.295,note:'穿过铜门抵达炉心广场。正门和后方的冶炼装置都能被重击拆开。'},
  {id:'dynamo',name:'雷鸣机枢',x:82.43,z:-16.4,lookX:81.9,lookZ:-57.4,pitch:.234,note:'在环形广场试试大范围招式，或用术式顺转·苍把飞散的碎块拉回来。'},
  {id:'skyway',name:'云轨高架',x:-23.7,z:-31.1,lookX:4,lookZ:-43.8,pitch:.142,high:true,note:'沿高架进入工业街。桥面、桥墩和空中连廊都能分段击碎，桥下仍可通行。'},
  {id:'market',name:'南岸集市',x:-88.4,z:52.6,lookX:-66,lookZ:61,pitch:.15,note:'穿过南岸的草坡和集市。小摊很脆，用螺旋丸瞄准棚顶就能掀翻它。'},
  {id:'lookout',name:'风炉山坡',x:-19.02,z:53.22,lookX:-8,lookZ:12,pitch:-.12,note:'山道通往河岸。练习闪现、蓄力和突进，木箱与训练机关都能被击飞。'},
];
export const riftName='裂谷熔城';
const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
const dummyAnchors=[
  ['dummy',-13.57,3.6,.31],['dummy',-10.14,.62,0],['dummy',-6.57,3.6,-.31],
  ['sentinel',-13.8,-9,.36],['sentinel',-6.64,-9,-.36],
  ['dummy',23.23,-48.62,-2.7],['dummy',27.01,-51.33,-2.33],['sentinel',32.8,-52.18,-2.02],
  ['sentinel',-74.2,-60.3,.3],['dummy',-67.7,-60.64,-.36],['dummy',-70.57,-68.3,0],
  ['sentinel',-70.52,-89.8,0],['dummy',78.61,-39,.27],['dummy',85.3,-39,-.27],['sentinel',81.92,-44,0],
  ['dummy',-71.6,65.3,3.54],['dummy',-80.8,60.56,2.8],['sentinel',-31,-52.48,1.54],
  ['dummy',-19.6,76.25,1.58],['sentinel',-24.3,74.4,1.21],['dummy',-23.5,82.3,1.94],
  ['sentinel',12,-15.8,1.21],['dummy',49,-16.7,1.58],['dummy',-51.6,-16.6,-1.57],
  ['sentinel',-11,-50,.03],['dummy',.3,-75.9,1.32],['dummy',-32,-75.8,1.32],
];
const chestAnchors=[[-6.51,27.6,2.8],[18.8,-35.6,1.7],[-76.8,-91.2,1.1],[92.3,-35.4,-1.3],[-50,-37.12,1.1],[-67.3,67.3,-2.43],[-22.6,85.6,1.5]];
const crateAnchors=[
  [-13.6,-.63,.86,0],[-12.69,-.63,.88,0],[-13.2,-.61,.77,.89],[-6.5,5.76,.77,0],
  [24.7,-46.1,.87,0],[25.65,-46.2,.93,0],[25.11,-46.15,.77,.93],
  [-76.75,-57,.88,0],[-75.8,-57,.84,0],[-76.29,-57,.76,.88],[86,-37.6,.93,0],
  [-71.34,63.77,.85,0],[-70.33,63.77,.84,0],[-21.68,81.6,.89,0],
];

async function unpack(){
  const embedded=document.getElementById('rift-data');
  let bytes;
  if(embedded){
    const encoded=embedded.textContent.trim();
    bytes=await inflateBytes(Uint8Array.fromBase64?Uint8Array.fromBase64(encoded):Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)));
  }else{
    bytes=await fetchBytes(assetUrl('rift/data'));
  }
  const view=new DataView(bytes.buffer,bytes.byteOffset);
  if(view.getUint32(0,true)!==0x31544652)throw Error('地图格式不匹配');
  const length=view.getUint32(4,true),data=JSON.parse(new TextDecoder().decode(bytes.subarray(8,8+length)));
  if(data.version!==1)throw Error('地图版本不匹配');
  return {data,buf:bytes.buffer,base:bytes.byteOffset+8+length};
}
function floors(data,buf,base){
  const {step,size,wide,water,groundOffset,ramps}=data,n=wide*wide;
  const heights=new Int16Array(buf,base+groundOffset,n).slice();
  const indices=new Uint32Array(buf,base+groundOffset+((n*2+3)&~3),ramps);
  const deck=new Int16Array(buf,indices.byteOffset+indices.byteLength,ramps);
  const high=new Int16Array(n).fill(-30000);
  for(let k=0;k<n;k++)if(k%wide)heights[k]+=heights[k-1];
  for(let i=0;i<indices.length;i++)high[indices[i]]=deck[i];
  const inv=1/step;
  const index=(x,z)=>Math.round(clamp((x+size)*inv,0,wide-1))+Math.round(clamp((z+size)*inv,0,wide-1))*wide;
  const layers=new WalkLayers(step,size);
  function terrain(x,z){
    const u=clamp((x+size)*inv,0,wide-1.01),v=clamp((z+size)*inv,0,wide-1.01);
    const i=Math.floor(u),j=Math.floor(v),k=i+j*wide,a=u-i,b=v-j;
    const lo=heights[k],hi=heights[k+wide],base=((lo+(heights[k+1]-lo)*a)*(1-b)+(hi+(heights[k+wide+1]-hi)*a)*b)*.01;
    return base;
  }
  // Keep R5 maps playable for the local developer build.
  const layered=!!data.report.spans;
  const deckAt=layered?(x,z)=>layers.deckAt(x,z):(x,z)=>high[index(x,z)]*.01;
  function ground(x,z,from){
    const base=terrain(x,z);
    if(layered)return layers.ground(x,z,base,from);
    const top=deckAt(x,z);
    return top>base&&top<=(from??base)+.66?top:base;
  }
  return {terrain,layers,ground,land:ground,waterLevel:water,isWater:(x,z)=>heights[index(x,z)]<water*100-5,
    deckAt,datum:heights};
}
export async function createRift(scene,quality,progress=async()=>{},{mobile=false}={}){
  await progress('展开裂谷地形',.08);
  const {data,buf,base}=await unpack();
  await progress('铺设城道与双层高架',.25);
  const floor=floors(data,buf,base),root=new T.Group();root.name=riftName;
  const ctx=Object.assign(worldProfile(mobile,quality),{root,scene,layers:floor.layers,rift:true,time:{value:0},night:{value:0},colliders:[],canopies:[],batches:[],structures:[],updates:[],palettes:[]});
  const cells=new Map();
  ctx.rect=([x,y,z,w,d,height])=>{
    const c={x,y,z,w,d,height,disabled:false};
    for(let a=Math.floor((x-w-.96)/3);a<=Math.floor((x+w+.96)/3);a++)for(let b=Math.floor((z-d-.96)/3);b<=Math.floor((z+d+.96)/3);b++){
      const key=a+1000*b;
      if(!cells.has(key))cells.set(key,[]);
      cells.get(key).push(c);
    }
    return c;
  };
  for(const r of data.fixed)ctx.rect(r);
  for(const [x,y,z,r,height,top,cap] of data.trees){
    ctx.colliders.push({x,y,z,r,height,kind:'树干'});
    if(cap>.35)ctx.canopies.push({x,y:top-cap*.84,z,r:cap});
  }
  const add=makeRenderer(ctx,data,buf,base);
  let stamp=performance.now(),i=0;
  for(const batch of data.batches){
    add(batch,buf,base);i++;
    if(mobile)prepareDetail(ctx.batches.at(-1));
    if(performance.now()-stamp>29){
      await progress('装配城楼与街市',.28+.49*i/data.batches.length);stamp=performance.now();
    }
  }
  function prepareDetail(batch){
    const {mesh,kind,block}=batch,full=mesh.geometry;
    // Huge shoreline and skyline batches span multiple districts. Reduce
    // their tessellation without cutting off the silhouettes at the fog edge.
    const cell=({water:3.5,horizon:5,rocks:2,steel:.65,paving:.46})[kind]||
      (block&&full.index.count>24000?.39:0);
    if(!cell)return;
    // Build inside the yielding city loader to avoid first-visit work on a
    // movement frame. Other presets only pay for this after opting into low.
    let reduced=quality==='low'?clustered(full,cell):null;
    batch.detail=lite=>{mesh.geometry=lite?(reduced??=clustered(full,cell)):full};
    if(block){
      // Picking and the fragment pose texture always reference the full skin.
      mesh.raycast=function(ray,hits){
        const active=this.geometry;this.geometry=full;
        try{T.Mesh.prototype.raycast.call(this,ray,hits)}finally{this.geometry=active}
      };
    }
  }
  const locations=riftLocations.map(p=>({...p}));
  const dynamo=ctx.structures.find(o=>o.name.startsWith('D01 '));
  const lastCull=v3();
  let cullAge=4;
  function cull(p,low,lite){
    lastCull.copy(p);cullAge=0;
    for(const obj of ctx.batches){
      const d=lite?obj.mesh.geometry.boundingBox.distanceToPoint(p):obj.center.distanceTo(p)-obj.radius;
      const max=obj.kind==='small'?(lite?18:low?30:54):obj.kind==='trees'?(lite?36:low?69:107):
        obj.kind==='lamp'?(lite?32:78):obj.kind==='horizon'?(lite?420:550):lite?56:low?117:174;
      const damaged=obj.block?.life>0;
      obj.mesh.visible=(d<max||damaged&&d<max+(lite?28:38))&&!(obj.kind==='gridLamp'&&dynamo?.ruined);
      if(obj.mesh.visible&&obj.detail)obj.detail(lite&&!damaged);
      if(obj.block)obj.mesh.castShadow=d<43||!!obj.block.life;
    }
  }
  const world={id:'rift',name:riftName,rift:true,root,locations,...floor,colliders:ctx.colliders,canopies:ctx.canopies,
    structures:ctx.structures,bounds:132,report:data.report,spawn:'meridian',mobile,dummyAnchors,chestAnchors,crateAnchors,
    get quality(){return ctx.quality},set quality(next){ctx.quality=next;cullAge=4},
    invalidateVisibility(){cullAge=4},
    keys:['铸星','星钟','炽炉','雷鸣','云轨','琥珀','岚石'],saveKey:'riftTreasures',
    nearestLocation(x,z){
      let distance=Infinity,best=locations[0];
      for(const l of locations){
        const d=(l.x-x)**2+(l.z-z)**2;
        if(d<distance){best=l;distance=d}
      }
      return best;
    },
    ceilingAt(x,y,z,r=.33,h=2.18){
      const list=cells.get(Math.floor(x/3)+1000*Math.floor(z/3));
      let ceiling=Infinity;
      if(list)for(const c of list){
        if(c.disabled||c.y<y+h-.045||c.y>=ceiling)continue;
        const dx=Math.max(0,Math.abs(c.x-x)-c.w),dz=Math.max(0,Math.abs(c.z-z)-c.d);
        if(dx*dx+dz*dz<r*r)ceiling=c.y;
      }
      return ceiling;
    },
    solidAt(x,y,z,r=.38,h=2.18){
      const list=cells.get(Math.floor(x/3)+1000*Math.floor(z/3));if(!list)return null;
      for(const c of list){
        if(c.disabled||c.y+c.height<y+.38||c.y>y+h)continue;
        const dx=Math.max(0,Math.abs(c.x-x)-c.w),dz=Math.max(0,Math.abs(c.z-z)-c.d);
        if(dx*dx+dz*dz<r*r)return c;
      }
      return null;
    },
    update(t,dt,camera){
      ctx.time.value=t;
      const p=camera.position,low=world.quality==='low',lite=mobile&&low;
      if(!lite||++cullAge>=4||lastCull.distanceToSquared(p)>.55**2)cull(p,low,lite);
      for(const fn of ctx.updates)fn(t,dt,camera);
    }};
  await progress('点亮炉火与钟塔',.79);
  world.setTimeOfDay=lighting(ctx);world.ambience=ctx.ambience;
  riftLife(ctx,data,world);
  world.setTimeOfDay('day');
  return world;
}
