// Only the game's WebGL canvas and its own synthesised output enter this
// recorder. Camera previews are DOM overlays; microphone audio is on its
// own AudioContext and is never connected to the game mix.
const formats=['video/mp4;codecs=avc1.4d402a,mp4a.40.2','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'];
export class Reel {
  constructor(canvas,sound,notify){
    this.canvas=canvas;this.sound=sound;this.notify=notify;
    this.rec=null;this.bridge=null;this.stream=null;this.files=[];this.active=false;
    this.status=document.getElementById('reel');
    this.clear=null;
  }
  async toggle(){
    if(this.rec){this.finish();return}
    if(this.starting)return;
    this.starting=true;
    try{
      if(!window.MediaRecorder||!this.canvas.captureStream)throw new Error('当前浏览器不支持录制，请使用新版 Chrome 或 Edge');
      const enabled=await this.sound.unlock();if(!enabled)throw new Error('游戏音效尚未就绪，请再次开始录制');
      this.stream=this.canvas.captureStream(60);
      this.bridge=this.sound.ctx.createMediaStreamDestination();
      this.sound.master.connect(this.bridge);
      this.stream.addTrack(this.bridge.stream.getAudioTracks()[0]);
      const pixels=this.canvas.width*this.canvas.height;
      const setting={videoBitsPerSecond:Math.floor(Math.min(24e6,Math.max(7.5e6,pixels*7.1))),audioBitsPerSecond:192000};
      let r;
      for(const type of formats){
        if(!MediaRecorder.isTypeSupported(type))continue;
        try{r=new MediaRecorder(this.stream,{mimeType:type,...setting});break}catch{}
      }
      if(!r)throw new Error('未找到可用的视频编码器');
      this.files=[];this.rec=r;this.lost=false;this.total=0;
      r.ondataavailable=e=>{
        if(e.data.size>0){this.files.push(e.data);this.total+=e.data.size}
        if(this.total>450e6&&this.active)this.finish();
      };
      r.onerror=()=>{this.lost=true;this.notify('录制中断，请检查可用内存与浏览器视频编码支持。',4000)};
      r.onstop=()=>{
        const files=this.files;this.files=[];
        if(files.length&&!this.cancelled){
          const mp4=r.mimeType.includes('mp4'),ext=mp4?'.mp4':'.webm';
          const blob=new Blob(files,{type:mp4?'video/mp4':'video/webm'});
          const name='万咒之境-'+new Date().toISOString().replaceAll(':','-').slice(0,19)+ext;
          const a=document.createElement('a');const link=URL.createObjectURL(blob);a.href=link;a.download=name;
          document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(link),60000);
          this.notify(this.lost?'录制中断，已尝试保存可用片段':'录制完成，已导出 '+ext.slice(1).toUpperCase()+' 视频',3600);
        }
        this.tidy();
      };
      this.cancelled=false;r.start(1000);this.started=performance.now();this.active=true;this.status.hidden=false;
      this.tick();this.clear=setInterval(()=>this.tick(),500);
      this.notify('正在录制游戏画面和音效，按 F9 保存。不会录入摄像头或麦克风。',3500);
    }catch(err){
      this.tidy();this.notify(err.message||'无法启动录制',3900);
    }finally{this.starting=false}
  }
  tick(){
    const t=Math.floor((performance.now()-this.started)/1000);
    this.status.querySelector('span').textContent=Math.floor(t/60)+':'+String(t%60).padStart(2,'0')+'　停止录制';
  }
  finish(cancel=false){
    if(!this.rec)return;
    this.cancelled=cancel;this.active=false;
    if(this.rec.state==='recording')this.rec.stop();
    else if(cancel)this.tidy();
  }
  tidy(){
    if(this.clear)clearInterval(this.clear);
    this.status.hidden=true;this.active=false;
    if(this.bridge)try{this.sound.master.disconnect(this.bridge)}catch{}
    this.stream?.getTracks().forEach(t=>t.stop());
    this.rec=null;this.bridge=null;this.stream=null;
  }
}
