window.SpritePanel = (function () {
  'use strict';
  const Render = window.BlockRender;

  function init() {
    bindInfoInputs();
    document.getElementById('add-sprite-btn').addEventListener('click', addSprite);
    document.getElementById('btn-show-sprite').addEventListener('click', () => setVisibility(true));
    document.getElementById('btn-hide-sprite').addEventListener('click', () => setVisibility(false));
    renderList();
  }

  function addSprite() {
    const spr = StudioState.addSprite();
    StudioState.getState().selectedSpriteId = spr.id;
    ScriptingArea.syncSprite(spr.id);
    renderList();
    bindInfoInputs();
    refreshInfo();
  }

  function selectSprite(id) {
    StudioState.getState().selectedSpriteId = id;
    ScriptingArea.syncSprite(id);
    renderList();
    refreshInfo();
  }

  function setVisibility(vis) {
    const spr = StudioState.getSprite(StudioState.getState().selectedSpriteId);
    if (spr) { spr.visible = vis; renderList(); }
  }

  function renderList() {
    const container = document.getElementById('sprite-thumbs');
    container.innerHTML = '';
    const sprites = StudioState.getSprites();
    const activeId = StudioState.getState().selectedSpriteId;
    for (const id in sprites) {
      const spr = sprites[id];
      const thumb = renderThumb(spr, id === activeId);
      container.appendChild(thumb);
    }
  }

  function renderThumb(spr, active) {
    const div = document.createElement('div');
    div.className = 'sprite-thumb' + (active ? ' active' : '');

    const cv = document.createElement('canvas');
    cv.className = 'thumb-canvas';
    cv.width = 56;
    cv.height = 42;
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, 56, 42);
    const cx = 26, cy = 20, r = 9;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = spr.color;
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(cx - 3, cy - 2, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 3, cy - 2, 2.6, 0, Math.PI * 2); ctx.fill();

    const name = document.createElement('span');
    name.className = 'thumb-name';
    name.textContent = spr.name;

    div.appendChild(cv);
    div.appendChild(name);

    const vis = document.createElement('span');
    vis.className = spr.visible ? 'thumb-visible' : 'thumb-hidden';
    vis.textContent = spr.visible ? '✓' : '✗';
    div.appendChild(vis);

    div.addEventListener('click', () => selectSprite(spr.id));
    return div;
  }

  function bindInfoInputs() {
    const ids = { 'sprite-x': 'x', 'sprite-y': 'y', 'sprite-size': 'size', 'sprite-dir': 'direction' };
    for (const elId in ids) {
      const el = document.getElementById(elId);
      const key = ids[elId];
      el.addEventListener('change', () => {
        const spr = StudioState.getSprite(StudioState.getState().selectedSpriteId);
        if (!spr) return;
        let v = parseFloat(el.value);
        if (isNaN(v)) return;
        if (key === 'x') spr.x = v + 240;
        else if (key === 'y') spr.yTop = 180 - v;
        else if (key === 'size') spr.size = Math.max(5, v);
        else if (key === 'direction') spr.direction = v % 360;
        ScriptingArea.renderAllStacks();
      });
    }
  }

  function refreshInfo() {
    const spr = StudioState.getSprite(StudioState.getState().selectedSpriteId);
    if (!spr) return;
    document.getElementById('sprite-x').value = Math.round((spr.x - 240) * 10) / 10;
    document.getElementById('sprite-y').value = Math.round((180 - spr.yTop) * 10) / 10;
    document.getElementById('sprite-size').value = spr.size;
    document.getElementById('sprite-dir').value = spr.direction % 360;
  }

  // backdrop panel
  function renderBackdrops() {
    const container = document.getElementById('backdrop-thumbs');
    container.innerHTML = '';
    const bds = StudioState.getBackdrops();
    const activeId = StudioState.getSelectedBackdrop();
    for (const id in bds) {
      const bd = bds[id];
      const div = document.createElement('div');
      div.className = 'backdrop-thumb' + (id === activeId ? ' active' : '');
      div.style.background = bd.color;
      const name = document.createElement('span');
      name.className = 'backdrop-name';
      name.textContent = bd.name;
      div.appendChild(name);
      div.addEventListener('click', () => {
        StudioState.setSelectedBackdrop(id);
        renderBackdrops();
      });
      container.appendChild(div);
    }
  }

  function addBackdrop() {
    const colors = ['#cfe4ff', '#d9f7d9', '#ffe6cc', '#f4ccff', '#ccf0f0', '#fff0cc'];
    const bd = StudioState.addBackdrop(colors[Math.floor(Math.random() * colors.length)]);
    StudioState.setSelectedBackdrop(bd.id);
    renderBackdrops();
  }

  function initBackdrops() {
    document.getElementById('add-backdrop-btn').addEventListener('click', addBackdrop);
    renderBackdrops();
  }

  return { init, renderList, refreshInfo, initBackdrops, renderBackdrops, selectSprite };
})();
