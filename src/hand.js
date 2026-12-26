import * as THREE from 'three';

// The dorsal glove, gauntlet and five bending fingers are drawn in a separate
// orthographic pass. All geometry is in palm-local coordinates, Y toward the fingers.
const V = THREE.Vector3;
const TAU = Math.PI * 2;
const clamp = THREE.MathUtils.clamp;
const lerp = THREE.MathUtils.lerp;
const metal = (hex) => [hex, 1, 0];
const gold = metal(0xf7bd60), brass = metal(0xbc7532), glint = metal(0xffdb88);
const trim = metal(0x775133), steel = metal(0x465376);
const glove = [0x363450, .02, 1], upper = [0x464469, .05, 1], fold = [0x201f39, 0, 1];
const cuirass = [0x253258, .25, 1], inlay = [0x2e6881, .21, 1], leather = [0x6b3f38, .05, 1];
const teal = [0x15ddb9, .15, 3], bright = [0x8cfef6, .1, 3], deep = [0x047989, .16, 3];
const fabric = [0xeed7ad, 0, 2];
const colorCache = new Map();

function handMaterial() {
  // Procedural brushed metal, glove grain and woven linen share one material.
  return new THREE.ShaderMaterial({
    uniforms: { charge: { value: 0 } },
    side: THREE.DoubleSide,
    vertexShader: `
      attribute vec3 tint;
      attribute vec2 finish;
      varying vec3 N, C, P;
      varying vec2 F;
      void main(){
        C = tint; F = finish; P = position;
        N = normalMatrix * normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      uniform float charge;
      varying vec3 N, C, P;
      varying vec2 F;
      float hash(vec2 st) {
        vec3 p3 = fract(vec3(st.xyx)*.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x+p3.y)*p3.z);
      }
      void main(){
        vec3 n = normalize(N);
        if (n.z<0.) n=-n;
        vec3 l = normalize(vec3(-.69,.82,.67));
        float k = max(dot(n,l),0.);
        float rim = pow(max(0., 1.-n.z),2.25);
        float blue = max(0., dot(n, normalize(vec3(1.,.7,-.32))));
        vec3 albedo=C;
        vec2 uv = vec2(P.x+P.z*.22,P.y-P.z*.38);
        float grain = hash(floor(uv*161.));
        float sheen = F.x;
        float jewel = smoothstep(2.7, 2.95, F.y);
        if(F.y>.5 && F.y<2.5){
          albedo *= .952 + .09*grain;
          if (F.y>1.5) {
            vec2 weave = vec2(uv.x + uv.y*.61, uv.x - uv.y*.61)*19.;
            vec2 d = abs(fract(weave*.39)-.5);
            float trellis = smoothstep(.405,.47,max(d.x,d.y));
            albedo *= (1.-.17*trellis) * (.96+.036*cos(uv.x*186.)*sin(uv.y*174.));
          }
        }
        vec3 sky = vec3(.37,.4,.59) + n.y*vec3(.08,.1,.13);
        vec3 col = albedo*(sky + k*vec3(1.26,1.06,.87));
        float h = max(0.,dot(n,normalize(l+vec3(0.,0.,1.))));
        float spec = pow(h,19.)*.041 + pow(h,49.)*.035;
        col += vec3(1.,.85,.75)*spec;
        col += blue*blue*vec3(.085,.145,.205) + rim*vec3(.053,.063,.114);
        if (sheen>.01) {
          vec3 r = reflect(vec3(0.,0.,-1.),n);
          float horizon = smoothstep(-.25,.02,r.y);
          float band = pow(max(0.,1.-abs(r.y-.27-r.x*.28)),14.);
          float sun = pow(h,62.);
          vec3 alloy = albedo*(vec3(.33,.31,.39) + horizon*vec3(.7,.77,1.)
            + k*.69 + band*.35) + (sun*.8+band*.26)*vec3(1.,.83,.5);
          alloy += (blue*blue*.26+rim*.52)*vec3(1.,.87,.64);
          col = mix(col,alloy,sheen);
        }
        col += (rim*.25 + max(0., n.y)*.09)*charge*vec3(.35,.93,1.);
        col += jewel*(albedo*(.64+charge*1.6)+vec3(.016,.09,.14)*charge);
        gl_FragColor = vec4(col,1.);
        #include <colorspace_fragment>
      }`
  });
}

// A batch is one indexed, smoothly shaded draw call. Detached facets use their
// own vertices so the highlights on the cut stones and bezels stay crisp.
class Batch {
  constructor(lite) {
    this.lite=lite;
    this.pos=[]; this.tint=[]; this.finish=[]; this.index=[];
  }
  vertex(x,y,z,style,ao=1) {
    const [hex,m,f]=style;
    let c=colorCache.get(hex);
    if(!c) { c=new THREE.Color(hex); colorCache.set(hex,c); }
    this.tint.push(c.r*ao,c.g*ao,c.b*ao);
    this.finish.push(m,f);
    this.pos.push(x,y,z);
    return this.pos.length/3-1;
  }
  bridge(a,b,n) {
    for(let i=0;i<n;i++) {
      const j=(i+1)%n;
      this.index.push(a+i,a+j,b+i,b+i,a+j,b+j);
    }
  }
  // Each row specifies longitudinal station, width/depth radii, then optional
  // tint, offset, occlusion and a shape callback for fabric folds and embossing.
  loft(rows,style,n=40,warp=null) {
    if(this.lite)n=Math.max(8,Math.round(n*.45));
    let prev;
    for(const [y,w,d,s=style,x=0,z=0,ao=1] of rows) {
      const start=this.pos.length/3;
      for(let j=0;j<n;j++) {
        const a=TAU*j/n, dx=Math.sin(a), dz=Math.cos(a);
        const xyz=warp ? warp(a,y,w,d,x,z) : [x+w*dx,y,z+d*dz];
        this.vertex(...xyz,s,ao);
      }
      if(prev!==undefined) this.bridge(prev,start,n);
      prev=start;
    }
  }
  path(points,r,style,sides=6,steps=0) {
    const path = new THREE.CatmullRomCurve3(points.map(a=>new V(...a)));
    const segments=steps||Math.max(8,points.length*3);
    const curve=new THREE.TubeGeometry(path,this.lite?Math.max(4,Math.round(segments*.52)):segments,r,this.lite?4:sides,false);
    const start=this.pos.length/3;
    const p=curve.getAttribute('position');
    for(let i=0;i<p.count;i++) this.vertex(p.getX(i),p.getY(i),p.getZ(i),style);
    for(const i of curve.index.array) this.index.push(start+i);
    curve.dispose();
  }
  facet(points,style) {
    const start=this.pos.length/3;
    for(const p of points) this.vertex(...p,style);
    for(let j=1;j<points.length-1;j++) this.index.push(start,start+j,start+j+1);
  }
  jewel(x,y,z,w,h,pattern=[deep,teal,bright,teal],rise=.1,shape=null) {
    const outline=shape||(this.lite?diamond:null)||[[0,1],[.84,.29],[.86,-.31],[0,-1],[-.86,-.31],[-.84,.29]];
    const make=(k,depth)=>outline.map(([dx,dy])=>[x+dx*w*k,y+dy*h*k,z+depth]);
    const a=make(1,0),b=make(.64,rise*.8);
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length;
      this.facet([a[i],a[j],b[j],b[i]],pattern[i%pattern.length]);
    }
    this.facet(b,pattern[1]||pattern[0]);
  }
  line2(points,r,style,zFn) {
    this.path(points.map(([x,y])=>[x,y,zFn(x,y)]),r,style);
  }
  mesh(material,dynamic=false) {
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.pos,3));
    g.setAttribute('tint',new THREE.Float32BufferAttribute(this.tint,3));
    g.setAttribute('finish',new THREE.Float32BufferAttribute(this.finish,2));
    g.setIndex(this.index);
    g.computeVertexNormals();
    if(dynamic){
      g.attributes.position.setUsage(THREE.DynamicDrawUsage);
      g.attributes.normal.setUsage(THREE.DynamicDrawUsage);
    }
    const mesh=new THREE.Mesh(g,material);
    mesh.frustumCulled=false;
    return mesh;
  }
}

const diamond=[[0,1],[1,0],[0,-1],[-1,0]];
function palmMesh(material,lite) {
  const b=new Batch(lite);
  const rows=[
    [-1.27,.49,.35,fold,.055],[-1.09,.56,.39,glove,.03],[-.91,.566,.375,glove],
    [-.84,.59,.371,glove],[-.79,.58,.357,fold],[-.73,.596,.37,glove],
    [-.68,.618,.372,upper],[-.585,.678,.387,glove,-.026],[-.4,.756,.405,glove,-.047],
    [-.185,.816,.408,glove,-.039],[.075,.835,.377,glove,-.015],[.3,.851,.345,glove],
    [.485,.86,.32,glove],[.618,.846,.284,upper],[.727,.821,.244,glove,-.014],
    [.789,.773,.206,glove,-.036],[.842,.701,.143,glove,-.067],
    [.88,.49,.105,fold,-.103],[.925,.02,.023,fold,-.155]
  ];
  b.loft(rows,glove,48,(a,y,w,d,x,z)=>{
    const sx=Math.sin(a),sz=Math.cos(a);
    const broad=Math.sign(sz)*Math.pow(Math.abs(sz),.70);
    const spread=Math.max(0,y-.31);
    const ripple=Math.sin((x+w*sx)*15.54)**2*Math.min(1,spread*3.2);
    return [x+w*sx,y-spread*.27*sx*sx-spread*sx*.086+.043*ripple,z+d*broad-.06*sx*sx+.022*ripple];
  });
  // Dorsal welt follows the curve of the leather; it frames the star setting.
  const back=(x,y)=>.395-y*.072-.32*x*x-.085*y*y;
  for(const sign of [-1,1]){
    const mirror=arr=>arr.map(([x,y])=>[x*sign,y]);
    b.line2(mirror([[.45,-.69],[.61,-.38],[.72,.05],[.74,.32],[.686,.52]]),.018,trim,back);
    b.line2(mirror([[.46,-.64],[.53,-.22],[.64,.1],[.726,.278]]),.009,gold,back);
    b.line2(mirror([[.082,-.716],[.18,-.495],[.41,-.243],[.627,.22],[.665,.42]]),.017,brass,back);
    b.line2(mirror([[.035,-.57],[.2,-.36],[.405,-.101],[.559,.292],[.526,.472]]),.01,glint,back);
    b.line2(mirror([[.061,.284],[.263,.436],[.448,.504],[.643,.499]]),.015,gold,back);
    b.line2(mirror([[.078,.26],[.323,.307],[.53,.462]]),.011,brass,back);
    b.line2(mirror([[.152,.109],[.366,.258],[.467,.245],[.482,.188],[.384,.163]]),.014,glint,back);
    b.line2(mirror([[.239,-.135],[.35,-.08],[.445,.052]]),.013,gold,back);
    for(const [x,y] of [[.585,.32],[.42,-.246],[.305,.202]]) {
      b.jewel(sign*x,y,back(x,y)+.008,.043,.061,[brass,glint,gold,brass],.023,diamond);
    }
  }
  const star=[[0,1],[.2,.39],[.638,.576],[.51,.211],[1,0],[.5,-.16],
    [.609,-.48],[.247,-.403],[0,-1],[-.247,-.403],[-.609,-.48],[-.5,-.16],
    [-1,0],[-.51,.211],[-.638,.576],[-.2,.39]];
  b.jewel(0,.002,.38,.459,.565,[glint,gold,brass,gold],.064,star);
  b.jewel(0,.002,.431,.312,.386,[brass,cuirass,steel,cuirass],.053);
  b.jewel(0,.005,.464,.222,.316,[glint,gold,brass,glint],.058);
  b.jewel(0,.006,.507,.166,.257,[teal,deep,deep,teal,bright,teal],.087);
  b.facet([[-.099,.055,.579],[-.055,.164,.563],[-.014,.107,.586],[-.078,.016,.586]],bright);
  return b.mesh(material);
}

function sleeveMesh(material,lite) {
  const b=new Batch(lite);
  const folds=[
    [-10,1.52,1.42],[-6.3,1.31,1.25],[-5.1,1.22,1.11],[-4.1,1.135,1.052],
    [-3.64,1.148,1.039],[-3.418,1.083,1.011],[-3.34,1.053,.997],
    [-3.28,1.125,1.044],[-3.1,1.11,1.04],[-2.81,1.072,.993],[-2.615,.988,.92],
    [-2.565,.96,.928],[-2.481,1.014,.962],[-2.352,1.019,.963],[-2.202,.98,.88],
    [-2.123,.89,.81],[-2.079,.94,.863],[-2.033,.938,.854],[-1.993,.902,.788],
    [-1.944,.815,.706],[-1.821,.742,.683],[-1.68,.652,.633]
  ];
  b.loft(folds.map(([y,w,d])=>[y,w,d,fabric,0,0,y> -2.1?.57:y===-2.565?.72:.97]),fabric,54,
    (a,y,w,d)=>{
      const amplitude=clamp((-y-1.99)*3.4,0,1);
      const flute=(.038*Math.cos(a*9+y*1.27)+.025*Math.cos(a*5-y*.41))*amplitude;
      return [(w+flute)*Math.sin(a),y+amplitude*(.085*Math.sin(a*3+y*1.4)+.08*Math.cos(a)),(d+flute)*Math.cos(a)];
    });
  // The flared gauntlet has a shadowed inset, bright rolled edges and a
  // chased central panel. Profile radii are matched to the wrist and sleeve.
  b.loft([
    [-2.028,.825,.755,fold],[-1.999,.966,.836,brass],[-1.952,.987,.855,gold],
    [-1.901,.985,.865,glint],[-1.862,.969,.841,brass],[-1.853,.925,.819,trim],
    [-1.814,.911,.795,cuirass],[-1.72,.888,.772,cuirass],[-1.683,.891,.775,gold],
    [-1.663,.887,.771,gold],[-1.645,.87,.756,cuirass],[-1.256,.798,.678,cuirass],
    [-.89,.732,.594,cuirass],[-.622,.677,.537,cuirass],[-.603,.679,.543,brass],
    [-.574,.677,.541,gold],[-.553,.656,.524,cuirass],[-.375,.642,.516,cuirass],
    [-.347,.669,.537,brass],[-.314,.681,.545,gold],[-.281,.683,.551,glint],
    [-.24,.648,.522,brass],[-.221,.59,.475,fold],[-.206,.565,.458,fold],
    [-.163,.555,.45,leather],[-.108,.552,.437,leather],[-.08,.588,.464,gold],
    [-.052,.593,.462,glint],[-.023,.569,.448,brass],[.056,.532,.425,fold],
    [.132,.45,.356,fold]
  ],cuirass,48);
  const surf=(a,y,off=0)=>[(.562-.191*y+off)*Math.sin(a),y,(.414-.21*y+off)*Math.cos(a)];
  function ribbon(points,r,s,o=.016){
    b.path(points.map(([a,y])=>surf(a,y,o)),r,s);
  }
  for(const dir of [-1,1]){
    const reflect=points=>points.map(([a,y])=>[a*dir,y]);
    ribbon(reflect([[0,-.32],[.29,-.637],[.575,-.918],[.95,-1.105],[1.46,-1.19],[1.8,-1.15]]),.035,gold,.025);
    ribbon(reflect([[.02,-.402],[.267,-.693],[.541,-.991],[.946,-1.204],[1.502,-1.295]]),.014,brass);
    ribbon(reflect([[.238,-.59],[.403,-.92],[.782,-1.31],[1.117,-1.468],[1.72,-1.506]]),.016,inlay,.026);
    ribbon(reflect([[.071,-1.826],[.396,-1.567],[.828,-1.441],[1.186,-1.461],[1.606,-1.593]]),.022,gold);
    ribbon(reflect([[.107,-1.671],[.281,-1.366],[.461,-1.237],[.569,-1.282],[.491,-1.39],[.401,-1.346]]),.018,gold,.022);
    ribbon(reflect([[.02,-1.771],[.309,-1.454],[.436,-1.194],[.353,-.945],[.152,-.787]]),.012,glint);
    ribbon(reflect([[.17,-.577],[.375,-.641],[.735,-.703],[1.22,-.696],[1.765,-.575]]),.014,gold);
    for(let j=0;j<5;j++){
      const a=(j+.5)*.322;
      ribbon(reflect([[a-.095,-1.796],[a,-1.712],[a+.095,-1.796]]),.012,gold,.025);
    }
  }
  // A raised lozenge on the bracer, seated on the taper by its own transform.
  const m=b.pos.length;
  b.jewel(0,-1.063,.673,.269,.553,[brass,gold,glint,brass],.09,diamond);
  b.jewel(0,-1.063,.725,.194,.398,[trim,cuirass,steel,cuirass],.079,diamond);
  b.jewel(0,-1.063,.774,.093,.24,[teal,deep,teal,bright],.068,diamond);
  for(let i=m;i<b.pos.length;i+=3) b.pos[i+2]-=(b.pos[i+1]+1.063)*.21;
  return b.mesh(material);
}

// Each finger is a continuous swept mesh. Parallel transport keeps its seams
// facing the same way as each joint bends through the plane of the hand.
const anatomy = [
  // MCP origin, phalanx lengths, radius, splay, relaxed bend
  [[-.45,-.47,-.048],[.738,.55,.482],.247, .87,.11],
  [[-.606,.557,-.01],[.812,.613,.555],.206,.205,.045],
  [[-.2,.61,.001],[.928,.669,.578],.217,.047,.018],
  [[.214,.561,-.017],[.839,.655,.524],.203,-.112,.064],
  [[.595,.471,-.05],[.647,.495,.465],.175,-.309,.104],
];
const fingerProfile=[
  [0,.83],[.051,1.048],[.111,1.058],[.158,1.026],[.175,1],
  [.18,1.012],[.187,1.032],[.195,1.035],[.208,1.03],[.214,1.03],
  [.221,1.024],[.232,.988],[.273,.976],[.295,.95],[.313,.938],
  [.325,.961],[.341,.972],[.355,.977],[.373,.941],[.383,.904],
  [.393,.915],[.418,.91],[.482,.884],[.538,.862],[.579,.847],
  [.611,.833],[.622,.823],[.64,.849],[.666,.865],[.693,.857],[.713,.817],
  [.727,.812],[.756,.801],[.798,.797],[.841,.797],[.868,.79],[.904,.754],
  [.934,.695],[.964,.564],[.984,.405],[.997,.211],[1,.015],
];
const thumbOpen=[[-.45,-.47,-.05],[-1.002,-.094,-.095],[-1.475,.255,-.17],[-1.694,.711,-.247]];
const thumbClosed=[[-.45,-.47,-.057],[-.893,.014,-.302],[-.557,.427,-.653],[-.086,.524,-.775]];
const thumbPinch=[[-.45,-.47,-.05],[-1.07,-.09,-.196],[-1.491,.352,-.355],[-1.558,.942,-.479]];
const indexPinch=[[-.606,.557,-.01],[-.819,1.199,-.165],[-1.31,1.345,-.37],[-1.562,.889,-.477]];
const toVec=points=>points.map(p=>new V(...p));
const tOpen=toVec(thumbOpen), tClosed=toVec(thumbClosed),tPinch=toVec(thumbPinch),iPinch=toVec(indexPinch);
function makeFingerBatch(material,lite) {
  const sides=lite?10:24,seamIndex=Math.round(sides/6);
  const unitX=Array.from({length:sides},(_,j)=>Math.sin(TAU*j/sides));
  const unitZ=Array.from({length:sides},(_,j)=>Math.cos(TAU*j/sides));
  const b=new Batch(lite);
  const digits=anatomy.map(([root,lens,radius,spread,rest],digit)=>{
    const isThumb=digit===0, ring=digit===1||digit===3;
    const points=Array.from({length:4},()=>new V());
    const curve=new THREE.CatmullRomCurve3(points,false,'catmullrom',.47);
    const start=b.pos.length/3;
    let prev=-1;
    const rings=fingerProfile.map(([u,r])=>{
      const k=b.pos.length/3;
      let surface=glove;
      if(u<.15) surface=upper;
      if(u===.313||u===.383||u===.622||u===.727) surface=fold;
      const band=ring&&u>=.175&&u<=.232;
      if(band) {
        r*=1.038;
        surface=u<.18||u>.221?trim:u===.18||u===.214?glint:u===.195||u===.208?(digit===1?inlay:brass):gold;
      }
      for(let j=0;j<sides;j++){
        const ax=Math.abs(unitX[j]);
        const seam=(j===seamIndex||j===sides-seamIndex)&&u>.101&&u<.96&&!band;
        const c=seam?(digit===1?leather:fold):surface;
        const ao=(.97+.06*unitZ[j])*(u<.1?.8:1)*(ax>.95?.84:1);
        b.vertex(unitX[j]*r,u,unitZ[j]*r,c,ao);
      }
      if(prev!==-1) b.bridge(prev,k,sides);
      prev=k;
      return {u,r:r*radius,p:new V()};
    });
    return {root:new V(...root),points,curve,lens,radius,spread,rest,digit,isThumb,rings,start};
  });
  const mesh=b.mesh(material,true);
  const pos=mesh.geometry.getAttribute('position');
  const tangent=new V(),axis=new V(),dorsal=new V(),v=new V(),finalTip=new V();
  const last=Array(6).fill(-1);
  function pose(curls,pinch) {
    if (Math.abs(pinch-last[5])<.0008&&digits.every((d,i)=>Math.abs(last[i]-curls[i])<.0008)) return;
    last[5]=pinch;
    for(const digit of digits){
      const {root,points,curve,lens,spread,rest,digit:id,isThumb,rings,start}=digit;
      const bend=clamp(curls[id]||0,0,1);
      last[id]=bend;
      if(isThumb) {
        for(let j=0;j<4;j++) points[j].copy(tOpen[j]).lerp(tClosed[j],bend).lerp(tPinch[j],pinch);
      } else {
        points[0].copy(root);
        const splay=spread*(1-.94*bend)*(1+pinch*.32);
        for(let j=0;j<3;j++) {
          const phi=[.024,.102,.177][j]+rest*(j+1)*.62 + [1.133,2.43,3.438][j]*bend;
          const a=splay*(1-j*.15);
          v.set(-Math.sin(a)*Math.cos(phi),Math.cos(a)*Math.cos(phi),-Math.sin(phi));
          points[j+1].copy(points[j]).addScaledVector(v,lens[j]);
        }
        if(id===1) for(let j=0;j<4;j++) points[j].lerp(iPinch[j],pinch);
      }
      if(id===1) finalTip.copy(points[3]);
      for(const ring of rings) curve.getPoint(ring.u,ring.p);
      axis.set(1,0,0);
      for(let i=0;i<rings.length;i++) {
        const {r,p,u}=rings[i];
        tangent.subVectors(rings[Math.min(rings.length-1,i+1)].p,rings[Math.max(i-1,0)].p).normalize();
        axis.addScaledVector(tangent,-axis.dot(tangent)).normalize();
        dorsal.crossVectors(axis,tangent).normalize();
        const depth=r*(isThumb?1.01:1.045-.131*Math.max(0,(u-.65)/.35));
        for(let j=0;j<sides;j++){
          const x=r*unitX[j],z=depth*unitZ[j];
          pos.setXYZ(start+i*sides+j,p.x+axis.x*x+dorsal.x*z,p.y+axis.y*x+dorsal.y*z,p.z+axis.z*x+dorsal.z*z);
        }
      }
    }
    pos.needsUpdate=true;
    mesh.geometry.computeVertexNormals();
  }
  return {mesh,pose,finalTip};
}

export function createHand({lite=false}={}) {
  const scene=new THREE.Scene();
  const camera=new THREE.OrthographicCamera(-8,8,5,-5,.01,48);
  camera.position.set(0,0,18);
  camera.updateMatrixWorld();
  const material=handMaterial();
  const hand=new THREE.Group();
  const gloveMesh=palmMesh(material,lite), forearm=sleeveMesh(material,lite);
  const fingers=makeFingerBatch(material,lite);
  hand.add(gloveMesh,fingers.mesh);
  scene.add(hand,forearm);
  const wrist=new V(.016,-.922,-.014), stone=new V(0,.006,.57);
  const palm=new THREE.Vector2(),tip=new THREE.Vector2();
  const world=new V();
  const neutral=[.065,.015,.038,.084,.13];
  let lastAspect=0;
  function project(point,out) {
    world.copy(point).applyMatrix4(hand.matrixWorld).project(camera);
    out.set(.5+.5*world.x,.5-.5*world.y);
  }
  function update(t,dt,state={}) {
    const {x=.74,y=.61,aspect=16/9,curls=neutral,visible=true}=state;
    const roll=clamp(state.roll||0,-1.12,1.12);
    const pinch=clamp(state.pinch||0,0,1);
    const power=clamp(state.power||0,0,1);
    const sweep=clamp(state.sweep||0,0,1);
    if(aspect!==lastAspect){
      camera.left=-5*aspect; camera.right=5*aspect;
      camera.updateProjectionMatrix(); lastAspect=aspect;
    }
    hand.visible=forearm.visible=visible;
    material.uniforms.charge.value=power;
    const scale=Math.min(1.055,Math.max(.69,aspect*1.16))*(1+sweep*.045);
    const fist=(curls[1]+curls[2]+curls[3]+curls[4])*.25;
    hand.scale.setScalar(scale);
    hand.position.set((x-.5)*10*aspect,(.5-y)*10,0);
    hand.rotation.set(-.116-.16*sweep+.172*fist,-.225-.205*pinch+.088*fist,
      .223-roll+.135*sweep+.043*pinch,'ZXY');
    fingers.pose(curls,pinch);
    hand.updateMatrixWorld(true);
    forearm.position.copy(wrist).applyMatrix4(hand.matrixWorld);
    forearm.rotation.set(-.281-.045*sweep,-.086-.113*pinch,
      clamp(.451+(.732-x)*.7-roll*.24+.16*sweep,.105,1.15),'ZXY');
    forearm.scale.setScalar(scale);
    project(fingers.finalTip,tip); project(stone,palm);
  }
  update(0,0);
  return {scene,camera,update,tip,palm};
}
