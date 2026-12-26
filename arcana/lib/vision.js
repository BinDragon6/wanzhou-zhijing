export {readHand,classifySeal,SealTimer,HandTracks} from './vision-signs.js';
export {findShaft,WandTracker} from './vision-wand.js';
export {createVisionAnalyzer} from './vision-analyzer.js';

import {ShelfCamera} from './shelf-camera.js';
import {assetUrl,visionAssets} from './assets.js';
const makeTracker=()=>window.embeddedTracker?window.embeddedTracker():new Worker(assetUrl('vision/worker',new URL('./vision-worker.js',import.meta.url)));

const chains=[[0,1,2,3,4],[0,5,6,7,8],[5,9,10,11,12],[9,13,14,15,16],[13,17,18,19,20],[17,0]];
const infrared=/\bIR\b|infrared|红外/i;
const errors={
  NotAllowedError:'请在浏览器中允许摄像头权限，然后重新开启',
  NotFoundError:'没有找到摄像头，请检查设备连接',
  NotReadableError:'无法读取摄像头，请关闭其他占用它的应用',
  OverconstrainedError:'摄像头不支持当前模式，请换一个设备',
  AbortError:'摄像头已断开，请重新连接',
};

export function drawTracking(ctx,hands,wand,pose=null,mode='hand',lite=false){
  if(!ctx)return;
  const {width:w,height:h}=ctx.canvas;
  ctx.clearRect(0,0,w,h);
  if(!hands.length&&!pose&&!wand)return;
  const line=(x,y,u,v)=>{ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()};
  function dot(x,y,r,fill){
    ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);
    if(fill)ctx.fill();else ctx.stroke();
  }
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
  ctx.shadowColor='#091627';ctx.shadowBlur=lite?0:3.5;
  if(pose){
    const visible=i=>pose[i]&&(pose[i].visibility??1)>.4;
    const points=i=>[(1-pose[i].x)*w,pose[i].y*h];
    ctx.lineWidth=w*.007;
    for(const [i,j] of [[11,12],[11,13],[13,15],[12,14],[14,16]]){
      if(!visible(i)||!visible(j))continue;
      ctx.strokeStyle=i%2?'#7dfaf6':'#ffdc9b';line(...points(i),...points(j));
    }
    for(const i of [11,12,13,14,15,16])if(visible(i)){
      ctx.fillStyle='#fff7de';dot(...points(i),w*(i>=15?.015:.009),true);
      if(i>=15){ctx.strokeStyle=i%2?'#7dfaf6':'#ffdc9b';dot(...points(i),w*.03,false)}
    }
  }
  for(const hand of hands){
    if(mode==='wand'){
      ctx.strokeStyle=wand?'#ffe9ad':'#e2e8ee';ctx.lineWidth=w*.004;
      dot(hand.grip.x*w,hand.grip.y*h,w*.025,false);continue;
    }
    const p=hand.landmarks,accent=hand.id%2?'#89ffef':'#ffe09b';
    ctx.strokeStyle=accent;ctx.fillStyle='#fffdea';ctx.lineWidth=w*.0043;
    ctx.beginPath();
    for(const chain of chains){
      ctx.moveTo(p[chain[0]].x*w,p[chain[0]].y*h);
      for(let i=1;i<chain.length;i++)ctx.lineTo(p[chain[i]].x*w,p[chain[i]].y*h);
    }
    ctx.stroke();
    for(let i=0;i<21;i++)dot(p[i].x*w,p[i].y*h,w*(i%4===0?.008:.0052),true);
    if(hand.contact||hand.point){
      const tip=hand.contact?hand.tip:hand.indexTip;
      ctx.strokeStyle=accent;ctx.lineWidth=w*.005;
      dot(tip.x*w,tip.y*h,w*.025,false);
    }
  }
  if(wand){
    const tx=wand.x*w,ty=wand.y*h;
    if(wand.predicted){ctx.globalAlpha=.58;ctx.setLineDash([w*.018,w*.014])}
    if(!lite){ctx.shadowBlur=10;ctx.shadowColor='#ffb02b'}
    ctx.strokeStyle='#ffe096';
    ctx.lineWidth=w*.009;line(wand.baseX*w,wand.baseY*h,tx,ty);
    ctx.lineWidth=w*.003;ctx.strokeStyle='#fff9d8';line(wand.baseX*w,wand.baseY*h,tx,ty);
    dot(tx,ty,w*.024,false);ctx.fillStyle='#fff';dot(tx,ty,w*.008,true);
  }
  ctx.restore();
}

export function createVision({video,overlay,mobile=false,onFrame=()=>{},onStatus=()=>{},needPointing=()=>false,pairGoal=()=>'',canPage=()=>false,wantWand=()=>false}){
  const ctx=overlay?.getContext('2d');
  let shelf,worker=null,stream=null,token=0,rid=0,vid=0,timeout=0,watchdog=0;
  let active=false,opening=false,calibrate=false,clear=false,calibrated=false,calibrating=false;
  let mode='hand',epoch=0,configure=null;
  let delegate='',fps=0,lastResult=-Infinity;
  const titles={hand:'手势魔法',wand:'法杖魔法',body:'体感奥义'};
  function setMode(next){
    if(!Object.hasOwn(titles,next)||next===mode)return;
    mode=next;calibrate=clear=calibrated=calibrating=false;
    if(ctx)ctx.clearRect(0,0,overlay.width,overlay.height);
    configure?.();
  }
  function stop(emit=true){
    delegate='';fps=0;lastResult=-Infinity;
    token++;configure=null;active=opening=false;calibrated=calibrating=calibrate=clear=false;
    clearTimeout(timeout);clearTimeout(watchdog);cancelAnimationFrame(rid);
    if(vid)video.cancelVideoFrameCallback?.(vid);vid=0;
    shelf?.close();shelf=null;worker?.terminate();worker=null;
    for(const track of stream?.getTracks()||[]){track.onended=null;track.stop()}
    stream=null;
    video.pause();video.srcObject=null;
    if(ctx)ctx.clearRect(0,0,overlay.width,overlay.height);
    if(emit)onStatus('off','');
  }
  function fail(message){stop(false);onStatus('error',message)}
  async function start(){
    if(active||opening)return;
    const session=++token;
    opening=true;onStatus('opening','正在准备'+titles[mode]);
    if(!navigator.mediaDevices?.getUserMedia)return fail('请使用新版 Chrome 或 Edge 打开本地页面');
    let modelReady=false,videoReady=false,busy=false,lastTime=-Infinity,lastVideo=-1,readErrors=0;
    let latest=null,direct=typeof VideoFrame==='function';
    const due=time=>time>lastTime&&(!mobile||time-lastTime>=(mode==='wand'?55:66));
    let since=0,frames=0;
    const schedule=()=>{
      if(video.requestVideoFrameCallback)vid=video.requestVideoFrameCallback(tick);
      else rid=requestAnimationFrame(tick);
    };
    function tick(time,metadata){
      if(session!==token)return;
      schedule();
      const sample=metadata?.mediaTime??video.currentTime;
      if(!modelReady||document.hidden||video.readyState<2||sample===lastVideo||!due(time))return;
      if(shelf){
        if(mode==='hand'&&canPage())shelf.tick(time,epoch);
        else shelf.pause(time);
      }
      // At 30 Hz a 34 ms inference used to lose every other frame. Keep
      // only the newest timestamp, never a queue of camera bitmaps.
      if(busy){latest={time,sample};return}
      capture(time,sample);
    }
    function capture(time,sample){
      latest=null;lastTime=time;lastVideo=sample;busy=true;
      // Transfer the decoder's current frame directly when supported.
      // Older file:// implementations can still use the bitmap path.
      let frame;const capturedEpoch=epoch;
      if(direct)try{frame=new VideoFrame(video)}catch{direct=false}
      (frame?Promise.resolve(frame):createImageBitmap(video)).then(image=>{
        if(token!==session||epoch!==capturedEpoch){image.close();return}
        try{
          const pointing=mode==='body'&&needPointing();
          const pair=mode==='hand'?pairGoal():'';
          const acquire=mode==='wand'&&wantWand();
          worker.postMessage({image,timestamp:time,calibrate,clear,epoch,pointing,pair,acquire,paging:mode==='hand'&&canPage(),
            assisted:shelf?.assisted??false,palmTarget:mode==='hand'?shelf?.palmTarget(time):null},[image]);
          readErrors=0;calibrate=clear=false;
          watchdog=setTimeout(()=>{if(token===session)fail('手势识别响应超时，请重新开启摄像头')},8000);
        }catch(err){image.close();throw err}
      }).catch(()=>{
        if(frame)direct=false;
        busy=false;
        if(session===token&&++readErrors>=8)fail('无法读取摄像头画面，请关闭占用摄像头的应用后重试');
      });
    }
    function run(){
      if(!videoReady||!modelReady||session!==token||active)return;
      clearTimeout(timeout);opening=false;active=true;
      const ratio=video.videoWidth/video.videoHeight||4/3;
      if(overlay){
        overlay.width=mobile?320:640;overlay.height=Math.round(overlay.width/ratio);
      }
      if(video.parentElement)video.parentElement.style.aspectRatio=String(ratio);
      onStatus('active','摄像头已开启');schedule();
    }
    try{
      worker=makeTracker();
      if(!mobile)shelf=new ShelfCamera(makeTracker,video);
      worker.onmessage=({data})=>{
        if(token!==session||data.epoch!==epoch)return;
        if(data.delegate)delegate=data.delegate;
        if(data.type==='ready'){
          modelReady=true;clearTimeout(timeout);
          if(active)onStatus('active',titles[mode]+'已就绪');else run();
          return;
        }
        if(data.type==='bitmapFallback'||data.type==='retry'){
          if(data.type==='bitmapFallback')direct=false;
          busy=false;latest=null;clearTimeout(watchdog);
          calibrate=calibrating;return;
        }
        if(data.type==='error'){console.error(data.message);fail(data.code==='SIMD'?data.message:'手势模型加载或运行失败，请重新开启');return}
        if(data.type!=='frame')return;
        clearTimeout(watchdog);busy=false;
        const now=performance.now(),fresh=latest;
        latest=null;
        if(document.hidden)return;
        if(fresh&&due(fresh.time)&&video.readyState>=2&&now-fresh.time<=31)capture(fresh.time,fresh.sample);
        if(now-data.time>360)return;
        if(now-lastResult>1000){since=now;frames=0;fps=0}
        else frames++;
        if(now-since>=500){fps=Math.round(1000*frames/(now-since));since=now;frames=0}
        lastResult=now;
        if(shelf&&mode==='hand'&&canPage())shelf.join(data);
        calibrated=data.calibrated;calibrating=data.calibrating;
        if(!overlay?.closest?.('[hidden]'))drawTracking(ctx,data.hands,data.wand,data.pose,mode,mobile);
        onFrame(data);
      };
      worker.onerror=e=>{
        if(session===token){console.error(e.message);fail('手势识别启动失败，请使用新版 Chrome 或 Edge')}
      };
      configure=()=>{
        clearTimeout(timeout);clearTimeout(watchdog);modelReady=false;busy=false;latest=null;
        shelf?.close();fps=0;lastResult=-Infinity;
        if(active)onStatus('opening','正在切换到'+titles[mode]);
        worker.postMessage({type:'mode',mode,epoch:++epoch,mobile,assets:visionAssets()});
        timeout=setTimeout(()=>{if(!modelReady&&session===token)fail('摄像头模型加载超时，请重新开启')},25000);
      };
      configure();
      const constraints=mobile?
        {facingMode:'user',width:{ideal:480,max:640},height:{ideal:360,max:480},frameRate:{ideal:15,max:20}}:
        {facingMode:'user',width:{ideal:960},height:{ideal:720},frameRate:{ideal:30,max:30}};
      const request=video=>navigator.mediaDevices.getUserMedia({video,audio:false});
      let media=await request(constraints);
      if(session!==token){for(const t of media.getTracks())t.stop();return}
      stream=media;
      const initial=media.getVideoTracks()[0];
      if(infrared.test(initial.label)&&navigator.mediaDevices.enumerateDevices){
        const devices=await navigator.mediaDevices.enumerateDevices();
        const color=devices.find(d=>d.kind==='videoinput'&&d.deviceId&&!infrared.test(d.label));
        if(session!==token)return;
        if(color){
          for(const t of media.getTracks())t.stop();
          media=await request({...constraints,deviceId:{exact:color.deviceId}});
          if(session!==token){for(const t of media.getTracks())t.stop();return}
          stream=media;
        }
      }
      media.getVideoTracks()[0].onended=()=>{if(session===token)fail('摄像头已断开，请重新连接')};
      video.muted=true;video.playsInline=true;video.srcObject=media;
      await video.play();
      if(session!==token)return;
      videoReady=true;run();
    }catch(err){if(session===token)fail(errors[err.name]||'摄像头开启失败，请检查设备和权限')}
  }
  function calibrateWand(){
    if(!active||mode!=='wand')return false;
    calibrate=calibrating=true;calibrated=false;return true;
  }
  function clearCalibration(){clear=true;calibrate=calibrating=calibrated=false}
  return {start,stop,close:stop,calibrateWand,clearCalibration,setMode,
    get active(){return active},get opening(){return opening},
    get delegate(){return delegate},get fps(){return performance.now()-lastResult>1000?0:fps},
    get calibrated(){return calibrated},get calibrating(){return calibrating},
    get mode(){return mode},get wandEnabled(){return mode==='wand'}};
}
