// Neon Fists — game loop: fixed 1/60 steps, screen switching, ?seed= / ?shot= support.
// In shot mode the preset is applied, two frames are painted, then window.__shotReady is set.

import { FIELD, STEP } from './config.js';
import { createGame, update } from './world.js';
import { draw } from './render.js';
import { createInput, attachInput, pollInput } from './input.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? '1') || 1;
const shot = params.get('shot');

const game = createGame(seed);
const input = createInput();
attachInput(input, canvas);

// Map mouse clicks to select-screen cards / fight button.
function clickToSelect(snap) {
  if (!snap.click) return;
  const { x, y } = snap.click;
  if (game.screen === 'title') return; // title click = Enter, handled by world via click
  if (game.screen === 'select' && game.selectCards) {
    for (let i = 0; i < game.selectCards.length; i++) {
      const c = game.selectCards[i];
      if (x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h) {
        snap.clickCard = i;
        return;
      }
    }
    if (game.p1Confirmed && game.p2Confirmed && y > 610 && y < 660) snap.clickFight = true;
  }
}

let acc = 0;
let last = performance.now();
let shotFrames = 0;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += dt;
  let steps = 0;
  // In shot mode the preset is frozen: render only, never advance the fight.
  while (!shot && acc >= STEP && steps < 5) {
    const snap = pollInput(input);
    clickToSelect(snap);
    update(game, snap);
    acc -= STEP;
    steps += 1;
  }
  draw(ctx, game);
  if (shot) {
    shotFrames += 1;
    if (shotFrames >= 2 && !window.__shotReady) window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

if (shot) {
  applyShot(game, shot);
  // Paint twice synchronously so the screenshot is ready fast.
  draw(ctx, game);
  draw(ctx, game);
  window.__shotReady = true;
}
requestAnimationFrame(frame);
