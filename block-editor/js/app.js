window.App = (function () {
  'use strict';

  function init() {
    StageRuntime.init();
    StageRuntime.startAnimLoop();

    Palette.init();
    Palette.initSearch();

    ScriptingArea.init();
    SpritePanel.init();
    SpritePanel.initBackdrops();
    VariablesRenderer.init();
    UIEvents.init();

    // Variable dropdown refresh after re-render
    const origRender = ScriptingArea.renderAllStacks;
    ScriptingArea.renderAllStacks = function () {
      origRender.apply(ScriptingArea, arguments);
      refreshVarSelects();
      updateSprieInfo();
    };

    // Handle "Make a Variable" special block & "Make ..." my-blocks
    document.addEventListener('click', e => {
      const block = e.target.closest('.block');
      if (!block) return;
      const defId = block.dataset.defId;
      if (defId === 'makeVar') {
        VariablesRenderer.createVariable();
      }
    });

    // Initial variable display
    refreshVarSelects();
    StageRuntime.updateOnStage();
    SpritePanel.refreshInfo();
  }

  function refreshVarSelects() {
    if (window.VariablesRenderer) VariablesRenderer.refreshVariableSelects();
  }
  function updateSprieInfo() {
    if (window.SpritePanel) SpritePanel.refreshInfo();
  }

  document.addEventListener('DOMContentLoaded', init);
  return { init };
})();
