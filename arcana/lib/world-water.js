import {scenery} from './world-profile.js';
import * as T from 'three';
import {Shape,TAU,sin,cos,sqrt,abs,min,max,clamp,smooth,rgb,tint,seed,riverX,riverWidth,riverEdge,waterLevel,land,bridges} from './world-math.js';

const waterFrag=`
  varying vec3 p;
  varying float bank;
  uniform vec3 shallow,deep,foam,skyColor;
  uniform float clock;
  float hash(vec2 x){return fract(sin(dot(x,vec2(153.74,97.53)))*17893.1);}
  float n(vec2 v) {
    vec2 a=floor(v),b=fract(v);b=b*b*(3.-2.*b);
    return mix(mix(hash(a),hash(a+vec2(1.,0.)),b.x),
      mix(hash(a+vec2(0.,1.)),hash(a+1.),b.x),b.y);
  }
  void main(){
    vec2 uv=p.xz;
    vec3 eye=normalize(cameraPosition-p);
    float a=n(uv*vec2(1.5,4.8)-vec2(.2,.95)*clock);
    float b=n(uv*vec2(2.9,12.)+vec2(.16,-1.1)*clock);
    float ripples=.58*a+.42*b;
    #ifdef MOBILE_LOW
    float c=ripples;
    #else
    float c=n(uv*vec2(.39,.84)-vec2(0.,.42)*clock);
    #endif
    float mask=smoothstep(.1,3.8,bank+.34*c);
    vec3 water=mix(shallow,deep,mask*(.78+.23*c));
    float fresnel=pow(1.-max(0.,dot(eye,vec3(0.,1.,0.))),3.);
    water=mix(water,skyColor,clamp(.59*fresnel+.17*(ripples-.5),.04,.72));
    float sparkle=smoothstep(.74,.88,ripples);
    float froth=smoothstep(.62,.79,ripples+.23*(1.-mask));
    float edge=1.-smoothstep(.08,.47,bank-.38*ripples);
    float wave=1.-smoothstep(.013,.079,abs(fract(bank*.61+.22*c-.195*clock)-.5));
    water=mix(water,foam,clamp(.92*sparkle+.69*edge+(.51*froth+.42*wave)*(1.-mask),0.,.94));
    gl_FragColor=vec4(water,1.);
    #include <colorspace_fragment>
  }
`;
function channel(ctx,lite) {
  const vertices=[],edges=[],idx=[];
  const u=lite?10:32,v=lite?96:253;
  for(let j=0;j<=v;j++){
    const z=-58+j*159/v;
    const r=riverWidth(z)+1.77;
    for(let i=0;i<=u;i++){
      const x=riverX(z)+r*(i/u*2-1);
      vertices.push(x,waterLevel,z);
      edges.push((waterLevel-land(x,z))*.92-riverEdge(x,z)*.87);
      if(j&&i) {
        const a=j*(u+1)+i;
        idx.push(a,a-u-1,a-1,a-1,a-u-1,a-u-2);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setAttribute('shore',new T.Float32BufferAttribute(edges,1));
  g.setIndex(idx);
  const uniforms={clock:ctx.time,skyColor:{value:ctx.scene.fog.color},
    shallow:{value:rgb('#5adccc')},deep:{value:rgb('#117eac')},foam:{value:rgb('#f0ffff')}};
  const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms,vertexShader:`
    attribute float shore;
    varying vec3 p;
    varying float bank;
    uniform float clock;
    void main(){
      p=position;
      p.y+=.033*sin(p.z*3.4-clock*2.+p.x*.64)+.017*sin(p.x*3.6+clock*1.86);
      bank=shore;
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }
  `,fragmentShader:waterFrag});
  ctx.shader(mat);
  const mesh=new T.Mesh(g,mat);mesh.name='映云河';ctx.root.add(mesh);
  ctx.palettes.push(p=>{
    uniforms.shallow.value.set('#5ae2cc').multiply(tint(p.tint));
    uniforms.deep.value.set('#067bac').multiply(tint(p.tint));
    uniforms.foam.value.set('#ecffff').multiply(tint(p.tint));
  });
}

function crossings(ctx,lite) {
  const frame=new Shape(),lights=new Shape();
  const dark='#563539',wood='#994e30',rim='#d48a48',gold='#ffcd66',gray='#949186';
  for(const b of bridges) {
    const h=b.half,n=36;
    const elegant=b.z<0;
    function height(u) {return .32+1.23*(1-u*u);}
    frame.frame(b.x,0,b.z);lights.frame(b.x,0,b.z);
    for(let i=0;i<n;i++) {
      const u=-1+(i+.5)*2/n,x=h*u,y=height(u);
      const rot=Math.atan(-2.46*u/h);
      frame.box(x,y-.091,0,h*1.978/n,.176,3.65,i%3===1?'#c3794b':'#d18d52',0,0,rot);
      for(const k of [-1,1]) {
        const span=lite?3:1,z=k*1.74;
        if(i%span===0){
          const A=i/n*2-1,B=(i+span)/n*2-1,qa=height(A),qb=height(B);
          frame.beam([h*A,qa-.175,z],[h*B,qb-.175,z],.29,.21,dark);
          for(const v of [.55,.98]){
            frame.beam([h*A,qa+v,z],[h*B,qb+v,z],.088,v>.6?.152:.085,v>.6?wood:dark);
          }
        }
        if(i%3===0 ||i===n-1) {
          frame.box(x,y+.43,z,.155,1.28,.155,elegant?'#8b3930':dark);
          frame.box(x,y+1.034,z,.213,.086,.212,rim);
          if(i%9===0||i===n-1) {
            frame.box(x,y+1.16,z,.21,.19,.21,dark);
            lights.box(x,y+1.36,z,.232,.287,.232,'#ffe994');
            frame.column(x,y+1.6,z,.03,.28,.216,dark,4,0,Math.PI/4);
            frame.column(x,y+1.737,z,.015,.055,.095,gold);
          }
        }
      }
      if(i%9===0){
        for(const z of [-1.46,1.46]){
          frame.column(x,(y-1.72)/2,z,.25,.36,y+1.7,gray,8);
          frame.box(x,y-.52,z,.62,.23,.63,'#c6bca5');
        }
      }
    }
  }
  frame.build(ctx.root,null,true,true,'映云双桥');
  const lamps=new T.MeshBasicMaterial({vertexColors:true});
  lights.build(ctx.root,lamps,false,false,'桥头灯');
  ctx.palettes.push(p=>lamps.color.setScalar(p.lamps));
}

function plunge(ctx) {
  const rand=seed(303);
  const ledge=new Shape(),trees=new Shape(),silhouette=ctx.mobile?new Shape():null;
  const wall=['#697687','#7b8290','#5a6a7a','#849295','#67767f'];
  const growth=seed(487);
  const vines=new Shape();
  const rock=(x,y,z,w,h,d,i)=>{
    const col=wall[i%wall.length];
    const turn=rand()*.45;
    ledge.column(x,y+h*.5,z,w*.88,w,h,col,7,.012,turn,(rand()-.5)*.092);
    ledge.column(x,y+h+.02,z,w*.794,w*.92,.58,'#65914a',7,0,turn);
    ledge.column(x,y+h+.334,z,w*.75,w*.8,.135,'#b3d866',7,0,turn);
    silhouette?.column(x,y+h*.5,z,w*.88,w,h,col,5,0,turn);
    silhouette?.column(x,y+h+.19,z,w*.76,w*.92,.67,'#83ac50',5,0,turn);
    const top=y+h+.41;
    // Water and frost split the basalt beneath the mossy ledge.
    for(let j=0;j<5;j++) {
      const r=w*(.14+growth()*.37);
      const u=(growth()-.5)*w*.98;
      const v=top-h*(.28+growth()*.55);
      ledge.rock(x+u,v,z+w*.74,r,r*(1.3+growth()*2.3),r*.76,
        tint(col,.77+growth()*.38),.13,growth()*.54,growth()*.23);
    }
    for(let j=0;j<7;j++){
      const a=growth()*TAU;
      const bx=x+cos(a)*w*.52,bz=z+sin(a)*w*.52;
      const s=w*(.2+growth()*.32);
      trees.rock(bx,top-.09,bz,s,s*(.58+growth()*.47),s,
        ['#489359','#77a845','#8cb244','#b3c858'][j%4],.19,a,.12,0);
    }
    if(h<4.1 || z<-57 || (abs(x+26)<7&&z<-51))return;
    for(let j=0;j<8;j++) {
      const theta=(growth()-.5)*1.53;
      const width=.087+growth()*.17;
      const sx=x+sin(theta)*w*.9,sz=z+cos(theta)*w*.914;
      const hang=min(h-.3,.63+growth()**2*4.65);
      const n=5+Math.ceil(hang*2.73);
      const tone=['#256042','#39804b','#7eae39','#689948'][j%4];
      const previous=[sx,top-.22,sz];
      for(let k=1;k<=n;k++){
        const t=k/n;
        const px=sx+.136*sin(k*.94+theta),py=top-.21-hang*t,pz=sz+.17*t+.053*cos(k*2.21);
        const q=width*(1.23-.66*t);
        const c=tint(tone,.88+growth()*.36);
        vines.quad([previous[0]-q,previous[1],previous[2]],[previous[0]+q,previous[1],previous[2]],
          [px+q,py,pz],[px-q,py,pz],c);
        vines.tri([px-q*1.7,py,pz+.052],[px+q*1.7,py+.086,pz+.052],[px,py-.37,pz+.146],c);
        previous[0]=px;previous[1]=py;previous[2]=pz;
      }
    }
  };
  for(let i=0;i<19;i++){
    const x=-44+i*1.92,z=-58.9+rand()*1.8;
    const h=16.4+rand()*5.6+4*sin(i*1.7);
    rock(x,-2,z,3.1+rand(),h,1,i);
    if(i%3!==0){
      const a=x+rand()*1.15;
      const tall=2.8+rand()*3.2;
      trees.column(a,h-1,z,.087,.146,2.6,'#604136',5);
      for(let k=0;k<3;k++)trees.column(a,h-1+tall*(k*.24+.12),z,.04,tall*(.31-.063*k),tall*.7,k===2?'#719a5d':'#3e7664',7);
    }
  }
  for(let j=0;j<4;j++)for(let i=0;i<7;i++) {
    const x=-34+i*2.39;
    const h=16.8-j*3.6+rand()*.62;
    const z=-55.66+j*1.17+rand()*.53;
    rock(x,-2,z,2.41,h,2.05,j+i);
  }
  for(const side of [-1,1])for(let i=0;i<18;i++){
    const x=-26.9+side*(7.15+rand()*8.6),z=-54+rand()*7;
    const h=4.5+6*rand()+max(0,-z-48);
    rock(x,-2,z,1.66+rand()*2.78,h,2,i);
    ctx.solid(x,z,1.6,h,'cliff',-2);
  }
  const basalt=ledge.build(ctx.root,null,false,true,'云瀑 · 玄武岩');
  const full=basalt.geometry,far=silhouette?.geometry();
  const crowns=trees.build(ctx.root,null,false,true,'云瀑 · 苍松');
  const hanging=vines.build(ctx.root,null,false,true,'云瀑 · 藤蔓');
  if(ctx.mobile)ctx.updates.push((t,dt,cam)=>{
    const d=(cam.position.x+26)**2+(cam.position.z+53)**2;
    basalt.geometry=ctx.quality==='low'&&d>40**2?far:full;
    crowns.visible=ctx.quality!=='low'||d<44**2;
    hanging.visible=ctx.quality!=='low'||d<31**2;
  });
  const slices=[];
  function falls(x,y,z,width,depth,h,drift) {
    const cells=12, rows=20;
    const points=[],uv=[],index=[];
    for(let j=0;j<=rows;j++)for(let i=0;i<=cells;i++){
      const u=i/cells,v=j/rows;
      const dy=v*v*h,ox=(u-.5)*width;
      const ripple=.08*sin(u*31+v*4)+.085*cos(u*16+v*3);
      points.push(x+ox*(1+v*.16)+v*drift,y-dy+.044*cos(9*u),z+v*depth+ripple+.06*cos(29*u));
      uv.push(u,v);
      if(i*j>0){
        const k=i+j*(cells+1);index.push(k,k-1,k-cells-1,k-1,k-cells-2,k-cells-1);
      }
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);slices.push(g);
  }
  falls(-26.25,15.45,-54.46,5.5,6.4,16.46,.58);
  falls(-31.4,14.86,-54.43,2.1,6.2,15.89,.18);
  falls(-21.37,14.76,-54.6,1.39,6.9,15.89,.35);
  falls(-28.64,10.77,-52.5,2.7,6.1,11.92,.4);
  const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{t:ctx.time,tone:{value:rgb('#ffffff')}},
    vertexShader:`
      varying vec2 v;
      uniform float t;
      void main(){
        v=uv;vec3 q=position;
        q.z+=.089*sin(q.x*7.+q.y*1.6+3.*t);
        gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
      }`,
    fragmentShader:`
      varying vec2 v;
      uniform float t;
      uniform vec3 tone;
      float noise(vec2 q){
        vec2 u=floor(q),f=fract(q);
        f=f*f*(3.-2.*f);
        vec4 r=fract(sin(dot(u,vec2(31.27,82.97))+vec4(0.,31.27,82.97,114.24))*17539.2);
        return mix(mix(r.x,r.y,f.x),mix(r.z,r.w,f.x),f.y);
      }
      void main(){
        float u=v.x+.012*sin(19.*v.y+2.*t);
        float t0=v.y-t*.71;
        float a=noise(vec2(u*21.,t0*4.));
        float b=noise(vec2(u*64.,t0*9.));
        float strand=.7*a+.3*b;
        float froth=smoothstep(.66,.93,strand)+smoothstep(.73,1.,v.y)+.64*(1.-smoothstep(.0,.21,v.y));
        vec3 col=mix(vec3(.073,.54,.74),vec3(.67,.96,1.),strand);
        col=mix(col,vec3(1.),clamp(froth+.27*smoothstep(.55,.94,b),0.,1.));
        gl_FragColor=vec4(col*tone,1.);
        #include <colorspace_fragment>
      }`});
  ctx.palettes.push(p=>mat.uniforms.tone.value.set(p.tint));
  for(const g of slices){const m=new T.Mesh(g,mat);m.name='云瀑 · 叠水';ctx.root.add(m);}
  const positions=[],seedData=[];
  for(let i=0;i<236;i++){
    const x=-32.87+rand()*13.6,z=-48.2+rand()*2.8;
    positions.push(x,waterLevel+.08,z);
    seedData.push(rand(),.76+rand()*1.6,rand()*TAU);
  }
  const particles=new T.BufferGeometry();particles.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  particles.setAttribute('phase',new T.Float32BufferAttribute(seedData,3));
  const spray=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:mat.uniforms,
    vertexShader:`
      attribute vec3 phase;
      uniform float t;
      varying float opacity;
      void main(){
        float life=fract(t*.5+phase.x);
        vec3 world=position+vec3(cos(phase.z)*life,life*phase.y*1.9,sin(phase.z)*life+2.*life);
        vec4 mv=viewMatrix*vec4(world,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp((520.+790.*life)*phase.y/-mv.z,2.,230.);
        opacity=(1.-life)*.55;
      }`,
    fragmentShader:`
      varying float opacity;
      uniform vec3 tone;
      void main(){
        float r=length(gl_PointCoord-.5);
        gl_FragColor=vec4(tone,opacity*(1.-smoothstep(.0,.5,r)));
        #include <colorspace_fragment>
      }`});
  const mist=new T.Points(particles,spray);
  mist.name='飞沫';ctx.root.add(mist);
}
export function river(ctx) {
  scenery(ctx,channel);
  // Rail posts are permanent, independent of the visual beam subdivision.
  for(const b of bridges)for(let i=0;i<36;i++)if(i%3===0||i===35){
    const u=-1+(i+.5)*2/36;
    for(const side of [-1,1])ctx.solid(b.x+b.half*u,b.z+side*1.74,.13,1.11,'rail',.32+1.23*(1-u*u));
  }
  scenery(ctx,crossings);plunge(ctx);
}

