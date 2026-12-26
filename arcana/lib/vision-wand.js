import {scanStaff,matchStaff} from './staff-field.js';
// No object detector, external model, marker or hardcoded screen direction.
// Candidates must be supported by two image edges, a coherent narrow core,
// a visible termination and an independently tracked grasp.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const TAU=2*Math.PI;
const BINS=240;
const cs=Array.from({length:BINS},(_,i)=>Math.cos(i*TAU/BINS));
const sn=Array.from({length:BINS},(_,i)=>Math.sin(i*TAU/BINS));
const norm=(x,y)=>Math.sqrt(x*x+y*y);
const colorDist=(a,b)=>Math.abs(a[0]-b[0])*.3+Math.abs(a[1]-b[1])*.4+Math.abs(a[2]-b[2])*.3;
const colorAt=(data,i)=>[data[i],data[i+1],data[i+2]];
const med=values=>values.sort((a,b)=>a-b)[values.length>>1];

// A Hough transform constrained to lines passing near the thumb-index web.
// Vote only where an image gradient is nearly normal to the ray. This makes
// the cost independent of scene texture outside the hand's reach.
function edgePairs(frame,ox,oy,scale) {
  const {width:w,height:h,data}=frame;
  const radius=clamp(scale*5.8,104,Math.max(w,h)*.94);
  const step=1.25, pad=Math.ceil(.51*scale/step)+2, stride=pad*2+1;
  const bins=new Float32Array(stride*BINS);
  const min2=(scale*.35)**2,max2=radius*radius;
  const minX=Math.max(1,Math.floor(ox-radius)),maxX=Math.min(w-2,Math.ceil(ox+radius));
  const minY=Math.max(1,Math.floor(oy-radius)),maxY=Math.min(h-2,Math.ceil(oy+radius));
  const sy=4*w;
  for(let y=minY;y<=maxY;y++){
    const dy=y-oy;
    for(let x=minX;x<=maxX;x++){
      const dx=x-ox,r2=dx*dx+dy*dy;
      if(r2<min2||r2>max2) continue;
      const p=(y*w+x)*4;
      let gx=data[p+5]-data[p-3],gy=data[p+sy+1]-data[p-sy+1];
      let mag=gx*gx+gy*gy;
      for(let c=0;c<=2;c+=2){
        const a=data[p+4+c]-data[p-4+c],b=data[p+sy+c]-data[p-sy+c],m=a*a+b*b;
        if(m>mag){gx=a;gy=b;mag=m}
      }
      if(mag<17*17) continue;
      const dot=gx*dx+gy*dy;
      if(dot*dot>.43*mag*r2) continue;
      const r=Math.sqrt(r2);
      const phase=Math.round(Math.atan2(dy,dx)*BINS/TAU);
      const limit=Math.min(19,Math.ceil(.51*scale/r*BINS/TAU)+1);
      const strength=Math.min(1,Math.sqrt(mag)/51);
      for(let k=phase-limit;k<=phase+limit;k++){
        const a=(k+BINS)%BINS;
        const tangent=gx*cs[a]+gy*sn[a];
        if(tangent*tangent>mag*.165)continue;
        const d=Math.round((dy*cs[a]-dx*sn[a])/step)+pad;
        if(d>0&&d<stride-1) bins[a*stride+d]+=strength*(1-.6*tangent*tangent/mag);
      }
    }
  }
  const candidates=[];
  const minWidth=Math.max(2,Math.round(scale*.04/step)),maxWidth=Math.max(3,Math.round(scale*.26/step));
  const floor=Math.max(7,.21*scale);
  for(let a=0;a<BINS;a++){
    const base=a*stride;
    for(let b=1;b<stride-2;b++){
      const l=bins[base+b];
      if(l<floor||l<bins[base+b-1]||l<bins[base+b+1]) continue;
      for(let c=b+minWidth;c<=Math.min(stride-2,b+maxWidth);c++){
        const right=bins[base+c];
        if(right<floor||right<bins[base+c-1]||right<bins[base+c+1])continue;
        const offset=((b+c)*.5-pad)*step;
        if(Math.abs(offset)>.415*scale)continue;
        const score=(Math.min(l,right)*.68+(l+right)*.16)*(1-.42*Math.abs(offset)/scale);
        candidates.push({a,score,offset,width:(c-b)*step});
      }
    }
  }
  candidates.sort((a,b)=>b.score-a.score);
  const chosen=[];
  for(const item of candidates){
    if(chosen.some(p=>Math.abs(p.a-item.a)<=2&&Math.abs(p.offset-item.offset)<Math.max(3,item.width*.54)))continue;
    chosen.push(item);
    if(chosen.length===12)break;
  }
  return chosen;
}

function inspect(frame,hand,ox,oy,scale,edge,profile,tracked=false) {
  const {width:w,height:h,data}=frame;
  const {offset,width:diam,a}=edge;
  const vx=cs[a],vy=sn[a],nx=-vy,ny=vx;
  const bx=ox+nx*offset,by=oy+ny*offset;
  const index=(x,y)=>(Math.round(y)*w+Math.round(x))*4;
  const contrast=(p,q)=>(Math.abs(data[p]-data[q])*3+Math.abs(data[p+1]-data[q+1])*4+Math.abs(data[p+2]-data[q+2])*3)*.1;
  // Do not follow a forearm through the scene. The exit must lead away
  // from the wrist and outside the fingertips before it can count.
  const wrist=hand.landmarks?.[0];
  if(wrist && ((1-wrist.x)*w-ox)*vx+(wrist.y*h-oy)*vy>.32*scale)return null;
  let near=Math.max(5,scale*.48);
  for(const p of hand.landmarks||[]){
    const x=(1-p.x)*w-bx,y=p.y*h-by;
    if(Math.abs(nx*x+ny*y)<scale*.27) near=Math.max(near,x*vx+y*vy+scale*.12);
  }
  near=Math.min(near,scale*.96);
  // Acquisition requires a long clean line. Once verified, tilting towards
  // the lens can halve the projected length without actually putting it down.
  const minLength=tracked?Math.max(25,scale*.91,diam*4.5):Math.max(36,scale*(hand.coarse?1.22:1.34),diam*6.1);
  const maxLength=scale*6.9;
  const gap=Math.max(2.5,Math.min(5,scale*.071));
  const outside=diam*.60+1.15;
  const edgeLimit=outside+1;
  const samples=[];
  for(let d=near;d<maxLength;d+=gap){
    const x=bx+d*vx,y=by+d*vy;
    if(x<edgeLimit||x>w-1-edgeLimit||y<edgeLimit||y>h-1-edgeLimit)break;
    const center=index(x,y);
    const left=index(x-outside*nx,y-outside*ny);
    const right=index(x+outside*nx,y+outside*ny);
    const innerL=index(x-diam*.23*nx,y-diam*.23*ny);
    const innerR=index(x+diam*.23*nx,y+diam*.23*ny);
    const lc=contrast(center,left),rc=contrast(center,right);
    const spread=(contrast(center,innerL)+contrast(center,innerR))*.5;
    const paired=Math.min(lc,rc)*.60+(lc+rc)*.20;
    const value=paired-spread*.41;
    samples.push({d,color:colorAt(data,center),value,weak:Math.min(lc,rc),spread});
  }
  if(!samples.length||samples.at(-1).d<minLength)return null;
  // Establish a robust core colour from the first two palm widths. This
  // handles both pale bamboo on dark backgrounds and walnut against white.
  const seed=samples.filter(s=>s.d<scale*1.85&&s.weak>8&&s.value>12);
  if(seed.length<4 || seed[0].d>near+scale*.55)return null;
  const color=[0,1,2].map(k=>med(seed.map(s=>s.color[k])));
  if(profile&&(colorDist(profile.color,color)>(tracked?63:53)||Math.abs(Math.log((diam/scale)/profile.ratio))>.87))return null;
  const tolerance=tracked?49:profile?44:39;
  let hit=0,strong=0,last=0,indexLast=-1,gaps=0,contrastSum=0,spreadSum=0;
  let nearHits=0;
  for(let i=0;i<samples.length;i++){
    const s=samples[i];
    const same=colorDist(s.color,color)<tolerance;
    if(same && s.weak>7 && s.value>11){
      hit++;last=s.d;indexLast=i;gaps=0;
      if(s.weak>13&&s.value>16)strong++;
      if(s.d<near+scale*.68)nearHits++;
      contrastSum+=Math.min(65,s.value);spreadSum+=s.spread;
    }else if(++gaps>Math.max(3,Math.ceil(scale*.28/gap)))break;
  }
  const coverage=hit/Math.max(1,indexLast+1);
  if(last<minLength || last-near<scale*(tracked?.54:.84) || coverage<(tracked?.61:.68) || strong<hit*.43 || nearHits<3)return null;
  const beyond=samples.slice(indexLast+1,indexLast+1+Math.max(3,Math.ceil(diam*.87/gap)));
  // A line reaching the frame border has no verified tip. A window frame
  // through the fist normally continues behind the hand and has no endpoint.
  const clipped=beyond.length<2;
  // A border intersection only bridges an already measured wand. It is
  // exposed as a prediction, never as a new point at which to fire.
  if(clipped){
    if(!hand.coarse||!tracked||!profile?.length||last<profile.length*h*.56||coverage<.76)return null;
  }else if(beyond.filter(s=>colorDist(s.color,color)>12||s.value<6).length<2)return null;
  if(spreadSum/hit>contrastSum/hit*.93)return null;
  const tipX=bx+last*vx,tipY=by+last*vy;
  const confidence=clamp(.29*coverage+.21*strong/hit+.21*clamp(contrastSum/hit/38)+
      .17*clamp((last/scale-1)/1.7)+.12*clamp(1-Math.abs(offset)/(scale*.55)));
  if(confidence<.61)return null;
  return {
    x:1-tipX/w,y:tipY/h,baseX:1-bx/w,baseY:by/h,confidence,
    length:last/h,palmLengths:last/scale,width:diam/h,angle:Math.atan2(vy,-vx),
    handId:hand.id,color,ratio:diam/scale,scale:scale/h,
    orientation:a,gripOffset:offset/scale,clipped,
  };
}

export function findShaft(frame,hand,profile=null,previous=null) {
  if(!frame?.data||!hand?.canGrip||!hand.grip||!hand.screenSize)return null;
  if(hand.sign && hand.sign!=='fist' && hand.sign!=='none')return null;
  const {width:w,height:h}=frame;
  const scale=hand.screenSize*h;
  if(scale<12 || scale>Math.min(w,h)*.56) return null;
  const ox=(1-hand.grip.x)*w,oy=hand.grip.y*h;
  let winner=null;
  // Once acquired, try the previous shaft with a small range of new wrist
  // angles and lateral offsets. Every fit is rechecked against current pixels.
  // This also avoids a full edge transform on most slow-moving frames.
  if(previous?.handId===hand.id && previous?.orientation!=null){
    const reference=profile || previous;
    const diameter=previous.width*h,step=Math.max(1.4,diameter*.23);
    const oldOffset=previous.gripOffset*scale;
    let merit=0;
    for(const turn of [0,-1,1,-2,2]){
      const a=(previous.orientation+turn+BINS)%BINS;
      for(const delta of [0,-1,1,-2,2]){
        const offset=oldOffset+delta*step;
        if(Math.abs(offset)>scale*.42)continue;
        const candidate=inspect(frame,hand,ox,oy,scale,{a,offset,width:diameter},reference,true);
        if(!candidate || colorDist(previous.color,candidate.color)>43)continue;
        const difference=Math.abs(Math.log(candidate.length/previous.length));
        if(difference>.34)continue;
        const score=candidate.confidence-difference*.41-.013*Math.abs(turn);
        if(score>merit){winner=candidate;merit=score}
      }
      if(merit>.91)break;
    }
    if(merit>.78)return winner;
  }
  for(const edge of edgePairs(frame,ox,oy,scale)){
    const continued=previous?.handId===hand.id&&Math.cos(edge.a*TAU/BINS-previous.orientation*TAU/BINS)>.58;
    const match=inspect(frame,hand,ox,oy,scale,edge,profile|| (continued?previous:null),continued);
    if(match&&(!winner||match.confidence+Math.min(4,match.palmLengths)*.05 >
      winner.confidence+Math.min(4,winner.palmLengths)*.05))winner=match;
  }
  return winner;
}

// Store eleven contrast measurements, never a second camera frame. Moving
// wrists often brush a stationary shelf edge or a hanging clothes rail.
// Sample the OUTER half of the shaft, away from the hand, in fixed pixels.
function contrastAt(frame,rod){
  const {width:w,height:h,data}=frame;
  const side=Math.max(2.2,rod.width*h*.84+1);
  const dx=side*Math.sin(rod.angle),dy=side*Math.cos(rod.angle);
  const contrast=[];
  const light=(x,y)=>{
    const i=(Math.min(h-1,Math.max(0,Math.round(y)))*w+Math.min(w-1,Math.max(0,Math.round(x))))*4;
    return (data[i]+data[i+1]*2+data[i+2])*.25;
  };
  for(let i=0;i<11;i++){
    const f=.43+i*.052;
    const x=(1-rod.baseX-(rod.x-rod.baseX)*f)*w,y=(rod.baseY+(rod.y-rod.baseY)*f)*h;
    const mid=light(x,y);
    contrast.push([mid-light(x+dx,y+dy),mid-light(x-dx,y-dy)]);
  }
  return contrast;
}
function shifted(frame,seed){
  const now=contrastAt(frame,seed);
  let valid=0,votes=0;
  for(let i=0;i<now.length;i++){
    const a=seed.edges[i],b=now[i],bias=(a[0]+a[1])*.5;
    if(Math.abs(bias)<11)continue;
    valid++;
    const change=Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]));
    if(change>Math.max(12,.36*Math.abs(bias)))votes++;
  }
  return valid>=4&&votes>=Math.max(4,valid*.50);
}

// Confirm a physical shaft, not just a plausible still-frame stripe. Require
// coherent motion of its tip and grip, or a user-requested stationary sample.
const slenderField=q=>q.field&&q.palmLengths>=3.45&&q.ratio<.135&&q.confidence>=.89;
// A bright seam on the sleeve often appears to be a clean shaft.
// Exclude a short segment that ends inside the arm, even when both
// edges are clear. A real rod reaching past the elbow is unaffected.
function onSleeve(q,h,aspect){
  if(!h?.forearm||q.palmLengths>3.1)return false;
  const x=(h.forearm.x-h.grip.x)*aspect,y=h.forearm.y-h.grip.y;
  const u=(q.x-h.grip.x)*aspect,v=q.y-h.grip.y;
  const along=u*x+v*y,l2=x*x+y*y;
  return along>0&&along<l2*1.04&&along*along>l2*(u*u+v*v)*.714;
}
function insideHand(q,h,aspect){
  const wrist=h.landmarks?.[0];
  if(!wrist||!h.center)return false;
  const reach=p=>norm((p.x-q.x)*aspect,p.y-q.y)/h.screenSize;
  // An edge-on, extended hand may be interpreted as a fist. Lines drawn
  // along its fingers run from the thumb back into the palm or wrist.
  // A usable tip must visibly protrude beyond that part of the hand.
  return reach(h.center)<1.19||reach(wrist)<.71;
}
export class WandTracker {
  constructor(){this.reset()}
  reset(){
    this.profile=null;this.calibrateUntil=-Infinity;this.traces=[];
    this.trusted=null;this.reference=null;this.lastSeen=-Infinity;this.lockedAt=-Infinity;this.checkedAt=-Infinity;
    this.release();
  }
  release(){
    this.last=null;this.start=null;this.streak=0;this.confirmed=false;this.outlier=null;this.evidence=null;
    this.anchorSeen=-Infinity;this.alternate=null;
  }
  calibrate(time){this.reset();this.calibrateUntil=time+4500}
  get calibrated(){return !!this.profile}
  recent(time){return !!this.trusted&&time>=this.trusted.time&&time-this.trusted.time<1450}
  // Predictions only bridge camera frames while the same hand is still
  // grasping. They carry the timestamp of real pixel support, never "now".
  predict(hand,time){
    const last=this.last,lost=time-this.lastSeen;
    if(!hand||!this.confirmed||!last||lost<0||lost>232||this.frameGap>150)return null;
    const dx=clamp(hand.grip.x-last.gripX,-.098,.098),dy=clamp(hand.grip.y-last.gripY,-.098,.098);
    return {...last,x:clamp(last.x+dx),y:clamp(last.y+dy),baseX:last.baseX+dx,baseY:last.baseY+dy,
      confidence:last.confidence*(1-.52*lost/232),predicted:true,observedAt:this.lastSeen};
  }
  update(frame,hands,time){
    const rod=this.track(frame,hands,time);
    if(!rod)return null;
    // Follow a plausible moving tip internally so a blink of occlusion
    // doesn't restart the search. Do not show it, arm a command or grant
    // fast reacquisition until independent pixel samples confirm motion.
    const proof=this.evidence;
    if(proof){
      if(rod.predicted)return null;
      if(time>proof.last){proof.count++;proof.last=time}
      const strong=proof.fresh&&time-proof.first<=128&&slenderField(rod);
      if(proof.count<(strong?2:3)||time-proof.first<(strong?28:45))return null;
      this.evidence=null;
    }
    if(!rod.predicted){
      this.traces=[];
      this.trusted={time,shaft:rod};
      if(!rod.folded&&rod.length>.31&&rod.palmLengths>1.95&&rod.ratio<.20&&rod.confidence>.842)
        this.reference={time,width:rod.width,color:rod.color};
    }
    return rod;
  }
  // A rapid sweep can cross a sleeve, skip a detection and reappear.
  // Compare independent observations of the same long shaft on the same
  // grip across that short gap. This path cannot establish a first lock.
  repeated(frame,rod,hand,time,aspect){
    if(!this.reference||this.confirmed||!hand.coarse||hand.flow||rod.clipped||rod.folded||
       !rod.field||rod.confidence<.808||rod.length<.285||rod.palmLengths<1.83||
       rod.length/rod.width<12||onSleeve(rod,hand,aspect))return false;
    const previous=this.traces;
    this.traces=previous.filter(q=>time-q.time<208);
    const similar=this.traces.some(q=>{
      if(q.handId!==rod.handId||time-q.time<44||Math.cos(q.angle-rod.angle)<.91||
         colorDist(q.color,rod.color)>38||Math.abs(Math.log(q.width/rod.width))>.75)return false;
      const grip=norm((q.baseX-rod.baseX)*aspect,q.baseY-rod.baseY);
      const tip=norm((q.x-rod.x)*aspect,q.y-rod.y);
      if(grip>.146||tip>.224||tip<.012||grip+tip<.042)return false;
      const long=Math.min(q.palmLengths,rod.palmLengths)>2.65&&Math.min(q.length,rod.length)>.355;
      if(!long&&colorDist(rod.color,this.reference.color)>43)return false;
      return shifted(frame,q);
    });
    this.traces.push({...rod,time,edges:contrastAt(frame,rod)});
    return similar;
  }
  track(frame,hands,time){
    this.frameGap=time-this.checkedAt;this.checkedAt=time;
    if(time<this.lastSeen){this.traces=[];this.reference=this.trusted=null;this.release();this.lastSeen=-Infinity}
    if(time-this.lastSeen>248)this.release();
    // A short-lived material hint contains no tip, grip or hand identity.
    if(this.reference&&time-this.reference.time>4650)this.reference=null;
    if(!frame||!hands.length||!hands.some(h=>h.canGrip)){
      // A fully open palm is positive evidence of release. Missing pixels are
      // different: retain a reacquisition hint, never a usable live tip.
      if(hands.some(h=>h.sign==='palm'||h.sign==='point'||h.sign==='victory')){this.trusted=null;this.traces=[]}
      this.release();return null;
    }
    const ar=frame.width/frame.height,prior=this.last;
    const grip=hands.find(h=>h.id===prior?.handId&&h.canGrip);
    const known=this.recent(time)?this.trusted:null;
    let found=null,held=null,segments=null,second=null,regained=null;
    const alternate=this.alternate;this.alternate=null;
    // With a rod pointed at the lens the pose network sometimes puts the
    // wrist on the TIP or halves its palm estimate. Refit both ends on the
    // current image around the last physical grip. This cannot initiate a
    // lock. When pose IDs cross, only a measured wrist at that end can take
    // over. Never use a projected wrist or the tip as proof of the grip.
    let refit=false;
    const wrist=hands.find(h=>(h.wrist||h.gathered)&&h.canGrip&&!h.flow);
    if(this.confirmed&&!this.evidence&&wrist&&prior.length>.26&&prior.palmLengths>=2.42&&
       time-this.lastSeen<225){
      segments=scanStaff(frame);
      const size=clamp(grip?.screenSize||prior.scale,prior.scale*.85,prior.scale*1.15);
      const anchor={id:prior.handId,wrist:true,grip:{x:prior.baseX,y:prior.baseY},
        screenSize:Math.max(prior.length/5.1,prior.scale*.92+size*.08)};
      const fit=matchStaff(frame,segments,anchor,this.profile,prior);
      if(fit&&fit.confidence>.74&&Math.cos(fit.angle-prior.angle)>.965&&
         colorDist(fit.color,prior.color)<42&&Math.abs(Math.log(fit.width/prior.width))<.91&&
         norm((fit.baseX-prior.baseX)*ar,fit.baseY-prior.baseY)<.112&&
         norm((fit.x-prior.x)*ar,fit.y-prior.y)<.138&&
         Math.abs(Math.log(fit.length/prior.length))<.265){
        const nearest=hands.filter(h=>(h.wrist||h.gathered)&&h.canGrip&&!h.flow)
          .map(h=>({h,d:norm((h.grip.x-fit.baseX)*ar,h.grip.y-fit.baseY)}))
          .sort((a,b)=>a.d-b.d)[0];
        const reach=clamp(Math.max(prior.scale*1.62,fit.length*.38),.139,.315);
        if(nearest?.d<reach){
          this.anchorSeen=time;
          held=nearest.h;found=fit;found.handId=held.id;refit=true;
        }else if(time-this.anchorSeen<210){
          // A fast wrist glitch should leave the cursor on the measured
          // rod, not fling it toward the guessed wrist. Keep the old clock.
          return {...fit,predicted:true,observedAt:this.lastSeen};
        }
      }
    }
    for(const hand of hands){
      if(refit)break;
      if(!hand.canGrip)continue;
      const reference=this.confirmed?prior:known?.shaft;
      let shaft=null;
      if(hand.wrist||hand.gathered){
        segments??=scanStaff(frame);
        shaft=matchStaff(frame,segments,hand.gathered?{...hand,wrist:true}:hand,this.profile,reference);
      }
      if(!shaft&&!hand.uncertain&&(!hand.wrist||hands.length<2||reference?.handId===hand.id))
        shaft=findShaft(frame,hand,this.profile,reference);
      if(!shaft&&hand.coarse&&!hand.wrist){
        segments??=scanStaff(frame);
        shaft=matchStaff(frame,segments,hand,this.profile,reference);
      }
      if(!shaft)continue;
      if((shaft.clipped||hand.flow)&&(!this.confirmed||!prior||prior.handId!==hand.id))continue;
      if(hand.coarse&&insideHand(shaft,hand,ar))continue;
      if(!known&&!this.reference&&!this.calibrated&&time>=this.calibrateUntil&&
        (onSleeve(shaft,hand,ar)||hand.wrist&&shaft.palmLengths<1.75))continue;
      if(this.repeated(frame,shaft,hand,time,ar)&&(!regained||regained.rod.palmLengths<shaft.palmLengths))regained={rod:shaft,hand};
      if(shaft.handId===prior?.handId&&!shaft.folded&&(this.confirmed||!this.reference)){found=shaft;held=hand;break}
      const merit=q=>q.confidence+(q.field?.058*Math.min(q.palmLengths,4.6):0)-(q.folded?.29:0)+
        (prior?.handId===q.handId&&Math.cos(prior.angle-q.angle)>.86?.09:0)+
        (this.reference&&!this.confirmed?Math.max(0,.14-colorDist(this.reference.color,q.color)*.002):0);
      if(!found||merit(shaft)>merit(found)){second=found;found=shaft;held=hand}
      else second=shaft;
    }
    if(regained){found=regained.rod;held=regained.hand}
    if(!found){
      const prediction=this.predict(grip,time);
      if(prediction)return prediction;
      this.release();return null;
    }
    found.gripX=held.grip.x;found.gripY=held.grip.y;found.observedAt=time;
    if(found.clipped){
      if(time-this.lastSeen>225){this.release();return null}
      return {...found,predicted:true,observedAt:this.lastSeen};
    }
    const jump=prior?norm((found.x-prior.x)*ar,found.y-prior.y):1;
    const distance=(a,b)=>norm((a.baseX-b.baseX)*ar,a.baseY-b.baseY);
    const turnedBy=(a,b)=>Math.abs(Math.atan2(Math.sin(a.angle-b.angle),Math.cos(a.angle-b.angle)));
    const diff=prior?turnedBy(found,prior):Math.PI;
    const change=prior&&(!refit&&prior.handId!==found.handId||diff>.97||
      jump>Math.max(.31,found.length*.94)||colorDist(found.color,prior.color)>55||
      Math.abs(Math.log(found.length/prior.length))>.67);
    // Ignore one high-contrast line crossing the stick. A second independent
    // measurement in the new direction can be accepted as a deliberate flick.
    if(this.confirmed&&change&&grip&&time-this.lastSeen<163){
      const other=this.outlier;this.outlier=found;
      if(!other||turnedBy(other,found)>.32||distance(other,found)>.136)return this.predict(grip,time);
    }
    const match=known?.shaft;
    const reacquired=match&&found.confidence>.66&&colorDist(match.color,found.color)<57&&
      Math.abs(Math.log(found.ratio/match.ratio))<.85&&distance(match,found)<Math.max(.24,found.scale*1.84)&&
      turnedBy(found,match)<1.18;
    // Both ends of a fast-moving rod can look like wrists. Retain the
    // other orientation for at most one observation, only if it explains
    // the same physical segment. It cannot arm a word or grant a lock.
    if(!this.confirmed&&this.reference&&second?.field&&found.field&&
       second.handId!==found.handId&&second.palmLengths>2.4&&
       norm((second.baseX-found.x)*ar,second.baseY-found.y)<.115&&
       norm((second.x-found.baseX)*ar,second.y-found.baseY)<.115)
      this.alternate={...second,time,edges:contrastAt(frame,second)};
    if(!prior||change){
      const opposite=!this.confirmed&&this.reference&&alternate?.handId===found.handId&&
        time-alternate.time<128&&turnedBy(found,alternate)<.38&&distance(alternate,found)<.146&&
        norm((alternate.x-found.x)*ar,alternate.y-found.y)<.232&&colorDist(alternate.color,found.color)<53;
      this.start=opposite?alternate:{...found,time,edges:contrastAt(frame,found)};
      this.streak=opposite?1:0;this.evidence=null;
      this.confirmed=!!(reacquired&&this.confirmed&&grip);
    }
    this.lastSeen=time;this.streak++;this.outlier=null;
    if(!this.confirmed){
      const init=this.start;
      const tipDx=(found.x-init.x)*ar,tipDy=found.y-init.y;
      const baseDx=(found.baseX-init.baseX)*ar,baseDy=found.baseY-init.baseY;
      const lateral=Math.abs(tipDx*Math.sin(init.angle)-tipDy*Math.cos(init.angle));
      const turned=Math.abs(Math.sin(found.angle-init.angle))>.038;
      const traveling=tipDx*baseDx+tipDy*baseDy>found.scale*found.scale*.004;
      const moved=lateral>Math.max(.009,found.scale*.088)&&(turned||traveling);
      const steady=time<this.calibrateUntil && time-init.time>155 && this.streak>=4 && found.confidence>.65;
      // After a quick roll the original angle is useless. A measured,
      // moving shaft of the same thickness and colour can prove itself
      // again at a new angle. Never use the old position as a target.
      const ref=this.reference;
      const rotate=ref&&this.streak>=2&&time-init.time>=30&&time-init.time<295&&
        (moved||turned&&norm(tipDx,tipDy)>.029)&&
        [init,found].every(q=>q.field&&!q.folded&&q.confidence>.809&&q.palmLengths>(this.streak>2?2.37:3.05)&&
          q.ratio<.185&&Math.abs(Math.log(q.width/ref.width))<.86&&
          colorDist(q.color,ref.color)<48)&&shifted(frame,init);
      const regain=!!regained||rotate||(reacquired||this.calibrated)&&this.streak>=2&&time-init.time>=26&&found.confidence>.66;
      // A bent bare forearm or a sleeve edge can align for three frames.
      // Require an extra observation for an uncalibrated, coarse grip.
      const coarse=held.coarse&&!this.calibrated&&!reacquired;
      // A thin staff can slide lengthwise through the view with very
      // little rotation. Require a displaced grip, changed image evidence
      // and a long high-contrast segment on both ends of a short track.
      const fresh=coarse&&time-init.time<=355&&slenderField(init)&&slenderField(found);
      const slide=fresh&&norm((found.gripX-init.gripX)*ar,found.gripY-init.gripY)>found.scale*.22&&
        (lateral>Math.max(.006,found.scale*.04)||norm(tipDx,tipDy)>found.scale*.18);
      const outsidePalm=!coarse||!held.wrist||Math.min(init.palmLengths,found.palmLengths)>=1.79;
      if((this.streak>=(coarse?4:3)&&time-init.time>=(coarse?96:58)&&
        (steady||outsidePalm&&(moved||slide)&&shifted(frame,init)))||regain){
        this.confirmed=true;this.lockedAt=time;
        // A still background edge may have a long streak by the time
        // a sleeve crosses it. Count only observations AFTER that onset.
        if(coarse&&!steady&&!regain)this.evidence={first:time,last:-Infinity,count:0,
          fresh};
        if(time<this.calibrateUntil){
          this.profile={color:found.color.slice(),ratio:found.ratio};
          this.calibrateUntil=-Infinity;
        }
      }
    }
    if(this.confirmed&&prior&&!change&&jump<.18){
      const alpha=clamp(.33+jump*7.8,.33,.97);
      for(const k of ['x','y','baseX','baseY'])found[k]=prior[k]+(found[k]-prior[k])*alpha;
    }
    this.last=found;
    return this.confirmed?found:null;
  }
}
