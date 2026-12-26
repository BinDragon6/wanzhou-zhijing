import * as THREE from 'three';

// Each architectural detail is a convex solid. Retain the faces after baking
// the intact castle so a stroke can split stone, doors, trim and roofs alike.
export function createCastle(scene) {
  const root = new THREE.Group();
  root.name = '白石城堡';
  root.position.z = -10;
  root.rotation.y = .15;
  scene.add(root);
  const TAU = Math.PI * 2, {sin, cos, min, max, abs} = Math;
  const ca=cos(root.rotation.y), sa=sin(root.rotation.y);
  const worldX = p => ca*p[0]+sa*p[2];
  let seed = 7377;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const pick = a => a[Math.floor(rand() * a.length)];
  const stone = ['#e9d5b5','#f1e4cb','#eadfc9','#e1d1b7','#f4e8d2','#eee2cf'];
  const trim = '#fff1d7', shade = '#b1a28e', gold = '#f4b545', shine = '#ffdd7a';
  const roof = ['#3271a3','#396793','#305883','#447eb2','#335f98','#4a80b1'];
  const colorCache = new Map();
  const sectionList = [], flags = [];
  let part;
  function section(name) {
    part = {name, solids:[]};
    sectionList.push(part);
  }
  function solid(faces, col) {
    if (!colorCache.has(col)) colorCache.set(col, new THREE.Color(col).toArray());
    let lo = Infinity, hi = -Infinity, left = Infinity, right = -Infinity;
    for (const face of faces) for (const p of face) {
      lo = min(lo, p[1]); hi = max(hi, p[1]);
      left = min(left, worldX(p)); right = max(right, worldX(p));
    }
    part.solids.push({faces, col:colorCache.get(col), lo, hi, left, right});
  }
  function connect(back, front, col) {
    const f = [back.slice().reverse(), front];
    for (let i = 0; i < back.length; i++) {
      const j = (i+1) % back.length;
      f.push([back[i], back[j], front[j], front[i]]);
    }
    solid(f,col);
  }
  // World Y is up. A positive heading turns the local facade toward +X.
  function point(x,y,z, a, dx,dy,dz) {
    return [x + dx*cos(a) + dz*sin(a), y+dy, z + dz*cos(a) - dx*sin(a)];
  }
  const rect = [[-1,-1],[-1,1],[1,1],[1,-1]];
  function box(x,y,z,w,h,d,col,a=0,top=1) {
    const ring = (dy,s) => rect.map(([i,j])=>point(x,y,z,a,i*w*.5*s,dy,j*d*.5*s));
    connect(ring(-h/2,1),ring(h/2,top),col);
  }
  function taper(x,y,z,r,b,h,n,col,phase = -Math.PI/n) {
    const ring = (r,y) => Array.from({length:n},(_,i)=> {
      const a=phase + TAU*i/n;
      return [x+r*sin(a), y, z+r*cos(a)];
    });
    connect(ring(r,y), ring(b,y+h), col);
  }
  function slab(x,y,z,poly,d,col,a=0) {
    const face=dz=>poly.map(([u,v])=>point(x,y,z,a,u,v,dz));
    connect(face(-d/2),face(d/2),col);
  }
  function disk(x,y,z,r,d,n,col,a=0) {
    slab(x,y,z,Array.from({length:n},(_,i)=>[r*cos(i*TAU/n),r*sin(i*TAU/n)]),d,col,a);
  }
  function star(x,y,z,r,col,a=0) {
    for (let i=0;i<8;i++) {
      const ang=i*TAU/8, l= i%2 ? r*.64:r;
      slab(x,y,z,[[0,0],[cos(ang-.56)*r*.31,sin(ang-.56)*r*.31],[cos(ang)*l,sin(ang)*l],
        [cos(ang+.56)*r*.31,sin(ang+.56)*r*.31]],.014,col,a);
    }
  }
  function arch(x,y,z,w,h,d,col,a=0) {
    const r=w/2, p=[[-r,0],[r,0]];
    for (let i=0;i<=8;i++) p.push([r*cos(i*Math.PI/8), h-r+r*sin(i*Math.PI/8)]);
    slab(x,y,z,p,d,col,a);
  }
  function windowAt(x,y,z,w,h,a=0) {
    const at=(dy,dz)=>point(x,y,z,a,0,dy,dz);
    arch(...at(-.025,0),w+.108,h+.103,.084,shade,a);
    arch(...at(-.013,.025),w+.072,h+.072,.076,trim,a);
    arch(...at(0,.05),w,h,.055,'#293c55',a);
    arch(...at(.05,.07),w*.69,h-.09,.031,'#5683a0',a);
    box(...at(.44*h,.09),.022,h*.86,.022,'#e9cf91',a);
    box(...at(.61*h,.095),w,.025,.022,'#e9cf91',a);
    box(...at(-.026,.055),w+.15,.066,.16,trim,a);
  }
  function hanging(x,y,z,w,h,a=0) {
    const at=(dy,dz)=>point(x,y,z,a,0,dy,dz);
    const pent=(w,h)=>[[-w/2,-h*.8],[0,-h],[w/2,-h*.8],[w/2,0],[-w/2,0]];
    slab(...at(0,0),pent(w,h),.034,gold,a);
    slab(...at(-.024,.019),pent(w-.04,h-.066),.022,'#b93730',a);
    slab(...at(-.055,.035),pent(w*.83,h-.12),.012,'#da4730',a);
    box(...at(0,.025),w+.137,.05,.055,gold,a);
    star(...at(-h*.45,.051),w*.407,shine,a);
    disk(...at(-h*.45,.063),w*.076,.018,8,trim,a);
  }
  function flag(x,y,z,size) {
    taper(x,y,z,.022,.015,.82*size,8,'#755137');
    taper(x,y+.803*size,z,.058,.016,.122,6,shine);
    const grid = new THREE.PlaneGeometry(size*1.11,size*.4,12,3);
    const m = new THREE.MeshLambertMaterial({side:THREE.DoubleSide,vertexColors:true});
    const attr = grid.attributes.position;
    const v = [];
    for(let i=0;i<attr.count;i++) {
      v.push(...new THREE.Color(i%13 < 1 ? '#ffbd45' : (Math.floor(i/13)%3 === 0 ? '#f77d39':'#eb3f23')).toArray());
    }
    grid.setAttribute('color',new THREE.Float32BufferAttribute(v,3));
    const obj = new THREE.Mesh(grid,m);
    obj.position.set(x,y+.599*size,z);
    obj.frustumCulled = false;
    flags.push({obj, size, attr, section:part, origin:obj.position.clone(), phase:rand()*TAU});
    root.add(obj);
  }
  function wave(t) {
    for (const {attr,size,phase} of flags) {
      for(let i=0;i<attr.count;i++){
        const u=i%13/12, v=Math.floor(i/13)/3, a=9*u-5*t+phase;
        attr.setXYZ(i, size*(1.05*u-.24*Math.pow(u,7)*(1-abs(v*2-1))),
          size*((.5-v)*(.41-.09*u)+.071*u*sin(a*.88)-.113*u),
          size*(.13*sin(a)*u+.035*sin(1.7*a)*u));
      }
      // Plane normals stay fixed to keep the tiny flags brightly lit.
      attr.needsUpdate=true;
    }
  }
  function masonry(x,z,w,y0,y1,amount=15) {
    for(let i=0;i<amount;i++) {
      const u=(rand()-.5)*(w-.33), v=y0+Math.floor(rand()*(y1-y0)/.162)*.162;
      box(x+u,v+.077,z,.135+rand()*.19,.132,.021,pick(stone));
    }
  }
  function battlement(x,y,z,w,d,n) {
    box(x,y-.082,z,w+.1,.105,d+.1,shade);
    box(x,y-.018,z,w+.19,.092,d+.19,trim);
    box(x,y+.069,z,w+.154,.101,d+.154,pick(stone));
    for(let i=0;i<n;i++) {
      const px=x+(i/(n-1)-.5)*(w-.138);
      for(const pz of [z+d/2-.052,z-d/2+.052]) {
        box(px,y+.224,pz,w/n*.634,.265,.239,pick(stone));
        box(px,y+.36,pz,w/n*.66,.05,.26,trim);
      }
    }
    for (let i=1;i<Math.round(d/.47);i++)
      for(const s of [-1,1]) box(x+s*(w*.5-.024),y+.22,z+d*(i/Math.round(d/.47)-.5),.217,.25,.26,pick(stone));
  }
  function roofCone(x,y,z,r,h) {
    section('青瓦尖顶');
    taper(x,y-.095,z,r*.862,r,.098,12,'#493f4a');
    taper(x,y,z,r,r*.994,.048,12,gold);
    const seg=7;
    const radius=u=>r*(.024+.976*Math.pow(1-u,1.31));
    for (let j=0;j<seg;j++) {
      const b=radius(j/seg), t=radius((j+1)/seg), yy=y+.042+j*h/seg;
      taper(x,yy,z,b,b*.991,.038,12,'#213b5a');
      taper(x,yy+.037,z,b*.995,max(.016,t-r*.031),h/seg-.016,12,roof[[2,0,1,5,0,3,4][j]]);
    }
    taper(x,y+h+.011,z,.07,.097,.08,8,gold);
    taper(x,y+h+.09,z,.095,.024,.161,8,shine);
  }
  function tower(x,z,r,high,spire) {
    section('圆形塔楼');
    const n=12, ring=(y,b,t,h,c)=>taper(x,y,z,b*r,t*r,h,n,c);
    ring(-.08,1.19,1.16,.325,shade);
    ring(.245,1.18,1.049,.19,pick(stone));
    ring(.413,1.09,1.09,.092,trim);
    ring(.5,1.037,.981,high-.625,'#e4d7c3');
    const levels=Math.round((high-.57)/.201);
    const step=(high-.57)/levels;
    for (let row=0;row<levels;row++) {
      const u=row/levels, rad=r*(1.045-.056*u), h=.501+row*step, off=row%2 ? 1:0;
      ring(h,rad/r,(rad-.0017)/r,step-.009,pick(stone));
      for (let j=-2;j<=2;j++) {
        const a=j*TAU/n, v=rand()-.5;
        if (rand()>.54) continue;
        box(...point(x,h,z,a,(off-.5)*r*.103+v*.09,step*.5,rad*cos(Math.PI/n)),
            r*(.21+rand()*.146),step*.904,.017,pick(stone),a);
      }
    }
    ring(high*.45,1.046,1.055,.081,shade);
    ring(high*.45+.075,1.066,1.057,.078,trim);
    for (let i=-2;i<=2;i++) {
      const a=i*TAU/6;
      if(abs(a)>2.06) continue;
      windowAt(...point(x,high-.991,z,a,0,0,r*.96),r*.31,.548,a);
    }
    for(let i=-1;i<=1;i++) {
      const a=(i*2+1)*TAU/n;
      windowAt(...point(x,high*.45-.734,z,a,0,0,r*.987),r*.166,.416,a);
    }
    ring(high-.314,.988,1.126,.212,shade);
    ring(high-.217,1.07,1.203,.165,pick(stone));
    ring(high-.075,1.202,1.205,.09,trim);
    for(let j=0;j<n;j++) {
      const a=j*TAU/n;
      box(...point(x,high-.233,z,a,0,0,1.04*r),r*.182,.229,.108,trim,a,.82);
    }
    if(spire>0) {
      ring(high+.015,1.1,1.1,.151,'#665445');
      roofCone(x,high+.123,z,r*1.437,spire);
    } else {
      ring(high+.012,1.122,1.122,.114,pick(stone));
      for (let j=0;j<n;j++) {
        const a=j*TAU/n;
        box(...point(x,high+.234,z,a,0,0,r*.986),r*.342,.252,.231,pick(stone),a);
        box(...point(x,high+.369,z,a,0,0,r*.986),r*.367,.051,.251,trim,a);
      }
      hanging(x,high-.212,z+r*1.178,.394,.908);
    }
  }
  // A double curtain wall and the three receding roof lines give the keep depth.
  for (const s of [-1,1]) {
    section('城墙');
    box(s*2.877,1.03,-.24,.59,2.13,3.85,'#e4d3b9');
    box(s*1.988,1.015,1.614,1.897,2.11,.817,'#e3d2b7');
    box(s*2,.245,1.62,1.951,.51,.968,shade);
    box(s*2,.527,1.625,1.935,.119,1.017,trim);
    masonry(s*2,2.023,1.79,.635,1.897,19);
    battlement(s*2,2.041,1.614,1.89,.817,5);
    windowAt(s*1.77,1.087,2.03,.154,.464);
    for(let j=0;j<3;j++)
      box(s*(1.5+j*.348),1.892,2.044,.098,.23,.143,shade);
    section('带檐侧殿');
    box(s*1.993,1.711,-.127,1.413,3.455,2.084,'#e9dcc7');
    box(s*1.993,3.454,-.123,1.501,.174,2.21,trim);
    for (let i=0;i<4;i++) box(s*1.984,3.623+i*.166,-.129,1.69-i*.302,.189,2.491-i*.4,roof[i],0,.788);
    windowAt(s*1.949,2.61,.935,.218,.553);
  }
  tower(-2.73,-1.317,.76,4.487,1.861);
  flag(-2.73,6.558,-1.317,.803);
  tower(2.73,-1.317,.76,4.216,1.875);
  flag(2.73,6.3,-1.317,.734);
  section('主楼');
  box(0,2.48,-.329,3.222,5.036,2.776,'#e9dfce');
  masonry(0,1.068,3.12,2.691,4.786,44);
  box(0,3.204,-.325,3.315,.132,2.891,shade);
  box(0,3.28,-.325,3.437,.084,2.956,trim);
  for(const s of [-1,1]) {
    box(1.514*s,3.848,1.034,.242,2.141,.27,'#e7d4b4');
    box(1.514*s,4.704,1.052,.312,.132,.316,trim);
    windowAt(.884*s,3.615,1.069,.328,.835);
    windowAt(.884*s,2.48,1.069,.217,.458);
  }
  hanging(0,4.873,1.174,.856,1.484);
  for(let i=-4;i<=4;i++) box(i*.356,4.784,1.109,.14,.243,.182,shade);
  battlement(0,4.965,-.325,3.296,2.836,8);
  section('王冠阁');
  box(0,5.417,-.615,1.693,1.019,1.593,'#eadcc1');
  for(const x of [-.472,0,.472]) windowAt(x,5.305,.19,.209,.422);
  box(0,5.871,-.615,1.887,.145,1.804,trim);
  box(0,5.968,-.615,2.002,.083,1.951,gold);
  for(let j=0;j<5;j++) {
    const b=2.071-.339*j;
    box(0,6.081+.176*j,-.615,b,.202,b*.964,roof[j],0,(b-.407)/b);
  }
  box(0,6.929,-.615,.353,.088,.353,gold);
  flag(0,6.925,-.615,.99);
  tower(-2.86,1.588,.785,2.942,0);
  tower(2.86,1.588,.785,2.942,0);
  section('拱门');
  box(0,1.325,1.735,2.432,2.735,1.292,'#ddccb4');
  masonry(0,2.386,2.413,.334,2.453,29);
  battlement(0,2.602,1.744,2.442,1.322,6);
  for (const s of [-1,1]) {
    box(s*1.102,1.287,2.406,.217,2.586,.235,pick(stone));
    box(s*1.102,.28,2.449,.314,.563,.296,shade);
    box(s*1.102,.594,2.459,.334,.102,.324,trim);
    box(s*1.102,2.429,2.406,.328,.135,.31,trim);
  }
  arch(0,.111,2.411,1.729,2.032,.165,shade);
  arch(0,.13,2.46,1.403,1.871,.183,'#463b39');
  arch(0,.137,2.511,1.237,1.774,.15,'#76462f');
  const gateR=.607;
  for (let i=-5;i<=5;i++) {
    const x=i*.111, h=1.036+Math.sqrt(max(.0,gateR*gateR-x*x));
    box(x,.175+h*.5,2.589,.104,h,.029,pick(['#79462d','#925b39','#905539','#80482e']));
  }
  for (const s of [-1,1]) {
    for (let i=0;i<6;i++) box(s*.783,.225+i*.203,2.546,.191,.19,.239,pick(stone));
    for (const y of [.453,1.129]) {
      box(s*.344,y,2.621,.515,.06,.045,'#454147');
      for(const x of [.122,.48]) disk(x*s,y,2.654,.017,.02,6,gold);
    }
    disk(s*.117,.838,2.625,.058,.044,8,gold);
  }
  for (let i=0;i<13;i++) {
    const a=(i+.019)*Math.PI/13, b=(i+.981)*Math.PI/13, r=i===6?.965:.893;
    const v=(a,r)=>[r*cos(a),r*sin(a)];
    slab(0,1.334,2.548,[v(a,.679),v(a,r),v(b,r),v(b,.679)],.226,i===6?shine:pick(stone));
  }
  disk(0,2.407,2.493,.151,.089,12,gold);
  disk(0,2.407,2.551,.119,.077,12,'#2c5882');
  star(0,2.407,2.598,.104,shine);
  for(let i=0;i<3;i++) box(0,.034+.066*i,2.763-.106*i,1.954-.108*i,.071,.434,pick(stone));

  const facade = new THREE.MeshLambertMaterial({vertexColors:true});
  const newBatch = () => ({positions:[], colors:[]});
  function polygon(batch, face, color) {
    const a=face[0], p=batch.positions, c=batch.colors;
    for(let i=2;i<face.length;i++) {
      const b=face[i-1], q=face[i];
      p.push(a[0],a[1],a[2], b[0],b[1],b[2], q[0],q[1],q[2]);
      c.push(color[0],color[1],color[2],color[0],color[1],color[2],color[0],color[1],color[2]);
    }
  }
  function bake(batch,mat=facade) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(batch.positions,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(batch.colors,3));
    if(mat===facade) g.computeVertexNormals();
    const m = new THREE.Mesh(g,mat);
    m.castShadow=m.receiveShadow=mat===facade;
    root.add(m);
    return m;
  }
  function intactMesh() {
    const batch = newBatch();
    for(const s of sectionList)
      for(const b of s.solids) for(const f of b.faces) polygon(batch,f,b.col);
    return bake(batch);
  }
  const whole = intactMesh();
  wave(0);
  const pieces=[], debris=[], dust=[];
  const white = [1,1,1];
  const cutStone = new THREE.Color('#c59463').toArray();
  const lightMat = new THREE.ShaderMaterial({
    transparent:true,
    uniforms:{cutY:{value:0},slope:{value:0},strength:{value:1}},
    vertexShader:`
      uniform float cutY,slope;
      varying float h;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        h=p.y-cutY-p.x*slope;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      uniform float strength;
      varying float h;
      void main(){
        float d=abs(h);
        float core=1.-smoothstep(.014,.046,d);
        float glow=pow(clamp(1.-d/.165,0.,1.),2.);
        vec3 color=mix(vec3(1.,.32,.01),vec3(1.,.98,.66),core);
        gl_FragColor=vec4(color,strength*max(core,glow*.72));
        #include <colorspace_fragment>
      }`,
    side:THREE.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetUnits:-3,polygonOffsetFactor:-2
  });
  let elapsed = -1, base=null, glow=null, rake=0, direction=1;
  function slice(s,y,m,bot,top,light) {
    const high=y+max(m*s.left,m*s.right), low=y+min(m*s.left,m*s.right);
    if (s.hi<=low || s.lo>=high) {
      const batch=s.hi<=low?bot:top;
      for(const f of s.faces) polygon(batch,f,s.col);
      return;
    }
    const points=[];
    for (const face of s.faces) {
      let a=face[face.length-1], da=a[1]-y-m*worldX(a);
      const below=[], above=[];
      for(const b of face) {
        const db=b[1]-y-m*worldX(b);
        if ((da>0)!==(db>0)) {
          const r=da/(da-db);
          const p=[a[0]+r*(b[0]-a[0]),a[1]+r*(b[1]-a[1]),a[2]+r*(b[2]-a[2])];
          above.push(p); below.push(p);
          if(!points.some(q=>abs(q[0]-p[0])+abs(q[2]-p[2])<1e-5)) points.push(p);
        }
        (db>0?above:below).push(b);
        a=b; da=db;
      }
      polygon(bot,below,s.col);
      polygon(top,above,s.col);
    }
    if(points.length<3) return;
    const cx=points.reduce((sum,p)=>sum+p[0],0)/points.length;
    const cz=points.reduce((sum,p)=>sum+p[2],0)/points.length;
    points.sort((a,b)=>Math.atan2(a[0]-cx,a[2]-cz)-Math.atan2(b[0]-cx,b[2]-cz));
    polygon(bot,points,cutStone);
    polygon(light,points,white);
    for(let i=0;i<points.length;i++) {
      const a=points[i], b=points[(i+1)%points.length];
      const off=(p,d)=>[p[0],p[1]+d,p[2]];
      polygon(light,[off(a,-.165),off(b,-.165),off(b,.165),off(a,.165)],white);
    }
    polygon(top,points.reverse(),cutStone);
  }
  const debrisMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshLambertMaterial(),110);
  debrisMesh.frustumCulled=false;
  debrisMesh.castShadow=true;
  debrisMesh.visible=false;
  root.add(debrisMesh);
  const dummy=new THREE.Object3D();
  const dustMat=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{scale:{value:810}},
    vertexShader:`
      attribute float size, opacity;
      uniform float scale;
      varying float a;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=scale*size/max(-p.z,.1);
        a=opacity;
      }`,
    fragmentShader:`
      varying float a;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float s=max(1.-dot(p,p)*4.,0.);
        gl_FragColor=vec4(vec3(.92,.786,.612),s*s*a);
        #include <colorspace_fragment>
      }`
  });
  const powderGeo=new THREE.BufferGeometry();
  const count=62;
  for (const [attr,n] of [['position',3],['size',1],['opacity',1]])
    powderGeo.setAttribute(attr,new THREE.BufferAttribute(new Float32Array(n*count),n));
  const powder=new THREE.Points(powderGeo,dustMat);
  powder.onBeforeRender=renderer=>{dustMat.uniforms.scale.value=renderer.domElement.height;};
  powder.frustumCulled=false;
  powder.visible=false;
  root.add(powder);
  function spawnParticles(y,m) {
    debrisMesh.visible=powder.visible=true;
    for(let i=0;i<debrisMesh.count;i++) {
      const x=rand()*7.4-3.7, a=rand()*TAU, v=1.7+rand()*4.8;
      const size=(.045+rand()*.199)*(i%4===0?1.49:1);
      debris.push({x,y:max(.1,y+x*m),z:rand()*2.5+.15, vx:v*cos(a)+.63*direction,vy:rand()*4.6,vz:v*sin(a),
        size, w:.75+rand()*.68, spin:rand()*6, delay:rand()*.14 + (i%3 ? .54:0)});
      debrisMesh.setColorAt(i,new THREE.Color(pick([...stone,...stone,'#8f7961','#6e8294'])));
    }
    debrisMesh.instanceColor.needsUpdate=true;
    for(let i=0;i<count;i++) {
      const x=rand()*8.28-4.14, stage=i%3===0, t=stage?rand()*.189:.787+rand()*.536;
      dust.push({x, y:stage?max(.1,y+x*m):.182, z:2.17+rand()*1.57,
        vx:(rand()-.5)*4.7, vy:rand()*.79+.336, vz:rand()*1.06, t,
        w:rand()*1.1+1,life:.77+rand()*1.211});
    }
  }
  const ease = x => 1-(1-Math.max(0,Math.min(1,x)))**3;
  function cut(y=2.35, slope=0, dir=1) {
    if(elapsed>=0) return false;
    elapsed=0; rake=slope; direction=dir<0?-1:1;
    const lower=newBatch(), line=newBatch();
    for(const section of sectionList) {
      const upper=newBatch();
      for(const s of section.solids) slice(s,y,slope,lower,upper,line);
      if(!upper.positions.length) continue;
      const obj=bake(upper);
      obj.geometry.computeBoundingBox();
      const center=obj.geometry.boundingBox.getCenter(new THREE.Vector3());
      obj.geometry.translate(-center.x,-center.y,-center.z);
      obj.position.copy(center);
      const sign=abs(center.x)<.5?direction:Math.sign(center.x);
      const distance=abs(center.x)>2.56?1.99+rand()*1.87:.992+rand()*1.54;
      const delta = new THREE.Vector3(sign*distance+.38*direction, 0, (.55+rand()*1.91)*(center.z>0?1:-1));
      const angles=new THREE.Euler((rand()-.5)*1.14, (rand()-.5)*1.03, -sign*(.631+rand()*.935));
      const rot=new THREE.Quaternion().setFromEuler(angles);
      const mat=new THREE.Matrix4().makeRotationFromQuaternion(rot).elements;
      const p=obj.geometry.attributes.position.array;
      let floor=0;
      for(let i=0;i<p.length;i+=3) floor=min(floor,mat[1]*p[i]+mat[5]*p[i+1]+mat[9]*p[i+2]);
      const landing = -floor-.062;
      const delay=.474+rand()*.219;
      const duration=Math.sqrt(max(.3,center.y+.35-landing)*2/14.6);
      pieces.push({obj,center,delta,rot,landing,delay,duration,section});
      for(const f of flags) if(f.section===section && f.origin.y>y+slope*(ca*f.origin.x+sa*f.origin.z)) {
        obj.add(f.obj);
        f.obj.position.copy(f.origin).sub(center);
      }
    }
    whole.visible=false;
    base=bake(lower);
    glow=bake(line,lightMat);
    lightMat.uniforms.cutY.value=y;
    lightMat.uniforms.slope.value=slope;
    spawnParticles(y,slope);
    animate(0);
    return true;
  }
  function animate(t) {
    const shift=ease((t-.037)/.584);
    const dx=.61*shift*direction, lift=.187*ease(t/.199)+rake*dx;
    for(const {obj,center,delta,rot,landing,delay,duration} of pieces) {
      const u=max(0,t-delay)/duration, f=min(1,u);
      const b=max(0,u-1), bounce=max(0,1-b*2.9);
      const progress=f*f*(2-f);
      obj.position.copy(center);
      obj.position.x+=dx*ca+delta.x*(f*(1.82-.82*f)+.066*(1-bounce));
      obj.position.z+=dx*sa+delta.z*f;
      obj.position.y=(center.y+lift)*(1-f*f)+landing*f*f+.184*sin(bounce*Math.PI);
      obj.quaternion.identity().slerp(rot,progress+.045*sin(bounce*Math.PI));
    }
    glow.visible=t<1.49;
    lightMat.uniforms.strength.value=1-ease((t-.419)/1.071);
    debrisMesh.visible=t>0;
    for(let i=0;i<debris.length;i++) {
      const p=debris[i], a=max(0,t-p.delay), d=p.size;
      const fall=(p.vy+Math.sqrt(p.vy*p.vy+34*p.y))/17;
      const e=max(0,a-fall), tm=min(a,fall)+min(.62,e)*.327;
      const h=a<fall?p.y+p.vy*a-8.5*a*a : max(0,.37-e*.61)*abs(sin(e*11));
      dummy.position.set(p.x+p.vx*tm,d*.382+h,p.z+p.vz*tm);
      dummy.rotation.set(tm*p.spin,tm*p.spin*2.5,tm*(p.spin-3));
      dummy.scale.set(d*p.w,d*.76,d*.87).multiplyScalar(a<=0?0:1);
      dummy.updateMatrix(); debrisMesh.setMatrixAt(i,dummy.matrix);
    }
    debrisMesh.instanceMatrix.needsUpdate=true;
    powder.visible=t<3.62;
    if(powder.visible) {
      const attrs=powderGeo.attributes;
      for(let i=0;i<dust.length;i++) {
        const p=dust[i], age=max(0,t-p.t), f=min(1,age/p.life);
        attrs.position.setXYZ(i,p.x+p.vx*age,p.y+p.vy*age,p.z+p.vz*age);
        attrs.opacity.setX(i,.61*sin(Math.PI*Math.sqrt(f))*(1-f));
        attrs.size.setX(i,.406+p.w*1.86*f);
      }
      for(const a of Object.values(attrs)) a.needsUpdate=true;
    }
  }
  function reset() {
    if(elapsed<0) return;
    for(const f of flags) {
      root.add(f.obj);
      f.obj.position.copy(f.origin);
    }
    for(const obj of [base,glow,...pieces.map(p=>p.obj)]) {
      root.remove(obj); obj.geometry.dispose();
    }
    debrisMesh.visible=powder.visible=false;
    base=glow=null;
    pieces.length=debris.length=dust.length=0;
    whole.visible=true;
    elapsed=-1;
  }
  function update(t,dt) {
    wave(t);
    if(elapsed>=0 && elapsed<3.7) {
      elapsed+=dt;
      animate(elapsed);
    }
  }
  return {update,cut,reset,root,whole};
}

