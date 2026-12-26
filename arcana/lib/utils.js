import * as T from 'three';
export const {sin,cos,PI,pow,max,min,abs,hypot,sqrt,exp,atan2,sqrt:root}=Math;
export const TAU=PI*2;
export const clamp=(n,l=0,h=1)=>Math.max(l,Math.min(h,n));
export const mix=(a,b,t)=>a+(b-a)*t;
export const smooth=x=>{const k=clamp(x);return k*k*(3-2*k)};
export const ease=x=>1-(1-clamp(x))**3;
export const pulse=(t,a,b)=>sin(PI*clamp((t-a)/(b-a)));
export const damp=(a,b,speed,dt)=>mix(a,b,1-Math.exp(-speed*dt));
export const v3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export const vec=p=>new T.Vector3(p.x,p.y,p.z);
export const color=c=>new T.Color(c);
export const tint=(c,power)=>color(c).multiplyScalar(power);
export const range=(low,high)=>mix(low,high,Math.random());
export const random=i=>{const x=sin(i*12.987+13.71)*42372.38;return x-Math.floor(x)};
export function rng(n){return()=>((n=(Math.imul(n,1664525)+1013904223)|0)>>>0)/4294967296}
export const flatDist=(a,b)=>hypot(a.x-b.x,a.z-b.z);
export function project(v,camera,scratch){
  const p=(scratch?scratch.copy(v):v.clone()).project(camera);
  return {x:p.x*.5+.5,y:.5-p.y*.5,visible:p.z>0&&p.z<1&&abs(p.x)<1.25&&abs(p.y)<1.25};
}
export function unproject(p,d,camera){
  const out=v3(p.x*2-1,1-p.y*2,.5).unproject(camera).sub(camera.position).normalize();
  return out.multiplyScalar(d).add(camera.position);
}
export function readSetting(key,def){
  try{const raw=localStorage.getItem('arcana-v2-'+key);return raw==null?def:JSON.parse(raw)}catch{return def}
}
export function saveSetting(key,value){
  try{localStorage.setItem('arcana-v2-'+key,JSON.stringify(value))}catch{return false}
  if(globalThis.__ARCANA_TOY__)globalThis.__ARCANA_TOY_SDK__?.saved?.();
  return true;
}
export function tex(size,draw){
  const c=document.createElement('canvas');c.width=c.height=size;
  const ctx=c.getContext('2d');ctx.translate(size/2,size/2);
  draw(ctx,size/2);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
export function brush(parent,geometry,material,x=0,y=0,z=0){
  const m=new T.Mesh(geometry,material);m.position.set(x,y,z);parent.add(m);return m;
}
export function release(group,disposeMat=true){
  group.removeFromParent();
  group.traverse(o=>{
    if(o.geometry&&!o.geometry.userData.shared)o.geometry.dispose();
    if(o.material&&disposeMat&&!o.material.userData.shared)o.material.dispose();
  });
}
