import {bounds} from './source.mjs';
import {raster,size,step,wide} from './ground.mjs';

// Place cuts between the bents, halfway between samples. Each part of a
// span, including kerbs, paint, underside and lights, shares its break state.
const street=[-56.5,-47.1,-39.9,-34.5,-27.1,-21.9,-15.5,-8.9,-5.1,1.9,8.3,12.9,18.9,25.1,30.7,38.3];
const climb=[-29.3,-23.5,-17.9,-12.1];
const names=['西塔连廊','风标连廊','冷却管桥','货运连廊','炉井管桥','吊车栈桥'];
const line=x=>Math.floor(x/step)*step+step*.5;
export function elevated(o){
  const {group:g,name:n,parent:p,box:b}=o;
  if(g===18)return {name:'云轨高架',x:street};
  if(g!==3)return null;
  if(n.startsWith('A10 / Climb'))return {name:'北环引桥',x:climb};
  if(p==='Bay03 / A10')return {name:'北环停车台',x:[.7,7.1],z:[-63.3]};
  const rail=/^S0([1-6]) /.exec(n);
  if(!rail)return null;
  const count=Math.ceil(Math.hypot(b[3]-b[0],b[5]-b[2])/6.9);
  return {name:n.slice(0,3)+' · '+names[Number(rail[1])-1],
    x:Array.from({length:count-1},(_,i)=>line(b[0]+(i+1)*(b[3]-b[0])/count))};
}

export function splitSpans(o,layout,split){
  const parts=new Map(),xs=layout.x,zs=layout.z||[];
  function add(poly,i,j,mat){
    if(poly.length<3)return;
    const key=i+1+j*(xs.length+1);
    let a=parts.get(key);
    if(!a){a={v:[],f:[],c:[]};parts.set(key,a)}
    const start=a.v.length/3;
    for(const point of poly)a.v.push(...point);
    for(let k=2;k<poly.length;k++){a.f.push(start,start+k-1,start+k);a.c.push(mat)}
  }
  function carve(poly,axis,cuts,consume){
    for(let i=0;i<cuts.length;i++){
      const c=cuts[i];
      if(poly.every(v=>v[axis]<c)){consume(poly,i);return}
      if(poly.every(v=>v[axis]>=c))continue;
      const [l,r]=split(poly,axis,c);consume(l,i);poly=r;
    }
    consume(poly,cuts.length);
  }
  const point=i=>[o.v[i*3],o.v[i*3+1],o.v[i*3+2]];
  for(let i=0;i<o.c.length;i++){
    const tri=[point(o.f[3*i]),point(o.f[3*i+1]),point(o.f[3*i+2])];
    carve(tri,0,xs,(slab,x)=>carve(slab,2,zs,(p,z)=>add(p,x,z,o.c[i])));
  }
  return [...parts].map(([id,a])=>[layout.name+' · '+String(id).padStart(2,'0'),
    {...o,...a,box:bounds(a.v),kind:'span',span:true}]);
}

// Bake height intervals from the final triangulation, after the fracture
// pass. Every walkable sample records the exact packet holding it up. A
// broken piece cannot leave air that the player can stand on. Narrow pillars
// extend to the terrain only where an actual vertical column is present.
export function elevatedRows(v,idx,parts,center,scale,isSpan,hAt){
  const stride=isSpan?step:.5,n=isSpan?wide:Math.round(2*size/stride)+1;
  const world=Float32Array.from(v,(value,i)=>value*scale+center[i%3]);
  const ids=new Uint16Array(v.length/3);
  for(let i=0,off=0;i<parts.length;i++){ids.fill(i,off,parts[i][0]);off=parts[i][0]}
  const cells=new Map();
  raster({v:world,f:idx,c:[]},(key,y,mat,tri)=>{
    const part=ids[idx[tri*3]],q=cells.get(key);
    if(!q){cells.set(key,[y,y,part]);return}
    if(y>q[1]){q[1]=y;q[2]=part}
    if(y<q[0])q[0]=y;
  },stride,size,n);
  const rows=[];
  let prev=-2;
  for(const key of Array.from(cells.keys()).sort((u,v)=>u-v)){
    const i=key%n,j=(key-i)/n,x=i*stride-size,z=j*stride-size,base=hAt(x,z);
    if(!Number.isFinite(base))continue;
    const [lower,top,part]=cells.get(key);
    // Ground-level openings use the higher-detail wall contacts. Above
    // them the same roof mask prevents flying through a skyline facade.
    if(!isSpan&&top<base+3.45)continue;
    const bottom=isSpan?Math.max(base-.05,Math.min(lower,top-.19)):Math.max(base+3.12,Math.min(lower,top-.22));
    if(top<bottom)continue;
    const lo=Math.round(bottom*100),hi=Math.round(top*100),k=rows.length-6;
    if(key===prev+1&&rows[k+1]===j&&rows[k+5]===part&&rows[k+2]<(isSpan?6:5)&&
      Math.abs(rows[k+3]-lo)<=4&&Math.abs(rows[k+4]-hi)<=3){
      rows[k+2]++;rows[k+3]=Math.min(rows[k+3],lo);rows[k+4]=Math.max(rows[k+4],hi);
    }else rows.push(i,j,1,lo,hi,part);
    prev=key;
  }
  return Int16Array.from(rows);
}
