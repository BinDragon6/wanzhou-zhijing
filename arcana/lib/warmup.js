import * as T from 'three';
import {byId} from './grimoire.js';
import {disposeFx,layer} from './vfx-kit.js';

// Compile with the real fog, lights, shadow settings and HDR target. Scene
// variants are different shader programs from the hand layer's unlit ones.
// Do not play a sound, grant a discovery or advance the combat clock here.
export async function prime(game,progress){
  const {display,scene,camera,hands,fx,arena}=game;
  const r=display.renderer,prev=r.getRenderTarget(),cache=new Set(),bank=new T.Group();
  const target=new T.WebGLRenderTarget(16,16,{type:display.world.texture.type,samples:display.world.samples});
  const keep=m=>{if(m){m.userData.shared=true;cache.add(m)}};
  const seen=new Set(),variants=new Set();
  const sample=o=>{
    o.visible=true;
    if(!o.material)return;
    const m=o.material,g=o.geometry;
    const key=[m.type,o.type,!!o.isInstancedMesh,!!o.instanceColor,!!m.map,m.transparent,m.side,m.blending,m.vertexColors,!!m.flatShading,m.fog,m.vertexShader,m.fragmentShader,Object.keys(g.attributes).sort().join('.')].join('|');
    if(seen.has(key))return;
    seen.add(key);variants.add(o);keep(m);
  };
  const rubble=arena.ruins.castle.debris.mesh,dust=arena.ruins.dust.o;
  const lite=game.mobile&&game.settings.quality==='low';
  const effects=lite?['spiral','nova','cut','frost','purple','kame']:
    ['nova','spiral','cut','meteor','eclipse','storm','jian','thunderCage','equinox','dragon','frost','wall','guardian','time','rift','gate','lotus','stars','repel','light','purple','blackFlash','void','shrineRite','caldera','domain','red',
      'kame','super2','worldStop','excalibur','shura','hakai','spiritBomb'];
  try{
    for(const [i,id] of effects.entries()){
      const s=byId[id],e=arena.choose(camera,{x:.5,y:.55},s);
      const event={s,...e,origin:{x:.78,y:.6},boost:2,source:'warm',plane:{dir:1,slope:.1,height:2.3}};
      if(s.school==='body')arena.rites.prepare(event);
      fx.launch(event);
      const tl=fx.tracks.pop();fx.focus=null;
      for(const cue of tl.cues){
        const root=layer(bank),fn=cue.create(root);
        fn(.38,.38*cue.duration,1.71,camera);
        root.traverse(sample);
      }
      if(i%5===4)await progress(.3*i/effects.length);
    }
    // Warm shading on one mesh per unique variant. A proxy detaches the
    // material lifetime from the short-lived animation's geometry.
    const proxy=new T.Group();
    // Include the armour, cloth and energy silhouettes on the tiny target.
    // Clones share the meshes with the rig. Keep all of its visible flags.
    const hero=game.director?.hero;
    if(hero){
      hero.pose(0,byId.super2,.39,1,camera.quaternion,true);
      hero.root.updateMatrixWorld(true);
      hero.root.traverse(o=>{
        if(!o.material||Array.isArray(o.material))return;
        const visible=o.visible;sample(o);o.visible=visible;
      });
      hero.root.visible=false;
    }
    bank.updateMatrixWorld(true);
    for(const obj of variants){
      const m=obj.clone(false);m.matrixAutoUpdate=false;m.matrix.copy(obj.matrixWorld);
      m.frustumCulled=false;m.visible=true;proxy.add(m);
    }
    for(const m of [rubble,dust,arena.actors[0].ice]){
      const copy=m.clone(false);copy.visible=true;copy.frustumCulled=false;copy.customDepthMaterial=m.customDepthMaterial;proxy.add(copy);
    }
    const stone=new T.Mesh(new T.BoxGeometry(.1,.1,.1),new T.MeshStandardMaterial({roughness:.96}));
    stone.frustumCulled=false;stone.position.z=-3;proxy.add(stone);keep(stone.material);
    r.setRenderTarget(target);
    await progress(.45);
    await r.compileAsync(proxy,camera,scene);
    await progress(.68);
    scene.add(proxy);
    arena.castle.cut(2.1,.08,1);arena.castle.update(.16,.16);
    try{r.clear(true,true,true);r.render(scene,camera)}
    finally{proxy.removeFromParent();arena.castle.reset();stone.geometry.dispose()}
    proxy.traverse(o=>{if(o.isInstancedMesh)o.dispose()});
    fx.pinned=cache;
    disposeFx(bank);
    await progress(.81);
    // Upload the rig, magic focus, sleeve and wand variants on the same tiny
    // target. The rest of the spellbook reuses these warmed programs.
    for(const id of lite?effects:['disarm','equinox','nova','chidori','purple','void','shura','excalibur','kame','spiral']){
      hands.update(0,.016,{s:byId[id],aspect:camera.aspect,charge:0,bob:0,calm:true});
      r.clear(true,true,true);hands.render(r);
    }
    // On ANGLE the driver may queue last-stage compilation until the first
    // draw. Let the small target drain before accepting the first gesture.
    const gl=r.getContext(),sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
    if(sync){
      gl.flush();
      const begin=performance.now();
      try{
        while(gl.clientWaitSync(sync,0,0)===gl.TIMEOUT_EXPIRED&&performance.now()-begin<(lite?350:1400))await new Promise(requestAnimationFrame);
      }finally{gl.deleteSync(sync)}
    }
    await progress(.98);
  }finally{
    r.setRenderTarget(prev);target.dispose();
  }
}
