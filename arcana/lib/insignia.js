const lines={
  eye:'M2 12Q6 5 12 5T22 12Q18 19 12 19T2 12ZM8.6 12a3.4 3.4 0 1 0 6.8 0 3.4 3.4 0 1 0-6.8 0Z',
  hero:'M8.5 7a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0ZM5 20l.8-4Q7 13 12 13t6.2 3l.8 4M2 7V3h4m12 0h4v4M2 16v4h2m16 0h2v-4',
  curse:'M16 3a10 10 0 1 1-11 2M8 12a4 4 0 1 0 8 0 4 4 0 0 0-8 0M3 15Q-1 11 9 7Q20 3 22 7Q25 12 13 16Q5 19 3 15M12 2v3m0 14v3',
  plus:'M12 5v14M5 12h14',
  owl:'M2 3l5 3 5-2 5 2 5-3-2 6 1 3-2 5-7 5-7-5-2-5 1-3ZM4 8l5 1 3 4 3-4 5-1M6 11l2 2 1-1m6 0 1 1 2-2m-8 4 2 3 2-3-2-2Z',
  hand:'M7 13V6a1.5 1.5 0 013 0v5-7a1.5 1.5 0 013 0v7-6a1.5 1.5 0 013 0v7-4a1.5 1.5 0 013 0v7c0 4-2.5 7-6.2 7H12c-3.5 0-5-2-6-3.8l-3-5c-1-2 1-3.6 2.6-2L7 13Zm5 3 1.2-1.7L14.5 16l-1.3 1.6Z',
  compass:'M2 12a10 10 0 1020 0 10 10 0 10-20 0Zm10-12v4m0 16v4M0 12h4m16 0h4M7 17l3-7 7-3-3 7Z M10 10l4 4',
  mic:'M9 5a3 3 0 016 0v7a3 3 0 01-6 0ZM5 11v1a7 7 0 0014 0v-1m-7 8v3m-4 0h8',
  map:'M2 5l6-2 8 3 6-2v15l-6 2-8-3-6 2ZM8 3v15m8-12v15M11 11l1 1 2-3',
  sound:'M3 9h4l6-5v16l-6-5H3Zm13.5-1a5.5 5.5 0 010 8M19 5a9 9 0 010 14',
  mute:'M3 9h4l6-5v16l-6-5H3Zm14 1 5 5m0-5-5 5',
  gear:'M10 2h4l.5 2.5 2.4 1.1 2.5-1.2 2.1 3.4-2 1.9v4.6l2 1.9-2.1 3.4-2.5-1.2-2.4 1.1L14 22h-4l-.5-2.5-2.4-1.1-2.5 1.2-2.1-3.4 2-1.9V9.7l-2-1.9 2.1-3.4 2.5 1.2 2.4-1.1ZM8.5 12a3.5 3.5 0 107 0 3.5 3.5 0 10-7 0Z',
  book:'M12 21c-3-3-6-3-10-3V4c4 0 7 0 10 3 3-3 6-3 10-3v14c-4 0-7 0-10 3Zm0-14v14M5.5 8l3.3 1.2m-3.3 2.6L8.8 13m7-3 1.6-2 1.6 2-1.6 2Z',
  swords:'M3 3l4 1 11 12-2 2L4 7Zm11 17 6-6m-3 3 4 4m0-18-4 1-3.5 4m7.5-5-1 4-4.1 3.8M8 14l-2 2 2 2 2-2m-6-2 6 6m-3-3-4 4',
  help:'M2 12a10 10 0 1020 0 10 10 0 10-20 0Zm6-3a4 3.5 0 018 0c0 2-1.5 2.7-3 3.6-.7.4-1 1-1 2m0 3v.2',
  wand:'M4 21l-2-2L15 6l2 2ZM11 10l2 2m5-10v2m3 1 1-1m-2 6h2m-5 3v2m-5-11-1-1',
  up:'M5 12l7-7 7 7m-7-7v14M6 21h12',down:'M5 9l7 7 7-7',
  magic:'M12 1l3 8 7 3-7 3-3 8-3-8-7-3 7-3ZM3 4h4M5 2v4m13 13h4m-2-2v4',
  close:'M5 5l14 14M5 19 19 5',back:'M20 12H4l7-7m-7 7 7 7',forward:'M4 12h16l-7-7m7 7-7 7',
  check:'M4 13l5 5L20 6',play:'M7 4l13 8-13 8Z',location:'M5 10a7 7 0 1114 0c0 5-7 12-7 12S5 15 5 10Zm4 0a3 3 0 106 0 3 3 0 10-6 0Z',
  day:'M6.5 12a5.5 5.5 0 1011 0 5.5 5.5 0 10-11 0ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4',
  sunset:'M2 17h20M7 17a5 5 0 0110 0M12 3v5M4 9l2 2m14-2-2 2M5 21h14',
  night:'M21 14a9.7 9.7 0 11-11-11 8.5 8.5 0 0011 11ZM17 1v6m-3-3h6',
  chest:'M2 12V8a4 4 0 014-4h12a4 4 0 014 4v4ZM3 12v8h18v-8M7 5v15m10-15v15M11 12v3h2v-3',
  full:'M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6',
  reset:'M4 10a8.6 8.6 0 118 10M4 4v6h6',
  trophy:'M6 3h12v4c0 5-2 8-6 8S6 12 6 7Zm0 2H2c0 4 0 6 5 6m11-6h4c0 4-1 6-5 6m-5 4v6m-5 0h10',
  target:'M4 12a8 8 0 1016 0 8 8 0 10-16 0ZM1 12h6m10 0h6M12 1v6m0 10v6m-.5-11h1',
  mouse:'M5 9a7 7 0 0114 0v6a7 7 0 01-14 0Zm7-7v9m-7 0h14',
  swipe:'M4 12h16l-5-5m5 5-5 5M5 7l3 2m-3 8 3-2',
};
export const icon=(name)=>'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(lines[name]||lines.magic)+'"/></svg>';
export const stamp=(root=document)=>root.querySelectorAll('[data-i]').forEach(el=>el.innerHTML=icon(el.dataset.i));
const doubles={palms:['palm','palm'],fists:['fist','fist'],points:['point','point'],victories:['victory','victory'],fist_palm:['fist','palm'],pinches:['ok','ok'],point_palm:['point','palm'],thumbs:['thumb','thumb'],horns_pair:['horns','horns']};
const shapes={
  fist:'M9 33V21Q8 12 13 12Q15 8 19 10Q24 7 27 11Q33 10 33 16V23Q33 30 28 33ZM9 19L20 18Q24 19 21 23L15 24M15 12V18M21 10V18M27 12V19Q29 22 33 20',
  palm:'M13 34L5 21Q3 16 8 17L13 21L9 8Q8 3 13 5L18 16L16 4Q17 0 21 3L23 15L25 5Q27 1 30 6L29 17L33 11Q37 7 37 13L33 27L28 34Z',
  victory:'M12 34L7 23Q5 18 11 17L7 6Q7 1 12 4L19 16L23 5Q25 0 28 5L25 17Q30 15 31 19Q36 18 34 25L29 34ZM10 18L20 19Q24 21 20 24L15 24M25 17L24 23Q26 27 29 24L31 20M29 24Q30 27 33 26',
  point:'M12 34L6 22Q5 18 11 18L11 5Q14 0 17 5L18 16Q23 13 25 17Q30 15 31 19Q36 19 34 25L29 34ZM10 18H19Q23 19 20 23L15 24M25 17L24 23Q26 27 29 24L31 20',
  ok:'M11 34Q0 20 9 15Q15 12 19 19L14 7Q13 3 17 3L24 16L23 6Q24 2 28 5L30 17L33 11Q38 7 37 13L33 27L27 34ZM9 21Q14 15 18 22Q14 29 9 21Z',
  thumb:'M12 34Q5 30 7 18L11 7Q13 1 17 5L16 15H29Q35 15 32 20Q36 24 32 26Q34 30 29 34ZM22 20H32M22 26H32M10 18Q17 17 18 26',
  horns:'M12 34L7 22L8 5Q10 1 13 4L16 17Q19 14 23 17Q26 14 29 17L33 8Q36 4 38 8L34 25L28 34ZM11 19L20 20Q24 21 21 24L15 25M23 17L23 22Q27 27 29 22L29 17',
};
function glyph(sign,flip){
  return '<svg viewBox="0 0 42 38" fill="currentColor" fill-opacity=".07" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+(shapes[sign]||shapes.fist)+'" '+(flip?'transform="translate(42 0) scale(-1 1)"':'')+'/></svg>';
}
export function handIcon(sign){
  if(sign==='swipe')return icon('swipe');
  const pair=doubles[sign];
  return '<i class="gesture">'+(pair?glyph(pair[0],true)+glyph(pair[1]):glyph(sign))+'</i>';
}
