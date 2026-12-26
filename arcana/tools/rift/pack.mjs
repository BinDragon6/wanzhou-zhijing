// Geometry is partitioned once, offline. The game never cuts a city mesh,
// even if a beam crosses half a dozen buildings in a single rendered frame.
import {writeFileSync,readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {out,assets,manifest,palette,sources,streetKit,rounded,bounds,factor,datum} from './source.mjs';
import {wide,size,step,readGround,grid,surface,raster,water} from './ground.mjs';
import {elevated,splitSpans,elevatedRows} from './spans.mjs';
const {h,mask,upper,roof,ink}=readGround();
const kit=[...streetKit()],meta=JSON.parse(readFileSync(out+'/K.json','utf8'));
const {floor,ceil,max,min,abs,round}=Math,clamp=(x,a,b)=>max(a,min(b,x));
const hAt=(x,z)=>h[grid(x,z)]*.01;
const staticBatches=new Map(),destructible=new Map(),fixed=[],trees=[],columns=new Map(),built=[];
const area=[-size,-size,size,size];
const measure=(list,i)=>[0,1,2,3,4,5].map(j=>(j<3?min:max)(...list.map(o=>o.box[j])));
function blockKey(o){
  const {name:n,group:g,parent:p}=o;
  if(g===23)return n;
  // R2 stores the energized windings and raised door locks in a separate
  // state layer. Fracture them with their supports, including their glow.
  if(g===15&&p.startsWith('E05'))return 'D01 · 裂变机芯';
  if(g===15&&p.startsWith('F02'))return 'F01 · 熔炉北门';
  if(g===19&&p.startsWith('Mast'))return p+' · 导航灯';
  if(surface(o))return '';
  if(g===2||g===11||g===3){
    if(/northern cut|[Cc]limb|high-voltage|^S0[1-6]|overlook teeth/.test(n))return '';
    return p;
  }
  if(g===5){
    if(/^E0[1-4]/.test(p))return 'D01 · 裂变机芯';
    if(/^E0/.test(p))return '';
    return p;
  }
  if(g===7)return /^F0[1-3]/.test(n)?'F01 · 熔炉北门':/^F0[56]/.test(n)?'F02 · 天火坩埚':'';
  if(g===8){
    if(/Fixed tie|Bay ID|inactive deck|service pods|signal mast|ground|Reserve bay|masking|buffer|clearance/i.test(n))return '';
    return p.slice(0,3)+' · '+p.slice(6);
  }
  if(g===20&&!/beacon|neutral|signal home/i.test(n))return p;
  return '';
}
function staticType(o){
  const {name:n,group:g}=o;
  if(g===15&&o.parent.startsWith('E06'))return 'gridLamp';
  if(g===16)return 'horizon';
  if(g===10)return 'water';
  if(g===1)return 'paving';
  if(g===0&&n.startsWith('Bedrock'))return 'terrain';
  if(g===0||g===4)return 'rocks';
  if(g===9)return /Tuft|Heather|Daisy|Scree/.test(n)?'small':'trees';
  return 'steel';
}
function addTo(map,key,o){
  let q=map.get(key);
  if(!q)map.set(key,q=[]);
  q.push(o);
}
function physical(o){
  const {name:n,group:g,box:b}=o;
  if(!o.collision||surface(o))return;
  if(g===9||g===19&&/tree/.test(n)){
    if(!/pine|oak|tree/i.test(n))return;
    const {v,f,c}=o;let lo=1e5,lz=1e5,hi=-1e5,hz=-1e5,y0=1e5,y1=-1e5;
    for(let i=0;i<c.length;i++){
      if(!/trunk|pinefoot/.test(palette[c[i]].name))continue;
      for(let j=0;j<3;j++){
        const p=f[i*3+j]*3,x=v[p],z=v[p+2],y=v[p+1];
        lo=min(x,lo);hi=max(x,hi);lz=min(z,lz);hz=max(z,hz);y0=min(y,y0);y1=max(y,y1);
      }
    }
    if(hi<lo)return;
    const x=(lo+hi)/2,z=(lz+hz)/2;
    trees.push(rounded([x,y0,z,clamp((hi-lo+hz-lz)*.22,.125,.5),y1-y0,b[4],(b[3]-b[0]+b[5]-b[2])*.185]));
    return;
  }
  if(g===19&&/Pole/.test(n)){fixed.push(rounded([(b[0]+b[3])*.5,b[1],(b[2]+b[5])*.5,.15,.15,b[4]-b[1]]));return}
  if(!([3,5,6,7,8,18,19,21].includes(g))||/paint|[Cc]able fans|^F07|Bay ID|high-voltage|^S0|line_|gear marks/.test(n))return;
  const step=.39;
  raster(o,(k,y,c,tri,det)=>{
    if(abs(det)<.012)return;
    const x=k%739*step-144,z=floor(k/739)*step-144;
    const floorY=hAt(x,z);
    if(!Number.isFinite(floorY)||y<floorY+.49||y>floorY+6.9)return;
    const baseY=/soffit|edge beams|crash rails/.test(n)&&[18,3].includes(g)?max(floorY,upper[grid(x,z)]*.01-.59):floorY;
    if(y<baseY+.45)return;
    const tag=k+round(baseY*1.9)*1e6;
    const a=columns.get(tag);
    if(!a)columns.set(tag,[x,baseY,z,.221,.221,y-baseY]);else a[5]=max(a[5],y-baseY);
  },step,144,739);
}
for(const o of [...sources(),...kit]){
  if(['Mast 123','Mast 085','Mast 086'].includes(o.parent))continue;
  if(o.group===23){
    raster(o,(k,y,mat)=>{if(y*100>roof[k]){roof[k]=round(y*100);ink[k]=mat}});
  }
  const layout=elevated(o);
  if(layout){
    for(const [key,chunk] of splitSpans(o,layout,split))addTo(destructible,key,chunk);
    continue;
  }
  const id=blockKey(o);
  if(id){
    addTo(destructible,id,o);
  }else{
    physical(o);
    const type=staticType(o),box=o.box;
    const tile=type==='small'||type==='trees'?27:type==='steel'?37:type==='terrain'||type==='paving'?48:80;
    addTo(staticBatches,type+'|'+floor((box[0]+box[3])/(2*tile))+'/'+floor((box[2]+box[5])/(2*tile)),o);
  }
}
for(const a of columns.values())fixed.push(rounded(a));
console.log('batches',staticBatches.size,'blocks',destructible.size,'tree canopies',trees.length,'fixed contacts',fixed.length);
// Convert just the human-height portion of each wall into continuous rows.
// This leaves the portal openings, arcade arches and the skyway underside clear.
function occupancy(objects){
  const stride=.38,edge=144,n=759,cells=new Map();
  for(const o of objects){
    if(!o.collision)continue;
    const {v,f,c}=o;
    for(let j=0;j<c.length;j++){
      const a=f[3*j]*3,b=f[3*j+1]*3,d=f[3*j+2]*3;
      const x1=v[a],x2=v[b],x3=v[d],z1=v[a+2],z2=v[b+2],z3=v[d+2];
      const y1=min(v[a+1],v[b+1],v[d+1]),y2=max(v[a+1],v[b+1],v[d+1]);
      const left=floor((min(x1,x2,x3)+edge)/stride),right=floor((max(x1,x2,x3)+edge)/stride);
      const top=floor((min(z1,z2,z3)+edge)/stride),bottom=floor((max(z1,z2,z3)+edge)/stride);
      if(right-left>25&&bottom-top>25)continue;
      if(y2<y1+.02&&y1>o.box[1]+3)continue;
      for(let k=top;k<=bottom;k++)for(let i=left;i<=right;i++){
        const x=(i+.5)*stride-edge,z=(k+.5)*stride-edge,foot=hAt(x,z);
        if(!Number.isFinite(foot)||y1>foot+3.5||y2<foot+.43)continue;
        const key=k*n+i;
        if(!cells.has(key))cells.set(key,[max(y1,foot-.13),min(y2,foot+7)]);
        else{const q=cells.get(key);q[0]=min(q[0],y1);q[1]=max(q[1],min(y2,foot+7))}
      }
    }
  }
  const rowList=[];let last=-2,line;
  for(const key of Array.from(cells.keys()).sort((a,b)=>a-b)){
    const [lo,hi]=cells.get(key);if(hi-lo<.09||lo>hi)continue;
    if(key!==last+1||abs(lo-line[2])>.61||abs(hi-line[3])>2){
      line=[key,key,lo,hi];rowList.push(line);
    }else{line[1]=key;line[2]=min(line[2],lo);line[3]=max(line[3],hi)}
    last=key;
  }
  return rowList.map(([a,b,y,t])=>rounded([((a%n)+(b%n)+1)*stride*.5-edge,y,(floor(a/n)+.5)*stride-edge,(b-a+1)*stride*.5,stride*.5,t-y]));
}
const START=performance.now();
let elevatedSamples=0,deckSamples=0;
const stream=[],batches=[],hist={};
let bytes=0,partTotal=0,vertexTotal=0,triangleTotal=0,skipped=0;
const push=data=>{
  const b=Buffer.from(data.buffer,data.byteOffset,data.byteLength);stream.push(b);
  const off=bytes;bytes+=b.byteLength;
  if(bytes%4){const d=4-bytes%4;stream.push(Buffer.alloc(d));bytes+=d}
  return off;
};
function split(poly,axis,cut){
  const left=[],right=[];let a=poly.at(-1);
  for(const b of poly){
    const u=a[axis]-cut,v=b[axis]-cut;
    if((u<0)!==(v<0)){
      const t=u/(u-v),x=a.map((x,i)=>x+(b[i]-x)*t);
      left.push(x);right.push(x);
    }
    (v<0?left:right).push(b);a=b;
  }
  return [left,right];
}
// Flat fracture planes respect the voxel architecture. Large walls are
// divided into masonry courses. Narrow pipes, frames and signs fly as units.
function fracturePackets(group,span){
  const packets=new Map();
  const inv=[1/span,1/(span*.83),1/span],bias=[.113,.311,.481];
  function piece(key){
    let packet=packets.get(key);
    if(!packet){packet={tri:[],lo:[1e4,1e4,1e4],hi:[-1e4,-1e4,-1e4]};packets.set(key,packet)}
    return packet;
  }
  function add(o,c,a,b,d){
    const t=o.tri;
    t.push(a[0],a[1],a[2],b[0],b[1],b[2],d[0],d[1],d[2],c);
    for(let j=0;j<3;j++){o.lo[j]=min(o.lo[j],a[j],b[j],d[j]);o.hi[j]=max(o.hi[j],a[j],b[j],d[j])}
  }
  function divide(poly,c,axis,key){
    if(poly.length<3)return;
    if(axis===3){
      const p=piece(key);
      for(let i=2;i<poly.length;i++)add(p,c,poly[0],poly[i-1],poly[i]);
      return;
    }
    let lo=Infinity,hi=-Infinity;
    for(const point of poly){lo=min(lo,point[axis]);hi=max(hi,point[axis])}
    const i=floor(lo*inv[axis]+bias[axis]+.00001),j=floor(hi*inv[axis]+bias[axis]-.00001);
    if(i>=j)return divide(poly,c,axis+1,key*2048+i+1024);
    const cut=(ceil((i+j)/2)-bias[axis])/inv[axis];
    const [l,r]=split(poly,axis,cut);divide(l,c,axis,key);divide(r,c,axis,key);
  }
  for(const o of group){
    const {f,c,v}=o;
    const point=i=>[v[i*3],v[i*3+1],v[i*3+2]];
    if(o.primitives){
      let first=0;
      for(const n of o.primitives){
        const end=first+3*n;
        let x=0,y=0,z=0;
        for(let j=first;j<end;j++){
          const p=f[j]*3;x+=v[p];y+=v[p+1];z+=v[p+2];
        }
        const l=1/(3*n),sx=floor(x*l*inv[0]+bias[0]),sy=floor(y*l*inv[1]+bias[1]),sz=floor(z*l*inv[2]+bias[2]);
        const group=piece(((sx+1024)*2048+sy+1024)*2048+sz+1024);
        for(let j=first;j<end;j+=3)add(group,c[j/3],point(f[j]),point(f[j+1]),point(f[j+2]));
        first=end;
      }
      continue;
    }
    for(let i=0,j=0;i<c.length;i++,j+=3){
      const a=point(f[j]),b=point(f[j+1]),d=point(f[j+2]);
      let small=true;
      for(let k=0;k<3;k++)if((max(a[k],b[k],d[k])-min(a[k],b[k],d[k]))*inv[k]>(span>1.65?.79:.98)){small=false;break}
      if(small){
        let key=0;
        for(let k=0;k<3;k++)key=key*2048+1024+floor((a[k]+b[k]+d[k])*(inv[k]/3)+bias[k]);
        add(piece(key),c[i],a,b,d);
      }else divide([a,b,d],c[i],0,0);
    }
  }
  return [...packets.values()];
}
function storeBatch(name,type,objects,block=false){
  const box=measure(objects),center=[0,1,2].map(i=>(box[i]+box[i+3])/2);
  const scale=max(...center.map((u,i)=>box[i+3]-u))/32755;
  const v=[],rgb=[],idx=[],parts=[];
  let lookup=new Map();
  function triangle(ax,ay,az,bx,by,bz,cx,cy,cz,m){
    const a=vertex(ax,ay,az,m),b=vertex(bx,by,bz,m),c=vertex(cx,cy,cz,m);
    if(a===b||b===c||c===a){skipped++;return}
    idx.push(a,b,c);
  }
  function vertex(x,y,z,m){
    const u=round((x-center[0])/scale),b=round((y-center[1])/scale),d=round((z-center[2])/scale);
    let layer=lookup.get(m);
    if(!layer){layer=new Map();lookup.set(m,layer)}
    const key=(u+32768)*4294967296+(b+32768)*65536+d+32768;
    let i=layer.get(key);
    if(i===undefined){layer.set(key,i=rgb.length);rgb.push(m);v.push(u,b,d)}
    return i;
  }
  if(block){
    const dx=box[3]-box[0],dy=box[4]-box[1],dz=box[5]-box[2],kit=objects[0].group===23;
    // Keep the smelter's masonry courses shorter than the player's eye
    // height, even where several large buildings share a single blast.
    const span=type==='span'?.99:type==='lamp'?.52:type==='stall'?.76:clamp((dx*dy*dz/520)**(1/3),kit?.98:1.22,1.76);
    const packets=fracturePackets(objects,span);
    for(const packet of packets){
      const before=idx.length,n=rgb.length;
      lookup.clear();
      const a=packet.tri;
      for(let i=0;i<a.length;i+=10)triangle(a[i],a[i+1],a[i+2],a[i+3],a[i+4],a[i+5],a[i+6],a[i+7],a[i+8],a[i+9]);
      if(before===idx.length){rgb.length=n;v.length=n*3;continue}
      parts.push([rgb.length,...packet.lo,...packet.hi]);
    }
    partTotal+=parts.length;
    built.push({name,type,box:rounded(box),pieces:parts.length,tri:idx.length/3,src:objects.reduce((n,o)=>n+o.c.length,0)});
  }else{
    for(const {f,c,v} of objects){
      for(let i=0,j=0;i<c.length;i++,j+=3){
        const a=f[j]*3,b=f[j+1]*3,d=f[j+2]*3;
        triangle(v[a],v[a+1],v[a+2],v[b],v[b+1],v[b+2],v[d],v[d+1],v[d+2],c[i]);
      }
    }
  }
  if(!idx.length)return;
  const count=rgb.length,n=idx.length;
  // Separate X, Y and Z delta streams improve compression on repeated parts.
  const dif=new Int16Array(v.length);
  for(let j=0;j<3;j++)for(let i=0,last=0;i<count;i++){
    const value=v[i*3+j];dif[j*count+i]=value-last;last=value;
  }
  const start=push(dif);
  push(Uint8Array.from(rgb));
  const ids=count>=65536?new Int32Array(n):new Int16Array(n);
  for(let i=0,last=0;i<n;i++){
    const value=idx[i];ids[i]=value-last;last=value;
  }
  push(ids);
  if(parts.length){
    const info=new Float32Array(parts.length*7);
    parts.forEach((p,i)=>info.set(p,i*7));push(info);
  }
  hist[type]=(hist[type]||0)+n/3;
  let levels;
  if(block&&type!=='lamp'&&type!=='stall'){
    const rows=elevatedRows(v,idx,parts,center,scale,type==='span',hAt);
    if(rows.length){
      levels=[push(rows),rows.length/6];elevatedSamples+=rows.length/6;
      if(type==='span')deckSamples+=rows.length/6;
    }
  }
  batches.push({name,type,center,scale,count,n,start,levels,parts:parts.length,box:rounded(box,4),
    contacts:block?type==='span'?[]:occupancy(objects):null});
  vertexTotal+=count;triangleTotal+=n/3;
}
for(const [key,objects] of staticBatches)storeBatch(key,key.split('|')[0],objects);
for(const [name,objects] of destructible){
  const {kind,group}=objects[0],bb=measure(objects);
  const type=kind==='span'?'span':kind==='lantern'||group===19?'lamp':/stall|shrine|kiosk/.test(kind)||group===20?'stall':bb[4]-bb[1]>17?'tower':'house';
  storeBatch(name,type,objects,true);
}

// Soft local occlusion and emissive pools for streets. Built in map space
// and sampled at fragment resolution, including along the long bridge quads.
const ambient=new Uint8Array(h.length*2);
const rays=[];
for(let d=0;d<16;d++){
  const a=d*Math.PI/8;
  rays.push([3,7,14,25,43].map(r=>[round(Math.cos(a)*r)+round(Math.sin(a)*r)*wide,1/(r*20)]));
}
for(let k=0;k<h.length;k++){
  const y=h[k],x=k%wide,z=floor(k/wide);
  let occlusion=0;
  if(x>43&&x<wide-43&&z>43&&z<wide-43){
    for(const ray of rays){
      let horizon=0;
      for(let t=0;t<5;t++){
        const [off,inv]=ray[t];
        let height=roof[k+off]-y-13;
        if(height>810&&upper[k+off]>y+390)height=100;
        horizon=max(horizon,height*inv);
      }
      occlusion+=min(1,horizon*.77);
    }
  }
  ambient[k*2]=round(255*(1-.49*occlusion/16));
}
function pool(x,z,r,strength){
  const u=round((x+size)/step),w=round((z+size)/step),n=ceil(r/step);
  for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){
    const k=(u+i+(w+j)*wide)*2+1;
    const fall=max(0,1-Math.sqrt(i*i+j*j)*step/r);
    ambient[k]=min(255,ambient[k]+round(255*strength*fall*fall));
  }
}
for(const o of kit){
  const {x,z,d=1,face}=o.site;
  const a=face*Math.PI*.5;
  if(o.kind==='arch')for(const s of [-1,1])pool(x+s*4.14,z,6,.87);
  else pool(x+Math.sin(a)*(d*.5+.77),z+Math.cos(a)*(d*.5+.77),o.kind==='lantern'?4.2:3.65,.92);
}
for(const s of [-1,1])pool(-70.57+5.85*s,-78.43,12.56,1.61);
const exposure=push(ambient);
const deltaH=h.map((x,i)=>x-(i%wide?h[i-1]:0));
const groundOffset=push(deltaH);
const li=[],liMap=[];
for(let i=0;i<upper.length;i++)if(upper[i]!==-30000){li.push(i);liMap.push(upper[i])}
push(Uint32Array.from(li));push(Int16Array.from(liMap));
const report={source:manifest.sha,sourceFrame:manifest.frame,vertices:vertexTotal,triangles:triangleTotal,batches:batches.length,
  blocks:built.length,pieces:partTotal,spans:built.filter(o=>o.type==='span').length,elevatedSamples,deckSamples,kit:kit.length,skipped,hist,largest:built.slice().sort((a,b)=>b.pieces-a.pieces).slice(0,5)};
const data={version:1,exposure,source:manifest.sha,step,size,wide,water,groundOffset,ramps:li.length,
  colors:palette.map(m=>[...m.color,m.emission]),batches,trees,fixed,
  stacks:meta.stacks,beacons:meta.beacons,report};
const header=Buffer.from(JSON.stringify(data));
const prefix=Buffer.alloc(8),headerLength=(header.length+3)&~3;
prefix.write('RFT1');prefix.writeUInt32LE(headerLength,4);
let raw=Buffer.concat([prefix,header,Buffer.alloc(headerLength-header.length,32),...stream]);
const file=gzipSync(raw,{level:9});
writeFileSync(assets+'/starforge.bin',file);
Object.assign(report,{raw:raw.length,gzip:file.length,materials:palette.length,ms:round(performance.now()-START)});
writeFileSync(out+'/packed.json',JSON.stringify({report,built,fixed,trees},null,2));
console.log('packed game geometry',JSON.stringify(report).slice(0,480));
console.log('MiB',round(raw.length/10485.76)/100,'gzip',round(file.length/10485.76)/100,'took',report.ms,'ms');
// Orthographic street atlas uses exactly the same heights as the playable
// map, with pictorial relief, broad roads and a separate cyan water palette.
const color=palette.map(m=>m.color.map(c=>round(255*Math.pow(clamp(c,0,1),.4545))));
const pic=Buffer.alloc(3*wide*wide);
const lerp=(a,b,t)=>a*(1-t)+b*t;
for(let k=0;k<h.length;k++){
  const z=floor(k/wide),x=k%wide,y=roof[k],tag=mask[k];
  let base=color[ink[k]]||[128,135,141];
  const raised=y>h[k]+60;
  if(!raised&&(tag===2||tag===4||tag===5))base=[207,171,108];
  else if(!raised&&tag===3)base=[102,106,103];
  else if(upper[k]>h[k]&&y<=upper[k]+16)base=[242,203,126];
  else if(tag===7&&y< -1120)base=[34,134,158];
  const shadow=clamp(1+((roof[k-3-wide*4]??y)-y)*.009,.64,1.2);
  const edge=1-clamp((max(abs(x/wide-.5),abs(z/wide-.5))-.33)*2.2,0,.47);
  for(let j=0;j<3;j++)pic[k*3+j]=clamp(round(lerp(base[j],[80,99,111][j],.16)*shadow*edge),0,255);
}
writeFileSync(out+'/atlas.rgb',pic);
