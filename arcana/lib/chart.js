import {assetUrl} from './assets.js';
import {land,ground,riverEdge,waterLevel,path,deck,bounds,locations} from './world-math.js';
import {rng,clamp,mix,PI,TAU,cos,sin} from './utils.js';
export const chartCoord=(x,rift=false)=>50+x*50/(rift?144:91);
const scale=n=>(n/182+.5);
const toRGB=h=>[h>>16,(h>>8)&255,h&255];
const lerp=(a,b,k)=>a.map((x,i)=>Math.round(mix(x,b[i],clamp(k))));
const plains=toRGB(0x789e73),pale=toRGB(0xd5c783),rocks=toRGB(0x9c956f),wood=toRGB(0x3a7d65),grove=toRGB(0x9083b9),hill=toRGB(0x526e66),blossom=toRGB(0xd58d8b),river=toRGB(0x358ba5),shore=toRGB(0x85d4c4),road=toRGB(0xf1d198),rim=toRGB(0xb9a77c);
let cache=null;
function parchment(){
  const n=552,canvas=document.createElement('canvas');canvas.width=canvas.height=n;
  const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(n,n);
  const dice=rng(814);
  const relief=new Float32Array(n*n);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++)relief[i+j*n]=land((i/n-.5)*182,(j/n-.5)*182);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=(i/n-.5)*182,z=(j/n-.5)*182,index=i+j*n,h=relief[index];
    const tilt=(relief[Math.max(0,index-1)]+relief[Math.max(0,index-n)]-2*h),steep=Math.abs(tilt);
    const verge=Math.max(Math.abs(x),Math.abs(z));
    const growth=.44+.25*sin(x*.246+z*.237)+.16*sin(z*.619-x*.159)-.05*h;
    let c=lerp(plains,wood,growth);
    c=lerp(c,pale,(.52-.039*h-.32*growth));
    c=lerp(c,rocks,(h-6)/6+steep*.35);
    c=lerp(c,hill,(h-11)/6);
    c=lerp(c,grove,1.2-Math.hypot(x+52,z-23)/17);
    c=lerp(c,blossom,1.21-Math.hypot(x-46,z-54)/19);
    const bridge=deck(x,z)>0;
    if(h<waterLevel&&!bridge)c=lerp(river,shore,1+(h-waterLevel)*1.57);
    else{
      const dist=path(x,z);
      if(dist<.42||bridge)c=lerp(c,road,bridge?.97:.95-dist);
    }
    const crag=h>3&&Math.abs(h%1.31)<.087&&steep<.6?-10:0;
    const boost=(dice()-.5)*14+clamp(tilt*85,-36,36)+crag;
    c=lerp(c,rim,(verge-77)/17);
    const off=index*4;
    for(let k=0;k<3;k++)pixels.data[off+k]=clamp(c[k]+boost,0,255);
    pixels.data[off+3]=255;
  }
  ctx.putImageData(pixels,0,0);
  ctx.lineWidth=1;
  for(let i=0;i<2100;i++){
    const x=(dice()-.5)*166,z=(dice()-.5)*166;
    if(land(x,z)<0||path(x,z)<2||Math.abs(x)<12&&Math.abs(z+1)<14||locations.some(l=>Math.hypot(l.x-x,l.z-z)<6))continue;
    const h=land(x,z),u=scale(x)*n,v=scale(z)*n;
    if(h>7&&dice()>.68){
      const r=dice()*5+5;
      ctx.beginPath();ctx.moveTo(u-r,v+2);ctx.lineTo(u,v-r);ctx.lineTo(u+r,v+1);ctx.closePath();ctx.fillStyle='#5c635bc0';ctx.fill();ctx.strokeStyle='#46473d80';ctx.stroke();
      ctx.beginPath();ctx.moveTo(u-r*.47,v-r*.54);ctx.lineTo(u,v-r);ctx.lineTo(u+r*.41,v-r*.5);ctx.lineTo(u-r*.06,v-r*.68);ctx.fillStyle='#f3e6bea8';ctx.fill();
    }else if(sin(x*.32+z*.12)+cos(z*.41-x*.29)>.35){
      const r=2.4+dice()*2.94;
      ctx.fillStyle='#215e4a9c';ctx.beginPath();ctx.moveTo(u,v-r*1.52);ctx.lineTo(u-r*.73,v);ctx.lineTo(u+r*.72,v);ctx.fill();
      ctx.fillStyle='#5a8f5e';ctx.fillRect(u-.5,v,.95,2);
    }
  }
  ctx.lineWidth=.75;ctx.strokeStyle='#fff2c13d';
  for(let j=0;j<8;j++){
    const r=n*j/8;
    ctx.beginPath();ctx.moveTo(r,0);ctx.lineTo(r,n);ctx.moveTo(0,r);ctx.lineTo(n,r);ctx.stroke();
  }
  ctx.save();ctx.translate(n-50,50);
  ctx.strokeStyle='#463b27a8';ctx.lineWidth=1.2;
  for(const r of [18,22,26]){
    ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.stroke();
  }
  for(let j=0;j<8;j++){
    ctx.rotate(PI*.25);ctx.beginPath();ctx.moveTo(-4,0);ctx.lineTo(0,j%2?-28:-17);ctx.lineTo(4,0);ctx.fillStyle=j%2?'#f6dfaa':'#745531';ctx.fill();ctx.stroke();
  }
  ctx.font='bold 11px Georgia';ctx.fillStyle='#4a412a';ctx.fillText('N',-4,-30);ctx.restore();
  const vignette=ctx.createRadialGradient(n*.5,n*.5,n*.28,n*.5,n*.5,n*.7);vignette.addColorStop(0,'#251c0f00');vignette.addColorStop(.64,'#251c0f18');vignette.addColorStop(1,'#251c0f9f');ctx.fillStyle=vignette;ctx.fillRect(0,0,n,n);
  return canvas;
}
let atlas=null;
function riftImage(){
  if(!atlas){
    atlas=new Image();
    const data=document.getElementById('rift-chart');
    atlas.src=data?'data:image/jpeg;base64,'+data.textContent.trim():assetUrl('rift/atlas');
  }
  return atlas;
}
export function drawChart(canvas,nav,arena,rift=false,current=true){
  const n=canvas.width=canvas.height=828,ctx=canvas.getContext('2d');
  if(rift){
    const image=riftImage();
    if(!image.complete){
      image.addEventListener('load',()=>{if(canvas.isConnected)drawChart(canvas,nav,arena,rift,current)},{once:true});return;
    }
    if(image.naturalWidth)ctx.drawImage(image,0,0,n,n);
    ctx.save();ctx.fillStyle='#142632d9';ctx.strokeStyle='#f2c983';ctx.lineWidth=2;
    ctx.beginPath();ctx.arc(n-48,48,30,0,TAU);ctx.fill();ctx.stroke();
    ctx.fillStyle='#ffe0a5';ctx.font='bold 21px Georgia';ctx.textAlign='center';ctx.fillText('N',n-48,55);
    ctx.restore();
  }else{
    cache??=parchment();ctx.drawImage(cache,0,0,n,n);
  }
  if(!current)return;
  const at=x=>chartCoord(x,rift)/100;
  const p=nav.position;
  for(const c of arena.chests){
    if(c.opened)continue;
    const x=at(c.where.x)*n,z=at(c.where.z)*n;
    ctx.fillStyle='#4a3521';ctx.strokeStyle='#ffe39a';ctx.lineWidth=2;
    ctx.beginPath();ctx.roundRect(x-8,z-7,16,14,3);ctx.fill();ctx.stroke();ctx.fillStyle='#ffcf66';ctx.fillRect(x-8,z-2,16,2);ctx.fillRect(x-2,z-1,4,4);
  }
  ctx.save();ctx.translate(n*at(p.x),n*at(p.z));ctx.rotate(-nav.heading);
  ctx.shadowColor='#034871';ctx.shadowBlur=6;ctx.fillStyle='#26ecf9';ctx.strokeStyle='#093a4e';ctx.lineWidth=2.5;
  ctx.beginPath();ctx.moveTo(0,-22);ctx.lineTo(11,11);ctx.lineTo(0,6);ctx.lineTo(-11,11);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.restore();
}
