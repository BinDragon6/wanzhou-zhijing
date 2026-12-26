import {gunzipSync} from 'fflate';

// The Toy build defines this flag at compile time, removing desktop URLs
// from both bundles. The ordinary server and APK use the original layout.
function desktopUrl(key){
  if(globalThis.__ARCANA_TOY__)return;
  if(key.startsWith('art/'))return '/arcana/assets/'+key+'.glb';
  return {
    'rift/data':'/arcana/assets/rift/starforge.bin',
    'rift/atlas':'/arcana/assets/rift/atlas.jpg',
    'vision/module':'/vendor/vision/vision_bundle.mjs',
    'vision/wasmDir':'/vendor/vision/wasm',
    'vision/hand':'/assets/hand_landmarker.task',
    'vision/pose':'/assets/pose_landmarker_lite.task'
  }[key];
}

// Manifest paths belong to the page, even when the consumer is a nested worker.
export function assetUrl(key,fallback){
  const path=globalThis.__ARCANA_ASSETS__?.[key];
  return path?new URL(path,globalThis.document?.baseURI??globalThis.location.href).href:fallback??desktopUrl(key);
}

export function visionAssets(){
  if(!globalThis.__ARCANA_ASSETS__?.['vision/module'])return;
  return Object.fromEntries(['module','wasmJs','wasm','hand','pose'].map(key=>[key,assetUrl('vision/'+key)]));
}

export async function inflateBytes(bytes){
  if(bytes[0]!==0x1f||bytes[1]!==0x8b)return bytes;
  if(typeof DecompressionStream==='undefined')return gunzipSync(bytes);
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export async function fetchBytes(url){
  const response=await fetch(url);
  if(!response.ok)throw Error('资源加载失败 · '+response.status+' · '+url);
  return inflateBytes(new Uint8Array(await response.arrayBuffer()));
}
