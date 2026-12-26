// A side-on hand can be visible throughout the wind-up even though its
// fingertips overlap. Follow a small patch around the last *measured* palm.
// The trail may preserve a starting point. It can never end a gesture.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export class PalmTrail{
  reset(){this.patch=null;this.first=null;this.start=this.last=-Infinity}
  read(frame,hand,time){
    if(!frame){this.reset();return null}
    const {width:w,height:h,data:rgba}=frame;
    if(hand){
      const r=clamp(Math.round(hand.screenSize*h*.42),4,12);
      const x=Math.round((1-hand.x)*w),y=Math.round(hand.y*h);
      if(x<r||x>=w-r||y<r||y>=h-r){this.reset();return null}
      this.x=x;this.y=y;this.r=r;this.origin=hand;
      this.start=this.last=time;
      this.patch=this.first=this.cut(rgba,w,x,y,r);
      this.width=w;this.height=h;
      return null;
    }
    if(!this.patch||time<=this.last||time-this.last>165||time-this.start>1120||w!==this.width||h!==this.height){
      this.reset();return null;
    }
    const {x,y,r,patch,first}=this;
    const range=Math.round(clamp((time-this.last)*.0011*h,4,12));
    let cost=Infinity,bx=x,by=y;
    for(let j=Math.max(r,y-range);j<=Math.min(h-r-1,y+range);j++)
      for(let i=Math.max(r,x-range);i<=Math.min(w-r-1,x+range);i++){
        // Use the same sparse samples as the template, with bounded error
        // for specular highlights. Penalize drift from the initial palm.
        let local=0,original=0,k=0;
        for(let v=j-r;v<=j+r;v+=2)for(let u=i-r;u<=i+r;u+=2){
          const idx=4*(u+w*v);
          const z=(rgba[idx]+2*rgba[idx+1]+rgba[idx+2])*.25;
          local+=Math.min(60,Math.abs(z-patch[k]));
          original+=Math.min(60,Math.abs(z-first[k++]));
        }
        const score=(local*.76+original*.24)/k+.29*(Math.abs(i-x)+Math.abs(j-y));
        if(score<cost){cost=score;bx=i;by=j}
      }
    if(cost>28||Math.hypot(bx-(1-this.origin.x)*w,by-this.origin.y*h)>.34*h){this.reset();return null}
    this.patch=this.cut(rgba,w,bx,by,r);
    this.last=time;this.x=bx;this.y=by;
    const {screenSize,handedness,id}=this.origin;
    return {x:1-bx/w,y:by/h,screenSize,handedness,id,sign:'palm'};
  }
  cut(data,w,x,y,r){
    const patch=new Uint8Array((r+1)**2);
    let k=0;
    for(let v=y-r;v<=y+r;v+=2)for(let u=x-r;u<=x+r;u+=2){
      const idx=4*(u+w*v);
      patch[k++]=(data[idx]+2*data[idx+1]+data[idx+2])*.25;
    }
    return patch;
  }
}

// A fast stroke can put an open palm in the detector for one frame only.
// Confirm that specific measurement in the very next image. Both arrival
// patches must match each other and differ from the background previously
// visible there. This check never synthesizes a hand, a tip or an origin.
export class PalmArrival extends PalmTrail{
  reset(){super.reset();this.background=null}
  reference(frame){this.background=frame;this.patch=null}
  prepare(frame,hand,time){
    const bg=this.background;
    if(!bg||bg.width!==frame.width||bg.height!==frame.height)return;
    this.read(frame,hand,time);
    if(!this.patch)return;
    const old=this.cut(bg.data,bg.width,this.x,this.y,this.r);
    let change=0,texture=0;
    for(let i=0;i<old.length;i++){
      change+=Math.min(65,Math.abs(old[i]-this.patch[i]));
      if(i)texture+=Math.abs(this.patch[i]-this.patch[i-1]);
    }
    if(change<old.length*17||texture<old.length*4.5)this.patch=null;
    this.before=old;
  }
  confirm(frame,time){
    if(!this.patch)return null;
    const at=this.start,old=this.before;
    const sample=this.read(frame,null,time);
    if(!sample)return null;
    let change=0,delta=0;
    for(let i=0;i<old.length;i++){
      change+=Math.min(65,Math.abs(old[i]-this.patch[i]));
      delta+=Math.min(65,Math.abs(this.first[i]-this.patch[i]));
    }
    this.patch=null;
    return change>old.length*15&&delta<change*.76?at:null;
  }
}

// Compare both sides of a potential crossing. Keep the recovered hand
// detector pointed at the destination for a few frames after a fast pass.
// Frame differences only schedule a crop and can corroborate motion. They
// cannot produce a selection without a measured open palm at either end.
export class PalmCrossing{
  constructor(){this.reset()}
  reset(){this.frames=[];this.until=-Infinity;this.step=0}
  read(frame,time,x){
    const {width:w,height:h,data}=frame;
    const frames=this.frames;
    if(frames.length&&(frames.at(-1).w!==w||frames.at(-1).h!==h))this.reset();
    const q=this.frames;
    while(q.length&&time-q[0].time>355)q.shift();
    // Every third pixel is enough to measure the area with new motion.
    const grid=new Uint8Array(Math.ceil(w/3)*Math.ceil(h/3));
    let i=0;
    for(let y=0;y<h;y+=3)for(let u=0;u<w;u+=3){
      const k=4*(u+y*w);grid[i++]=(data[k]+data[k+1]*2+data[k+2])>>2;
    }
    const old=q[0];
    if(!q.length||time-q.at(-1).time>=47)q.push({time,w,h,grid});
    if(old&&time-old.time>=165){
      const dx=Math.ceil(w/3),dy=Math.ceil(h/3);
      const a=Math.floor(dx*.14),b=Math.floor(dx*.43),top=Math.floor(dy*.18),bottom=Math.floor(dy*.86);
      let l=0,r=0;
      for(let v=top;v<bottom;v++)for(let u=a;u<b;u++){
        const j=dx*v+u,k=dx*(v+1)-u-1;
        if(Math.abs(grid[j]-old.grid[j])>28)l++;
        if(Math.abs(grid[k]-old.grid[k])>28)r++;
      }
      const area=(bottom-top)*(b-a);
      if(Math.min(l,r)>.066*area&&Math.max(l,r)>.113*area){
        this.step=x>=.5?1:-1;this.until=time+188;
      }
    }
    return time<this.until?this.step:0;
  }
}
