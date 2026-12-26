import {readFileSync,writeFileSync} from 'node:fs';
import {out,sources,palette} from './source.mjs';

// Sample both levels of the viaduct, never project the upper level into its
// underpass. Static rasterisation stays in the build; the game reads 4 samples.
export const size=144,step=.20,wide=2*size/step+1,water=-11.52;
export const grid=(x,z)=>Math.round((x+size)/step)+wide*Math.round((z+size)/step);
export const coord=i=>i*step-size;
export function raster(o,callback,stride=step,edge=size,n=wide){
  const {v,f,c}=o,inv=1/stride;
  for(let i=0,j=0;i<f.length;i+=3,j++){
    const a=f[i]*3,b=f[i+1]*3,d=f[i+2]*3;
    const x0=(v[a]+edge)*inv,z0=(v[a+2]+edge)*inv;
    const x1=(v[b]+edge)*inv,z1=(v[b+2]+edge)*inv;
    const x2=(v[d]+edge)*inv,z2=(v[d+2]+edge)*inv;
    const det=(x1-x0)*(z2-z0)-(x2-x0)*(z1-z0);
    if(Math.abs(det)<.00001)continue;
    const minX=Math.max(0,Math.ceil(Math.min(x0,x1,x2)-.0001)),maxX=Math.min(n-1,Math.floor(Math.max(x0,x1,x2)+.0001));
    const minZ=Math.max(0,Math.ceil(Math.min(z0,z1,z2)-.0001)),maxZ=Math.min(n-1,Math.floor(Math.max(z0,z1,z2)+.0001));
    const ix=(z2-z0)/det,iz=(x0-x2)/det,jx=(z0-z1)/det,jz=(x1-x0)/det;
    const y0=v[a+1],dy=v[b+1]-y0,dz=v[d+1]-y0;
    for(let z=minZ;z<=maxZ;z++){
      let u=(minX-x0)*ix+(z-z0)*iz,w=(minX-x0)*jx+(z-z0)*jz;
      for(let x=minX;x<=maxX;x++,u+=ix,w+=jx){
        if(u>=-.00002&&w>=-.00002&&u+w<=1.00002)callback(x+z*n,y0+dy*u+dz*w,c[j],j,det);
      }
    }
  }
}
export function surface(o){
  const {name:n,group:g}=o;
  if(g===0||g===4)return 1;
  if(g===1)return /forecourt|layby/.test(n)?3:/line_/.test(n)?4:2;
  if(g===17||/foundation|apron paint|neutral apron/i.test(n))return 3;
  if(g===6&&/Deck|Markings/.test(n))return 5;
  if(g===18||g===3&&n.startsWith('A10 / Climb'))return /continuous deck|paint/.test(n)?6:0;
  if((g===5||g===7)&&/\/ (deck|paint)$/.test(n))return 3;
  return 0;
}
export function readGround(){
  const data=readFileSync(out+'/levels.dat');
  const part=(Type,i)=>new Type(data.buffer,data.byteOffset+i*wide*wide,wide*wide);
  return {h:part(Int16Array,0),upper:part(Int16Array,2),mask:part(Uint8Array,4),roof:part(Int16Array,5+1),ink:part(Uint8Array,8)};
}
export function drawMap(h,upper,mask,roof,ink,suffix=''){
  const top=Buffer.alloc(wide*wide*3),base=palette.map(s=>s.color.map(v=>Math.round(Math.pow(v,.455)*255)));
  for(let k=0;k<roof.length;k++){
    const color=base[ink[k]]||[5,9,15];
    const shade=Math.min(1.19,Math.max(.44,1+(roof[k-wide-1]-roof[k])*.018));
    for(let j=0;j<3;j++)top[k*3+j]=Math.min(255,Math.round(color[j]*shade));
  }
  writeFileSync(out+'/top'+suffix+'.rgb',top);
}
export function bakeGround(extra=[]){
  const n=wide*wide;
  const h=new Int16Array(n).fill(-30000),upper=new Int16Array(n).fill(-30000),
    roof=new Int16Array(n).fill(-30000),mask=new Uint8Array(n),ink=new Uint8Array(n);
  for(const set of [sources(),extra])for(const o of set){
    if(o.group===16)continue;
    const tag=surface(o);
    raster(o,(k,y,mat)=>{
      const height=Math.round(y*100);
      if(height>roof[k]){roof[k]=height;ink[k]=mat}
      if(tag===6)upper[k]=Math.max(upper[k],height);
      else if(tag&&height>=h[k]){
        h[k]=height;
        if(tag!==1||!mask[k])mask[k]=tag;
      }
    });
  }
  let missing=0;
  for(let i=0;i<n;i++){
    if(h[i]===-30000){missing++;h[i]=h[i-1]>-30000?h[i-1]:-1195}
    if(h[i]<-1154){h[i]=-1184;mask[i]=7}
    if(upper[i]<h[i])upper[i]=-30000;
  }
  console.log('Ground grid',wide,'x',wide,'unsampled perimeter',missing);
  const save=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
  if(!extra.length)writeFileSync(out+'/levels.dat',Buffer.concat([h,upper,mask,mask,roof,ink].map(save)));
  drawMap(h,upper,mask,roof,ink,extra.length?'-dense':'');
  return {h,upper,mask,roof,ink};
}
if(process.argv.includes('--ground'))bakeGround();
