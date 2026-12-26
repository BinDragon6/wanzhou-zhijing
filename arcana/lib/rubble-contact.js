// Broad phase for loose masonry. Only mid-flight and settling fragments
// enter this grid. Sleeping pieces cost nothing until a second spell lands.
const N=4096,mask=32767;
export class RubbleContacts{
  constructor(){
    this.head=new Int32Array(mask+1);this.next=new Int32Array(N);
    this.bodies=new Array(N);this.owner=new Array(N);
    this.count=0;this.collisions=0;
  }
  clear(){this.count=0;this.collisions=0;this.head.fill(0)}
  insert(f,block){
    if(this.count===N||f.weight<.009||f.flying<.13||f.sleep||f.delay>0)return;
    const {x,y,z}=f.p;
    let i=Math.floor(x*.85),j=Math.floor(y*.85),k=Math.floor(z*.85);
    const key=(i+171*j+1603*k)&mask;
    const n=this.count++;
    this.next[n]=this.head[key];this.head[key]=n+1;
    this.bodies[n]=f;this.owner[n]=block;
    f.collisionRadius??=Math.min(.56,Math.max(.094,Math.cbrt(f.weight)*.73));
  }
  step(){
    for(let i=0;i<this.count;i++){
      const f=this.bodies[i],p=f.p;
      if(f.sleep)continue;
      const key=Math.floor(p.x*.85)+171*Math.floor(p.y*.85)+1603*Math.floor(p.z*.85);
      const r=f.collisionRadius;
      let checks=0;
      for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++){
        let j=this.head[(key+a+b*171+c*1603)&mask]-1;
        while(j>i&&checks<23){
          const other=this.bodies[j],q=other.p;
          const sum=r+other.collisionRadius;
          const dx=p.x-q.x,dy=p.y-q.y,dz=p.z-q.z;
          const d2=dx*dx+dy*dy+dz*dz;
          if(d2<sum*sum&&d2>.0001){
            const inv=1/Math.sqrt(d2),nx=dx*inv,ny=dy*inv,nz=dz*inv;
            const u=f.v,v=other.v;
            const approach=(u.x-v.x)*nx+(u.y-v.y)*ny+(u.z-v.z)*nz;
            if(approach<-.34){
              const t=other.weight/(f.weight+other.weight);
              const impulse=Math.min(16,-1.26*approach),s=impulse*t,l=impulse-s;
              u.x+=nx*s;u.y+=ny*s;u.z+=nz*s;
              v.x-=nx*l;v.y-=ny*l;v.z-=nz*l;
              f.spin.x+=nz*s*.39;f.spin.z-=nx*s*.39;
              other.spin.x-=nz*l*.39;other.spin.z+=nx*l*.39;
              this.collisions++;
            }
          }
          checks++;j=this.next[j]-1;
        }
      }
    }
    return this.collisions;
  }
}
