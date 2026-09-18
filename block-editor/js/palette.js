window.Palette = (function () {
  'use strict';
  const B = window.BlockDefs;
  const Render = window.BlockRender;

  function init() {
    buildCategories();
    buildPaletteBlocks();
    // make variable category block
    window.addEventListener('StudioVarCreated', () => {
      if (StudioState.getState().currentCat === 'variables') buildPaletteBlocks();
    });
  }

  function buildCategories() {
    const sidebar = document.getElementById('category-sidebar');
    sidebar.innerHTML = '';
    for (const key in B.CATS) {
      const btn = document.createElement('button');
      btn.className = 'cat-item';
      btn.dataset.cat = key;
      btn.style.setProperty('--cat-color', B.colorOf(key));
      if (key === StudioState.getState().currentCat) btn.classList.add('active');

      const icon = document.createElement('div');
      icon.className = 'cat-icon';
      icon.style.background = B.colorOf(key);
      icon.textContent = B.CAT_ICON[key];
      const label = document.createElement('span');
      label.className = 'cat-label';
      label.textContent = B.CATS[key];

      btn.appendChild(icon);
      btn.appendChild(label);
      btn.addEventListener('click', () => selectCategory(key));
      sidebar.appendChild(btn);
    }
  }

  function selectCategory(key) {
    StudioState.getState().currentCat = key;
    document.querySelectorAll('.cat-item').forEach(c => {
      c.classList.toggle('active', c.dataset.cat === key);
    });
    buildPaletteBlocks();
  }

  function buildPaletteBlocks(filter) {
    const container = document.getElementById('palette-blocks');
    container.innerHTML = '';
    const cat = StudioState.getState().currentCat;
    const defs = B.ALL[cat];
    const q = (filter || '').trim().toLowerCase();

    defs.forEach(def => {
      if (q) {
        const text = (def.parts || []).map(p => p.value || '').join(' ').toLowerCase();
        if (!text.includes(q) && !def.id.includes(q)) return;
      }
      const block = Render.createBlock(def);
      block.addEventListener('mousedown', event => startPaletteDrag(event, block, def));
      container.appendChild(block);
    });
  }

  function startPaletteDrag(event, block, def) {
    // Create a fresh node + new DOM for dragging
    const node = Render.defToNode(def);
    const dragEl = block.cloneNode(true);
    // Opt-out: palette blocks are draggable, handled by dragDrop
    const dragEvt = new CustomEvent('palette-drag-start', {
      detail: { block, dragEl, node, def, event }
    });
    document.dispatchEvent(dragEvt);
  }

  // Search handling
  function initSearch() {
    const input = document.getElementById('palette-search');
    input.addEventListener('input', () => {
      buildPaletteBlocks(input.value);
    });
  }

  return { init, initSearch, selectCategory, buildPaletteBlocks };
})();
