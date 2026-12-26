import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
export const out=resolve(process.env.RIFT_BAKE||'build/rift/bake'),assets=resolve(process.env.RIFT_ARTIFACTS||'arcana/assets/rift');
export const factor=.18,datum=70;
export const manifest=JSON.parse(readFileSync(out+'/R2.json','utf8'));
const raw=readFileSync(out+'/R2.mesh');
const buffer=raw.buffer;
const typed=(Type,off,n)=>new Type(buffer,raw.byteOffset+off,n);
export const palette=manifest.materials.map(m=>({...m}));
export function bounds(v){
  let a=Infinity,b=Infinity,c=Infinity,d=-Infinity,e=-Infinity,f=-Infinity;
  for(let i=0;i<v.length;i+=3){
    const x=v[i],y=v[i+1],z=v[i+2];
    if(x<a)a=x;if(x>d)d=x;if(y<b)b=y;if(y>e)e=y;if(z<c)c=z;if(z>f)f=z;
  }
  return [a,b,c,d,e,f];
}
export function* sources(){
  let serial=0;
  for(const row of manifest.instances){
    const {name,parent,group,transform:t}=row;
    const {offset,vertices:n,faces}=manifest.sources[name];
    const co=typed(Float32Array,offset,3*n),v=new Float32Array(co.length);
    for(let i=0;i<v.length;i+=3){
      const x=co[i],y=co[i+1],z=co[i+2];
      v[i]=(x*t[0]+y*t[1]+z*t[2]+t[3])*factor;
      v[i+1]=(x*t[8]+y*t[9]+z*t[10]+t[11]-datum)*factor;
      v[i+2]=-(x*t[4]+y*t[5]+z*t[6]+t[7])*factor;
    }
    const f=typed(Uint32Array,offset+12*n,faces*3),c=typed(Uint16Array,offset+12*n+12*faces,faces);
    yield {...row,v,f,c,box:bounds(v),serial:++serial};
  }
}
export const rounded=(arr,dec=2)=>Array.from(arr,x=>+x.toFixed(dec));
export function printSummary(){
  const all={};
  for(const o of sources()){
    const k=o.parent,entry=all[k]??={group:o.group,box:o.box.slice(),objects:0,tri:0};
    entry.objects++;entry.tri+=o.c.length;
    for(let i=0;i<3;i++){entry.box[i]=Math.min(o.box[i],entry.box[i]);entry.box[i+3]=Math.max(o.box[i+3],entry.box[i+3])}
  }
  for(const e of Object.values(all))e.box=rounded(e.box);
  writeFileSync(out+'/positions.json',JSON.stringify(all,null,1));
}
if(process.argv.includes('--positions'))printSummary();

export function* streetKit(){
  const file=readFileSync(out+'/K.mesh'),kit=JSON.parse(readFileSync(out+'/K.json','utf8'));
  palette.splice(manifest.materials.length);
  const first=palette.length;palette.push(...kit.materials);
  for(const item of kit.items){
    const {vertices:n,faces,offset}=item;
    const data=(Type,off,l)=>new Type(file.buffer,file.byteOffset+off,l);
    const v=data(Float32Array,offset,n*3),f=data(Uint32Array,offset+12*n,faces*3),c=data(Uint16Array,offset+12*n+12*faces,faces).map(x=>x+first);
    yield {...item,v,f,c,parent:item.name,box:bounds(v),group:23,collision:true,serial:5000+item.offset};
  }
}
