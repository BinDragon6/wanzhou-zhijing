// Packed heights describe separated, overhanging surfaces. Keep a direct
// lookup for a footstep, and the wider collision grid for a player's body.
// Unlike a single height field, walking below a bridge never snaps up to it.
export class WalkLayers{
  constructor(step,size){
    this.size=size;
    this.deck=this.layer(step);this.roof=this.layer(.5);
  }
  layer(step){
    const inv=1/step,width=Math.round(2*this.size*inv)+1;
    return {step,inv,width,cells:new Map()};
  }
  add(rows,span,rect,solids){
    const {step,width,cells}=span?this.deck:this.roof;
    for(let k=0;k<rows.length;k+=6){
      const i=rows[k],j=rows[k+1],count=rows[k+2];
      const low=rows[k+3]*.01,top=rows[k+4]*.01;
      const x=(i+(count-1)*.5)*step-this.size,z=j*step-this.size;
      const c=rect([x,low,z,count*step*.5,step*.5,top-low]);
      c.top=top;c.part=rows[k+5];c.deck=span;
      solids.push(c);
      for(let u=i;u<i+count;u++){
        const key=u+j*width,other=cells.get(key);
        // Where architecture overlaps, removing the top layer must leave
        // any independently supported floor below it accessible.
        if(!other)cells.set(key,c);
        else if(Array.isArray(other))other.push(c);
        else cells.set(key,[other,c]);
      }
    }
  }
  level(grid,x,z,limit,base){
    const k=Math.round((x+this.size)*grid.inv)+grid.width*Math.round((z+this.size)*grid.inv);
    const entry=grid.cells.get(k);
    if(!entry)return base;
    if(!Array.isArray(entry))return !entry.disabled&&entry.top<=limit&&entry.top>base?entry.top:base;
    for(const c of entry)if(!c.disabled&&c.top<=limit&&c.top>base)base=c.top;
    return base;
  }
  deckAt(x,z){return this.level(this.deck,x,z,Infinity,-300)}
  ground(x,z,base,from){
    const level=from??base;
    const road=this.level(this.deck,x,z,level+.61,base);
    if(level<base+2.75)return road;
    return this.level(this.roof,x,z,level+.45,road);
  }
}
