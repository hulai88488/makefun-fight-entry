// Neon Fists — screenshot presets (?shot=start|play|end). Each sets the game to a
// fixed, deterministic state; main.js renders it twice, then sets window.__shotReady.

import { FIELD, FIGHTERS } from './config.js';
import { setAnnounce } from './world.js';

function setFighter(f, x, state, opts = {}) {
  f.x = x;
  f.y = FIELD.groundY;
  f.vx = 0; f.vy = 0;
  f.onGround = true;
  f.state = state;
  f.stateT = opts.stateT ?? 6;
  f.hp = opts.hp ?? FIGHTERS[f.charIdx].hp;
  f.maxHp = FIGHTERS[f.charIdx].hp;
  f.displayHp = f.hp;
  f.super = opts.super ?? 0;
  f.roundsWon = opts.roundsWon ?? 0;
  f.facing = opts.facing ?? 1;
  f.attack = opts.attack ?? null;
  f.attackHit = false;
  f.blocking = false;
}

export function applyShot(game, name) {
  if (name === 'start') {
    game.screen = 'select';
    game.p1Sel = 0; // Ash
    game.p2Sel = 1; // Kiko
    game.p1Confirmed = false;
    game.p2Confirmed = false;
    game.selectMsg = null;
    return;
  }
  if (name === 'play') {
    game.screen = 'fight';
    game.round = 1;
    game.timerFrames = 60 * 60;
    game.timer = 60;
    game.paused = false;
    game.hitstop = 0;
    game.shake = 4;
    const [a, b] = game.fighters;
    a.charIdx = 0; b.charIdx = 1;
    setFighter(a, 560, 'punch', { hp: 68, super: 64, roundsWon: 1, facing: 1, stateT: 6,
      attack: { kind: 'punch', t: 6, data: { startup: 4, active: 4, recover: 8 } } });
    setFighter(b, 720, 'punch', { hp: 55, super: 82, roundsWon: 0, facing: -1, stateT: 6,
      attack: { kind: 'punch', t: 6, data: { startup: 4, active: 4, recover: 8 } } });
    game.sparks = [
      { x: 640, y: 520, vx: 2, vy: -3, life: 12, max: 14, color: '#fde047', size: 7 },
      { x: 628, y: 508, vx: -3, vy: -2, life: 10, max: 14, color: '#ffffff', size: 5 },
      { x: 652, y: 528, vx: 3, vy: 1, life: 11, max: 14, color: '#ff2d78', size: 6 },
      { x: 640, y: 500, vx: -1, vy: -4, life: 12, max: 14, color: '#fde047', size: 4 },
    ];
    game.floats = [{ x: 700, y: 470, txt: '5', life: 28, color: '#ffffff' }];
    game.firstHitDone = true;
    game.announce = null;
    return;
  }
  if (name === 'end') {
    game.screen = 'matchEnd';
    game.round = 2;
    game.matchWinner = 0;
    const [a, b] = game.fighters;
    a.charIdx = 0; b.charIdx = 1;
    setFighter(a, 480, 'win', { hp: 42, super: 20, roundsWon: 2, facing: 1, stateT: 20 });
    setFighter(b, 820, 'ko', { hp: 0, super: 60, roundsWon: 0, facing: -1, stateT: 30 });
    game.sparks = [];
    game.floats = [];
    setAnnounce(game, 'ASH WINS!', '', 100000);
    return;
  }
}
