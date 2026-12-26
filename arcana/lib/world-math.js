import * as T from 'three';

export const {sin,cos,exp,abs,min,max,sqrt,floor,PI,pow,hypot}=Math;
export const TAU=2*PI;
export const clamp = x => max(0,min(1,x));
export function smooth(a,b,x) { const k=clamp((x-a)/(b-a)); return k*k*(3-2*k); }
export const mix=(a,b,t)=>a+(b-a)*t;
export const hill=(x,z,X,Z,rx,rz=rx)=>exp(-(((x-X)/rx)**2+((z-Z)/rz)**2));
export function seed(s) {
  return () => ((s=Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296;
}
export const rgb=c=>new T.Color(c);
const colors=new Map();
export function tint(c,v=1) {
  if(c?.isColor) return v===1?c:c.clone().multiplyScalar(v);
  if(!colors.has(c)) colors.set(c,rgb(c));
  const a=colors.get(c);
  return v===1?a:a.clone().multiplyScalar(v);
}

export const locations=[
  {id:'court',name:'晴风城堡',x:0,z:10,lookX:0,lookZ:-9},
  {id:'falls',name:'云瀑飞桥',x:-15,z:-16,lookX:-28,lookZ:-56},
  {id:'mill',name:'风车小镇',x:24,z:-13,lookX:20,lookZ:-26},
  {id:'grove',name:'紫晶幽谷',x:-49,z:35,lookX:-52,lookZ:22},
  {id:'shrine',name:'樱山神社',x:46,z:36,lookX:46,lookZ:56},
  {id:'gate',name:'星环遗迹',x:8,z:-46,lookX:8,lookZ:-64},
  {id:'ridge',name:'牧歌高地',x:-47,z:-32,lookX:-54,lookZ:-47}
];
export function nearestLocation(x,z) {
  // The court spawn faces its castle from 19 m away. Inside the ruined
  // gate the bridge spawn can be nearer, but R should stay at the castle.
  if(Math.abs(x)<6.5&&z> -16&&z< -5)return locations[0];
  let nearest=locations[0],score=Infinity;
  for(const p of locations) {
    const dist=(p.x-x)**2+(p.z-z)**2;
    if(dist<score){score=dist;nearest=p;}
  }
  return nearest;
}
export const areaName=(x,z)=>nearestLocation(x,z).name;
export const waterLevel=-.65, bounds=86;
export const riverX = z=>-24.5+4.2*sin((z+12)*.088)+2.5*sin((z+25)*.148);
export const riverWidth=z=>5.2+.89*sin(z*.167+.8)+5.65*exp(-(((z+49)*.093)**2))+
    3.4*exp(-(((z-53)*.096)**2));
export const bridges=[-16,31].map(z=>({x:riverX(z),z,half:riverWidth(z)+4.5}));
export function riverEdge(x,z){
  const bank=abs(x-riverX(z))-riverWidth(z);
  return max(bank,-56-z);
}
export function zoneGrove(x,z){return hill(x,z,-52,23,21,24);}
export function zoneShrine(x,z){return hill(x,z,46,53,22,19);}
function level(x,z,X,Z,r,base,top) { return mix(base,top,1-smooth(.84*r,1.46*r,hypot(x-X,z-Z))); }
export function land(x,z) {
  const q=.5*sin(.137*x+.051*z)+.6*cos(.146*z-.075*x)+.38*cos(.256*x+.113*z)+.13*sin(.49*z+.23*x);
  const shoulder=smooth(10,42,hypot(x,z+1));
  let y= .9+q*1.25+shoulder*1.18+
    7*hill(x,z,51,53,27,28)+5.4*hill(x,z,43,-44,28,24)+
    7.4*hill(x,z,-57,-42,23,31)+4*hill(x,z,-64,58,30,21)+
    4.4*hill(x,z,4,63,29,25)+1.8*hill(x,z,8,-68,28,18);
  y+=smooth(73,111,max(abs(x),abs(z)))*(16+3*sin(x*.33)+4.5*sin(z*.217));
  y=level(x,z,46,54,11,y,8.9);
  y=level(x,z,8,-63,13,y,4.1);
  y=level(x,z,-52,23,11,y,1.5);
  y=level(x,z,-53,-43,12,y,8.8);
  y=level(x,z,23,-23,12,y,1.86);
  y=level(x,z,36,-34,10,y,4.6);
  y=level(x,z,16.4,-21.5,6.4,y,2.04);
  // A cut in the highlands forms the bed and beach of the river.
  const edge=riverEdge(x,z);
  const farBank=smooth(-51,-59,z);
  const slope=clamp(max(0,y-1.1)/8);
  const beach=mix(waterLevel-.85,waterLevel+.64,smooth(-2.6,1.9,edge));
  y=mix(beach,y,smooth(1.25,7.2+slope*5.7,edge));
  for(const bridge of bridges){
    const along=abs(x-bridge.x), across=abs(z-bridge.z);
    const approach=(1-smooth(bridge.half-.1,bridge.half+6,along))*(1-smooth(1.8,5.1,across));
    y=mix(y,.27,approach*smooth(bridge.half-2.7,bridge.half-.29,along));
  }
  y+=farBank*(1-smooth(6,21,abs(x+27)))*14.5;
  const arena=max(abs(x)-11,abs(z-2.6)-9.4);
  const castle=max(abs(x)-5.45,abs(z+10.2)-3.7);
  return y*smooth(0,6,min(arena,castle));
}
export function deck(x,z) {
  for(const b of bridges) {
    const u=(x-b.x)/b.half;
    if(abs(u)<1.005 && abs(z-b.z)<1.84) return .32+1.23*(1-u*u);
  }
  return -Infinity;
}
export const ground=(x,z)=>max(waterLevel-.45,land(x,z),deck(x,z));
export const isWater=(x,z)=>ground(x,z)<waterLevel+.01;
// Authored paths guide players from the keep to all six outer destinations.
const routes=[
  [1.02,[0,-7],[.18,-4],[1,-2],[1.07,0],[-.7,3.8],[-1.55,6.4],[-.62,10],[.6,13.5],[2,16],[5,18.8],[10,20],[18,20.5],[24,24],[31,31],[40,37],[46,40],[46,56]],
  [.92,[.74,-1],[4.4,-1.8],[8,-4.8],[10.9,-9.8],[14.5,-12],[19,-12],[23,-14],[25,-17],[24,-23],[24.5,-29],[29,-34],[37,-36],[41,-44],[39,-53]],
  [.81,[-1,4.4],[-6,4.1],[-10,.8],[-10.7,-5.8],[-12,-13],[-15,-16],[-27,-16],[-37,-16],[-43,-19],[-47,-25],[-47,-32],[-51,-40],[-56,-44],[-63,-49]],
  [.87,[-12,-13],[-11,-20],[-9,-26],[-4,-30],[2,-34],[7,-40],[8,-50],[8,-61]],
  [.83,[1,14],[-4,17],[-10,25],[-14,29.5],[-19,31],[-32,31],[-38,33],[-44,35],[-49,35],[-52,30],[-52,23]],
  [.62,[24,-22],[31,-19],[37,-22],[41,-28],[40,-35]],
  [.74,[-47,-30],[-53,-23],[-58,-17],[-57,-6],[-53,3],[-51,15],[-52,23]]
];
const segments=[];
for(const [w,...pts] of routes) for(let i=1;i<pts.length;i++){
  const [a,b]=pts[i-1],[c,d]=pts[i],dx=c-a,dz=d-b;
  segments.push({a,b,w,dx,dz,inv:1/(dx*dx+dz*dz),x0:min(a,c)-4,x1:max(a,c)+4,z0:min(b,d)-4,z1:max(b,d)+4});
}
const bins=new Map();
for(const s of segments) for(let i=floor(s.x0/8);i<=floor(s.x1/8);i++) for(let j=floor(s.z0/8);j<=floor(s.z1/8);j++){
  const id=i+100*j;
  if(!bins.has(id)) bins.set(id,[]);
  bins.get(id).push(s);
}
export function path(x,z) {
  const candidates=bins.get(floor(x/8)+floor(z/8)*100);
  let dst=6;
  if(!candidates)return dst;
  for(const s of candidates){
    const u=x-s.a,v=z-s.b,t=clamp((u*s.dx+v*s.dz)*s.inv);
    dst=min(dst,sqrt((u-t*s.dx)**2+(v-t*s.dz)**2)-s.w);
  }
  return dst+.079*sin(6.1*x+1.5*z)+.043*sin(z*10-x*3.86)+.063*sin(x*2+z*1.4);
}
export function isReserved(x,z,margin=0) {
  return (abs(x)<11.1+margin && z>=-6.92-margin&&z<=12.1+margin) ||
    (abs(x)<5.9+margin && z>=-14.5-margin&&z<=-6.75+margin) ||
    locations.some(p=>(p.x-x)**2+(p.z-z)**2<(2.8+margin)**2);
}

// Compact static geometry builder. Triangles are baked only once for the
// architecture and authored props. Repeated natural forms use instancing.
const temp = new T.Object3D();
const up = new T.Vector3(0,1,0);
const v3 = new T.Vector3(), line = new T.Vector3();
const unitBox = new T.BoxGeometry(1,1,1);
const spheres = [new T.IcosahedronGeometry(1,0),new T.IcosahedronGeometry(1,1)];
const cylCache = new Map();
export class Shape {
  constructor(){this.points=[];this.paint=[];this.origin=new T.Matrix4();}
  frame(x=0,y=0,z=0,yaw=0,s=1) {
    this.origin.makeRotationY(yaw);this.origin.scale(v3.setScalar(s));this.origin.setPosition(x,y,z);
    return this;
  }
  vertex(p,col) {
    const v=v3.fromArray(p).applyMatrix4(this.origin); this.points.push(v.x,v.y,v.z);
    const c=tint(col);this.paint.push(c.r,c.g,c.b);
  }
  tri(a,b,c,A,B=A,C=A){ this.vertex(a,A);this.vertex(b,B);this.vertex(c,C); }
  quad(a,b,c,d,A,B=A,C=A,D=A){ this.tri(a,b,d,A,B,D);this.tri(b,c,d,B,C,D); }
  add(g,mat,col){
    const pos=g.attributes.position,index=g.index?.array;
    const n=index?.length??pos.count, c=tint(col);
    mat.premultiply(this.origin);
    for(let i=0;i<n;i++){
      const v=v3.fromBufferAttribute(pos,index?index[i]:i).applyMatrix4(mat);
      this.points.push(v.x,v.y,v.z);this.paint.push(c.r,c.g,c.b);
    }
  }
  part(g,x,y,z,w,h,d,col,rx=0,ry=0,rz=0){
    temp.position.set(x,y,z);temp.rotation.set(rx,ry,rz,'YXZ');temp.scale.set(w,h,d);temp.updateMatrix();
    this.add(g,temp.matrix,col);
  }
  box(x,y,z,w,h,d,col,rx=0,ry=0,rz=0){this.part(unitBox,x,y,z,w,h,d,col,rx,ry,rz);}
  rock(x,y,z,w,h,d,col,rx=0,ry=0,rz=0,lod=0){this.part(spheres[lod],x,y,z,w,h,d,col,rx,ry,rz);}
  column(x,y,z,rt,rb,h,col,n=8,rx=0,ry=0,rz=0) {
    const k=rt+'/'+rb+'/'+n;
    if(!cylCache.has(k)) cylCache.set(k,new T.CylinderGeometry(rt,rb,1,n));
    this.part(cylCache.get(k),x,y,z,1,h,1,col,rx,ry,rz);
  }
  beam(a,b,width,depth,col,g=unitBox) {
    temp.position.fromArray(a);line.fromArray(b).sub(temp.position);
    temp.position.addScaledVector(line,.5);
    temp.scale.set(width,line.length(),depth);
    temp.quaternion.setFromUnitVectors(up,line.normalize());temp.updateMatrix();
    this.add(g,temp.matrix,col);
  }
  geometry() {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.points,3));
    g.setAttribute('color',new T.Float32BufferAttribute(this.paint,3));
    g.computeVertexNormals();
    return g;
  }
  build(root,mat=null,cast=true,receive=true,name='') {
    const m=new T.Mesh(this.geometry(),mat||new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
    m.castShadow=cast;m.receiveShadow=receive;m.name=name;root.add(m);return m;
  }
}
export function scatter(root,g,mat,instances,shadow=false,receive=false,name='') {
  if(!instances.length)return;
  const mesh=new T.InstancedMesh(g,mat,instances.length);
  mesh.castShadow=shadow;mesh.receiveShadow=receive;mesh.name=name;
  let i=0;
  for(const [x,y,z,wx,hy,dz,c,ry=0,rz=0,rx=0] of instances) {
    temp.position.set(x,y,z);temp.rotation.set(rx,ry,rz,'YXZ');temp.scale.set(wx,hy,dz);
    temp.updateMatrix();mesh.setMatrixAt(i,temp.matrix);mesh.setColorAt(i++,tint(c));
  }
  mesh.computeBoundingSphere();
  root.add(mesh);
  return mesh;
}

