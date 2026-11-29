// Neon Fists — all drawing: neon rooftop stage, code-drawn fighters, HUD, screens.
// Canvas 2D only, no external assets.

import { FIELD, FIGHTERS, PALETTE, FONT, TIMER_START } from './config.js';
import { makeRng } from './random.js';

const W = FIELD.width, H = FIELD.height, GY = FIELD.groundY;

// Deterministic stage decoration (fixed seed so every run looks the same).
const deco = (() => {
  const rng = makeRng(20261129);
  const stars = [];
  for (let i = 0; i < 90; i++) stars.push({ x: rng.range(0, W), y: rng.range(0, 300), r: rng.range(0.6, 1.8), tw: rng.range(0, 6.28) });
  const far = [];
  let x = -20;
  while (x < W + 40) {
    const w = rng.range(50, 110);
    far.push({ x, w, h: rng.range(120, 300), wins: [] });
    x += w + rng.range(4, 18);
  }
  const near = [];
  x = -30;
  while (x < W + 60) {
    const w = rng.range(70, 140);
    const b = { x, w, h: rng.range(60, 170), wins: [] };
    for (let wy = 12; wy < b.h - 14; wy += 18) {
      for (let wx = 8; wx < w - 12; wx += 16) {
        if (rng.chance(0.35)) b.wins.push({ x: wx, y: wy, c: rng.pick(['#f2c94c', '#22d3ee', '#ff2d78', '#f8fafc']) });
      }
    }
    near.push(b);
    x += w + rng.range(6, 22);
  }
  const bulbs = [];
  for (let i = 0; i <= 24; i++) {
    const bx = (i / 24) * W;
    const by = 92 + Math.sin((i / 24) * Math.PI) * 26;
    bulbs.push({ x: bx, y: by, c: ['#ff2d78', '#22d3ee', '#f2c94c'][i % 3] });
  }
  return { stars, far, near, bulbs };
})();

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function text(ctx, s, x, y, size, color, align = 'center', weight = 800) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

function glowText(ctx, s, x, y, size, color, blur = 18) {
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
  text(ctx, s, x, y, size, color);
  ctx.shadowBlur = blur / 2;
  text(ctx, s, x, y, size, color);
  ctx.restore();
}

// --- stage ------------------------------------------------------------------

function drawStage(ctx, game) {
  const t = game.t;
  const g = ctx.createLinearGradient(0, 0, 0, GY);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, GY + 4);
  // Moon.
  ctx.save();
  ctx.shadowColor = '#fef9c3';
  ctx.shadowBlur = 40;
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.arc(1080, 110, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(1068, 102, 28, 0, Math.PI * 2);
  ctx.fill();
  // Stars.
  for (const s of deco.stars) {
    ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.02 + s.tw));
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;
  // Far skyline.
  ctx.fillStyle = PALETTE.skylineFar;
  for (const b of deco.far) ctx.fillRect(b.x, GY - b.h - 120, b.w, b.h + 120);
  // Neon signs on far buildings.
  glowText(ctx, 'NEON', 250, 300, 34, PALETTE.neonPink, 22);
  glowText(ctx, 'BAR', 960, 260, 30, PALETTE.neonCyan, 20);
  glowText(ctx, '24H', 700, 330, 24, PALETTE.neonYellow, 16);
  // Near skyline with lit windows.
  for (const b of deco.near) {
    ctx.fillStyle = PALETTE.skylineNear;
    ctx.fillRect(b.x, GY - b.h, b.w, b.h);
    for (const wn of b.wins) {
      ctx.fillStyle = wn.c;
      ctx.globalAlpha = 0.75;
      ctx.fillRect(b.x + wn.x, GY - b.h + wn.y, 7, 9);
    }
    ctx.globalAlpha = 1;
  }
  // String lights.
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 92);
  for (let i = 1; i <= 24; i++) {
    const bx = (i / 24) * W;
    const by = 92 + Math.sin((i / 24) * Math.PI) * 26;
    ctx.lineTo(bx, by);
  }
  ctx.stroke();
  for (const b of deco.bulbs) {
    ctx.save();
    ctx.shadowColor = b.c;
    ctx.shadowBlur = 12;
    ctx.fillStyle = b.c;
    ctx.beginPath();
    ctx.arc(b.x, b.y + 6, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Rooftop floor.
  ctx.fillStyle = PALETTE.roof;
  ctx.fillRect(0, GY, W, H - GY);
  ctx.fillStyle = PALETTE.roofEdge;
  ctx.fillRect(0, GY, W, 6);
  ctx.fillStyle = '#1e2436';
  for (let x = 20; x < W; x += 90) ctx.fillRect(x, GY + 34, 46, 4);
  // Props: AC unit left, antenna right, vent.
  ctx.fillStyle = '#39415c';
  ctx.fillRect(36, GY - 46, 84, 46);
  ctx.fillStyle = '#4b5878';
  ctx.fillRect(48, GY - 38, 60, 6);
  ctx.fillRect(48, GY - 26, 60, 6);
  ctx.strokeStyle = '#4b5878';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(1210, GY);
  ctx.lineTo(1210, GY - 120);
  ctx.moveTo(1180, GY - 96);
  ctx.lineTo(1240, GY - 96);
  ctx.stroke();
  ctx.fillStyle = '#ff2d78';
  ctx.beginPath();
  ctx.arc(1210, GY - 126, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#39415c';
  ctx.fillRect(1120, GY - 22, 60, 22);
}

// --- fighters ---------------------------------------------------------------

function drawPortrait(ctx, charIdx, x, y, r) {
  const c = FIGHTERS[charIdx];
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#1e2436';
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.fillStyle = c.skin;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = c.color;
  ctx.fillRect(x - r * 0.62, y - r * 0.62, r * 1.24, r * 0.34);
  if (charIdx === 3) {
    ctx.fillStyle = c.dark;
    ctx.fillRect(x - r * 0.62, y + r * 0.05, r * 1.24, r * 0.3);
  }
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(x - r * 0.22, y - r * 0.05, r * 0.08, 0, Math.PI * 2);
  ctx.arc(x + r * 0.22, y - r * 0.05, r * 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = c.color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
}

function drawFighter(ctx, f, t) {
  const c = FIGHTERS[f.charIdx];
  const s = c.scale;
  const bob = f.state === 'idle' ? Math.sin(t * 0.09 + f.charIdx) * 2 : 0;
  const flash = f.flash > 0;
  ctx.save();
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(f.x, GY + 8, 42 * s, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.translate(f.x, f.y - bob);
  ctx.scale(f.facing * s, s);

  // Lying poses (knockdown / KO) drawn horizontally.
  if (f.state === 'knockdown' || f.state === 'ko') {
    ctx.rotate(f.facing > 0 ? -0.12 : 0.12);
    ctx.fillStyle = flash ? '#ffffff' : c.dark;
    rr(ctx, -52, -16, 104, 26, 12);
    ctx.fill();
    ctx.fillStyle = c.skin;
    ctx.beginPath();
    ctx.arc(58, -4, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c.color;
    ctx.fillRect(46, -16, 14, 8);
    limb(ctx, -40, -2, -58, -22, 7, c.skin);
    limb(ctx, 30, -2, 52, -20, 7, c.skin);
    limb(ctx, -20, 6, -46, 14, 8, c.dark);
    limb(ctx, -14, 6, -30, 18, 8, c.dark);
    if (f.state === 'ko') {
      // Dizzy stars.
      ctx.fillStyle = '#fde047';
      for (let i = 0; i < 3; i++) {
        const a = t * 0.12 + (i * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.arc(58 + Math.cos(a) * 22, -26 + Math.sin(a) * 8, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    return;
  }

  // Special aura.
  if (f.state === 'special') {
    ctx.save();
    ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 0.5);
    ctx.shadowColor = c.color;
    ctx.shadowBlur = 30;
    ctx.strokeStyle = c.color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -56, 62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const lean = f.state === 'hurt' ? -0.22 : f.state === 'punch' ? 0.14 : f.state === 'kick' ? -0.12 : f.state === 'block' ? 0.1 : 0;
  const crouch = f.state === 'block' ? 12 : f.state === 'win' ? -4 : 0;
  const hipY = -58 + crouch;
  const shoulderY = -88 + crouch;
  const headY = -100 + crouch;
  const walkSwing = f.state === 'walk' ? Math.sin(f.stateT * 0.35) * 14 : 0;
  const jumpTuck = f.state === 'jump' || f.state === 'jumpkick';

  ctx.rotate(lean);
  const body = flash ? '#ffffff' : c.color;
  const pants = flash ? '#ffffff' : c.dark;

  // Back leg, front leg.
  if (jumpTuck) {
    limb(ctx, 0, hipY, -14, hipY + 26, 9, pants);
    limb(ctx, -14, hipY + 26, 6, hipY + 34, 8, pants);
    limb(ctx, 0, hipY, 16, hipY + 22, 9, pants);
    limb(ctx, 16, hipY + 22, 26, hipY + 12, 8, pants);
  } else if (f.state === 'kick' || f.state === 'jumpkick') {
    limb(ctx, 0, hipY, -12, 0, 9, pants);
    limb(ctx, -12, 0, -16, 0, 8, pants);
    // Extended front leg.
    limb(ctx, 0, hipY, 44, hipY - 14, 10, pants);
    limb(ctx, 44, hipY - 14, 66, hipY - 16, 9, c.accent);
  } else {
    limb(ctx, 0, hipY, -10 + walkSwing * 0.4, 0, 9, pants);
    limb(ctx, 0, hipY, 12 - walkSwing * 0.4, 0, 9, pants);
  }
  // Torso.
  ctx.fillStyle = body;
  rr(ctx, -17, shoulderY, 34, hipY - shoulderY + 6, 10);
  ctx.fill();
  // Belt / sash.
  ctx.fillStyle = c.accent;
  ctx.fillRect(-17, hipY - 4, 34, 6);
  // Head.
  ctx.fillStyle = flash ? '#ffffff' : c.skin;
  ctx.beginPath();
  ctx.arc(2, headY, 13, 0, Math.PI * 2);
  ctx.fill();
  // Hair / band / mask per character.
  if (f.charIdx === 0) {
    ctx.fillStyle = c.color;
    ctx.fillRect(-11, headY - 13, 28, 7);
    ctx.fillRect(22, headY - 8, 10, 4);
  } else if (f.charIdx === 1) {
    ctx.fillStyle = c.color;
    ctx.fillRect(-11, headY - 12, 28, 6);
    limb(ctx, -8, headY - 8, -26, headY + 2, 3, c.color);
  } else if (f.charIdx === 2) {
    ctx.fillStyle = '#3f3f46';
    ctx.beginPath();
    ctx.arc(2, headY - 4, 13, Math.PI, 0);
    ctx.fill();
  } else {
    ctx.fillStyle = c.dark;
    ctx.fillRect(-11, headY + 2, 28, 9);
    ctx.fillStyle = c.accent;
    ctx.fillRect(10, headY - 10, 22, 4);
  }
  // Eye.
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(8, headY - 1, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Arms by state.
  const guardY = shoulderY + 8;
  if (f.state === 'punch') {
    // Front arm fully extended.
    limb(ctx, 4, guardY, 44, guardY - 2, 9, c.skin);
    ctx.fillStyle = c.color;
    ctx.beginPath();
    ctx.arc(48, guardY - 2, 9, 0, Math.PI * 2);
    ctx.fill();
    limb(ctx, -2, guardY + 4, -12, guardY + 14, 8, c.skin);
  } else if (f.state === 'kick' || f.state === 'jumpkick') {
    limb(ctx, 4, guardY, -14, guardY + 16, 8, c.skin);
    limb(ctx, -2, guardY + 2, -16, guardY - 6, 8, c.skin);
  } else if (f.state === 'block') {
    limb(ctx, 4, guardY, 22, headY + 2, 9, c.skin);
    limb(ctx, -2, guardY + 4, 18, guardY + 16, 9, c.skin);
  } else if (f.state === 'hurt') {
    limb(ctx, 4, guardY, -16, guardY - 14, 8, c.skin);
    limb(ctx, -2, guardY + 4, -18, guardY + 10, 8, c.skin);
  } else if (f.state === 'win') {
    limb(ctx, 4, guardY, 16, headY - 22, 9, c.skin);
    ctx.fillStyle = c.color;
    ctx.beginPath();
    ctx.arc(17, headY - 24, 8, 0, Math.PI * 2);
    ctx.fill();
    limb(ctx, -2, guardY + 4, -12, hipY + 2, 8, c.skin);
  } else if (f.state === 'special') {
    if (f.charIdx === 0) {
      limb(ctx, 4, guardY, 14, headY - 26, 9, c.skin);
      ctx.fillStyle = c.color;
      ctx.beginPath();
      ctx.arc(15, headY - 28, 9, 0, Math.PI * 2);
      ctx.fill();
    } else if (f.charIdx === 1) {
      limb(ctx, 0, hipY, 40, hipY - 20, 9, pants);
      limb(ctx, 40, hipY - 20, 58, hipY - 22, 8, c.accent);
      limb(ctx, 0, hipY, -30, hipY - 16, 9, pants);
    } else if (f.charIdx === 2) {
      limb(ctx, 4, guardY, 22, guardY + 34, 10, c.skin);
      limb(ctx, -2, guardY + 4, -20, guardY + 34, 10, c.skin);
    } else {
      limb(ctx, 4, guardY, 40, guardY - 6, 9, c.skin);
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.arc(44, guardY - 6, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    limb(ctx, -2, guardY + 4, -12, guardY + 14, 8, c.skin);
  } else {
    // Idle / walk / jump guard.
    limb(ctx, 4, guardY, 18, guardY + 2, 8, c.skin);
    ctx.fillStyle = c.color;
    ctx.beginPath();
    ctx.arc(20, guardY + 2, 7, 0, Math.PI * 2);
    ctx.fill();
    limb(ctx, -2, guardY + 4, 10, guardY + 14, 8, c.skin);
  }
  ctx.restore();
}

// --- HUD --------------------------------------------------------------------

function healthBar(ctx, x, y, w, h, frac, displayFrac, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, x - 3, y - 3, w + 6, h + 6, 5);
  ctx.fill();
  // Recent-damage white ghost bar.
  ctx.fillStyle = '#f8fafc';
  if (flip) {
    ctx.fillRect(x + w * (1 - displayFrac), y, w * displayFrac, h);
  } else {
    ctx.fillRect(x, y, w * displayFrac, h);
  }
  const col = frac > 0.5 ? '#4ade80' : frac > 0.25 ? '#facc15' : '#ef4444';
  ctx.fillStyle = col;
  if (flip) {
    ctx.fillRect(x + w * (1 - frac), y, w * frac, h);
  } else {
    ctx.fillRect(x, y, w * frac, h);
  }
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 3);
  ctx.stroke();
}

function drawHUD(ctx, game) {
  const [a, b] = game.fighters;
  const ca = FIGHTERS[a.charIdx], cb = FIGHTERS[b.charIdx];
  // Portraits + names.
  drawPortrait(ctx, a.charIdx, 40, 44, 24);
  text(ctx, ca.name, 74, 18, 20, PALETTE.white, 'left');
  drawPortrait(ctx, b.charIdx, W - 40, 44, 24);
  text(ctx, cb.name, W - 74, 18, 20, PALETTE.white, 'right');
  // Health bars.
  healthBar(ctx, 110, 30, 430, 24, a.hp / a.maxHp, a.displayHp / a.maxHp, false);
  healthBar(ctx, W - 540, 30, 430, 24, b.hp / b.maxHp, b.displayHp / b.maxHp, true);
  // Round-win dots under each bar.
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < a.roundsWon ? '#f2c94c' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(120 + i * 22, 66, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < b.roundsWon ? '#f2c94c' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(W - 120 - i * 22, 66, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  // Timer.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, 590, 16, 100, 56, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.neonYellow;
  ctx.lineWidth = 2;
  rr(ctx, 590, 16, 100, 56, 8);
  ctx.stroke();
  text(ctx, String(game.timer), 640, 46, 36, game.timer <= 10 ? '#ef4444' : PALETTE.white);
  // Super meters.
  const superBar = (x, f, flip) => {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    rr(ctx, x - 2, 78, 304, 14, 5);
    ctx.fill();
    const full = f.super >= 100;
    ctx.fillStyle = full ? (Math.floor(game.t / 8) % 2 === 0 ? '#fde047' : '#f2c94c') : '#f59e0b';
    const w = 300 * (f.super / 100);
    if (flip) ctx.fillRect(x + 300 - w, 80, w, 10);
    else ctx.fillRect(x, 80, w, 10);
    text(ctx, 'SUPER', flip ? x + 300 : x, 104, 11, full ? '#fde047' : '#94a3b8', flip ? 'right' : 'left');
    if (full) text(ctx, 'READY — PRESS H / /', flip ? x + 300 : x, 104, 11, '#fde047', flip ? 'right' : 'left');
  };
  superBar(110, a, false);
  superBar(866, b, true);

  // Announcement.
  if (game.announce) {
    const an = game.announce;
    const p = Math.min(1, an.t / 10);
    const scale = 1 + (1 - p) * 0.6;
    ctx.save();
    ctx.translate(640, 300);
    ctx.scale(scale, scale);
    ctx.globalAlpha = an.t > an.dur - 12 ? Math.max(0, (an.dur - an.t) / 12) : 1;
    glowText(ctx, an.text, 0, 0, 84, an.text === 'K.O.!' ? '#ff2d78' : '#ffffff', 30);
    if (an.sub) text(ctx, an.sub, 0, 56, 26, '#f2c94c');
    ctx.restore();
  }
  if (game.paused) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(0, 0, W, H);
    glowText(ctx, 'PAUSED', 640, 340, 64, PALETTE.neonCyan, 24);
    text(ctx, 'Esc to resume', 640, 400, 20, PALETTE.white);
  }
}

// --- screens ----------------------------------------------------------------

function drawTitle(ctx, game) {
  drawStage(ctx, game);
  ctx.fillStyle = 'rgba(5,8,20,0.45)';
  ctx.fillRect(0, 0, W, H);
  const pulse = 0.75 + 0.25 * Math.sin(game.t * 0.06);
  ctx.save();
  ctx.globalAlpha = pulse;
  glowText(ctx, 'NEON', 640, 200, 120, PALETTE.neonPink, 36);
  glowText(ctx, 'FISTS', 640, 310, 120, PALETTE.neonCyan, 36);
  ctx.restore();
  text(ctx, 'TWO-PLAYER FIGHTING  ·  BEST OF 3 ROUNDS', 640, 400, 22, PALETTE.neonYellow);
  // Controls.
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  rr(ctx, 340, 440, 600, 130, 12);
  ctx.fill();
  text(ctx, 'P1  A/D move · W jump · S block · F punch · G kick · H special', 640, 472, 19, '#e2e8f0');
  text(ctx, 'P2  ←/→ move · ↑ jump · ↓ block · , punch · . kick · / special', 640, 504, 19, '#e2e8f0');
  text(ctx, 'No second player? P2 joins on any P2 key — or the CPU takes over.', 640, 538, 16, '#94a3b8');
  if (Math.floor(game.t / 30) % 2 === 0) {
    glowText(ctx, 'PRESS ENTER', 640, 620, 30, PALETTE.white, 16);
  }
}

function drawSelect(ctx, game) {
  drawStage(ctx, game);
  ctx.fillStyle = 'rgba(5,8,20,0.55)';
  ctx.fillRect(0, 0, W, H);
  glowText(ctx, 'CHOOSE YOUR FIGHTER', 640, 84, 44, PALETTE.white, 20);
  text(ctx, 'P1: A/D to move · F to confirm      P2: ←/→ to move · , to confirm', 640, 128, 18, '#cbd5e1');
  const cardW = 230, cardH = 430, gap = 24;
  const x0 = (W - (cardW * 4 + gap * 3)) / 2;
  game.selectCards = [];
  for (let i = 0; i < 4; i++) {
    const c = FIGHTERS[i];
    const x = x0 + i * (cardW + gap);
    const y = 160;
    game.selectCards.push({ x, y, w: cardW, h: cardH });
    const p1Here = game.p1Sel === i, p2Here = game.p2Sel === i;
    const picked = (game.p1Confirmed && p1Here) || (game.p2Confirmed && p2Here);
    ctx.fillStyle = 'rgba(10,14,30,0.85)';
    rr(ctx, x, y, cardW, cardH, 14);
    ctx.fill();
    ctx.strokeStyle = picked ? c.color : (p1Here || p2Here ? '#ffffff' : '#334155');
    ctx.lineWidth = p1Here || p2Here ? 4 : 2;
    rr(ctx, x, y, cardW, cardH, 14);
    ctx.stroke();
    // Fighter preview (idle pose).
    const preview = { charIdx: i, x: x + cardW / 2, y: y + 250, facing: 1, state: 'idle', stateT: 0, flash: 0 };
    ctx.save();
    ctx.translate(0, 0);
    drawFighter(ctx, preview, game.t);
    ctx.restore();
    text(ctx, c.name, x + cardW / 2, y + 300, 34, c.color);
    text(ctx, c.title, x + cardW / 2, y + 328, 16, '#cbd5e1');
    text(ctx, `★ ${c.special}`, x + cardW / 2, y + 352, 15, PALETTE.neonYellow);
    // Stat bars.
    const stats = [['SPD', c.spd], ['PWR', c.pwr], ['RNG', c.rng]];
    stats.forEach(([label, v], si) => {
      const sy = y + 378 + si * 16;
      text(ctx, label, x + 24, sy, 12, '#94a3b8', 'left');
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x + 64, sy - 5, 140, 10);
      ctx.fillStyle = c.color;
      ctx.fillRect(x + 64, sy - 5, 140 * (v / 5), 10);
    });
    // Cursors.
    if (p1Here) {
      ctx.fillStyle = '#ff2d78';
      rr(ctx, x + 8, y + 8, 44, 26, 6);
      ctx.fill();
      text(ctx, 'P1', x + 30, y + 21, 16, '#ffffff');
    }
    if (p2Here) {
      ctx.fillStyle = '#22d3ee';
      rr(ctx, x + cardW - 52, y + 8, 44, 26, 6);
      ctx.fill();
      text(ctx, 'P2', x + cardW - 30, y + 21, 16, '#0f172a');
    }
    if (picked) {
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      rr(ctx, x, y, cardW, cardH, 14);
      ctx.fill();
      glowText(ctx, 'READY', x + cardW / 2, y + cardH / 2, 30, '#4ade80', 14);
    }
  }
  if (game.selectMsg) {
    glowText(ctx, game.selectMsg, 640, 600, 26, '#ef4444', 14);
  }
  if (game.p1Confirmed && game.p2Confirmed) {
    text(ctx, 'FIGHT!', 640, 640, 28, PALETTE.neonYellow);
  } else {
    text(ctx, 'Click a card to pick · FIGHT starts when both players confirm', 640, 640, 16, '#94a3b8');
  }
}

function drawMatchEnd(ctx, game) {
  drawStage(ctx, game);
  for (const f of game.fighters) drawFighter(ctx, f, game.t);
  ctx.fillStyle = 'rgba(5,8,20,0.5)';
  ctx.fillRect(0, 0, W, 240);
  const w = game.fighters[game.matchWinner];
  const c = FIGHTERS[w.charIdx];
  glowText(ctx, `${c.name} WINS!`, 640, 110, 72, c.color, 28);
  text(ctx, `${c.title} takes the match ${w.roundsWon}–${game.fighters[1 - game.matchWinner].roundsWon}`, 640, 170, 22, PALETTE.white);
  if (Math.floor(game.t / 30) % 2 === 0) {
    text(ctx, 'Press R for a rematch', 640, 210, 20, PALETTE.neonYellow);
  }
}

// --- main draw --------------------------------------------------------------

export function draw(ctx, game) {
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  if (game.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  }
  switch (game.screen) {
    case 'title':
      drawTitle(ctx, game);
      break;
    case 'select':
      drawSelect(ctx, game);
      break;
    case 'matchEnd':
      drawMatchEnd(ctx, game);
      break;
    default: {
      drawStage(ctx, game);
      for (const f of game.fighters) drawFighter(ctx, f, game.t);
      // Sparks.
      for (const s of game.sparks) {
        ctx.globalAlpha = Math.max(0, s.life / s.max);
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      // Floating damage numbers.
      for (const f of game.floats) {
        ctx.globalAlpha = Math.max(0, f.life / 34);
        text(ctx, f.txt, f.x, f.y, 24, f.color);
      }
      ctx.globalAlpha = 1;
      drawHUD(ctx, game);
      break;
    }
  }
  ctx.restore();
}

export { drawPortrait, drawStage };
