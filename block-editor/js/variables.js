window.VariablesRenderer = (function () {
  'use strict';

  function init() {
    // refresh variable names in existing blocks' selectors
    window.addEventListener('StudioVarCreated', refreshVariableSelects);
  }

  // Called by interpreter to update the on-stage variable overlay
  function updateOnStage() {
    StageRuntime.renderVariablesOverlay();
    refreshVariableSelects();
  }

  // Refresh all <select> elements named for variable options across rendered blocks
  function refreshVariableSelects() {
    const names = Object.keys(StudioState.getVariables());
    document.querySelectorAll('#script-canvas select').forEach(sel => {
      const opts = Array.from(sel.options).map(o => o.value);
      // variable dropdowns contain 'my variable'
      if (sel.dataset.varsel) {
        const cur = sel.value;
        sel.innerHTML = '';
        names.forEach(n => {
          const o = document.createElement('option');
          o.value = n; o.textContent = n;
          sel.appendChild(o);
        });
        if (names.includes(cur)) sel.value = cur;
      }
    });
  }

  function createVariable() {
    const name = prompt('New variable name:');
    if (!name) return;
    const created = StudioState.createVariable(name);
    if (!created) { alert('Variable name is invalid.'); return; }
    // If currently in variables category, refresh palette
    document.dispatchEvent(new CustomEvent('StudioVarCreated'));
    updateOnStage();
  }

  return { init, updateOnStage, createVariable, refreshVariableSelects };
})();
