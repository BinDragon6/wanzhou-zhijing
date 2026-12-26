import {HandTracks,SealTimer,classifySeal,readHand} from './vision-signs.js';
import {WandTracker} from './vision-wand.js';
import {GripTracker} from './grip.js';

// A finger pointed toward the lens can leave the wrist almost stationary.
// Reduce the detailed measurement to its wrist and two mutually exclusive
// cues. This path never feeds a hand sign into the spell/rod recognizers.
export function pointingDetail(output,aspect){
  const samples=[];
  for(const [i,lm] of output.landmarks.entries()){
    const world=output.worldLandmarks?.[i];
    if(!lm?.[0]||!world?.[8])continue;
    const h=readHand(lm,world,aspect);
    if(!h||h.screenSize<.032)continue;
    const w=world[0],tip=world[8],dz=w.z-tip.z;
    const toward=dz/Math.max(.001,Math.hypot(w.x-tip.x,w.y-tip.y,dz));
    const pointing=(h.sign==='point'||h.sign==='victory')&&toward>.32;
    const preparing=h.sign==='palm'&&toward<.18||
      (h.sign==='point'||h.sign==='victory')&&toward<.02;
    samples.push({x:lm[0].x,y:lm[0].y,pointing,preparing});
  }
  return samples;
}

// This is also the seam used by the deterministic replay tests. All times
// are captured-frame timestamps in ms, not the time a busy GPU finishes.
export function createVisionAnalyzer(){
  const tracker=new HandTracks(),seal=new SealTimer(),stick=new WandTracker(),grips=new GripTracker();
  let last=-Infinity,lastProbe=-Infinity;
  function analyze({hands:raw=[],wristPose=null,pixels=null,getPixels,timestamp:time,aspect=4/3,calibrate=false,clear=false,wand=true,mode}){
    if(time-last>330||time<last) {
      tracker.reset();seal.reset();grips.reset();lastProbe=-Infinity;
      if(!stick.calibrated)stick.reset();
    }
    last=time;
    if(clear)stick.reset();
    if(calibrate)stick.calibrate(time);
    if(mode==='wand'){
      const image=(raw.length||wristPose||stick.confirmed)?pixels||getPixels?.():null;
      const hands=grips.sample(raw,aspect,image,time,stick.last?.handId,stick.confirmed,wristPose);
      let rod=stick.update(image,hands,time);
      if(rod&&rod.clipped)rod={...rod,predicted:true};
      const sign=rod?'wand':'none';
      return {time,hands,wand:rod,sign,rawSign:sign,heldMs:0,observedMs:0,samples:stick.streak,
        seeking:!rod&&stick.streak>0,calibrating:time<stick.calibrateUntil,calibrated:stick.calibrated};
    }
    if(mode==='hand')wand=false;
    const hands=tracker.update(raw,time,aspect);
    const grip=hands.some(h=>h.canGrip);
    const pair=hands.length===2&&hands.every(h=>h.sign!=='none');
    const learning=time<stick.calibrateUntil;
    // The spare hand may be used for pointing while the other grips a
    // wand. Probe at a lower rate during an ordinary two-hand seal, then
    // confirm a candidate on consecutive independent camera frames.
    const search=wand&&grip&&(!pair||wand==='priority'||stick.confirmed||learning||stick.calibrated||stick.recent(time));
    let rod=null;
    if(!search) stick.update(null,hands,time);
    else if(stick.confirmed || stick.streak || learning || stick.recent(time) || time-lastProbe>=(pair?121:63)){
      lastProbe=time;
      rod=stick.update(pixels||getPixels?.(),hands,time);
    }
    const rawSign=classifySeal(hands,rod);
    const sign=seal.feed(rawSign,time);
    return {time,hands,wand:rod,sign,rawSign,heldMs:Math.max(0,time-seal.since),
      observedMs:Math.max(0,time-seal.first),samples:seal.frames,
      seeking:search&&!rod&&stick.streak>=2&&(learning||time-stick.start.time<335),
      calibrating:time<stick.calibrateUntil,calibrated:stick.calibrated};
  }
  return {analyze,get following(){return stick.confirmed}};
}
