// Loaded as a classic script at the end of the Android shell, before main.js runs.
(() => {
  const el = id => document.getElementById(id);
  if (!el('hud') || el('mobilePractice')) return;
  try {
    if (!window.__ARCANA_TOY__ && localStorage.getItem('arcana-v2-settings') === null) {
      localStorage.setItem('arcana-v2-settings', JSON.stringify({quality: 'low'}));
    }
  } catch { /* Storage can be disabled by the device. */ }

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
    // Android may omit the synthetic click for a second finger while moving.
    // Trigger these two instant actions on contact and ignore the follow-up click.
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

  const touchText = text => {
    const adapted = text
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
    if (window.__ARCANA_TOY__) return adapted;
    return adapted
    .replaceAll('浏览器的网站设置', '系统设置的应用权限')
    .replaceAll('在浏览器中允许', '在系统设置中允许')
    .replace(/请用启用硬件加速的新版 Chrome 或 Edge 运行/g, '需要支持 WebGL 2 的设备，请尝试更新 Android 系统 WebView')
    .replace(/请使用(?:本机|新版) Chrome 或 Edge(?:打开| 打开本地页面)?/g, '请尝试更新 Android 系统 WebView');
  };

  // Never rewrite a live text node that the engine compares on every frame.
  const decorate = node => {
    const original = node.textContent, text = touchText(original);
    if (text !== original) node.dataset.touchText = text;
    else delete node.dataset.touchText;
  };
  for (const id of ['instruction', 'castNote', 'artType', 'notice', 'progress']) {
    const node = el(id);
    new MutationObserver(() => decorate(node)).observe(node, {childList: true});
    decorate(node);
  }

  const content = el('content');
  new MutationObserver(() => {
    // The app is already immersive. WebView cannot save the desktop recorder's Blob URL.
    if (!window.__ARCANA_TOY__) {
      content.querySelector('[data-act=full]')?.remove();
      content.querySelector('[data-act=record]')?.closest('.optionRow')?.remove();
    }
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
})();
