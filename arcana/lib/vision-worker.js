// Changing input modes drops older frames and tracking history. Body mode
// can request a sparse finger check for a charged forehead gesture.
let tracker,sensor,context,analyzer,resource,mode='',epoch=-1,latest=-1,handTime=-Infinity;
let switchTask=Promise.resolve(),gripTracker=null,armTracker=null;
let mobile=false,preferGpu=false,gpuFailed=false,activeDelegate='CPU';
let armMode=true,misses=0,stale=0,gripSeen=-Infinity,rodSeen=-Infinity;
let detailReader,detailLoad=null,detailFailed=false,detailTime=-Infinity,detailInterval=90;
let detailCanvas,detailCtx,detailMisses=0;
let pairTools,pairDetector,pairLoading,pairDisabled=false,pairCanvas,pairCtx,pairEvidence,pairFocus;
import {PalmTrail,PalmArrival,PalmCrossing} from './palm-trail.js';
import {shelfArms} from './palm-motion.js';
import {PalmLuma} from './palm-luma.js';
import {assetUrl,fetchBytes} from './assets.js';
let assets;
let luma;
const trail=new PalmTrail(),arrival=new PalmArrival(),crossing=new PalmCrossing();
let trailCanvas,trailCtx;
let trailSeen=-Infinity,palmSeen=-Infinity,sweepSeen=-Infinity,palmCheck=-Infinity,palmDelay=40,palmX=.5,palmY=.5,palmSize=0,palmProbe=0,readPalm;
let pairSample=-Infinity,pairInterval=54,pairSince=0,pairKey='';
async function loadResources(){
  const embedded=self.embeddedVision?await self.embeddedVision():null;
  const vision=await import(assets?.module||embedded?.module||assetUrl('vision/module'));
  if(assets){
    if(!await vision.FilesetResolver.isSimdSupported()){
      throw Object.assign(Error('当前浏览器不支持 WebAssembly SIMD，请更新浏览器后再开启摄像头。'),{code:'SIMD'});
    }
    // Both trackers use the same binary. Its blob URL lives until worker termination.
    const wasm=await fetchBytes(assets.wasm);
    const wasmBinaryPath=URL.createObjectURL(new Blob([wasm],{type:'application/wasm'}));
    const models={};
    const model=body=>{
      const key=body?'pose':'hand';
      return models[key]??=fetchBytes(assets[key]);
    };
    return {vision,files:{wasmLoaderPath:assets.wasmJs,wasmBinaryPath},embedded:{model}};
  }
  const files=embedded?.files||await vision.FilesetResolver.forVisionTasks(assetUrl('vision/wasmDir'));
  return {embedded,vision,files};
}
function createDetector(Landmarker,files,options){
  // Emscripten writes native INFO logs to stderr, including successful CPU
  // initialization. Keep actual errors on the error channel.
  self.Module={printErr:line=>/^INFO:/.test(line)?console.info(line):console.error(line)};
  return Landmarker.createFromOptions(files,options);
}
async function getTracker(body){
  const current=body?armTracker:gripTracker;
  if(current&&!(gpuFailed&&current.delegate==='GPU'))return current;
  if(current)discardTracker(current);
  const {embedded,vision,files}=await(resource??=loadResources());
  const model=embedded?{modelAssetBuffer:await embedded.model(body)}:
    {modelAssetPath:assetUrl(body?'vision/pose':'vision/hand')};
  const Landmarker=body?vision.PoseLandmarker:vision.HandLandmarker;
  const options=body?{
    numPoses:1,minPoseDetectionConfidence:.35,
    minPosePresenceConfidence:.35,minTrackingConfidence:.38,outputSegmentationMasks:false,
  }:{
    numHands:2,minHandDetectionConfidence:.4,
    minHandPresenceConfidence:.39,minTrackingConfidence:.39,
  };
  const create=delegate=>createDetector(Landmarker,files,{
    baseOptions:{...model,delegate},runningMode:'VIDEO',...options
  });
  let delegate=preferGpu&&!gpuFailed?'GPU':'CPU',detector;
  try{detector=await create(delegate)}
  catch(error){
    if(delegate!=='GPU')throw error;
    gpuFailed=true;delegate='CPU';detector=await create(delegate);
  }
  const result={body,detector,delegate};
  if(body)armTracker=result;else gripTracker=result;
  return result;
}
function discardTracker(target){
  try{target.detector.close()}catch{} // A lost WebGL context can also fail on close.
  if(target.body)armTracker=null;else gripTracker=null;
}
function activate(target){
  tracker=target;activeDelegate=target.delegate;
}
async function detect(target,image,timestamp){
  try{return target.detector.detectForVideo(image,timestamp)}
  catch(error){
    if(target.delegate!=='GPU')throw error;
    gpuFailed=true;discardTracker(target);
    const cpu=await getTracker(target.body);
    if(target===tracker)activate(cpu);
    return null;
  }
}
async function configure(next,version){
  if(version!==latest)return;
  const {createVisionAnalyzer,pointingDetail}=await import('./vision-analyzer.js');
  if(next==='hand'&&!mobile){
    pairTools=await import('./vision-pairs.js');
    readPalm=(await import('./vision-signs.js')).readHand;
    luma??=new PalmLuma();
  }
  luma?.reset();
  trailSeen=palmSeen=sweepSeen=palmCheck=-Infinity;palmDelay=40;trail.reset();arrival.reset();crossing.reset();
  if(detailLoad)await detailLoad;
  if(pairLoading)await pairLoading;
  pairEvidence=next==='hand'&&!mobile?new pairTools.PartnerEvidence():null;
  pairFocus=next==='hand'&&!mobile?new pairTools.PartnerFocus():null;
  pairKey='';pairSample=-Infinity;
  detailReader=pointingDetail;detailTime=-Infinity;detailMisses=0;
  // Desktop prewarms both wand detectors. Mobile starts with the grip alone.
  if(next==='wand'&&!mobile)await getTracker(true);
  const ready=await getTracker(next==='body'||next==='shelf');
  if(version!==latest)return;
  // In wand mode give a visible thumb web the first chance. The fallback
  // pose pass can otherwise mistake the other end of a rod for the wrist.
  activate(ready);mode=next;epoch=version;handTime=-Infinity;
  armMode=next!=='wand';misses=stale=0;gripSeen=rodSeen=-Infinity;
  analyzer=next==='body'||next==='shelf'?null:createVisionAnalyzer();sensor=context=null;
  self.postMessage({type:'ready',mode,epoch,delegate:activeDelegate});
}

async function preparePair(){
  const {embedded,vision,files}=await resource;
  const model=embedded?{modelAssetBuffer:await embedded.model(false)}:
    {modelAssetPath:assetUrl('vision/hand')};
  pairDetector=await createDetector(vision.HandLandmarker,files,{
    baseOptions:{...model,delegate:'CPU'},runningMode:'VIDEO',numHands:1,
    minHandDetectionConfidence:.18,minHandPresenceConfidence:.24,minTrackingConfidence:.28,
  });
  pairCanvas=new OffscreenCanvas(288,288);
  pairCtx=pairCanvas.getContext('2d',{alpha:false,willReadFrequently:true});
  if(!pairCtx)pairDisabled=true;
}
// Never feed the cropped frame to the main tracker. Its history and
// original hand IDs have to survive a short edge-of-frame occlusion.
function checkPartner(frame,image,aspect,goal){
  if(mobile||pairDisabled||typeof OffscreenCanvas==='undefined')return;
  if(!goal){
    pairFocus.reset();
    if(pairKey){pairKey='';pairEvidence.reset()}
    return;
  }
  if(!pairDetector||pairLoading){
    if(!pairLoading)pairLoading=preparePair().catch(()=>{pairDisabled=true}).finally(()=>{pairLoading=null});
    return;
  }
  const request=pairFocus.request(frame,goal,aspect);
  const key=request?goal+'-'+request.hand.id:'';
  if(key!==pairKey){
    pairKey=key;pairSince=frame.time;pairEvidence.reset();pairInterval=32;
  }
  if(!request||frame.time-pairSample<pairInterval)return;
  const started=performance.now(),w=image.displayWidth||image.width,h=image.displayHeight||image.height;
  pairSample=frame.time;
  try{
    const region=pairTools.partnerRegion(request,w,h);
    const {x,y,size}=region;
    pairCtx.filter='none';
    pairCtx.fillStyle='#777';pairCtx.fillRect(0,0,288,288);
    if(!request.other&&!request.prior)pairCtx.filter='contrast(76%)';
    pairCtx.drawImage(image,x,y,size,size,0,0,288,288);
    if(!request.other){
      pairCtx.filter='none';
      const cut=288*region.cut;
      if(region.left)pairCtx.fillRect(cut,0,288-cut,288);
      else pairCtx.fillRect(0,0,cut,288);
    }
    const result=pairDetector.detectForVideo(pairCanvas,frame.time);
    const other=pairTools.readPartner(result,region,request);
    pairEvidence.accept(frame,request,other,aspect);
    // A hand deliberately missing for a long time should not keep the
    // second pass busy. Increase cadence again when an actual partner appears.
    const idle=!other&&frame.time-pairSince>750;
    const first=frame.time-pairSince<480;
    // Once the opposite hand is found, verify it on the next distinct
    // camera frame. A slow inference already throttles frame delivery.
    pairInterval=idle?170:other||first?28:Math.max(60,Math.min(142,(performance.now()-started)*2.8));
  }catch{pairDisabled=true}
}

// Fast strokes can leave the normal two-hand track between its frames.
// Search briefly after an open palm or near a freshly measured wrist.
// Recovered palms only guide the shelf, never a seal or a second hand.
function checkSweep(frame,image,aspect,assisted,grid,target){
  if(mobile||pairDisabled||typeof OffscreenCanvas==='undefined')return;
  const now=frame.time,fromX=palmX;
  if(frame.hands.length===1&&frame.hands[0].sign==='palm'){
    const h=frame.hands[0];
    // Turning edge-on shrinks the detected width before a fast flick.
    // Retain a decaying estimate for this stroke so a nearby palm doesn't
    // suddenly trigger the narrow search intended for a distant player.
    palmSize=Math.max(h.screenSize,palmSize*Math.exp((palmSeen-now)*.00045));
    palmSeen=now;palmX=h.x;palmY=h.y;palmProbe=0;
  }
  if(frame.hands.length>1){palmSeen=trailSeen=sweepSeen=-Infinity;trail.reset();arrival.reset();crossing.reset();return}
  // An entering palm can be missed by the wide two-hand detector. Use
  // a single measured wrist to position a crop. Only actual extended
  // fingers within that crop can contribute evidence for a swipe.
  const unsettled=frame.hands.length===1&&frame.sign==='none'&&frame.samples===1&&
    !['ok','fist','thumb'].includes(frame.rawSign);
  // The wrist hint was captured one frame earlier. A fresh outline
  // positions this crop better during a fast entrance. The result still
  // has to agree with the independently measured wrist at capture time.
  if(unsettled&&target)target=frame.hands[0];
  // A supplemental detection may occur while the hand is still rising.
  // Give a raised palm one more look before it turns edge-on in a flick.
  const seek=target&&target.y<.7&&(!frame.hands.length||unsettled)&&now-palmSeen>660&&
    now-sweepSeen>(target.y<.5?110:235);
  if(!seek&&now-palmSeen>1120&&now-trailSeen>560&&(now-sweepSeen>262||now-palmSeen>1710)){if(trail.patch)trail.reset();if(arrival.background)arrival.reset();if(crossing.frames.length)crossing.reset();return}
  let pixels;
  // A tiny detection on the opposite edge should not erase the measured
  // palm midway across the image. Never use this exception for casting.
  const other=frame.hands[0];
  const speck=other&&other.screenSize<palmSize*.48&&now-palmSeen<420&&Math.abs(other.x-palmX)>.46;
  const hand=speck?null:other;
  if(hand&&hand.sign!=='palm'){trail.reset();arrival.reset();crossing.reset()}
  else if(hand||trail.patch||arrival.background){
    try{
      const w=144,h=Math.max(72,Math.min(192,Math.round(w/aspect)));
      pixels=grid;
      if(!pixels){
        if(!trailCanvas||trailCanvas.height!==h){
          trailCanvas=new OffscreenCanvas(w,h);
          trailCtx=trailCanvas.getContext('2d',{alpha:false,willReadFrequently:true});
        }
        trailCtx.drawImage(image,0,0,w,h);
        pixels=trailCtx.getImageData(0,0,w,h);
      }
      const motion=crossing.read(pixels,now,fromX);
      if(motion)frame.palmMotion=motion;
      if(hand)arrival.reference(pixels);
      else if(arrival.patch)frame.palmEcho=arrival.confirm(pixels,now);
      const short=trail.read(pixels,hand,now);
      if(short){frame.palmTrail=short;trailSeen=now}
    }catch{trail.reset();arrival.reset()}
  }
  // An independent wrist measurement replaces the expensive rotated
  // close-up on a normal stroke. Keep the close-up for cameras that
  // cannot see the shoulders, and for sustained losses of the fingers.
  if(assisted&&now-palmSeen<350)return;
  if(!pairDetector||pairLoading){
    if(!pairLoading)pairLoading=preparePair().catch(()=>{pairDisabled=true}).finally(()=>{pairLoading=null});
    return;
  }
  const interval=seek?(unsettled?19:94):(frame.palmMotion?27:palmDelay);
  if(frame.hands.length&&!seek||now-palmCheck<interval||now===pairSample)return;
  const start=performance.now();palmCheck=now;
  try{
    const w=image.displayWidth||image.width,v=image.displayHeight||image.height;
    const phase=frame.palmMotion&&palmSize>=.078?2:palmProbe%4;
    const crop=(seek||phase!==3)&&w>=v;
    // First recover a palm that rolled edge-on during windup, then
    // try the opposite side with the thumb rotated back upright.
    const far=palmSize<.078;
    const side=phase===1?palmX<.5:palmX>=.5;
    // A distant player's hand can be smaller than the detector's input
    // cells. Crop on the source pixels, alternating the takeoff and
    // arrival sides. Always keep a periodic full-frame pass.
    const close=!far&&phase===2;
    // Give the fingers some space above the crop. A separate, slightly
    // softened view can recover an edge-on palm in glare or video noise.
    // The normal two-hand detector always sees the untouched source.
    const soft=seek&&target.y<.64&&w>=v*1.15;
    const extent=soft?v*1.15:seek?v*.96:far?v*Math.max(.43,Math.min(.73,palmSize/.135)):close?.7*v:v;
    const cx=seek?1-target.x:close?.5+(palmX-.5)*.68:phase===1?1-palmX:palmX;
    const startX=seek||far||close?Math.max(0,Math.min(w-extent,cx*w-extent*.5)):side?w-v:0;
    const cy=seek?target.y:close?.5+(palmY-.5)*.31:palmY;
    const startY=soft?(v-extent)*.65:seek||far||close?Math.max(0,Math.min(v-extent,cy*v-extent*.5)):0;
    const angle=seek?0:(side?-1:1)*(phase===0?1.09:phase===1?(far?.57:.17):far?.05:1.63);
    if(crop){
      pairCtx.filter='none';
      pairCtx.fillStyle='#777';pairCtx.fillRect(0,0,288,288);
      pairCtx.save();pairCtx.translate(144,144);pairCtx.rotate(angle);
      // Dampen isolated highlights and tightly overlapping finger edges
      // for the first two passes. Keep the detail crop unfiltered.
      if(soft)pairCtx.filter='blur(.9px) contrast(65%)';
      else if(!seek&&!far&&!close)pairCtx.filter='blur(1.2px)';
      pairCtx.drawImage(image,startX,startY,extent,extent,-144,-144,288,288);
      pairCtx.restore();
    }
    const q=pairDetector.detectForVideo(crop?pairCanvas:image,now);
    const h=readPalm(q.landmarks[0],q.worldLandmarks?.[0],crop?1:aspect,q.handedness?.[0]?.[0]?.categoryName);
    if(crop&&h){
      const dx=.5-h.x,dy=h.y-.5,c=Math.cos(angle),s=Math.sin(angle);
      h.x=1-(startX+(.5+c*dx+s*dy)*extent)/w;
      h.y=(startY+(.5-s*dx+c*dy)*extent)/v;
      h.screenSize*=extent/v;
    }
    palmDelay=Math.max(28,Math.min(85,(performance.now()-start)*1.55));
    if(seek&&h&&Math.hypot((h.x-target.x)*aspect,h.y-target.y)>.24)return;
    if(h?.sign==='palm'&&h.screenSize>(seek?.052:far?.041:.075)&&h.screenSize<.55){
      frame.pagePalm={x:h.x,y:h.y,screenSize:h.screenSize,handedness:h.handedness,sign:'palm',located:!!seek};
      if(pixels&&Math.abs(h.x-palmX)>(far?.155:.28))arrival.prepare(pixels,h,now);
      sweepSeen=now;
      // Repeat a successful crop once the palm reaches the other side.
      if(Math.abs(h.x-palmX)<.16)palmProbe=0;
    }else palmProbe++;
  }catch{palmSeen=-Infinity}
}

function pointCrop(image,pose){
  if(typeof OffscreenCanvas==='undefined')return null;
  const w=image.displayWidth||image.width,h=image.displayHeight||image.height;
  const nose=pose[0];
  let target=null,distance=Infinity;
  for(const i of [15,16]){
    const p=pose[i];
    const d=p&&Math.hypot((p.x-nose.x)*w,(p.y-nose.y)*h);
    if(p?.visibility>.4&&d<distance){target=p;distance=d}
  }
  if(!target||distance>.55*h)return null;
  // Enlarging a small forehead gesture helps the hand detector recover
  // from a rapid finger turn. The crop never leaves this worker.
  if(!detailCanvas){
    detailCanvas=new OffscreenCanvas(288,288);
    detailCtx=detailCanvas.getContext('2d',{alpha:false,willReadFrequently:true});
  }
  if(!detailCtx)return null;
  const size=Math.min(w,h,Math.max(h*.58,distance*2.7));
  const x=Math.max(0,Math.min(w-size,(.78*target.x+.22*nose.x)*w-size*.5));
  const y=Math.max(0,Math.min(h-size,target.y*h-size*.54));
  detailCtx.drawImage(image,x,y,size,size,0,0,288,288);
  return {image:detailCanvas,x,y,size,w,h};
}
async function samplePoint(image,timestamp,aspect,pose){
  if(detailFailed||timestamp-detailTime<detailInterval)return;
  if(!gripTracker){
    if(!detailLoad)detailLoad=getTracker(false).catch(()=>{detailFailed=true}).finally(()=>{detailLoad=null});
    return;
  }
  detailTime=timestamp;
  const start=performance.now();
  try{
    const crop=detailMisses>=1?pointCrop(image,pose):null;
    const output=await detect(gripTracker,crop?.image||image,timestamp);
    if(!output)return;
    const sample=detailReader(output,crop?1:aspect);
    if(crop)for(const h of sample){
      h.x=(crop.x+h.x*crop.size)/crop.w;
      h.y=(crop.y+h.y*crop.size)/crop.h;
    }
    detailMisses=sample.length?0:(detailMisses+1)%3;
    // Leave the body pass in charge of cadence on slower machines.
    detailInterval=Math.max(82,Math.min(180,(performance.now()-start)*3));
    return sample;
  }catch{detailFailed=true}
}

// Only read camera pixels for a plausible grasp. Frames stay in this worker.
function sample(image) {
  if (typeof OffscreenCanvas==='undefined') return null;
  const x=image.displayWidth||image.width, y=image.displayHeight||image.height;
  const scale=Math.min(1,(mobile?320:480)/Math.max(x,y));
  const w=Math.max(1,Math.round(x*scale)), h=Math.max(1,Math.round(y*scale));
  if (!sensor || sensor.width!==w || sensor.height!==h) {
    sensor=new OffscreenCanvas(w,h);
    context=sensor.getContext('2d',{willReadFrequently:true,alpha:false});
  }
  if (!context) return null;
  context.drawImage(image,0,0,w,h);
  return {width:w,height:h,data:context.getImageData(0,0,w,h).data};
}
self.onmessage=({data})=>{
  if(data.type==='mode'){
    latest=data.epoch;
    switchTask=switchTask.then(()=>{
      mobile=!!data.mobile;
      assets=data.assets;
      preferGpu=mobile&&typeof OffscreenCanvas!=='undefined';
      return configure(data.mode,data.epoch);
    }).catch(err=>{
      if(data.epoch===latest)self.postMessage({type:'error',message:err.message,code:err.code,epoch:latest});
    });
  }else{
    // A lazy model load or GPU recovery must finish before the next mode
    // takes ownership of the shared trackers. The sender allows one frame.
    switchTask=switchTask.then(()=>processFrame(data));
  }
  return switchTask;
};
async function processFrame(data){
  const {image,timestamp}=data;
  try{
    if(!tracker||data.epoch!==epoch||epoch!==latest)return;
    const aspect=(image.displayWidth||image.width)/(image.displayHeight||image.height);
    const infer=mode!=='wand'||!analyzer.following||timestamp-handTime>=48||data.calibrate||data.clear;
    const output=infer?await detect(tracker,image,timestamp):null;
    if(infer&&!output){
      self.postMessage({type:'retry',epoch,delegate:activeDelegate});
      return;
    }
    if(mode==='shelf'){
      const p=output.landmarks[0];
      self.postMessage({type:'frame',time:timestamp,mode,epoch,palmPose:shelfArms(p,aspect)});
      return;
    }
    if(mode==='body'){
      const pose=output.landmarks[0]?.slice(0,25).map(p=>({x:p.x,y:p.y,z:p.z,visibility:p.visibility}))||null;
      const pointing=pose&&data.pointing?await samplePoint(image,timestamp,aspect,pose):undefined;
      self.postMessage({type:'frame',time:timestamp,mode,epoch,aspect,pose,pointing,hands:[],wand:null,
        sign:'none',rawSign:'none',calibrated:false,calibrating:false});
      return;
    }
    // Locked rods follow the image between hand checks. Skip at most one
    // hand pass at 30 fps. The shaft itself is fitted on every camera frame.
    let hands=[],wristPose=null;
    const check=mode==='wand'&&armMode;
    if(infer){
      handTime=timestamp;
      if(check)wristPose=output.landmarks[0]||null;
      else hands=output.landmarks.map((landmarks,i)=>({
        landmarks,world:mode==='hand'?output.worldLandmarks[i]:null,
        handedness:output.handedness?.[i]?.[0]?.categoryName||'',
        confidence:output.handedness?.[i]?.[0]?.score||0,
      }));
    }
    const frame=analyzer.analyze({hands,wristPose,timestamp,aspect,mode,getPixels:()=>sample(image),calibrate:data.calibrate,clear:data.clear});
    if(mode==='hand'&&!mobile){
      checkPartner(frame,image,aspect,data.pair);
      if(data.paging!==false){
        let grid=null;
        if(frame.hands.length<2&&(frame.hands[0]?.sign==='palm'||trail.patch||arrival.background)){
          grid=await luma.read(image,144,Math.max(72,Math.min(192,Math.round(144/aspect))));
          if(data.epoch!==epoch||data.epoch!==latest)return;
        }
        checkSweep(frame,image,aspect,data.assisted,grid,data.palmTarget);
      }else{palmSeen=trailSeen=sweepSeen=-Infinity;trail.reset();arrival.reset();crossing.reset()}
    }
    if(mode==='wand'&&handTime===timestamp){
      const seen=frame.hands.some(h=>!h.flow&&h.canGrip);
      if(seen)gripSeen=timestamp;
      if(frame.wand&&!frame.wand.predicted)rodSeen=timestamp;
      misses=seen?0:misses+1;
      stale=frame.wand?0:stale+1;
      // A candidate line alone is not a lock. Retry the other detector on
      // a timer even when a sleeve keeps generating weak line candidates.
      const occlusion=timestamp-rodSeen<1450&&timestamp-gripSeen<610;
      const lost=misses>=(check?3:6)&&!occlusion;
      // If a word is pending, give a low, end-on grip a wrist pass while
      // the word is still live. Only the sampling order changes. A valid
      // physical shaft is still required, with all the same checks.
      const seeking=data.acquire&&!frame.wand;
      const patience=seeking?(check?17:5):(check?11:18);
      if(!frame.wand&&(lost||stale>=patience&&(!occlusion||seeking))){
        const fallback=await getTracker(!armMode);
        armMode=!armMode;activate(fallback);
        misses=stale=0;gripSeen=rodSeen=-Infinity;
      }
    }
    self.postMessage({type:'frame',mode,epoch,delegate:activeDelegate,...frame});
  }catch(err){
    if(image?.displayWidth)self.postMessage({type:'bitmapFallback',epoch});
    else self.postMessage({type:'error',message:err.message,epoch});
  }finally{image?.close()}
}
