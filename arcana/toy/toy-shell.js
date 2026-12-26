// Classic entry, bundled separately so the host can size the stage before WebGL starts.
const sdk = window.toy || window.ToySDK || null;
const mobile = window.__ARCANA_MOBILE__;
const el = id => document.getElementById(id);
const immersive = typeof sdk?.setContainerMode === 'function';

function requestLandscape() {
  try {
    if (immersive) {
      return Promise.resolve(sdk.setContainerMode({orientation: 'landscape', immersive: true})).catch(() => {});
    }
    if (mobile && window.screen?.orientation?.lock) {
      return Promise.resolve(screen.orientation.lock('landscape')).catch(() => {});
    }
  } catch { /* Locking can also fail synchronously in an embedded frame. */ }
}
const bridge = window.__ARCANA_TOY_SDK__ = {available: !!sdk, requestLandscape};

function syncContainer() {
  const root = document.documentElement;
  let receivedChange = false;
  function apply(state) {
    const area = state?.safeArea;
    if (area) {
      const inset = side => Number.isFinite(area[side]) ? Math.max(0, area[side]) : 0;
      for (const side of ['top', 'bottom', 'left', 'right']) {
        root.style.setProperty('--toy-safe-' + side, inset(side) + 'px');
      }
      root.style.setProperty('--cutout', Math.max(inset('left'), inset('right')) + 'px');
    }
    window.dispatchEvent(new Event('resize'));
  }
  try {
    if (typeof sdk?.getContainerState === 'function') {
      Promise.resolve(sdk.getContainerState()).then(state => {
        // A rotation may have arrived while the initial snapshot was in flight.
        if (!receivedChange) apply(state);
      }).catch(() => {});
    }
  } catch {}
  try {
    if (typeof sdk?.onContainerChange === 'function') {
      Promise.resolve(sdk.onContainerChange(state => {
        if (state?.safeArea) receivedChange = true;
        apply(state);
      })).catch(() => {});
    }
  } catch {}
}

function orientationHint() {
  const portrait = () => innerHeight > innerWidth * 1.05;
  let dismissed = false;
  try { dismissed = sessionStorage.getItem('arcana-toy-portrait') === '1'; } catch {}
  const hint = document.createElement('aside');
  hint.id = 'rotateHint';
  hint.setAttribute('aria-label', '屏幕方向');
  hint.innerHTML = '<strong>横屏体验更佳</strong><button type="button">切换横屏</button><button type="button">继续竖屏</button>';
  const update = () => { hint.hidden = dismissed || !portrait(); };
  const [rotate, stay] = hint.querySelectorAll('button');
  rotate.addEventListener('click', requestLandscape);
  stay.addEventListener('click', () => {
    dismissed = true;
    update();
    try { sessionStorage.setItem('arcana-toy-portrait', '1'); } catch {}
  });
  update();
  document.body.append(hint);
  window.addEventListener('resize', update);
  // A tap on the prompt already chooses a mode. Don't double-lock or override a dismissal.
  function retry(event) {
    document.removeEventListener('pointerdown', retry, true);
    document.removeEventListener('keydown', retry, true);
    if (!dismissed && portrait() && !hint.contains(event.target)) requestLandscape();
  }
  document.addEventListener('pointerdown', retry, true);
  document.addEventListener('keydown', retry, true);
  if (!dismissed || !portrait()) requestLandscape();
}

function validSave(name, raw) {
  if (typeof raw !== 'string' || raw.length > 65536) return false;
  const item = JSON.parse(raw);
  if (name === 'owlClear') return typeof item === 'boolean';
  if (name === 'best' || name === 'owlBest') return Number.isFinite(item);
  if (name === 'loadouts' || name === 'destination' || name === 'settings') {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
    return name !== 'settings' || Object.values(item).every(value =>
      typeof value === 'boolean' || Number.isFinite(value) || (typeof value === 'string' && /^[\w.-]{1,32}$/.test(value)));
  }
  return Array.isArray(item) && item.every(value => typeof value === 'string' || Number.isFinite(value));
}

// Store only the game's JSON saves. Never enumerate unrelated host storage or
// wait for a network round trip before starting the game.
async function cloudBackup() {
  try {
    const store = sdk?.getStorage && sdk?.setStorage ? sdk : sdk?.cloudStorage;
    const get = store?.getStorage || store?.get || store?.getItem;
    const set = store?.setStorage || store?.set || store?.setItem;
    if (typeof get !== 'function' || typeof set !== 'function') return;
    const key = 'arcana_v2_bundle';
    const names = ['settings', 'loadouts', 'best', 'owlBest', 'owlClear', 'mastered', 'chains',
      'treasures', 'riftTreasures', 'destination', 'bar', 'curseBar', 'wandBar', 'wandMore',
      'bodyBar', 'bodyMore', ...Array.from({length: 12}, (_, i) => 'deck-' + (i + 6))];
    const ids = names.map(name => 'arcana-v2-' + name);
    const result = await get.call(store, key);
    if (result?.code) return;
    const value = result && typeof result === 'object' && 'data' in result ? result.data : result;
    if (typeof value === 'string' && value.length > 65536) return;
    const remote = typeof value === 'string' ? JSON.parse(value || '{}') : value || {};
    if (typeof remote !== 'object' || Array.isArray(remote)) return;
    for (const [index,id] of ids.entries()) {
      const raw = remote[id];
      if (localStorage.getItem(id) !== null) continue;
      try {
        if (validSave(names[index], raw)) localStorage.setItem(id, raw);
      } catch {}
    }
    let timer, writing = false, pending = false, lastWrite = -Infinity;
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(flush, 8000);
    };
    async function flush() {
      clearTimeout(timer);
      if (writing) { pending = true; return; }
      if (performance.now() - lastWrite < 8000) { schedule(); return; }
      try {
        const packed = {};
        let changed = false;
        for (const id of ids) {
          const raw = localStorage.getItem(id);
          if (raw === null) continue;
          packed[id] = raw;
          if (raw !== remote[id]) changed = true;
        }
        if (!changed) return;
        const data = JSON.stringify(packed);
        if (data.length > 65536) return;
        writing = true;
        lastWrite = performance.now();
        const reply = await set.call(store, key, data);
        if (!reply?.code) Object.assign(remote, packed);
      } catch { /* Includes host rate limits. Retry only on another save or exit. */ }
      finally {
        writing = false;
        if (pending) { pending = false; schedule(); }
      }
    }
    bridge.saved = schedule;
    window.addEventListener('pagehide', flush);
    schedule(); // Also catch local progress made during the initial read.
  } catch {}
}

// Keep native JSON downloads where supported. Embedded browsers may quietly
// ignore download links, so leave a copy action available after every attempt.
bridge.exportLoadout = (json, note) => {
  const copy = document.createElement('button');
  copy.className = 'btn';
  copy.textContent = '复制 JSON';
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(json);
      copy.textContent = '已复制';
    } catch {
      const field = document.createElement('textarea');
      field.readOnly = true;
      field.setAttribute('aria-label', '快捷栏 JSON，长按复制');
      field.value = json;
      note.replaceChildren(field);
      field.focus();
      field.select();
    }
  });
  note.replaceChildren(copy);
  try {
    const link = document.createElement('a');
    if (!('download' in link) || !URL.createObjectURL) return copy.click();
    link.download = '万咒之境-快捷栏.json';
    link.href = URL.createObjectURL(new Blob([json], {type: 'application/json'}));
    setTimeout(() => URL.revokeObjectURL(link.href), 15000);
    link.click();
  } catch { copy.click(); }
};

function setupTouch() {
  document.documentElement.classList.add('toyTouch');
  el('touchStyle').media = 'all';
  const key = code => document.dispatchEvent(new KeyboardEvent('keydown', {
    bubbles: true, cancelable: true, code
  }));
  // Keep the engine's original button handlers, including permission prompts,
  // combat restrictions and the distinction between casts and demonstrations.
  document.body.classList.add('touch');
  el('game').setAttribute('aria-label', '左侧摇杆移动，滑动画面转向，点按目标施法。选中裂空斩时横划切割。');
  const help = document.querySelector('#actions [data-act=help]');
  help.setAttribute('aria-label', '触屏操作与施法入门');
  el('topTools').insertBefore(help, document.querySelector('#topTools [data-act=options]'));
  el('hud').insertAdjacentHTML('beforeend',
    '<div id="mobilePractice"><button data-act="orbitView">环绕</button>' +
    '<button data-act="reset">复原</button><button id="mobilePreview">试招</button></div>');
  el('mobilePreview').addEventListener('click', () => key('KeyL'));
  for (const button of el('touchButtons').children) {
    const label = document.createElement('span');
    label.textContent = button.getAttribute('aria-label');
    button.append(label);
    // Jump already has press/release handlers in bindInput, including long presses.
    if (button.dataset.act !== 'cast') continue;
    // Cast immediately even if another finger is holding the joystick.
    let touch = false;
    button.addEventListener('pointerdown', event => {
      touch = event.pointerType === 'touch';
      if (touch) button.click();
    });
    button.addEventListener('click', event => {
      if (touch && event.isTrusted && event.detail > 0) event.stopImmediatePropagation();
    }, true);
  }
  el('load').insertAdjacentHTML('beforeend',
    '<p id="mobileGuide">左摇杆移动　·　滑动画面转向　·　点按目标施法<br>左右滑动技能栏换页，点「试招」可原地看演示</p>');

  // A tap still selects a slot. A sideways swipe flips the entire page.
  // Capture is implicit for touch, so never take a pointer from the joystick.
  const strip = el('strip');
  let swipe = null, suppressClick = false;
  strip.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch' || swipe) return;
    suppressClick = false;
    swipe = {id: e.pointerId, x: e.clientX, y: e.clientY};
  });
  strip.addEventListener('pointerup', e => {
    if (swipe?.id !== e.pointerId) return;
    const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
    swipe = null;
    if (Math.abs(dx) < 32 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    suppressClick = true;
    key(dx < 0 ? 'BracketRight' : 'BracketLeft');
  });
  strip.addEventListener('click', e => {
    if (!suppressClick) return;
    suppressClick = false;
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);
  for (const event of ['pointercancel', 'lostpointercapture']) {
    strip.addEventListener(event, e => { if (swipe?.id === e.pointerId) swipe = null; });
  }
  window.addEventListener('blur', () => { swipe = null; suppressClick = false; });

  const syncState = () => {
    el('hud').classList.toggle('mobileBattle', !el('trialHud').hidden || !el('owlHud').hidden);
    el('hud').classList.toggle('mobileDemo', !el('demo').hidden);
    el('mobilePractice').querySelector('[data-act=orbitView]').hidden =
      el('perspective').getAttribute('aria-pressed') !== 'true';
  };
  const state = new MutationObserver(syncState);
  for (const id of ['trialHud', 'owlHud', 'demo', 'perspective']) {
    state.observe(el(id), {attributeFilter: ['hidden', 'aria-pressed']});
  }
  syncState();

  el('listenHelp').querySelector('small').innerHTML = '每次读一遍，等提示变化再继续。<br>只在本次开麦期间生效，再点「跟读」取消。';
}

function touchText(text) {
  return text
    .replaceAll('按 I 环视，按住中键拖动查看', '点「环绕」查看角色')
    .replaceAll('按 Z、U、2 打开咒术栏', '点手势魔法，再点页码选第 2 页')
    .replaceAll('按 O 切换，按 I 环绕观察。按住中键拖动可自由查看角色', '点右上角的视角按钮切换，第三人称下可点「环绕」观察')
    .replaceAll('数字键选招，按 U 整理', '点图标选招，点页码整理')
    .replaceAll('按 C', '点「摄像头」').replaceAll('按 V', '点「语音」')
    .replaceAll('按 L', '点「试招」').replaceAll('按 R', '点「复原」')
    .replaceAll('按 U', '点页码').replaceAll('按 B', '点法术书')
    .replaceAll('按 K', '点招式名左侧').replaceAll('按 Z', '点「手势魔法」')
    .replaceAll('按 Y', '点「跟读」').replaceAll('按 O', '点视角按钮')
    .replaceAll('再按 I', '再点「环绕」').replaceAll('按 E', '点提示')
    .replaceAll('或按 1 – 6', '').replaceAll('或按 1 – 9', '')
    .replaceAll('单击', '点按').replaceAll('已锁定 · K', '已锁定');
}

// The two live regions contain errors as well as status messages. Adapt the
// real text so assistive technology gets the same guidance as the screen.
function adaptMessages() {
  for (const id of ['notice', 'progress']) {
    const node = el(id);
    new MutationObserver(() => {
      const text = node.textContent
        .replaceAll('浏览器的网站设置', '应用或浏览器权限设置')
        .replaceAll('在浏览器中允许', '在权限弹窗或设置中允许')
        .replaceAll('请用启用硬件加速的新版 Chrome 或 Edge 运行', '当前设备或客户端暂不支持 WebGL 2，请更新客户端或开启硬件加速后重试')
        .replace(/请使用(?:本机 |新版 )?Chrome 或 Edge(?:打开| 打开本地页面)?/g, '请更新客户端或使用支持此功能的浏览器');
      const adapted = mobile ? touchText(text) : text;
      if (node.textContent !== adapted) node.textContent = adapted;
    }).observe(node, {childList: true});
  }
  if (!mobile) return;
  // Never rewrite a live text node that the engine compares on every frame.
  const decorate = node => {
    const original = node.textContent, text = touchText(original);
    if (text !== original) node.dataset.touchText = text;
    else delete node.dataset.touchText;
  };
  for (const id of ['instruction', 'castNote', 'artType']) {
    const node = el(id);
    new MutationObserver(() => decorate(node)).observe(node, {childList: true});
    decorate(node);
  }
}

function adaptPanels() {
  const content = el('content');
  new MutationObserver(() => {
    if (immersive || document.fullscreenEnabled === false) content.querySelector('[data-act=full]')?.remove();
    if (!mobile) return;
    content.querySelector('[data-act=record]')?.closest('.optionRow')?.remove();
    const pageHint = content.querySelector('.loadoutList .shelfNote');
    if (pageHint?.querySelector('kbd')) pageHint.textContent = '左右滑动技能栏换页，点右侧图标切换配对页';
    const grid = content.querySelector('.lesson .keyGrid');
    if (grid) {
      grid.replaceChildren();
      for (const [gesture, result] of [
        ['左摇杆', '移动，推到底疾跑'], ['滑动画面', '转向瞄准'],
        ['点按目标', '练习结印术和咒术'], ['横划目标', '使用裂空斩切割'],
        ['左右滑技能栏', '整页换招'], ['点技能栏页码', '查看和整理六页招式'],
        ['点试招', '原地演示当前法术'], ['点左上角地名', '打开地图传送']
      ]) {
        const row = document.createElement('div');
        row.innerHTML = '<kbd>' + gesture + '</kbd><span>' + result + '</span>';
        grid.append(row);
      }
      const lesson = content.querySelector('.lesson');
      lesson.prepend(grid);
      lesson.querySelector('.tip').textContent =
        '摄像头和麦克风默认关闭，识别在本机完成。练体感时请让头肩和双手入镜。';
    }
    for (const node of content.querySelectorAll('.hint span, .tip, .guides p, .optionRow small, .slots small, .loadoutList p')) {
      const text = touchText(node.textContent);
      if (text !== node.textContent) node.textContent = text;
    }
  }).observe(content, {childList: true});
}

syncContainer();
if (mobile) {
  setupTouch();
  orientationHint();
}
adaptMessages();
adaptPanels();
cloudBackup();
