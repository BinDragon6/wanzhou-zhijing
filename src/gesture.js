const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,(a.z||0)-(b.z||0));
const mix=(a,b,u)=>a+(b-a)*u;

// Measure flexion using three-dimensional joint angles rather than the vertical
// order of fingertips. This works for both hands and when the wrist is tilted.
function flexion(p,a,b,c) {
  const ab=dist(p[a],p[b]),bc=dist(p[b],p[c]),ac=dist(p[a],p[c]);
  return Math.acos(clamp((ac*ac-ab*ab-bc*bc)/Math.max(.0000001,2*ab*bc),-1,1));
}
export function readGesture(landmarks,world,aspect=4/3){
  if(!landmarks || landmarks.length!==21) return null;
  const flat=landmarks.map(p=>({x:p.x*aspect,y:p.y,z:0}));
  const p=world?.length===21?world:landmarks.map(o=>({x:o.x*aspect,y:o.y,z:o.z*aspect}));
  const palmSize=Math.max(.0001,(dist(p[5],p[17])+dist(p[0],p[9]))*.5);
  const screenSize=Math.max(.0001,(dist(flat[5],flat[17])+dist(flat[0],flat[9]))*.5);
  const fingerCurl=i=>{
    const bend=.65*flexion(p,i,i+1,i+2)+.35*flexion(p,i+1,i+2,i+3);
    const fold=clamp(1.7-dist(p[i+3],p[0])/palmSize);
    return clamp(Math.max((bend-.15)/1.18,fold*.88));
  };
  const curls=[clamp(1.25-dist(p[4],p[9])/palmSize),...[5,9,13,17].map(fingerCurl)];
  const gap=.77*dist(flat[4],flat[8])/screenSize+.23*dist(p[4],p[8])/palmSize;
  const folded=curls.slice(2).filter(n=>n>.54).length;
  // A tucked index is often partly occluded in a fist. Check its projected
  // reach as well, so a noisy depth estimate cannot start an accidental cut.
  const tucked=curls[0]>.55 && curls[1]>.45 && dist(flat[8],flat[0])<screenSize*1.36;
  const fist=folded===3 && (tucked || (curls[1]>.63 && dist(p[8],p[0])<palmSize*1.32));
  const point=curls[1]<.43 && folded>=2 && gap>.40;
  // Accept a wider range of depth estimates for the open, three-finger OK
  // sign. Require closer contact when the other fingers are curled inward.
  const extended=[12,16,20].some(i=>dist(p[i],p[0])>palmSize*1.65);
  const touchGap=extended && folded<2 ? .42 : .24;
  const contact=gap<touchGap && !fist;
  const palm=[0,5,9,13,17].reduce((r,i)=>{
    r.x+=landmarks[i].x/5; r.y+=landmarks[i].y/5; return r;
  },{x:0,y:0});
  const knuckle=landmarks[9], wrist=landmarks[0];
  return {
    x:1-palm.x, y:palm.y, curls, point, gap, contact, fist,
    pinch:fist?0:clamp((.66-gap)/(.66-touchGap)),
    // The preview uses the same horizontal mirror as the on-screen avatar.
    tip:{x:1-(landmarks[8].x+landmarks[4].x)*.5, y:(landmarks[8].y+landmarks[4].y)*.5},
    roll:clamp(Math.atan2((wrist.x-knuckle.x)*aspect,wrist.y-knuckle.y)*.55,-.46,.55),
  };
}

// Hysteresis separates fingertip tremor from intentional releases. A tracking
// dropout must not fire a spell, even if the last movement was a long stroke.
export class GestureLatch{
  constructor(){this.reset()}
  reset(){
    this.pinched=false; this.candidate=null; this.lastSeen=-Infinity;
    this.looseAt=null; this.last=null;
  }
  feed(g,now){
    if(now-this.lastSeen>320 && (this.pinched||this.candidate)){
      const active=this.pinched;
      this.reset();
      if(active) return {type:'cancel'};
    }
    if(!g) return null;
    this.lastSeen=now;
    if(!this.pinched){
      if(!g.contact){this.candidate=null;return null}
      if(!this.candidate){ this.candidate={at:now,tip:g.tip}; return null }
      if(now-this.candidate.at<34) return null;
      this.pinched=true; this.last=g.tip; this.looseAt=null;
      return {type:'start',from:this.candidate.tip,to:g.tip};
    }
    if(g.fist){this.reset();return {type:'cancel'}}
    if(g.gap>=.56){
      this.looseAt??=now;
      if(now-this.looseAt>=32){
        const to=this.last;
        this.reset();
        return {type:'release',to};
      }
      return null;
    }
    this.looseAt=null;
    this.last={x:mix(this.last.x,g.tip.x,.72),y:mix(this.last.y,g.tip.y,.72)};
    return {type:'move',to:this.last};
  }
}
export function cutFromStroke(from,to,aspect){
  const dx=to.x-from.x,dy=to.y-from.y;
  if(Math.abs(dx)<.082 || Math.abs(dy)>Math.abs(dx)*aspect*1.45) return null;
  const slope=clamp(-dy/(dx*aspect),-.43,.43);
  // Fit the plane to the visible portion of the keep. Assist strokes whose
  // endpoints are both to one side or above the roof.
  const midY=(from.y+to.y)*.5;
  const centerY=midY+clamp((from.x+to.x)*.5-.5,-.21,.21)*aspect*slope;
  return { height:clamp(2.4+(.5-centerY)*13.5,1.16,3.65),slope,dir:Math.sign(dx) };
}
