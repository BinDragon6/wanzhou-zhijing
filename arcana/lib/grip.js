// In wand mode only the wrist, palm width and thumb web initialize tracking.
// No finger spelling, pinch latch, hand seal classifier or gesture timer runs.
const mix=(p,q,k=.5)=>({x:p.x*(1-k)+q.x*k,y:p.y*(1-k)+q.y*k});
const bound=(x,a,b)=>Math.max(a,Math.min(b,x));
const fist=[.82,.88,.89,.91,.9];
// A closed fist pointing at a webcam can hide every finger. The pose model
// still supplies a wrist and three rough knuckle positions. They bound the
// search region. They neither locate a tip nor stand in for a real stick.
export function wristGrips(p,aspect){
  if(!p||p.length<23||!p[11]||!p[12])return [];
  const span=Math.hypot((p[11].x-p[12].x)*aspect,p[11].y-p[12].y);
  if(span<.085||span>.97)return [];
  // A turned torso or a crossed arm can collapse shoulder width. The
  // ear-to-ear span supplies a conservative lower scale in a close-up.
  const ears=p[7]&&p[8]&&Math.min(p[7].visibility,p[8].visibility)>.65?
    Math.hypot((p[7].x-p[8].x)*aspect,p[7].y-p[8].y):0;
  const uncertain=ears>.115&&span<ears*1.95;
  const list=[];
  for(const i of [15,16]){
    const w=p[i],k=p[i+4],a=p[i+2],b=p[i+6];
    if(!w||!k||!a||!b||w.visibility<(uncertain?.20:.40))continue;
    const fx=1-(w.x*.31+a.x*.16+k.x*.28+b.x*.25),fy=w.y*.31+a.y*.16+k.y*.28+b.y*.25;
    if(!Number.isFinite(fx+fy)||fx<-.045||fx>1.045||fy<-.04||fy>1.065||w.y>1.085)continue;
    const reach=bound((p[i-4].z-w.z)/span,0,2.4);
    const screenSize=bound(Math.max(span*(.264+.061*reach),ears*.63),.047,.233);
    const elbow=p[i-2];
    const forearm=elbow&&elbow.visibility>.28?{x:1-elbow.x,y:elbow.y}:null;
    const grip={x:bound(fx,.018,.982),y:bound(fy,.018,.965)};
    list.push({...grip,grip,center:grip,screenSize,landmarks:[],id:i,sign:'none',canGrip:true,
      tip:grip,indexTip:grip,roll:0,curls:fist,pinch:0,confidence:w.visibility,
      handedness:i===15?'Left':'Right',coarse:true,wrist:true,forearm,uncertain:w.visibility<.40});
  }
  return list;
}
export function coarseGrip(raw,aspect){
  const p=raw.landmarks;
  if(!p||p.length<21||p.some(v=>!Number.isFinite(v.x+v.y)))return null;
  const landmarks=p.map(v=>({x:1-v.x,y:v.y}));
  const dist=(a,b)=>Math.hypot((p[a].x-p[b].x)*aspect,p[a].y-p[b].y);
  const screenSize=(dist(0,9)+dist(5,17))*.5;
  if(screenSize<.028||screenSize>.72)return null;
  const center=mix(landmarks[0],landmarks[9],.63);
  const web=mix(mix(landmarks[4],landmarks[6]),landmarks[5],.18);
  // An open hand is a deliberate release. A raised thumb, a loosely held
  // pencil and partially obscured fingertips are all allowed.
  // A fist seen from the thumb side projects the fingertips *past* the
  // wrist, just like a flat palm. Check whether they are still gathered
  // around the thumb web. This alone can never supply a rod or a tip.
  const long=[8,12,16,20].filter(i=>dist(0,i)>screenSize*1.73).length>=3;
  const gathered=long&&dist(4,6)<screenSize*.81&&dist(4,8)<screenSize*1.12&&
    dist(4,12)<screenSize*1.44&&dist(8,16)<screenSize*.81&&dist(8,20)<screenSize*1.14;
  const open=long&&!gathered;
  const grip=gathered?mix(landmarks[4],landmarks[8],.35):web;
  return {...center,center,grip,screenSize,landmarks,gathered,id:0,sign:open?'palm':'none',canGrip:!open,
    tip:grip,indexTip:landmarks[8],roll:0,curls:fist,pinch:0,confidence:raw.confidence,
    handedness:raw.handedness,coarse:true};
}

// Short baseline patch matching bridges a missed hand detection. A real hand
// must have been seen recently. Patch estimates cannot initiate a new lock.
function follow(old,frame,hand){
  if(!old||!frame||old.width!==frame.width||old.height!==frame.height)return null;
  const {width:w,height:h}=frame,ix=Math.round((1-hand.grip.x)*w),iy=Math.round(hand.grip.y*h);
  const radius=bound(Math.round(hand.screenSize*h*.39),7,35),step=Math.max(2,Math.floor(radius*.32));
  const points=[];
  for(let y=iy-radius;y<=iy+radius;y+=step)for(let x=ix-radius;x<=ix+radius;x+=step){
    if(x<1||y<1||x>=w-1||y>=h-1)continue;
    const i=4*(x+y*w)+1;
    const grad=Math.abs(old.data[i-4]-old.data[i+4])+Math.abs(old.data[i-4*w]-old.data[i+4*w]);
    if(grad>8)points.push([x,y,old.data[i]]);
  }
  if(points.length<8)return null;
  const match=(dx,dy)=>{
    let n=0,err=0;
    for(const [x,y,g] of points){
      const u=x+dx,v=y+dy;
      if(u<0||u>=w||v<0||v>=h)continue;
      err+=Math.min(62,Math.abs(frame.data[4*(v*w+u)+1]-g));n++;
    }
    return n<points.length*.74?Infinity:err/n+.082*Math.hypot(dx,dy);
  };
  let best=match(0,0),mx=0,my=0;
  if(best>6)for(const d of [4,1]){
    const x0=mx,y0=my,range=d===4?Math.min(24,Math.max(8,4*Math.round(radius*.23))):3;
    for(let y=y0-range;y<=y0+range;y+=d)for(let x=x0-range;x<=x0+range;x+=d){
      const score=match(x,y);
      if(score<best){best=score;mx=x;my=y}
    }
  }
  if(best>24)return null;
  const move=p=>({x:p.x-mx/w,y:p.y+my/h});
  const center=move(hand.center),grip=move(hand.grip);
  if(grip.x<0||grip.x>1||grip.y<0||grip.y>1)return null;
  return {...hand,...center,grip,center,tip:grip,landmarks:hand.landmarks.map(move),flow:true};
}
export class GripTracker{
  constructor(){this.reset()}
  reset(){this.serial=0;this.prev=[];this.lastHand=-Infinity;this.frame=null}
  sample(raw,aspect,pixels,time,owner,confirmed,pose){
    const found=pose?wristGrips(pose,aspect):raw.map(h=>coarseGrip(h,aspect)).filter(Boolean);
    // Match the closest pair first. A newly visible spare wrist must not
    // steal a stationary wand hand's ID just because it was listed first.
    const costs=[];
    for(const h of found)for(const a of this.prev){
      const change=a.handedness!==h.handedness?(a.wrist&&h.wrist?.13:.035):0;
      const d=Math.hypot((h.x-a.x)*aspect,h.y-a.y)+change;
      if(d<.41)costs.push({h,a,d});
    }
    const used=new Set(),linked=new Set();
    for(const {h,a} of costs.sort((u,v)=>u.d-v.d)){
      if(used.has(a.id)||linked.has(h))continue;
      used.add(a.id);linked.add(h);h.id=a.id;
    }
    for(const h of found)if(!linked.has(h))h.id=100+(++this.serial);
    const paired=found.find(h=>h.id===owner),last=this.prev.find(h=>h.id===owner);
    if(paired||(!owner&&found.length))this.lastHand=time;
    if(confirmed&&last&&!paired&&time-this.lastHand<265){
      const h=follow(this.frame,pixels,last);
      if(h)found.unshift(h);
    }
    if(found.length||time-this.lastHand>265){this.prev=found;this.frame=pixels}
    return found;
  }
}
