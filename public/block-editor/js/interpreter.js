window.Interpreter = (function () {
  'use strict';
  const B = window.BlockDefs;
  const Render = window.BlockRender;

  let running = false;
  let stopRequested = false;
  let threads = [];

  function isRunning() { return running; }

  function stopAll() {
    stopRequested = true;
    running = false;
    threads.forEach(t => { t.dead = true; });
    threads = [];
    StageRuntime.clearBubbles();
  }

  // ---------- Public entry points ----------

  function fireHat(hatId) {
    if (stopRequested) return;
    const sprites = StudioState.getSprites();
    for (const id in sprites) {
      const spr = sprites[id];
      stacksForSprite(spr).forEach(stack => {
        if (stack[0].defId === hatId) {
          startThread(spr, stack);
        }
      });
    }
  }

  function broadcast(msg) {
    if (stopRequested) return;
    const sprites = StudioState.getSprites();
    for (const id in sprites) {
      const spr = sprites[id];
      stacksForSprite(spr).forEach(stack => {
        if (stack[0].defId === 'receive' && stack[0].values.p0 === msg) {
          startThread(spr, stack);
        }
      });
    }
  }

  function stacksForSprite(spr) {
    const out = [];
    spr.scripts.forEach(s => { if (s.blocks.length) out.push(s.blocks.slice()); });
    return out;
  }

  function startThread(spr, stack) {
    const thread = { sprite: spr, dead: false };
    threads.push(thread);
    runStackAsync(spr, stack, thread).then(() => {
      removeThread(thread);
    });
  }

  function removeThread(thread) {
    const idx = threads.indexOf(thread);
    if (idx >= 0) threads.splice(idx, 1);
    if (threads.length === 0 && running) {
      running = false;
      StageRuntime.clearBubbles();
    }
  }

  function greenFlag() {
    stopAll();
    stopRequested = false;
    running = true;
    StageRuntime.resetAll();
    const sprites = StudioState.getSprites();
    for (const id in sprites) {
      const spr = sprites[id];
      stacksForSprite(spr).forEach(stack => {
        if (stack[0].defId === 'greenFlag') {
          startThread(spr, stack);
        }
      });
    }
    return running;
  }

  // ---------- Recursive async executor ----------

  async function runStackAsync(spr, stack, thread) {
    const flat = [];
    (function flatten(list) {
      list.forEach(n => {
        flat.push(n);
        if (n._fallbackChain && n._fallbackChain.length) flatten(n._fallbackChain);
      });
    })(stack);
    stack = flat;
    for (let i = 0; i < stack.length; i++) {
      if (thread.dead || stopRequested) return false;
      const node = stack[i];
      const def = Render.defFor(node.defId);
      if (!def) continue;
      if (def.shape === B.C) {
        try { await runCBlock(spr, node, thread); } catch (e) { return false; }
      } else {
        try { await execBlock(spr, node); } catch (e) { return false; }
      }
      if (thread.dead || stopRequested) return false;
    }
    return true;
  }

  async function runCBlock(spr, node, thread) {
    const sub = node.children && node.children[0] ? node.children[0].slice() : [];
    switch (node.defId) {
      case 'forever':
        while (!thread.dead && !stopRequested) {
          const ok = await runStackAsync(spr, sub, thread);
          if (!ok) return;
        }
        break;
      case 'repeat': {
        const n = Math.max(0, numVal(node, 'p0'));
        for (let i = 0; i < n; i++) {
          if (thread.dead || stopRequested) return;
          const ok = await runStackAsync(spr, sub, thread);
          if (!ok) return;
        }
        break;
      }
      case 'ifThen': {
        if (evalCond(node, 'p0')) {
          await runStackAsync(spr, sub, thread);
        }
        break;
      }
      case 'repeatUntil': {
        while (!evalCond(node, 'p0') && !thread.dead && !stopRequested) {
          const ok = await runStackAsync(spr, sub, thread);
          if (!ok) return;
        }
        break;
      }
      default:
        break;
    }
  }

  function evalCond(node, vkey) {
    const v = node.values[vkey];
    if (v === undefined) return true;
    if (typeof v === 'boolean') return v;
    if (typeof v === 'number') return v !== 0;
    return Boolean(v);
  }

  function numVal(node, key, def) {
    let v = node.values[key];
    if (v === undefined) v = def !== undefined ? def : 10;
    let n = parseFloat(v);
    if (isNaN(n)) n = 0;
    return n;
  }

  // ---------- Async block execution ----------

  function wait(ms) { return new Promise(res => setTimeout(res, ms)); }

  // Animate a callback over seconds; yields per frame
  async function animate(seconds, updater) {
    const ms = Math.max(50, seconds * 1000);
    const steps = Math.ceil(ms / 16);
    for (let i = 1; i <= steps; i++) {
      if (stopRequested) return;
      await wait(16);
      updater(i / steps);
    }
    updater(1);
  }

  async function execBlock(spr, node) {
    const def = Render.defFor(node.defId);
    if (!def) return;
    switch (node.defId) {
      case 'move': {
        const st = numVal(node, 'p0');
        const rad = (normDir(spr.direction) * Math.PI) / 180;
        const dx = st * Math.sin(rad), dy = -st * Math.cos(rad);
        const sx = spr.x, sy = spr.yTop;
        await animate(0.15, pr => { spr.x = sx + dx * pr; spr.yTop = sy + dy * pr; });
        break;
      }
      case 'turnRight': spr.direction = normDir(spr.direction - numVal(node, 'p0')); break;
      case 'turnLeft': spr.direction = normDir(spr.direction + numVal(node, 'p0')); break;
      case 'goTo': {
        const t = node.values.p0;
        if (t === 'random position') { spr.x = Math.random() * 480; spr.yTop = Math.random() * 360; }
        else { spr.x = 240; spr.yTop = 180; }
        break;
      }
      case 'goToXY': spr.x = numVal(node, 'p0'); spr.yTop = 360 - numVal(node, 'p1'); break;
      case 'glideTo': {
        const secs = Math.max(0.1, numVal(node, 'p0'));
        const sx = spr.x, sy = spr.yTop, tx = Math.random() * 480, ty = Math.random() * 360;
        await animate(secs, pr => { spr.x = sx + (tx - sx) * pr; spr.yTop = sy + (ty - sy) * pr; });
        break;
      }
      case 'glideToXY': {
        const secs = Math.max(0.1, numVal(node, 'p0'));
        const tx = numVal(node, 'p1'), ty = 360 - numVal(node, 'p2');
        const sx = spr.x, sy = spr.yTop;
        await animate(secs, pr => { spr.x = sx + (tx - sx) * pr; spr.yTop = sy + (ty - sy) * pr; });
        break;
      }
      case 'pointDir': spr.direction = normDir(numVal(node, 'p0')); break;
      case 'pointTowards': {
        const t = node.values.p0;
        if (t === 'mouse-pointer') {
          const mx = StageRuntime.mouseX, my = StageRuntime.mouseY;
          spr.direction = angleBetween(spr.x, spr.yTop, mx, my);
        }
        break;
      }
      case 'changeX': { const dx = numVal(node, 'p0'); const sx = spr.x; await animate(0.12, pr => { spr.x = sx + dx * pr; }); break; }
      case 'setX': spr.x = numVal(node, 'p0'); break;
      case 'changeY': { const dy = numVal(node, 'p0'); const sy = spr.yTop; await animate(0.12, pr => { spr.yTop = sy - dy * pr; }); break; }
      case 'setY': spr.yTop = 360 - numVal(node, 'p0'); break;
      case 'bounce': {
        if (spr.x <= 10 || spr.x >= 470) { spr.direction = normDir(180 - spr.direction); spr.x = Math.min(470, Math.max(10, spr.x)); }
        if (spr.yTop <= 10 || spr.yTop >= 350) { spr.direction = normDir(-spr.direction); spr.yTop = Math.min(350, Math.max(10, spr.yTop)); }
        break;
      }
      case 'say': {
        StageRuntime.bubble(spr, node.values.p0 || '', true);
        await wait(1500);
        StageRuntime.bubble(spr, '', false);
        break;
      }
      case 'think': {
        StageRuntime.bubble(spr, '💭 ' + (node.values.p0 || ''), true);
        await wait(2000);
        StageRuntime.bubble(spr, '', false);
        break;
      }
      case 'show': spr.visible = true; break;
      case 'hide': spr.visible = false; break;
      case 'changeSize': spr.size += numVal(node, 'p0'); break;
      case 'setSize': spr.size = numVal(node, 'p0'); break;
      case 'nextCostume': StageRuntime.changeCostume(spr); break;
      case 'switchCostume': StageRuntime.setCostume(spr, node.values.p0); break;
      case 'playSound': StageRuntime.playSound(node.values.p0); break;
      case 'playSoundWait': await wait(600); break;
      case 'wait': await wait(Math.max(50, numVal(node, 'p0') * 1000)); break;
      case 'waitUntil': {
        while (!evalCond(node, 'p0') && !stopRequested) await wait(16);
        break;
      }
      case 'broadcast': broadcast(node.values.p0); break;
      case 'changeVar': {
        const name = node.values.p0 || 'my variable';
        StudioState.setVariable(name, StudioState.getVariable(name) + numVal(node, 'p1'));
        VariablesRenderer.updateOnStage();
        break;
      }
      case 'setVar': {
        const name = node.values.p0 || 'my variable';
        StudioState.setVariable(name, numVal(node, 'p1'));
        VariablesRenderer.updateOnStage();
        break;
      }
      case 'stop': {
        const mode = node.values.p0 || 'all';
        if (mode === 'all') { stopAll(); return; }
        else if (mode === 'this script') { throw new Error('STOP_SCRIPT'); }
        break;
      }
      default: break;
    }
  }

  function angleBetween(x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y1 - y2;
    const deg = Math.atan2(dy, dx) * 180 / Math.PI;
    return normDir(90 - deg);
  }

  function normDir(d) {
    let x = ((d % 360) + 360) % 360;
    // Scratch uses 0=up; we represent direction where 90=right
    return x;
  }

  return { greenFlag, stopAll, isRunning, broadcast, fireHat };
})();
