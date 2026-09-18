window.StudioState = (function () {
  'use strict';

  let state = {
    currentCat: 'motion',
    zoom: 1,
    selectedSpriteId: 'sprite1',
    selectedBackdropId: 'backdrop1',
    running: false,
    projectName: 'My Project',
    totalBlocks: 0
  };

  // Sprites: each sprite has x (canvas coords, 0-480), y (inverted, 0 top)
  // We store logical y where positive = up. Internally we use a base coordinate.
  // Sprite: { id, name, color, x (px center, 0-480), yTop (px from top), size (%), 
  //          direction (deg), visible, scripts: [stack objects] }
  let sprites = {
    sprite1: {
      id: 'sprite1',
      name: 'Sprite',
      color: '#4f7ce0',
      x: 240,
      yTop: 180,
      size: 100,
      direction: 90,
      visible: true,
      scripts: []
    }
  };

  let backdrops = {
    backdrop1: { id: 'backdrop1', name: 'Backdrop 1', color: '#cfe4ff' }
  };

  let variables = {
    'my variable': { value: 0, onStage: true }
  };

  // Selected backdrop (module-scoped)
  let selectedBackdropId2 = 'backdrop1';

  // Category being used for new variable blocks, etc.
  let snapDbId = 0;

  function uid(prefix) {
    snapDbId += 1;
    return (prefix || 'id') + '_' + Date.now().toString(36) + '_' + snapDbId;
  }

  function getSprites() { return sprites; }
  function getSprite(id) { return sprites[id]; }
  function addSprite(optional) {
    const count = Object.keys(sprites).length + 1;
    const colors = ['#e37b4f', '#4fce8b', '#d65bbf', '#5bbfd6', '#b6c34f', '#8a5bd6'];
    const id = 'sprite' + count;
    const spr = {
      id: id,
      name: optional && optional.name ? optional.name : 'Sprite' + count,
      color: optional && optional.color ? optional.color : colors[(count - 2) % colors.length],
      x: 240,
      yTop: 180,
      size: 100,
      direction: 90,
      visible: true,
      scripts: []
    };
    sprites[id] = spr;
    return spr;
  }
  function removeSprite(id) {
    if (Object.keys(sprites).length <= 1) return;
    delete sprites[id];
  }

  function getBackdrops() { return backdrops; }
  function addBackdrop(color, name) {
    const count = Object.keys(backdrops).length + 1;
    const id = 'backdrop' + count;
    const bd = {
      id: id,
      name: name || ('Backdrop ' + count),
      color: color || '#cfe4ff'
    };
    backdrops[id] = bd;
    return bd;
  }

  function getVariables() { return variables; }
  function createVariable(name) {
    if (!name) return null;
    if (variables[name] === undefined) {
      variables[name] = { value: 0, onStage: true };
    }
    return name;
  }
  function getVariable(name) {
    if (variables[name] === undefined) return 0;
    return variables[name].value;
  }
  function setVariable(name, value) {
    if (variables[name] === undefined) createVariable(name);
    variables[name].value = value;
  }

  function getState() { return state; }
  function getSelectedBackdrop() { return selectedBackdropId2; }
  function setSelectedBackdrop(id) { selectedBackdropId2 = id; }

  return {
    getState, getSprites, getSprite, addSprite, removeSprite,
    getBackdrops, addBackdrop,
    getVariables, createVariable, getVariable, setVariable,
    getSelectedBackdrop, setSelectedBackdrop,
    uid
  };
})();
