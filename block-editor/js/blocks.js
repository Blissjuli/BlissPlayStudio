window.BlockRender = (function () {
  'use strict';
  const B = window.BlockDefs;

  const inputTypes = { num: true, str: true };

  function makeInput(part, defId) {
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
      input.value = '10';
      return input;
    }
    if (part.type === 'str') {
      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'block-input';
      input.value = '';
      return input;
    }
    if (part.type === 'select') {
      const select = document.createElement('select');
      (part.options || []).forEach(opt => {
        const o = document.createElement('option');
        o.value = opt;
        o.textContent = opt;
        select.appendChild(o);
      });
      return select;
    }
    if (part.type === 'flag') {
      const span = document.createElement('span');
      span.className = 'blabel flag';
      span.setAttribute('data-boolean-holder', '1');
      span.textContent = part.label || '◇';
      return span;
    }
    return null;
  }

  // Create a full block DOM element for a given definition
  function createBlock(def, opts) {
    opts = opts || {};
    const color = opts.color || B.colorOf(def.cat);
    const el = document.createElement('div');
    el.className = 'block';
    el.dataset.defId = def.id;
    el.dataset.cat = def.cat;
    el.style.setProperty('--block-color', color);
    el.style.background = color;
    el.style.borderTop = '3px solid ' + shade(color, 0.85);

    if (def.shape === B.HAT) {
      el.classList.add('hat-block');
    } else if (def.shape === B.C) {
      el.classList.add('c-block');
    } else if (def.shape === B.REPORTER) {
      el.classList.add('reporter-block');
    } else if (def.shape === B.BOOLEAN) {
      el.classList.add('boolean-block');
    } else {
      // standard stack block: has a top tab so blocks can sit below
      el.classList.add('tabbed-top');
    }

    // Header content row
    const content = document.createElement('div');
    content.className = 'block-content';
    (def.parts || []).forEach(part => {
      const node = makeInput(part, def.id);
      if (node) content.appendChild(node);
    });
    el.appendChild(content);

    // C-block body to hold nested blocks
    if (def.shape === B.C) {
      const body = document.createElement('div');
      body.className = 'c-block-body';
      body.dataset.stackHolder = '1';
      // support if/else - a secondary nesting area
      if (def.id === 'ifElse') {
        const cap = document.createElement('div');
        cap.className = 'c-block-cap';
        body.appendChild(cap);
      }
      el.appendChild(body);
      const cap = document.createElement('div');
      cap.className = 'c-block-cap';
      el.appendChild(cap);
    }

    return el;
  }

  // Build a node model from a definition (the data structure stored in scripts)
  function defToNode(def) {
    const node = { defId: def.id, cat: def.cat, shape: def.shape,
      values: {}, children: [] };
    if (def.shape === B.C) {
      node.children = [[]]; // C-blocks can have one sub-stack; ifElse could have two
    }
    (def.parts || []).forEach((part, i) => {
      if (part.type === 'num') node.values['p' + i] = 10;
      else if (part.type === 'str') node.values['p' + i] = 'Hello';
      else if (part.type === 'select') node.values['p' + i] = part.options[0];
    });
    return node;
  }

  function shade(hex, factor) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    const nr = Math.round(r * factor), ng = Math.round(g * factor), nb = Math.round(b * factor);
    return 'rgb(' + nr + ',' + ng + ',' + nb + ')';
  }

  // Render a node (and its children) into an existing DOM element (block element)
  // This rebuilds inputs to reflect node.values
  function renderNodeInto(el, node, registry) {
    const def = defFor(node.defId);
    if (!def) return;
    // Clear and rebuild content
    while (el.firstChild) el.removeChild(el.firstChild);
    const content = document.createElement('div');
    content.className = 'block-content';
    (def.parts || []).forEach((part, i) => {
      const nodeEl = makeInput(part, def.id);
      if (!nodeEl) return;
      if (node.values && node.values['p' + i] !== undefined && nodeEl.tagName) {
        if (nodeEl.tagName === 'INPUT') nodeEl.value = node.values['p' + i];
        else if (nodeEl.tagName === 'SELECT') nodeEl.value = node.values['p' + i];
      }
      content.appendChild(nodeEl);
    });
    el.appendChild(content);

    if (def.shape === B.C) {
      const body = document.createElement('div');
      body.className = 'c-block-body';
      body.dataset.stackHolder = '1';
      el.appendChild(body);
      const cap = document.createElement('div');
      cap.className = 'c-block-cap';
      el.appendChild(cap);
    }
  }

  function defFor(id) {
    for (const cat in B.ALL) {
      for (const d of B.ALL[cat]) {
        if (d.id === id) return d;
      }
    }
    return null;
  }

  return { createBlock, defToNode, renderNodeInto, defFor, shade };
})();
