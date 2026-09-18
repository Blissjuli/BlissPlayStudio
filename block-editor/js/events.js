window.UIEvents = (function () {
  'use strict';

  function init() {
    // Green flag
    document.getElementById('btn-green-flag').addEventListener('click', () => {
      Interpreter.greenFlag();
    });

    // Stop
    document.getElementById('btn-stop').addEventListener('click', () => {
      Interpreter.stopAll();
      StageRuntime.render();
    });

    // Project name input
    const nameInput = document.getElementById('project-name');
    nameInput.addEventListener('input', () => {
      StudioState.getState().projectName = nameInput.value;
    });

    // Navbar dropdowns
    setupDropDowns();

    // Add variable button handled in palette (Make a Variable special block)
  }

  function setupDropDowns() {
    const items = document.querySelectorAll('.nav-menu-item');
    items.forEach(item => {
      const menu = makeMenu(item.dataset.menu);
      item.style.position = 'relative';
      item.appendChild(menu);
      item.addEventListener('click', e => {
        e.stopPropagation();
        const wasOpen = menu.classList.contains('open');
        closeAllMenus();
        if (!wasOpen) menu.classList.add('open');
      });
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.nav-menu-item')) closeAllMenus();
    });
  }

  function closeAllMenus() {
    document.querySelectorAll('.dropdown-menu').forEach(m => m.classList.remove('open'));
  }

  function makeMenu(kind) {
    const menu = document.createElement('div');
    menu.className = 'dropdown-menu';
    let items = [];
    if (kind === 'file') {
      items = [
        { label: 'New', fn: () => { if (confirm('Start a new project? Current work will be cleared.')) location.reload(); } },
        { label: 'Save (local)', fn: saveProject },
        { label: 'Load (local)', fn: loadProject },
        { label: 'Export JSON', fn: exportJSON }
      ];
    } else if (kind === 'edit') {
      items = [
        { label: 'Clear scripts', fn: clearScripts },
        { label: 'Reset stage vars', fn: resetVars }
      ];
    } else if (kind === 'settings') {
      items = [
        { label: 'Zoom 100%', fn: () => ScriptingArea.setZoom(1) },
        { label: 'Reset canvas', fn: resetCanvas }
      ];
    }
    items.forEach(it => {
      const div = document.createElement('div');
      div.className = 'menu-item';
      div.textContent = it.label;
      div.addEventListener('click', e => { e.stopPropagation(); it.fn(); closeAllMenus(); });
      menu.appendChild(div);
    });
    return menu;
  }

  function clearScripts() {
    const spr = ScriptingArea.getActiveSprite();
    if (spr) { spr.scripts = []; ScriptingArea.renderAllStacks(); }
  }

  function resetVars() {
    const vars = StudioState.getVariables();
    for (const k in vars) vars[k].value = 0;
    StageRuntime.updateOnStage();
    StageRuntime.render();
  }

  function resetCanvas() {
    ScriptingArea.setZoom(1);
    const spr = ScriptingArea.getActiveSprite();
    if (spr) spr.scripts.forEach(s => { s.position = { x: 30, y: 40 }; });
    ScriptingArea.renderAllStacks();
  }

  function saveProject() {
    const sprites = StudioState.getSprites();
    const backdrops = StudioState.getBackdrops();
    const variables = StudioState.getVariables();
    const data = {
      projectName: StudioState.getState().projectName,
      sprites, backdrops, variables
    };
    localStorage.setItem('blockcraft_project', JSON.stringify(data));
    alert('Project saved locally.');
  }

  function loadProject() {
    const raw = localStorage.getItem('blockcraft_project');
    if (!raw) { alert('No saved project found.'); return; }
    const data = JSON.parse(raw);
    if (data.sprites) {
      const sp = data.sprites;
      for (const k in sp) StudioState.getSprites()[k] = sp[k];
    }
    if (data.backdrops) {
      const bd = data.backdrops;
      for (const k in bd) StudioState.getBackdrops()[k] = bd[k];
    }
    if (data.variables) {
      const vs = StudioState.getVariables();
      for (const k in data.variables) vs[k] = data.variables[k];
    }
    if (data.projectName) document.getElementById('project-name').value = data.projectName;
    SpritePanel.renderList();
    SpritePanel.renderBackdrops();
    ScriptingArea.renderAllStacks();
    StageRuntime.updateOnStage();
    alert('Project loaded.');
  }

  function exportJSON() {
    const saveProjectLight = () => null;
    const sprites = StudioState.getSprites();
    const blob = new Blob([JSON.stringify({ sprites }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = StudioState.getState().projectName.replace(/\s+/g, '_') + '.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  return { init };
})();
