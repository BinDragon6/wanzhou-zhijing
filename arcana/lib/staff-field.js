// Shaft-first path. A pair of opposed gradients votes for an infinite strip.
// Recover a finite segment on the image before testing either end against
// the wrist. A wall edge, an empty fist and a line that never ends all fail.
const N=180,STEP=1.55;
const X=Float32Array.from({length:N},(_,i)=>Math.cos(i*Math.PI/N));
const Y=Float32Array.from({length:N},(_,i)=>Math.sin(i*Math.PI/N));
const angle=new Uint8Array(128*128);
for(let y=0;y<128;y++)for(let x=0;x<128;x++)
  angle[y*128+x]=(Math.round(Math.atan2(y-63.5,x-63.5)*N/Math.PI)+N)%N;
const dist=(c,d)=>(Math.abs(c[0]-d[0])+2*Math.abs(c[1]-d[1])+Math.abs(c[2]-d[2]))*.25;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
let plus,minus;
function votes({width:w,height:h,data},pad,stride){
  if(!plus||plus.length!==N*stride){plus=new Float32Array(N*stride);minus=new Float32Array(N*stride)}
  else{plus.fill(0);minus.fill(0)}
  const cx=w*.5,cy=h*.5,dy=w*4;
  for(let y=2;y<h-2;y++){
    const v=(y-cy)/STEP;
    for(let x=2,p=(w*y+2)*4;x<w-2;x++,p+=4){
      let channel=1,gx=data[p+5]-data[p-3],gy=data[p+dy+1]-data[p-dy+1],sq=gx*gx+gy*gy;
      if(sq<625){
        for(let k=0;k<=2;k+=2){
          const a=data[p+4+k]-data[p-4+k],b=data[p+dy+k]-data[p-dy+k],q=a*a+b*b;
          if(q>sq){gx=a;gy=b;sq=q;channel=k}
        }
      }
      if(sq<361)continue;
      // An unfiltered single-pixel gradient quantizes hard diagonals to
      // multiples of 45 degrees. Average adjacent edge observations before
      // voting, keeping the original contrast to weight the line.
      const j=p+channel;
      const d1=data[j+dy+4]-data[j-dy-4],d2=data[j-dy+4]-data[j+dy-4];
      const sx=2*gx+d1+d2,sy=2*gy+d1-d2;
      const r=62/Math.max(1,Math.abs(sx),Math.abs(sy));
      const u=(x-cx)/STEP,phase=angle[((64+sy*r)|0)*128+((64+sx*r)|0)];
      const strength=Math.min(1,Math.sqrt(sq)/66);
      for(let n=phase-11;n<=phase+11;n++){
        const i=n<0?n+N:n>=N?n-N:n;
        const d=Math.round(X[i]*u+Y[i]*v);
        const bins=gx*X[i]+gy*Y[i]>0?plus:minus;
        bins[i*stride+pad+d]+=strength*(1-.036*Math.abs(n-phase));
      }
    }
  }
}
function strips(w,h){
  const pad=Math.ceil(Math.hypot(w,h)*.5/STEP)+2,stride=2*pad+1;
  const peaks=[],floor=Math.max(11,h*.037);
  const maxWidth=Math.max(9,Math.floor(h*.081/STEP));
  for(let a=0;a<N;a++){
    const start=a*stride,end=start+stride-1;
    for(let j=start+1;j<end;j++){
      const pa=plus[j],ma=minus[j];
      if(pa<floor&&ma<floor)continue;
      const pos=pa>ma,l=pos?pa:ma,c=pos?plus:minus,rev=pos?minus:plus;
      if(l<c[j-1]||l<c[j+1])continue;
      for(let k=j+2;k<=Math.min(j+maxWidth,end-1);k++){
        const r=rev[k];
        if(r<floor||r<rev[k-1]||r<rev[k+1])continue;
        const width=(k-j)*STEP,offset=((j+k)*.5-start-pad)*STEP;
        const score=(.82*Math.min(l,r)+.09*(l+r))*(1-.1*width/(maxWidth*STEP));
        peaks.push({a,width,offset,score,polarity:pos?1:-1});
      }
    }
  }
  peaks.sort((u,v)=>v.score-u.score);
  const out=[];
  for(const e of peaks){
    if(out.some(f=>Math.abs(e.a-f.a)<=1&&Math.abs(e.offset-f.offset)<Math.max(2,e.width*.43)))continue;
    out.push(e);if(out.length===34)break;
  }
  return out;
}
function scan(frame,line,segments){
  const {width:w,height:h,data}=frame;
  const {a,width:d,offset,polarity}=line;
  const nx=X[a],ny=Y[a],vx=-ny,vy=nx;
  const x0=w*.5+nx*offset,y0=h*.5+ny*offset;
  const p=(x,y)=>((Math.round(y)*w+Math.round(x))<<2);
  const lum=i=>data[i]*.25+data[i+1]*.5+data[i+2]*.25;
  const side=.60*d+1.33,margin=side+1.2,limit=Math.hypot(w,h)*.5;
  const step=2.25,gapLimit=Math.max(4,Math.round(h*.048/step)),lengthFloor=Math.max(41,h*.115,5.85*d);
  // Clip the two ends independently. A strip touching the image boundary
  // does not give us a measured tip, even if its opposite end is visible.
  let start=0,end=0,count=0,r=0,g=0,b=0,energy=0,inner=0,maxGap=0;
  const close=()=>{
    const length=end-start,purity=count*step/(length+step);
    if(length>=lengthFloor&&purity>.67&&energy/count>=20&&inner/count<energy/count*.74){
      segments.push({a,vx,vy,width:d,length,
        x0:x0+start*vx,y0:y0+start*vy,x1:x0+end*vx,y1:y0+end*vy,
        color:[r/count,g/count,b/count],purity,contrast:energy/count});
    }
    r=g=b=count=energy=inner=maxGap=0;
  };
  for(let f=-limit;f<=limit;f+=step){
    const x=x0+vx*f,y=y0+vy*f;
    if(x<margin||y<margin||x>=w-margin||y>=h-margin){if(count)close();continue}
    const i=p(x,y),middle=lum(i);
    const l=polarity*(middle-lum(p(x-side*nx,y-side*ny)));
    const u=polarity*(middle-lum(p(x+side*nx,y+side*ny)));
    const near=(Math.abs(middle-lum(p(x-d*.196*nx,y-d*.196*ny)))+
      Math.abs(middle-lum(p(x+d*.196*nx,y+d*.196*ny))))*.5;
    const strength=.68*Math.min(l,u)+.16*(l+u);
    const match=l>6&&u>6&&strength>12&&near<strength*.96+4;
    if(count&&match&&Math.abs(middle-(r+2*g+b)*.25/count)>51)close();
    if(match){
      if(!count)start=f;
      end=f;count++;r+=data[i];g+=data[i+1];b+=data[i+2];
      inner+=near;energy+=Math.min(66,strength);maxGap=0;
    }else if(count&&++maxGap>gapLimit)close();
  }
  if(count)close();
}
export function scanStaff(frame){
  if(!frame?.data)return [];
  const {width:w,height:h}=frame;
  const pad=Math.ceil(Math.hypot(w,h)*.5/STEP)+2;
  votes(frame,pad,pad*2+1);
  const segments=[];
  for(const line of strips(w,h))scan(frame,line,segments);
  return segments;
}
// A crossing with a frame or a shelf hides the side gradients but leaves
// the rod's centre colour intact. Trace it briefly up to the first gap.
function refineTip(frame,best){
  if(!best)return null;
  const {width:w,height:h,data}=frame;
  const x=(1-best.x)*w,y=best.y*h,vx=-Math.cos(best.angle),vy=Math.sin(best.angle);
  const c=best.color,r=best.width*h;
  const limit=Math.min(h*.215,Math.max(27,7*r)),margin=.67*r+7;
  const tolerance=clamp(10+best.contrast*.29,13,29);
  let span=0,miss=0,run=0;
  for(let d=1;d<=limit;d++){
    const u=x+vx*d,v=y+vy*d;
    if(u<3||u>w-4||v<3||v>h-4)break;
    const k=(Math.round(v)*w+Math.round(u))*4;
    const error=(Math.abs(c[0]-data[k])+2*Math.abs(c[1]-data[k+1])+Math.abs(c[2]-data[k+2]))*.25;
    if(error<tolerance){
      if(++run>=3)span=d;
      miss=0;
    }else{run=0;if(++miss>2)break}
  }
  if(span<4)return best;
  const xx=x+vx*span,yy=y+vy*span;
  if(xx<margin||xx>w-margin||yy<margin||yy>h-margin)return null;
  best.x=1-xx/w;best.y=yy/h;
  best.length+=span/h;best.palmLengths=best.length/best.scale;
  return best;
}
export function matchStaff(frame,segments,hand,profile,prior){
  const {width:w,height:h}=frame;
  const scale=hand.screenSize*h,x=(1-hand.grip.x)*w,y=hand.grip.y*h;
  const old=prior?.handId===hand.id?prior:null;
  let best=null,rank=0;
  for(const s of segments){
    if(s.width>scale*.41||s.length<scale*(old?.71:.84))continue;
    if(profile&&(dist(profile.color,s.color)>57||Math.abs(Math.log((s.width/scale)/profile.ratio))>1.01))continue;
    for(const sign of [1,-1]){
      const vx=s.vx*sign,vy=s.vy*sign;
      const bx=sign===1?s.x0:s.x1,by=sign===1?s.y0:s.y1;
      const tx=sign===1?s.x1:s.x0,ty=sign===1?s.y1:s.y0;
      const along=(bx-x)*vx+(by-y)*vy,side=(by-y)*vx-(bx-x)*vy;
      const gap=Math.hypot(x-bx,y-by)/scale;
      if(along<-s.length*.21||along>scale*(hand.wrist?1.27:.91)||gap>(hand.wrist?1.36:.98)||
        Math.abs(side)>scale*(hand.wrist?.87:.42))continue;
      if(tx<.67*s.width+7||ty<.67*s.width+7||w-tx<.67*s.width+7||h-ty<.67*s.width+7)continue;
      const l=clamp(along,.12*scale,.77*scale)+s.length;
      if(l<Math.max(50,scale*(old?1.05:1.32))||l>scale*7.44)continue;
      const confidence=clamp(.26*s.purity+.24*Math.min(1,s.contrast/42)+.22*Math.min(1,l/(scale*2.47))+
        .12*Math.min(1,s.length/(s.width*12))+.16*(1-.66*Math.abs(side)/scale),0,1);
      const theta=Math.atan2(vy,-vx);
      const previous=old?Math.cos(theta-old.angle)*.08-Math.min(.13,dist(old.color,s.color)*.002):0;
      // A wrist is an imprecise proxy for the grip. When two rods cross,
      // favour the segment with the same two visible ends before smoothing.
      const extra=old&&hand.wrist&&old.palmLengths>=2.42?Math.max(0,.27-
        .74*Math.hypot((tx-(1-old.x)*w)/h,ty/h-old.y)-
        .45*Math.hypot((tx-l*vx-(1-old.baseX)*w)/h,(ty-l*vy)/h-old.baseY)):0;
      // Pose models occasionally follow a long pencil all the way to
      // its tip. A line pointing back *over the forearm* is a weak grip.
      const joint=hand.forearm;
      let folded=false,penalty=0;
      if(joint){
        const ex=(1-joint.x)*w-x,ey=joint.y*h-y;
        const behind=ex*vx+ey*vy,across=Math.abs(ey*vx-ex*vy);
        folded=behind>scale*.72&&behind<l*.92&&across<Math.min(.8*scale,behind*.48);
        if(folded)penalty=.29;
      }
      if(hand.uncertain&&(confidence<.78||l<scale*1.76||s.width>scale*.28||folded))continue;
      const score=confidence+.059*Math.min(4,l/scale)+previous+extra-penalty;
      if(score<rank||confidence<.695)continue;
      rank=score;
      best={x:1-tx/w,y:ty/h,baseX:1-(tx-l*vx)/w,baseY:(ty-l*vy)/h,
        confidence,folded,length:l/h,palmLengths:l/scale,width:s.width/h,angle:theta,
        handId:hand.id,color:s.color,ratio:s.width/scale,scale:scale/h,
        orientation:(Math.round(Math.atan2(vy,vx)*120/Math.PI)+240)%240,gripOffset:side/scale,field:true,contrast:s.contrast,clipped:false};
    }
  }
  return refineTip(frame,best);
}
