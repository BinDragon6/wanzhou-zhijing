import {readGesture} from '../../src/gesture.js';

const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,(a.z||0)-(b.z||0));
const mean=(a,b,t=.5)=>a+(b-a)*t;
const xy=(p)=>({x:p.x,y:p.y});
const blend=(a,b,t)=>({x:mean(a.x,b.x,t),y:mean(a.y,b.y,t)});
const PAIRS=new Map([
  ['palm palm','palms'],['fist fist','fists'],['point point','points'],
  ['ok ok','pinches'],['victory victory','victories'],['horns horns','horns_pair'],
  ['thumb thumb','thumbs'],['fist palm','fist_palm'],['palm point','point_palm'],
]);

// Gesture angles are measured in the model's unmirrored metric coordinates.
// Only the points shown to the user are mirrored, once, at this boundary.
export function readHand(landmarks,world,aspect=4/3,category='',confidence=0){
  if(!landmarks || landmarks.length!==21 ||
      landmarks.some(p=>!Number.isFinite(p?.x)||!Number.isFinite(p?.y))) return null;
  const base=readGesture(landmarks,world,aspect);
  const map=landmarks.map(p=>({x:1-p.x,y:p.y,z:p.z||0}));
  const flat=map.map(p=>({x:p.x*aspect,y:p.y}));
  const coords=world?.length===21 ? world : map.map(p=>({x:p.x*aspect,y:p.y,z:p.z*aspect}));
  const size=p=>(distance(p[5],p[17])+distance(p[0],p[9]))*.5;
  const screenSize=size(flat),metricSize=size(coords);
  if(screenSize<.009||metricSize<.00001) return null;
  const reach=[8,12,16,20].map(i=>distance(coords[0],coords[i])/metricSize);
  const [thumb,index,middle,ring,little]=base.curls;
  const [ri,rm,rr,rl]=reach;
  const longIndex=index<.46 && ri>1.54;
  const longMiddle=middle<.47 && rm>1.54;
  const longLittle=little<.44 && rl>1.38;
  const thumbHeight=Math.min(...[5,6,8,9,10,12].map(i=>flat[i].y-flat[4].y))/screenSize;
  // Require an independently extended thumb above the folded fingers.
  const thumbUp=thumbHeight>.27 && thumb<.52 && base.gap>.61 && rm<1.63 && rr<1.51;
  const horns=longIndex && longLittle && middle>.49 && ring>.47;
  const victory=longIndex && longMiddle && ring>.47 && little>.43;
  const point=longIndex && middle>.46 && ring>.44 && little>.43 && base.gap>.4;
  const ok=base.contact && (Math.max(rm,rr,rl)>1.63 || (base.gap<.20 && index<.7));
  const fist=base.fist || (Math.max(ri,rm,rr,rl)<1.4 && index>.5 && middle>.5 && ring>.45 && little>.46);
  const open=longIndex && longMiddle && longLittle && ring<.43 && rr>1.55 && base.gap>.49;
  const sign=thumbUp?'thumb':horns?'horns':victory?'victory':ok?'ok':point?'point':fist?'fist':open?'palm':'none';
  // The extrapolated grip is close to the thumb/index web. It seeds image
  // analysis only. It never acts as a substitute for a visible wand tip.
  const grip=blend(blend(map[4],map[6]),map[5],.18);
  const canGrip=(sign==='fist'||sign==='none') &&
    index>.32 && middle>.33 && ri<1.85 && (rr<1.68 || rl<1.57);
  return {
    ...base, point:sign==='point',contact:sign==='ok',fist:sign==='fist',
    pinch:sign==='ok'?1:sign==='fist'||sign==='thumb'?0:base.pinch,
    landmarks:map,rawLandmarks:landmarks,sign,screenSize,reach,grip,canGrip,
    indexTip:xy(map[8]),thumbTip:xy(map[4]),center:{x:base.x,y:base.y},
    handedness:category==='Right'?'Left':category==='Left'?'Right':'',confidence,
  };
}

// The spell model is attached to the primary rig. For a left-side grasp
// the secondary rig must follow the free hand, never the same wrist twice.
export function castingHands(frame){
  const list=frame?.hands;
  if(!list||list.length<2)return list||[];
  const [a,b]=list,id=frame.wand?.handId;
  if(id!=null&&a.id===id)return list;
  if(id!=null&&b.id===id)return [b,a];
  return a.x>=b.x?list:[b,a];
}
export function classifySeal(hands,wand=null){
  if(wand) return 'wand';
  const valid=hands.filter(h=>h && h.sign!=='none');
  if(!valid.length) return 'none';
  if(valid.length===1) return valid[0].sign;
  const pair=PAIRS.get([valid[0].sign,valid[1].sign].sort().join(' '));
  if(pair) return pair;
  // A second resting hand should not suppress a raised hand. Two unrelated
  // signs at equal height are intentionally left unbound.
  const dy=valid[0].y-valid[1].y;
  return Math.abs(dy)>.24 ? valid[dy>0?1:0].sign : 'none';
}

export const pairShape=Object.freeze({fists:'fist',points:'point',palms:'palm',victories:'victory'});
// In a foreshortened fist the knuckles can occlude a fingertip. Use the
// other joints on that *same* hand, only when the player chose a two-hand
// move, both hands are present and the opposite hand is unambiguous.
export function matchesPair(hands,expected){
  const shape=pairShape[expected];
  if(!shape||hands.length!==2||!hands.some(h=>h.sign===shape))return false;
  return hands.every(h=>{
    if(h.sign===shape)return true;
    if(h.sign!=='none'||h.curls?.length!==5||h.reach?.length!==4||!(h.screenSize>.027))return false;
    const [,i,m,r,l]=h.curls,[a,b,c,d]=h.reach;
    if(shape==='fist')return Math.max(a,b,c,d)<1.52&&[i,m,r,l].filter(k=>k>.5).length>=3&&Math.min(i,m,r,l)>.34;
    if(shape==='palm')return Math.max(i,m,r,l)<.51&&Math.min(a,b,c)>1.46&&d>1.29&&h.gap>.43;
    if(!(i<.51&&a>1.46&&r>.41&&l>.4&&c<1.62&&d<1.52))return false;
    if(shape==='point')return m>.44&&b<1.57&&h.gap>.36;
    return m<.47&&b>1.51;
  });
}

export class SealTimer {
  constructor(){this.reset()}
  reset(){
    this.current='none'; this.pending='none'; this.since=0; this.first=0;
    this.last=-Infinity; this.frames=0;
  }
  feed(sign,now){
    if(now<this.last || now-this.last>300) this.reset();
    // The wand tracker already debounces brief occlusions. Never advertise
    // a stable wand after it has withdrawn its last verified coordinates.
    if(this.current==='wand' && sign!=='wand')this.reset();
    this.last=now;
    if(sign!==this.pending){ this.pending=sign; this.first=now; this.frames=0 }
    this.frames++;
    // A wand has already passed both spatial and temporal checks.
    const dwell=sign==='wand'?0:sign==='none'?95:sign==='ok'?43:56;
    if(sign!==this.current && now-this.first>=dwell && (this.frames>1||sign==='wand')){
      this.current=sign; this.since=now;
    }
    return this.current;
  }
}

// MediaPipe can return its hands in a different order on each frame. With
// at most two hands, exhaustively compare the possible associations using
// the previous velocity and handedness. Keep IDs through short occlusions.
export class HandTracks {
  constructor(){this.reset()}
  reset(){ this.tracks=[];this.serial=0 }
  update(input,time,aspect){
    const hands=input.map(item=>readHand(item.landmarks,item.world,aspect,item.handedness,item.confidence))
      .filter(Boolean).slice(0,2);
    // The detector can briefly return the same palm twice during a turn.
    // Require distinct palms and wrists before counting a two-hand pose.
    if(hands.length===2){
      const [a,b]=hands,size=Math.min(a.screenSize,b.screenSize);
      const separation=(p,q)=>Math.hypot((p.x-q.x)*aspect,p.y-q.y);
      if(separation(a,b)<.53*size&&separation(a.landmarks[0],b.landmarks[0])<.66*size){
        hands.splice(a.confidence<b.confidence?0:1,1);
      }
    }
    const prev=this.tracks.filter(track=>time-track.time>=0 && time-track.time<265);
    function cost(h,t){
      const elapsed=Math.min(105,time-t.time);
      const dx=(h.x-t.x-t.vx*elapsed)*aspect,dy=h.y-t.y-t.vy*elapsed;
      const penalty=(h.handedness&&t.handedness&&h.handedness!==t.handedness) ? .11 : 0;
      return Math.hypot(dx,dy)+penalty;
    }
    let assignment=[],best=Infinity;
    const visit=(i,score,used)=>{
      if(i===hands.length){if(score<best){best=score;assignment=used.slice()}return}
      for(const t of prev){
        if(used.includes(t)) continue;
        visit(i+1,score+cost(hands[i],t),[...used,t]);
      }
      visit(i+1,score+.42,[...used,null]);
    };
    visit(0,0,[]);
    this.tracks=hands.map((h,i)=>{
      const t=assignment[i],dt=t?Math.max(8,time-t.time):0;
      const vx=t?(h.x-t.x)/dt:0,vy=t?(h.y-t.y)/dt:0;
      h.id=t?.id||++this.serial;
      if(t && dt<125){
        // More smoothing at rest, less during a deliberate fast sweep.
        const speed=Math.hypot(vx*aspect,vy)*1000;
        const a=1-Math.exp(-dt*(.023+.064*clamp(speed/1.18)));
        h.x=mean(t.x,h.x,a); h.y=mean(t.y,h.y,a);
        h.center={x:h.x,y:h.y};
        h.tip=blend(t.tip,h.tip,a);h.indexTip=blend(t.indexTip,h.indexTip,a);
        h.roll=t.roll+Math.atan2(Math.sin(h.roll-t.roll),Math.cos(h.roll-t.roll))*a;
      }
      return {id:h.id,x:h.x,y:h.y,time,tip:h.tip,indexTip:h.indexTip,roll:h.roll,
        handedness:h.handedness,vx:mean(t?.vx||0,vx,.58),vy:mean(t?.vy||0,vy,.58)};
    });
    for(const old of prev) if(!assignment.includes(old)&&this.tracks.length<2) this.tracks.push(old);
    return hands.sort((a,b)=>a.id-b.id);
  }
}
