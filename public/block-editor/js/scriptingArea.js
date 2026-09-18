window.ScriptingArea = (function () {
  'use strict';
  const B = window.BlockDefs;
  const Render = window.BlockRender;
  const Snap = window.SnapEngine;

  let canvas;
  let activeSpriteId = null;
  let dragState = null;
  let zoom = 1;

  function init() {
    canvas = document.getElementById('script-canvas');
    syncSprite(StudioState.getState().selectedSpriteId);

    document.addEventListener('palette-drag-start', e => {
      const d = e.detail;
      startDragFromPalette(d.event, d.block, d.node);
    });

    document.getElementById('zoom-in').addEventListener('click', () => setZoom(zoom + 0.25));
    document.getElementById('zoom-out').addEventListener('click', () => setZoom(zoom - 0.25));
    document.getElementById('zoom-reset').addEventListener('click', () => setZoom(1));

    canvas.addEventListener('mousedown', e => {
      if (!e.target.closest('.block')) {
        startPan(e);
      }
    });
  }

  function isInsideBlock(el) {
    return el.closest && el.closest('.block');
  }

  function syncSprite(id) {
    activeSpriteId = id;
    renderAllStacks();
  }

  function getActiveSprite() {
    return StudioState.getSprite(activeSpriteId);
  }

  function renderAllStacks() {
    if (!canvas) return;
    canvas.innerHTML = '';
    const spr = getActiveSprite();
    if (!spr) return;

    spr.scripts.forEach(stack => {
      const stackEl = document.createElement('div');
      stackEl.className = 'script-stack';
      stackEl.__model = stack;
      const px = stack.position ? stack.position.x : 30;
      const py = stack.position ? stack.position.y : 40;
      stackEl.style.left = px + 'px';
      stackEl.style.top = py + 'px';
      renderBlocksInto(stackEl, stack.blocks);
      canvas.appendChild(stackEl);
      bindStackRenderingEvents(stackEl);
    });

    autosizeCanvas();
    updateBlockCount();
  }

  // render a list of nodes into a stack container
  function renderBlocksInto(container, blocksArr) {
    const flat = [];
    (function flatten(list) {
      list.forEach(node => {
        flat.push(node);
        if (node._fallbackChain && node._fallbackChain.length) flatten(node._fallbackChain);
      });
    })(blocksArr);

    flat.forEach(node => {
      const def = Render.defFor(node.defId);
      if (!def) return;
      const el = document.createElement('div');
      el.className = 'block';
      el.__node = node;
      const color = B.colorOf(node.cat);
      el.style.setProperty('--block-color', color);
      el.style.background = color;
      el.dataset.defId = node.defId;
      el.dataset.cat = node.cat;
      if (def.shape === B.HAT) el.classList.add('hat-block');
      else if (def.shape === B.C) {
        el.classList.add('c-block');
        el.dataset.hasCslot = '1';
      } else if (def.shape === B.REPORTER) el.classList.add('reporter-block');
      else if (def.shape === B.BOOLEAN) el.classList.add('boolean-block');
      else el.classList.add('tabbed-top');

      const content = document.createElement('div');
      content.className = 'block-content';
      (def.parts || []).forEach((part, pi) => {
        const n = makePart(part, node, pi);
        if (n) content.appendChild(n);
      });
      el.appendChild(content);

      if (def.shape === B.C) {
        const subarr = node.children && node.children[0] ? node.children[0] : [];
        const body = document.createElement('div');
        body.className = 'c-block-body';
        body.setAttribute('data-stack-holder', '1');
        const subStack = document.createElement('div');
        subStack.className = 'script-stack c-sub';
        subStack.__parentCNode = node;
        subStack.__parentHolder = body;
        renderBlocksInto(subStack, subarr);
        body.appendChild(subStack);
        el.appendChild(body);
        const cap = document.createElement('div');
        cap.className = 'c-block-cap';
        el.appendChild(cap);
      }

      container.appendChild(el);
      el.addEventListener('mousedown', e => {
        if (e.button !== 0) return;
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
        e.stopPropagation();
        startDragFromScript(e, el, node);
      });
    });
  }

  function bindStackRenderingEvents(stackEl) { /* placeholder */ }

  function makePart(part, node, pi) {
    if (part.type === 'text') {
      const s = document.createElement('span');
      s.className = 'blabel';
      s.textContent = part.value;
      return s;
    }
    if (part.type === 'num') {
      const input = document.createElement('input');
      input.type = 'number';
      input.className = 'block-input';
      input.value = node.values['p' + pi] !== undefined ? node.values['p' + pi] : 10;
      input.addEventListener('change', () => { node.values['p' + pi] = parseFloat(input.value) || 0; });
      return input;
    }
    if (part.type === 'str') {
      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'block-input';
      input.value = node.values['p' + pi] !== undefined ? node.values['p' + pi] : 'Hello';
      input.addEventListener('change', () => { node.values['p' + pi] = input.value; });
      return input;
    }
    if (part.type === 'select') {
      const select = document.createElement('select');
      (part.options || []).forEach(o => {
        const op = document.createElement('option');
        op.value = o; op.textContent = o;
        select.appendChild(op);
      });
      if ((part.options || []).includes('my variable')) select.dataset.varsel = '1';
      if (node.values['p' + pi] !== undefined) select.value = node.values['p' + pi];
      select.addEventListener('change', () => { node.values['p' + pi] = select.value; });
      return select;
    }
    if (part.type === 'flag') {
      const span = document.createElement('span');
      span.className = 'blabel flag';
      span.textContent = part.label || '◇';
      return span;
    }
    return null;
  }

  // ---------- DRAG ----------

  function makeCloneOf(sourceEl, clientX, clientY, offsetX, offsetY) {
    const clone = sourceEl.cloneNode(true);
    clone.style.position = 'absolute';
    clone.style.zIndex = '9999';
    clone.style.margin = '0';
    clone.style.pointerEvents = 'none';
    clone.style.opacity = '0.9';
    clone.classList.add('dragging');
    clone._offX = offsetX;
    clone._offY = offsetY;
    clone.style.left = (clientX - offsetX) + 'px';
    clone.style.top = (clientY - offsetY) + 'px';
    document.body.appendChild(clone);
    return clone;
  }

  function startDragFromPalette(event, sourceBlock, node) {
    const rect = sourceBlock.getBoundingClientRect();
    const clone = makeCloneOf(sourceBlock, event.clientX, event.clientY,
      event.clientX - rect.left, event.clientY - rect.top);
    startDragLoop({ node, clone, fromPalette: true });

    event.preventDefault();
    document.removeEventListener('mousemove', onDragMove);
    document.removeEventListener('mouseup', onDragEnd);
    document.addEventListener('mousemove', onDragMove);
    document.addEventListener('mouseup', onDragEnd);
  }

  function startDragFromScript(e, blockEl, node) {
    const rect = blockEl.getBoundingClientRect();
    const clone = makeCloneOf(blockEl, e.clientX, e.clientY,
      e.clientX - rect.left, e.clientY - rect.top);

    // Detach node from model and remember trailing siblings (below it)
    const trailing = detachFromModel(node);
    throttledRender();
    startDragLoop({ node, clone, fromPalette: false, trailing });

    e.preventDefault();
    document.removeEventListener('mousemove', onDragMove);
    document.removeEventListener('mouseup', onDragEnd);
    document.addEventListener('mousemove', onDragMove);
    document.addEventListener('mouseup', onDragEnd);
  }

  function detachFromModel(node) {
    const spr = getActiveSprite();
    let trailing = [];
    (function find(list) {
      const idx = list.indexOf(node);
      if (idx >= 0) {
        trailing = list.splice(idx + 1);
        list.splice(idx, 1);
        // clean empties
        return true;
      }
      for (const n of list) {
        if (n._fallbackChain) {
          const cIdx = n._fallbackChain.indexOf(node);
          if (cIdx >= 0) { n._fallbackChain.splice(cIdx, 1); return true; }
        }
        if (n.children) {
          for (const sub of n.children) {
            if (find(sub)) return true;
          }
        }
      }
      return false;
    })(spr.scripts.flatMap(s => s.blocks));
    // remove empty stacks
    spr.scripts = spr.scripts.filter(s => s.blocks.length > 0);
    return trailing;
  }

  // Helper to traverse including fallback chains
  function allNodes(list) {
    const out = [];
    (function rec(l) {
      l.forEach(n => {
        out.push(n);
        if (n._fallbackChain) rec(n._fallbackChain);
        if (n.children) n.children.forEach(sub => rec(sub));
      });
    })(list);
    return out;
  }

  let renderTimer = null;
  function throttledRender() {
    if (renderTimer) clearTimeout(renderTimer);
    renderTimer = setTimeout(() => renderAllStacks(), 0);
  }

  function startDragLoop(st) {
    dragState = st;
    dragState.dropPreview = null;
  }

  function onDragMove(e) {
    if (!dragState) return;
    const clone = dragState.clone;
    // offset already baked into position; just track
    clone.style.left = (e.clientX - (clone._offX || 0)) + 'px';
    clone.style.top = (e.clientY - (clone._offY || 0)) + 'px';
    // simpler: track last pos
    dragState.lastX = e.clientX;
    dragState.lastY = e.clientY;

    const target = Snap.findDropTarget(canvas, e.clientX, e.clientY, clone, null);
    highlightTarget(target);
  }

  function onCloneOffset() {
    // unused
  }

  function highlightTarget(target) {
    clearHighlight();
    dragState.dropPreview = null;
    if (!target) return;
    if (target.mode === 'below' && target.blockEl) {
      target.blockEl.classList.add('snap-target-hover');
      dragState.dropPreview = { mode: 'below', blockEl: target.blockEl, stackEl: target.stackEl };
    } else if (target.mode === 'cslot' && target.holder) {
      target.holder.classList.add('snap-target-hover');
      dragState.dropPreview = { mode: 'cslot', holder: target.holder, parentCNode: target.holder.dataset.cnode };
    } else if (target.mode === 'stack') {
      dragState.dropPreview = { mode: 'stack', point: target.point };
    }
  }

  function clearHighlight() {
    document.querySelectorAll('.snap-target-hover').forEach(el => el.classList.remove('snap-target-hover'));
  }

  function onDragEnd(e) {
    if (!dragState) return;
    const st = dragState;
    document.removeEventListener('mousemove', onDragMove);
    document.removeEventListener('mouseup', onDragEnd);
    if (st.clone && st.clone.parentNode) st.clone.parentNode.removeChild(st.clone);

    const node = st.node;
    // Determine drop based on preview
    let placed = false;
    if (st.dropPreview) {
      const t = st.dropPreview;
      if (t.mode === 'below') {
        placeBelow(node, t.blockEl);
        placed = true;
      } else if (t.mode === 'cslot') {
        placeIntoC(node, t.holder, t.parentCNode);
        placed = true;
      } else if (t.mode === 'stack') {
        placeAsNewStack(node, t.point);
        placed = true;
      }
    }
    if (!placed) {
      const cp = e.clientX !== undefined ? Snap.canvasToScript(canvas, e.clientX, e.clientY) : { x: 30, y: 40 };
      placeAsNewStack(node, cp);
    }

    // reattach trailing chain (blocks that were below the moved block)
    if (st.trailing && st.trailing.length) {
      node._fallbackChain = (node._fallbackChain || []).concat(st.trailing);
    }

    clearHighlight();
    dragState = null;
    renderAllStacks();
    updateBlockCount();
  }

  function placeBelow(node, targetBlockEl) {
    const spr = getActiveSprite();
    const anchorNode = targetBlockEl.__node;
    if (!anchorNode) return;
    // find anchor node's parent list and insert after it
    const result = insertAfterNode(spr.scripts, anchorNode, node);
    if (!result) {
      placeAsNewStackAtom(node, 30, 40);
    }
  }

  function insertAfterNode(scripts, anchorNode, newNode) {
    let found = false;
    (function rec(l) {
      const idx = l.indexOf(anchorNode);
      if (idx >= 0) {
        // join a fallback chain if anchor has one, else insert directly
        if (l[idx]._fallbackChain) {
          l[idx]._fallbackChain.push(newNode);
        } else {
          l.splice(idx + 1, 0, newNode);
        }
        found = true;
        return;
      }
      for (const n of l) {
        if (n._fallbackChain) rec(n._fallbackChain);
        if (n.children) n.children.forEach(sub => rec(sub));
      }
    })(scripts.flatMap(s => s.blocks));
    return found;
  }

  function placeIntoC(node, holder, parentCNodeId) {
    const spr = getActiveSprite();
    // holder is .c-block-body; find its parent .block to get __node
    const bodyEl = holder;
    const cBlockEl = bodyEl.parentElement;
    const cNode = cBlockEl ? cBlockEl.__node : null;
    if (!cNode) { placeAsNewStackAtom(node, 30, 40); return; }
    if (!cNode.children) cNode.children = [[]];
    if (!cNode.children[0]) cNode.children[0] = [];
    cNode.children[0].push(node);
  }

  function placeAsNewStack(node, point) {
    placeAsNewStackAtom(node, point.x, point.y);
  }

  function placeAsNewStackAtom(node, x, y) {
    const spr = getActiveSprite();
    spr.scripts.push({ blocks: [node], position: { x: x, y: y } });
  }

  function autosizeCanvas() {
    const w = canvas.scrollWidth || 600;
    const h = canvas.scrollHeight || 600;
    canvas.style.width = Math.max(w, 900) + 'px';
    canvas.style.height = Math.max(h, 900) + 'px';
  }

  function setZoom(z) {
    zoom = Math.min(2.5, Math.max(0.5, z));
    StudioState.getState().zoom = zoom;
    canvas.style.transform = 'scale(' + zoom + ')';
    document.getElementById('zoom-reset').textContent = Math.round(zoom * 100) + '%';
  }

  function startPan(e) {
    const workspace = document.getElementById('scripting-workspace');
    let lastX = e.clientX, lastY = e.clientY;
    function move(ev) {
      const dx = ev.clientX - lastX;
      const dy = ev.clientY - lastY;
      lastX = ev.clientX; lastY = ev.clientY;
      // pan the workspace background offset
      const bg = workspace.style.backgroundPosition;
      const m = bg.match(/(-?\d+)px (-?\d+)px/);
      const bx = m ? parseInt(m[1]) : 12;
      const by = m ? parseInt(m[2]) : 12;
      workspace.style.backgroundPosition = (bx + dx) + 'px ' + (by + dy) + 'px';
      // move all stacks
      const spr = getActiveSprite();
      spr.scripts.forEach(stack => {
        stack.position.x += dx / zoom;
        stack.position.y += dy / zoom;
      });
      renderAllStacks();
    }
    function up() {
      document.removeEventListener('mousemove', move);
      document.removeEventListener('mouseup', up);
    }
    document.addEventListener('mousemove', move);
    document.addEventListener('mouseup', up);
  }

  function updateBlockCount() {
    let count = 0;
    const spr = getActiveSprite();
    if (spr) count = allNodes(spr.scripts.flatMap(s => s.blocks)).length;
    document.getElementById('block-count').textContent = 'Blocks: ' + count;
  }

  // Public API for interpreter
  function getAllStacks() {
    const spr = getActiveSprite();
    return spr ? spr.scripts.map(s => s.blocks.slice()) : [];
  }

  return {
    init, syncSprite, getActiveSprite, renderAllStacks, setZoom,
    updateBlockCount, getAllStacks, getCanvas: () => canvas
  };
})();
