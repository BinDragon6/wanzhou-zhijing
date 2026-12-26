import {scenery} from './world-profile.js';
import * as T from 'three';
import {Shape,PI,TAU,abs,min,max,clamp,smooth,sin,cos,seed,land,path,zoneGrove,zoneShrine,isReserved,riverEdge,scatter,tint} from './world-math.js';

function crown(g,x,y,z,rx,ry,rz,phase,palette,detail) {
  const [dark,mid,lit]=palette.map(c=>tint(c));
  const ring=(i,j,n,m)=>{
    const a=TAU*(i+.48*(j%2))/n;
    const b=PI*(j/m-.5);
    const dx=cos(a)*cos(b),dy=sin(b),dz=sin(a)*cos(b);
    const rough=.92+.093*sin(a*3+phase+b*3)+.073*cos(a*5+b*4+phase);
    const light=dy*.67-dx*.41+dz*.19+.13*cos(a*3+phase+b*4)+.12;
    const c=dark.clone().lerp(mid,smooth(-.65,.38,light)).lerp(lit,smooth(.22,.94,light));
    return [[x+rx*dx*rough,y+ry*dy*(1+.067*cos(a*3)),z+rz*dz*rough],c];
  };
  const n=detail?8:5,m=detail?5:3;
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){
    const [a,A]=ring(i,j,n,m),[b,B]=ring(i+1,j,n,m),[c,C]=ring(i+1,j+1,n,m),[d,D]=ring(i,j+1,n,m);
    if(j>0)g.tri(a,d,b,A,D,B);
    if(j<m-1)g.tri(b,d,c,B,D,C);
  }
}
function orchard(type,detail) {
  const rand=seed(895+type),g=new Shape();
  const palette=[
    ['#145c57','#58a43b','#dbf170'],
    ['#692f64','#ea7e9d','#fff3e6'],
    ['#163558','#257e91','#79ecea'],
    ['#843c25','#df7b27','#ffe361']
  ][type];
  const bark=type===2?'#3b3754':'#764535';
  const hi=type===1?.88:.92;
  g.column(0,.283,0,.028,.047,.637,bark,detail?8:5,.026,.09,.057);
  if(detail)for(let i=0;i<5;i++){
    const a=i*2.4;
    g.beam([-.008,.164,0],[.082*cos(a),.002,.082*sin(a)],.031,.032,bark);
  }
  const total=detail?6:4;
  for(let i=0;i<total;i++){
    const a=i*2.4+type;
    const radius=i===0?0:.19+rand()*.072;
    const x=radius*cos(a)-.014,z=radius*sin(a),y=i===0?hi:.646+rand()*.18;
    if(detail&&i) {
      const mx=x*.37-.016,my=.484+rand()*.054,mz=z*.37;
      g.beam([-.01,.324+rand()*.059,.005],[mx,my,mz],.034,.034,bark);
      g.beam([mx,my,mz],[x,y,z],.027,.026,bark);
    }
    const s=i===0?.269:.19+rand()*.065;
    crown(g,x,y,z,s*1.22,s*(type===1?.67:.86),s,a,palette,detail);
    if(!detail)continue;
    for(let k=0;k<4;k++) {
      const r=k*2.4+a*.37;
      const u=x+cos(r)*s*.86,v=y+(rand()-.36)*s,w=z+sin(r)*s*.83;
      const b=s*(.39+rand()*.26);
      crown(g,u,v,w,b*1.38,b*.78,b,r,palette,false);
      for(let l=0;l<9;l++) {
        const phi=l*2.399;
        const xx=u+b*cos(phi)*1.18, yy=v+b*(rand()-.29), zz=w+b*sin(phi)*1.01;
        const size=(.14+rand()*.22)*b;
        const leaf=tint(palette[1]).clone().lerp(tint(palette[2]),rand()*.86);
        const ax=cos(phi)*size, az=sin(phi)*size;
        g.quad([xx-ax,yy,zz-az],[xx-az*.38,yy+size*.52,zz+ax*.38],[xx+ax,yy+size*.13,zz+az],[xx+az*.36,yy-size*.48,zz-ax*.36],leaf,tint(palette[2]),leaf,leaf);
      }
    }
  }
  const geo=g.geometry();
  const {position,normal,color}=geo.attributes;
  const trunkTint=tint(bark);
  for(let i=0;i<color.count;i++){
    if(abs(color.getX(i)-trunkTint.r)>.0001||abs(color.getY(i)-trunkTint.g)>.0001)continue;
    const a=.82+normal.getZ(i)*.19-normal.getX(i)*.39+position.getY(i)*.67;
    color.setXYZ(i,trunkTint.r*a,trunkTint.g*a,trunkTint.b*a);
  }
  return geo;
}
function spruce(detail){
  const g=new Shape(),r=seed(148);
  g.column(0,.182,0,.019,.034,.43,'#724b38',5);
  const tiers=detail?6:4;
  for(let k=0;k<tiers;k++){
    const t=k/(tiers-1),height=.21+t*.58;
    const radius=.205-.114*t,h=.379-t*.103;
    const n=detail?16:10;
    const tip=[0,height+h,0], loops=[];
    for(let j=0;j<n;j++){
      const u=j*TAU/n,m=(j%2?.72:.95)+.13*r();
      const dx=cos(u)*m,dz=sin(u)*m;
      const p=[dx*radius,height+(j%2?.046:-.015)+r()*.038,dz*radius];
      const q=[dx*radius*.5,height+h*.42+r()*.029,dz*radius*.5];
      const brightness=.86+(-dx*.21+dz*.09)+r()*.073;
      const tintA=tint('#145755',brightness*(.88+.3*t));
      const tintB=tint('#559a53',brightness*(.79+.33*t));
      const tintC=tint('#adcf65',brightness*(.77+.33*t));
      loops.push([p,q,tintA,tintB,tintC]);
    }
    for(let j=0;j<n;j++) {
      const [a,b,A,B,C]=loops[j],[d,c,D,E]=loops[(j+1)%n];
      if(detail){g.quad(a,b,c,d,A,B,E,D);g.tri(b,tip,c,B,C,E);}
      else g.tri(a,tip,d,A,C,D);
    }
  }
  return g.geometry();
}

function shrubs(lite) {
  const g=new Shape();
  const p=['#1a6656','#70b238','#d3dd50'];
  for(let j=0;j<(lite?2:4);j++) {
    const a=j*2.4,x=j?cos(a)*.5:0,z=j?sin(a)*.5:0;
    crown(g,x,j?.25:.48,z,.67,.52,.62,j*.45,p,false);
  }
  return g.geometry();
}
export function forest(ctx) {
  const rand=seed(717);
  const root=ctx.root;
  const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  ctx.foliage={mat,base:mat.color.clone()};
  ctx.palettes.push(p=>{mat.color.set(p.tint);ctx.foliage.base.copy(mat.color)});
  const specimens=[],stones=[],shrubsList=[];
  const occupied=ctx.colliders.filter(c=>c.r>.85);
  const nearObstacle=(x,z,r)=>occupied.some(o=>(x-o.x)**2+(z-o.z)**2<(o.r+r)**2);
  function put(x,z,h,type=0,opt={}) {
    const y=opt.y??land(x,z),s=opt.s??(.92+rand()*.23);
    const shade=rand();
    const tone=type===4?tint('#95d3da').clone().lerp(tint('#d4f79d'),shade)
      :type===1?tint('#ffafc4').clone().lerp(tint('#fff1fb'),shade)
      :type===2?tint('#a3e4fe').clone().lerp(tint('#e6afff'),shade)
      :tint('#97d69b').clone().lerp(tint('#ffec9b'),shade);
    specimens.push([type,[x,y-.09,z,h*s,h,h*s,tone,rand()*TAU,(rand()-.5)*.077]]);
    if(!opt.ghost&&abs(x)<=87&&abs(z)<=87){
      ctx.solid(x,z,h*(type===4?.031:.043),h*.62,'tree',y);
      ctx.canopies.push({x,y:y+h*.733,z,r:h*(type===4?.19:.322)*s});
    }
  }
  // Anchor specimens keep the silhouettes on either side of the castle legible.
  for(const p of [
    [-12.55,-4.85,5.27],[-7.02,-12.26,3.36],[-10.1,-19.32,2.86],[-8.5,-23.4,4.7,4],
    [11.95,-3.8,5.7],[8.25,-11.7,4.28],[6.3,-18.1,4.5,4],
    [9.6,-23,4.8],[15,-11.98,3.67,3],[-11.5,-21.7,3.36,4],
    [-13.05,-26.1,3.7,4],[-8.1,-29.5,5.7,4],[2.8,-20.8,4.9,4],
    [21.5,-24.7,4.4],[28.88,-32.8,3.61],[37.6,-25,4.8,3],
    [-39,-27.6,6.02],[-47.2,-41,4.93,3],[-57.5,-45.6,5.1],
    [13.9,9.2,6.3],[16.2,13.1,4.7,3],[-14.4,13.5,5.2],[-9.7,17.9,4.3],
    [-4.7,20.8,4.3],[9,22.7,5.49],[11.4,24.5,4.2]
  ]) put(...p);
  const spots=[];
  for(let i=0;i<1960;i++) {
    const x=rand()*192-96,z=rand()*192-96,r=Math.hypot(x,z);
    const forest=sin(.16*x+.07*z)+.9*cos(.15*z-.06*x)+.45*sin(.26*x-.21*z);
    if(r<21 || path(x,z)<1.72||riverEdge(x,z)<2.1||isReserved(x,z,2.1))continue;
    if(x>-40&&x<-9&&z<-43&&z>-65)continue;
    if(z>-52&&z<-13&&x<0&&(abs(x-.408*(z-10))<4.4||abs(x+15-.295*(z+16))<4.5))continue;
    if(x>-2&&x<17&&z<-49&&z>-75)continue;
    if(x>6&&x<43&&z<-12&&z>-39&&rand()<.94)continue;
    if(x>38&&x<54&&z>34&&z<65)continue;
    if(hypot2(x+52,z-23)<76)continue;
    if(rand()>.32+.25*forest+.52*smooth(58,86,r))continue;
    if(nearObstacle(x,z,1.71))continue;
    if(spots.some(s=>hypot2(s[0]-x,s[1]-z)<6.8))continue;
    spots.push([x,z]);
    const crystal=zoneGrove(x,z),shrine=zoneShrine(x,z);
    const type=crystal>.26?2:shrine>.25?1:rand()<.4+.46*smooth(46,80,r)?4:rand()<.18?3:0;
    put(x,z,(3.61+rand()**1.46*4.85)*(type===4?1.13:1),type);
  }
  for(const type of [1,2]){
    const xx=type===1?46:-52,zz=type===1?53:23;
    for(let j=0;j<21;j++) {
      const a=j*2.399,r=8.5+rand()*8.83;
      const x=xx+cos(a)*r,z=zz+sin(a)*r;
      if(abs(x-xx)<4.5||path(x,z)<2.3||isReserved(x,z,1))continue;
      put(x,z,4.23+rand()*2.92,type);
    }
  }
  for(let i=0;i<980;i++){
    const x=rand()*168-84,z=rand()*168-84;
    if(isReserved(x,z,.3)||path(x,z)<.44||riverEdge(x,z)<.7||nearObstacle(x,z,.4))continue;
    if(abs(x-46)<3&&z>38&&z<64)continue;
    if(hypot2(x-8,z+63)<61||hypot2(x+52,z-22.35)<17)continue;
    const h=land(x,z);
    if(i%3===1){
      const s=.24+rand()**2*1.31;
      if(isReserved(x,z,s*1.55))continue;
      stones.push([x,h-.04,z,s*(1+rand()*.45),s*.91,s,tint('#a4ad9e',.8+rand()*.4),rand()*TAU,rand()*.4]);
      if(s>.89)ctx.solid(x,z,s*.81,s*.8,'rock',h);
    }else {
      const k=(.36+rand()*.79)*(zoneGrove(x,z)>.26?.91:1);
      const tone=zoneGrove(x,z)>.25?'#6abbe3':zoneShrine(x,z)>.26?'#f39872':'#f3ffc4';
      shrubsList.push([x,h-.052,z,1.09*k,k,k,tint(tone,.78+.27*rand()),rand()*TAU]);
    }
  }
  for(const [x,z,y,r] of [[-7.5,-9,0,1.24],[-7.5,-7.5,0,.74],[-8.6,-10.3,0,1.1],[7.5,-8.36,0,1.05],[8.2,-8.2,0,.82],[8.81,-11.41,0,1.06],[-11.7,-3.6,0,.88],[11.6,-4.8,0,.83]]){
    shrubsList.push([x,land(x,z)-.09,z,r,r,r,tint('#f7ffbe'),rand()*TAU]);
  }
  const stoneMesh=scatter(root,new T.DodecahedronGeometry(1),new T.MeshLambertMaterial(),stones,true,true,'苔石');
  const rock=stoneMesh.geometry;
  const coarse=ctx.mobile?new T.OctahedronGeometry(1):null;
  ctx.detail(lite=>{stoneMesh.geometry=lite?coarse:rock});
  const geos=[0,1,2,3,4].map(i=>[i===4?spruce(false):orchard(i,false),i===4?spruce(true):orchard(i,true)]);
  scenery(ctx,({root,updates,quality},lite)=>{
    const woodland=new Map(),sections=[],cell=lite?64:32;
    for(const [type,tree] of specimens){
      const key=Math.floor((tree[0]+100)/cell)+'_'+Math.floor((tree[2]+100)/cell)+'_'+type;
      if(!woodland.has(key))woodland.set(key,{type,trees:[]});
      woodland.get(key).trees.push(tree);
    }
    const bushes=lite?shrubsList.slice(0,Math.round(shrubsList.length*.35)):shrubsList;
    scatter(root,shrubs(lite),mat,bushes,true,false,'林缘灌丛');
    for(const {type,trees} of woodland.values()){
      const a=scatter(root,geos[type][0],mat,trees,false,false,'远林');
      const b=scatter(root,geos[type][1],mat,trees,true,false,'近林');
      const {center,radius}=a.boundingSphere;
      sections.push({a,b,center,radius,trees,matrices:lite?a.instanceMatrix.array.slice():null,
        colors:lite?a.instanceColor.array.slice():null});
    }
    const last=new T.Vector3(Infinity,0,0);
    updates.push((t,dt,cam)=>{
      if(!cam)return;
      if(lite&&last.distanceToSquared(cam.position)<1)return;
      last.copy(cam.position);
      for(const {a,b,center,radius,trees,matrices,colors} of sections){
        if(lite){
          // A single nearby trunk must not promote an entire 64 m cell.
          a.count=b.count=0;
          for(let i=0;i<trees.length;i++){
            const [x,y,z]=trees[i],d=(x-last.x)**2+(z-last.z)**2+(y-last.y)**2;
            if(d>=72*72)continue;
            const mesh=d<11*11?b:a,j=mesh.count++;
            const transforms=mesh.instanceMatrix.array,tints=mesh.instanceColor.array;
            for(let k=0;k<16;k++)transforms[16*j+k]=matrices[16*i+k];
            for(let k=0;k<3;k++)tints[3*j+k]=colors[3*i+k];
          }
          for(const mesh of [a,b]){
            mesh.visible=mesh.count>0;
            if(mesh.visible){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true}
          }
          continue;
        }
        const d=center.distanceTo(cam.position);
        const near=d-radius*.53<(quality==='low'?18:28);
        a.visible=!near&&d-radius<111;
        b.visible=near;
      }
    });
  });
}
const hypot2=(x,z)=>x*x+z*z;


