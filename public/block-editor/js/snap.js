// Snap and drop logic for connecting blocks vertically and into C-slots.
window.SnapEngine = (function () {
  'use strict';
  const B = window.BlockDefs;

  // Find a connection point given mouse X,Y within a script canvas coordinate space.
  // Returns { mode, blockEl, slot } 
  //   mode: 'below' (connect under a block in a stack), 'cslot' (into a C-block body), 'stack' (new stack start)
  function findDropTarget(canvas, mx, my, draggingEl, ignoreStack) {
    const stackEls = canvas.querySelectorAll('.script-stack');
    let best = null;
    let bestDist = Infinity;

    stackEls.forEach(stackEl => {
      if (ignoreStack && ignoreStack.isSameNode(stackEl)) return;
      const stackRect = stackEl.getBoundingClientRect();
      const stackX = stackRect.left, stackY = stackRect.top;

      // direct children only (skip c-sub stacks)
      const blocks = Array.from(stackEl.children).filter(c => c.classList && c.classList.contains('block'));
      blocks.forEach(blockEl => {
        if (draggingEl && (draggingEl.contains(blockEl) || blockEl.contains(draggingEl))) return;
        const r = blockEl.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const dist = Math.hypot(cx - mx, cy - my);
        if (dist < bestDist) {
          bestDist = dist;
          best = { mode: 'below', stackEl, blockEl, point: { x: cx, y: r.bottom } };
        }
      });

      // C-block slots
      const cHolders = stackEl.querySelectorAll('[data-stack-holder]');
      cHolders.forEach(holder => {
        if (draggingEl && holder.contains(draggingEl)) return;
        const r = holder.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        if (mx > r.left && mx < r.right && my > r.top && my < r.bottom) {
          const dist = 0;
          if (dist < bestDist) {
            bestDist = dist;
            best = { mode: 'cslot', holder, point: { x: cx, y: cy } };
          }
        }
      });
    });

    // New stack: if over empty canvas area far from any block
    const canvasRect = canvas.getBoundingClientRect();
    const inCanvas = mx > canvasRect.left && mx < canvasRect.right && my > canvasRect.top && my < canvasRect.bottom;
    if (inCanvas && bestDist > 40) {
      const sp = canvasToScript(canvas, mx, my);
      best = { mode: 'stack', point: { sx: sp.x, sy: sp.y } };
    }

    return best;
  }

  // Convert screen coords to script canvas coords (unscaled)
  function canvasToScript(canvas, mx, my) {
    const rect = canvas.getBoundingClientRect();
    const scale = rect.width && canvas.scrollWidth ? rect.width / canvas.scrollWidth : 1;
    const sx = (mx - rect.left) / scale;
    const sy = (my - rect.top) / scale;
    return { x: sx, y: sy };
  }

  return { findDropTarget, canvasToScript };
})();
