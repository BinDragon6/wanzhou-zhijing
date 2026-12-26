import {grid,wide,readGround} from './ground.mjs';
import {out} from './source.mjs';
import {writeFileSync} from 'node:fs';
const {mask,h,roof,upper}=readGround();
const lots=[], reserved=[];
let seed=78723;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const pick=a=>a[Math.floor(rand()*a.length)];
const inside=(x,z,a,b)=>Math.abs(x-a[0])<a[2]+b[0]&&Math.abs(z-a[1])<a[3]+b[1];
// Keep the furnace's arena, dynamo court, tower axis and main road clear.
reserved.push([-71,-90,23,20],[82,-38,16,14],[-10,10,6.6,29],[-10,-43.5,3.8,29],[-16,81,4,7],[56,54,6,6],[-63,71,6,6]);
const offsets=[[0,1],[1,0],[0,-1],[-1,0]];
function roadFacing(x,z,w,d){
  let best=-Infinity,face=0;
  for(let k=0;k<4;k++){
    const [a,b]=offsets[k];let score=0;
    for(let j=3;j<14;j+=.6){
      const n=grid(x+j*a,z+j*b);
      if(mask[n]===2||mask[n]===4)score+=Math.max(0,18-j);
      if(roof[n]>h[n]+175)score-=7;
    }
    if(score>best){best=score;face=k}
  }
  return {face,score:best};
}
function survey(x,z,w,d,small=false){
  if(reserved.some(q=>inside(x,z,q,[w/2+.48,d/2+.48])))return null;
  let min=1e3,max=-1e3,n=0,paving=0,street=0,high=0;
  const c=grid(x,z),rx=Math.ceil(w*2.5)+1,rz=Math.ceil(d*2.5)+1;
  for(let j=-rz;j<=rz;j+=2)for(let i=-rx;i<=rx;i+=2){
    const k=c+i+wide*j,y=h[k];
    if(mask[k]===7||upper[k]>y+90||roof[k]-y>105)return null;
    if(roof[k]-y>45)high++;
    if(mask[k]===4)return null;
    if(mask[k]===2||mask[k]===5)street++;
    if(mask[k]===3)paving++;
    min=Math.min(min,y);max=Math.max(max,y);n++;
    if(max-min>(small?29:81)||y>1120||y< -710)return null;
  }
  if(street/n>.07||high/n>.04)return null;
  const {score,face}=roadFacing(x,z,w,d);
  if(score<19)return null;
  return {x,z,w,d,face,y:(max+1)/100,drop:(max-min)/100,score:score+75*paving/n-28*(max-min)/100+85*rand()};
}
function place(q,type,stage){
  const {x,z,w,d,face,y,drop}=q;
  let floors=type==='foundry'?pick([2,3,4]):type==='spire'?pick([4,5,6]):type==='inn'?pick([2,3]):type==='cottage'?pick([1,2]):1;
  if(z<0&&Math.abs(x)<54&&stage===0)floors++;
  if(z>15&&type!=='spire')floors=Math.min(floors,2);
  const color=pick([0,1,2,3,4,5]),id='K'+String(lots.length+1).padStart(3,'0');
  lots.push({id,x,z,y,drop,w:face%2?d:w,d:face%2?w:d,face,type,color,floors,seed:Math.floor(rand()*1e5)});
  const pad=stage===2?.22:.54;
  reserved.push([x,z,w/2+pad,d/2+pad]);
}
for(const [stage,count,maxNorth,maxSouth,sizes] of [
  [0,18500,34,11,[[7.8,6.6],[6.4,6.4],[6,5.4],[5.6,6.2]]],
  [1,24500,36,12,[[4.6,4.6],[4.2,4.8],[4.6,3.8],[4.1,4.2]]],
  [2,24500,36,14,[[3.2,2.4],[2.8,2.5],[2.5,2.3],[2.5,3.4]]]
]){
  let north=0,south=0;const candidates=[];
  for(let i=0;i<count;i++){
    const x=Math.round((rand()-.5)*530)*.4,z=Math.round((rand()-.5)*520)*.4;
    if(z>0&&z<25)continue;
    const [w,d]=pick(sizes),q=survey(x,z,w,d,stage===2);
    if(q){q.score+=Math.max(0,55-Math.abs(x))*.85;candidates.push(q)}
  }
  for(const q of candidates.sort((a,b)=>b.score-a.score)){
    if(q.z<0?north>=maxNorth:south>=maxSouth)continue;
    if(reserved.some(a=>inside(q.x,q.z,a,[q.w/2+.6,q.d/2+.6])))continue;
    const type=stage===2?pick(['stall','stall','kiosk','kiosk','shrine']):stage===1?
      pick(['cottage','inn','inn','foundry','cottage','spire']):pick(['spire','foundry','spire','inn','foundry','inn']);
    place(q,type,stage);
    if(q.z<0)north++;else south++;
  }
  console.log('phase',stage,'accepted lots',north,south);
}
// Convert verge and parking space to a pedestrian market while protecting
// the seven spawning sight lines and the through route under the viaduct.
reserved.push([-70.57,-68,6.77,29],[-69.2,-44.1,6,5],[-10.16,-18,3.23,34],
  [19.6,-57.6,5,5],[-88.4,52.6,5,5],[-19,53.22,5,5],[82.43,-16.4,5,5],
  [25.8,-49.36,5.9,6.27],[32.76,-52.19,2,2],[-76,59.6,8,2.16],
  [-32,-31.3,3,3],[-50,-37.12,1.21,1.21],[-51.6,-16.6,1,1],[18.8,-35.6,1.8,1.8],
  [-76.75,-57,2,2],[-31,-52.48,2,2],[-67.3,67.3,2,2]);
const candidates=[];
for(let u=0;u<33000;u++){
  const x=+(rand()*152-82).toFixed(1),z=+(-rand()*73-2).toFixed(1);
  const high=rand()<.58;
  const [w,d]=high?pick([[4.6,4.2],[4.3,4.4],[4.1,4.25],[5.3,4.4]]):pick([[3.2,2.5],[2.6,2.7],[2.8,3.1]]);
  const rx=Math.ceil(w*2.5)+1,rz=Math.ceil(d*2.5)+1,c=grid(x,z);
  if(reserved.some(a=>inside(x,z,a,[w*.5+.39,d*.5+.39])))continue;
  let lo=1e5,hi=-1e5,street=0,lights=0,building=0,count=0;
  for(let j=-rz;j<=rz;j+=2)for(let i=-rx;i<=rx;i+=2){
    const k=c+j*wide+i;
    const Y=h[k];
    if(mask[k]===7||upper[k]>Y+40||Y< -446||Y>770)building+=500;
    if(roof[k]-Y>64)building++;
    if(mask[k]===2||mask[k]===5)street++;
    if(mask[k]===4)lights++;
    lo=Math.min(lo,Y);hi=Math.max(hi,Y);count++;
  }
  if(building||hi-lo>52||street/count>.64||lights/count>.05)continue;
  const {face,score}=roadFacing(x,z,w,d);
  if(score<26)continue;
  candidates.push({x,y:(hi+2)/100,z,w,d,drop:(hi-lo)/100,face,high,score:score+rand()*68+(high?69:0)-street/count*44});
}
let bonus=0;
for(const q of candidates.sort((a,b)=>b.score-a.score)){
  if(reserved.some(a=>inside(q.x,q.z,a,[q.w*.5+.8,q.d*.5+.8])))continue;
  const type=q.high?pick(['inn','inn','foundry','spire','cottage']):pick(['kiosk','stall','stall','shrine']);
  place(q,type,1);
  if(++bonus>=34)break;
}
console.log('additional verge lots',bonus);
for(const o of lots){o.x=+o.x.toFixed(3);o.z=+o.z.toFixed(3)}
writeFileSync(out+'/lots.json',JSON.stringify(lots,null,1));
console.log(lots.length,'lots /',Object.entries(Object.groupBy(lots,o=>o.type)).map(([n,l])=>n+' '+l.length).join(' · '));
