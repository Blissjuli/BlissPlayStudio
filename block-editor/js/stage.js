window.StageRuntime = (function () {
  'use strict';
  let canvas, ctx;
  let overlay;
  const STAGE_W = 480, STAGE_H = 360;
  let mouseX = 240, mouseY = 180;
  let timer = 0;
  let requestId = null;
  let costumes = {}; // spriteId -> costume index

  function init() {
    canvas = document.getElementById('stage-canvas');
    ctx = canvas.getContext('2d');
    overlay = document.getElementById('stage-overlay');

    // Track mouse over stage
    canvas.addEventListener('mousemove', e => {
      const r = canvas.getBoundingClientRect();
      const sx = (e.clientX - r.left) / r.width;
      const sy = (e.clientY - r.top) / r.height;
      mouseX = sx * STAGE_W;
      mouseY = sy * STAGE_H;
    });
    canvas.addEventListener('mouseleave', () => { mouseX = 240; mouseY = 180; });
  }

  function render() {
    if (!ctx) return;
    ctx.clearRect(0, 0, STAGE_W, STAGE_H);

    // Backdrop
    const bd = StudioState.getBackdrops()[StudioState.getSelectedBackdrop()];
    const bdColor = bd ? bd.color : '#cfe4ff';
    ctx.fillStyle = bdColor;
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    drawPattern(ctx, bdColor);

    // Draw all sprites
    const sprites = StudioState.getSprites();
    for (const id in sprites) {
      const spr = sprites[id];
      if (!spr.visible) continue;
      drawSprite(ctx, spr);
      drawBubble(ctx, spr);
    }

    updateSpritePanelInputs();
  }

  function drawPattern(ctx, baseColor) {
    // subtle ground line
    ctx.strokeStyle = 'rgba(0,0,0,0.06)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 300);
    ctx.lineTo(480, 300);
    ctx.stroke();
  }

  function drawSprite(ctx, spr) {
    const scale = spr.size / 100;
    const size = 40 * scale;
    ctx.save();
    ctx.translate(spr.x, spr.yTop);
    ctx.rotate((spr.direction * Math.PI) / 180);
    // body
    ctx.beginPath();
    ctx.arc(0, 0, size, 0, Math.PI * 2);
    ctx.fillStyle = spr.color;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.stroke();
    // eyes
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-size * 0.32, -size * 0.2, size * 0.28, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(size * 0.32, -size * 0.2, size * 0.28, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1f2430';
    ctx.beginPath(); ctx.arc(-size * 0.32, -size * 0.2, size * 0.13, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(size * 0.32, -size * 0.2, size * 0.13, 0, Math.PI * 2); ctx.fill();
    // smile
    ctx.strokeStyle = '#1f2430';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, size * 0.08, size * 0.3, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    // direction indicator
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.moveTo(size * 0.5, 0);
    ctx.lineTo(size * 0.15, -size * 0.2);
    ctx.lineTo(size * 0.15, size * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // ---- Bubbles ----
  let bubbles = {}; // spriteId -> {text, type}

  function bubble(spr, text, visible) {
    if (visible) bubbles[spr.id] = { text: text, type: 'say' };
    else delete bubbles[spr.id];
  }
  function clearBubbles() { bubbles = {}; }

  function drawBubble(ctx, spr) {
    const b = bubbles[spr.id];
    if (!b) return;
    const scale = spr.size / 100;
    const size = 40 * scale;
    const bx = spr.x, by = spr.yTop - size - 8;
    ctx.font = '12px ' + 'sans-serif';
    const text = b.text;
    const tw = Math.min(160, ctx.measureText(text).width + 16);
    const thh = 22;
    const rx = bx - tw / 2;
    const ry = by - thh;
    // clamp
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = 'rgba(0,0,0,0.15)';
    ctx.lineWidth = 1;
    roundRect(ctx, rx, ry, tw, thh, 8);
    ctx.fill();
    ctx.stroke();
    // tail
    ctx.beginPath();
    ctx.moveTo(bx - 4, by);
    ctx.lineTo(bx + 4, by);
    ctx.lineTo(bx, by + 4);
    ctx.closePath();
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.fillStyle = '#1f2430';
    ctx.fillText(text, rx + 8, ry + 15);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // ---- Costumes ----
  function changeCostume(spr) {
    costumes[spr.id] = (costumes[spr.id] || 0) + 1;
  }
  function setCostume(spr, name) {
    costumes[spr.id] = name === 'costume2' ? 1 : 0;
  }

  // ---- Sound (web audio) ----
  let audioCtx = null;
  function ensureAudio() {
    if (!audioCtx) {
      try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  }

  function playSound(name) {
    ensureAudio();
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    let freq = 440, dur = 0.15, type = 'sine';
    if (name === 'meow') { freq = 523; dur = 0.2; type = 'triangle'; }
    else if (name === 'pop') { freq = 660; dur = 0.1; type = 'square'; }
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(50, freq * 0.5), audioCtx.currentTime + dur);
    osc.type = type;
    gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.start();
    osc.stop(audioCtx.currentTime + dur);
  }

  // ---- Reset ----
  function resetAll() {
    clearBubbles();
    timer = 0;
  }

  // ---- Variable overlay ----
  function renderVariablesOverlay() {
    const vars = StudioState.getVariables();
    let html = '';
    for (const name in vars) {
      if (!vars[name].onStage) continue;
      html += '<div class="stage-var" data-var="' + name + '">' +
        name + ': <span>' + vars[name].value + '</span></div>';
    }
    if (overlay) overlay.innerHTML = html;
  }

  function updateOnStage() {
    renderVariablesOverlay();
  }

  // Update sprite panel inputs after render
  function updateSpritePanelInputs() {
    const spr = StudioState.getSprite(StudioState.getState().selectedSpriteId);
    if (!spr) return;
    const x = document.getElementById('sprite-x');
    if (x && document.activeElement !== x) {
      x.value = Math.round((spr.x - 240) * 10) / 10;
    }
    const y = document.getElementById('sprite-y');
    if (y && document.activeElement !== y) {
      y.value = Math.round((180 - spr.yTop) * 10) / 10;
    }
  }

  // Main anim loop - continuously re-render stage
  function startAnimLoop() {
    function frame() {
      requestId = requestAnimationFrame(frame);
      render();
    }
    requestId = requestAnimationFrame(frame);
  }

  return {
    init, render, startAnimLoop,
    bubble, clearBubbles,
    changeCostume, setCostume, playSound,
    resetAll, renderVariablesOverlay, updateOnStage,
    get mouseX() { return mouseX; },
    get mouseY() { return mouseY; }
  };
})();
