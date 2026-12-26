import {bodySteps,formIds} from './body-index.js';
const poses={
  group:[42,12,54,12,20,26,76,26],high:[29,10,67,10,14,24,82,24],
  sword:[46,10,51,7,25,22,69,19],swing:[46,51,52,51,26,46,70,46],
  base:[19,57,77,57,16,47,80,47],side:[17,48,30,50,13,46,53,54],
  draw:[15,48,85,14,17,48,78,25],ball:[46,34,49,53,19,40,77,47],
  forward:[43,38,53,38,28,46,68,46],open:[6,35,90,35,17,35,79,35],
  lifted:[23,8,72,56,14,26,77,49],palm:[42,35,74,58,23,42,79,48],
  head:[37,24,76,56,15,31,78,49],down:[27,63,73,63,24,48,72,48],
};
const shots={
  kame:['ball','side','forward'],galick:['ball','side','forward'],shura:['side','side','draw'],
  worldStop:['open','high','high'],excalibur:['ball','sword','swing'],
  spiritBomb:['open','high','swing'],finalFlash:['open','open','forward'],
  kiDisc:['lifted','lifted','palm'],beamCannon:['head','head','palm'],hakai:['palm','palm','palm'],blink:['head','head','down'],
};
export function posture(id,phase){
  const key=(formIds.includes(id)?['open','group','base']:shots[id])?.[phase]||'down';
  const [x,y,u,v,ax,ay,bx,by]=poses[key];
  const ornaments={sword:'M49 9V1 M39 4H58',side:'M7 53L38 45',draw:'M85 14L55 5',palm:'M42 26V22 M33 29L29 26 M51 29L55 26',
    swing:'M48 44V27 M39 40H57',base:'M22 27V42L18 38 M22 42L26 38 M74 27V42L70 38 M74 42L78 38',
    forward:'M43 27L48 21L53 27 M48 21V31',high:'M37 8Q48 2 59 8',lifted:'M12 4L34 4'};
  return `<svg class="pose" viewBox="0 0 96 70" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <g stroke="currentColor" stroke-width="2.5" opacity=".65"><circle cx="48" cy="23" r="7"/><path d="M37 63L33 38Q33 34 38 34H58Q63 34 63 38L59 63 M43 30L42 34 M53 30L54 34"/></g>
    <g stroke="var(--a)" stroke-width="3"><path d="M34 36L${ax} ${ay}L${x} ${y} M62 36L${bx} ${by}L${u} ${v}"/></g>
    <g fill="#fff2c9" stroke="#614217" stroke-width=".7"><circle cx="${x}" cy="${y}" r="3.7"/><circle cx="${u}" cy="${v}" r="3.7"/></g>
    ${ornaments[key]?'<path stroke="#f7c965" stroke-width="1.8" d="'+ornaments[key]+'"/>':''}
    ${key==='ball'?'<circle cx="48" cy="43" r="6" fill="var(--a)" opacity=".75"/>':''}
  </svg>`;
}
export function storyboard(s){
  return '<div class="postures">'+bodySteps[s.id].map((label,i)=>'<div>'+posture(s.id,i)+'<span>'+label+'</span></div>').join('<i>›</i>')+'</div>';
}
