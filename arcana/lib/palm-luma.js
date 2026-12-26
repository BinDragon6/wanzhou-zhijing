// Small motion grid for swipe corroboration. Reading a VideoFrame through a
// canvas forces a second GPU readback after landmark detection on some devices.
// Read the native luminance plane of common camera formats when available.
// A rotated video, unsupported layout or failed copy keeps the canvas path.
const yuv=new Set(['I420','I420A','I422','I444','NV12']);
const rgb=new Set(['RGBA','RGBX','BGRA','BGRX']);
export class PalmLuma{
  constructor(){this.reset()}
  reset(){this.raw=null;this.failures=0}
  async read(frame,w,h){
    if(this.failures>=2||!frame?.copyTo||!frame.allocationSize||frame.rotation||frame.flip)return null;
    const {format,displayWidth:width,displayHeight:height,visibleRect:rect}=frame;
    if(!yuv.has(format)&&!rgb.has(format)||!rect||rect.width!==width||rect.height!==height||
       width<w||height<h||width*height>2560*1440)return null;
    try{
      const bytes=frame.allocationSize();
      if(!(bytes>0&&bytes<=16*1024*1024))return null;
      if(!this.raw||this.raw.length<bytes)this.raw=new Uint8Array(bytes);
      const raw=this.raw;
      const [layout]=await frame.copyTo(raw);
      const step=yuv.has(format)?1:4;
      if(!layout||layout.stride<width*step||layout.offset<0||
        layout.offset+(height-1)*layout.stride+width*step>bytes)return null;
      const {stride,offset}=layout;
      const full=step===4||frame.colorSpace?.fullRange;
      const data=new Uint8ClampedArray(w*h*4);
      const kx=width/w,ky=height/h;
      // Interpolate at pixel centres, as with the canvas downsample. Keep
      // each small result independent as the arrival check retains one.
      for(let y=0,j=0;y<h;y++){
        const v=(y+.5)*ky-.5,iy=Math.floor(v),fy=v-iy,base=offset+stride*iy;
        const row=iy+1<height?stride:0;
        for(let x=0;x<w;x++,j+=4){
          const u=(x+.5)*kx-.5,ix=Math.floor(u),fx=u-ix;
          const a=base+ix*step,b=ix+1<width?a+step:a;
          if(step===1){
            const l=(raw[a]*(1-fx)+raw[b]*fx)*(1-fy)+(raw[a+row]*(1-fx)+raw[b+row]*fx)*fy;
            data[j]=data[j+1]=data[j+2]=full?l:(l-16)*(255/219);
          }else for(let c=0;c<3;c++)data[j+c]=(raw[a+c]*(1-fx)+raw[b+c]*fx)*(1-fy)+
            (raw[a+row+c]*(1-fx)+raw[b+row+c]*fx)*fy;
          data[j+3]=255;
        }
      }
      this.failures=0;
      return {width:w,height:h,data};
    }catch{this.failures++;return null}
  }
}
