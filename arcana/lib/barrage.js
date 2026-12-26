// One timetable drives the projectile renderers and the damage queue.
// With a single target every projectile contributes. A crowd splits fire in
// round-robin order, retaining the original total damage per target.
export const barrages=Object.freeze({
  echo:{count:6,step:.094},volley:{count:7,step:.094},stars:{count:13,step:.091},storm:{count:5,step:.12},
  jian:{count:15,step:.065},
});
export function strikeTimes(id,slot,size){
  const spec=barrages[id];
  if(!spec||slot<0||size<=0||slot>=size)return [0];
  const times=[];
  for(let j=slot;j<spec.count;j+=size){
    times.push(j*spec.step);
    if(id==='storm')times.push(j*spec.step+.1);
  }
  return times.length?times:[0];
}
export function divideDamage(total,count,j){
  const n=Math.round(total);
  return Math.round(n*(j+1)/count)-Math.round(n*j/count);
}
