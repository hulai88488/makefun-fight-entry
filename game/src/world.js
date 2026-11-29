// Neon Fists — game state, physics, combat, AI. Pure logic: no DOM, no canvas,
// so Node can import it for tests. Screens: title -> select -> intro -> fight ->
// roundEnd -> (intro | matchEnd) -> select (rematch).

import {
  FIELD, TIMER_START, ROUNDS_TO_WIN, GRAVITY, FIGHTERS, ATTACKS,
  HURT_FRAMES, BLOCKSTUN_FRAMES, KNOCKDOWN_FRAMES, CHIP_DAMAGE,
  SUPER_ON_HIT, SUPER_ON_HURT, SUPER_MAX, SPECIAL_LAUNCH_VY,
} from './config.js';
import { makeRng } from './random.js';

const MIN_X = 70;
const MAX_X = FIELD.width - 70;

function makeFighter(charIdx, x, facing) {
  const c = FIGHTERS[charIdx];
  return {
    charIdx, x, y: FIELD.groundY, vx: 0, vy: 0, facing,
    hp: c.hp, maxHp: c.hp, super: 0, roundsWon: 0,
    state: 'idle', stateT: 0, onGround: true,
    blocking: false, attack: null, attackHit: false, attackId: 0,
    displayHp: c.hp, counter: false, flash: 0,
  };
}

export function createGame(seed = 1) {
  return {
    rng: makeRng(seed),
    screen: 'title',
    t: 0, // global frame counter
    p1Sel: 0, p2Sel: 1,
    p1Confirmed: false, p2Confirmed: false,
    fighters: [makeFighter(0, 420, 1), makeFighter(1, 860, -1)],
    round: 1,
    timerFrames: TIMER_START * 60,
    timer: TIMER_START,
    roundReason: null, // 'KO' | 'TIME' | 'DRAW'
    roundWinner: -1, // 0 | 1 | -1 draw
    matchWinner: -1,
    announce: null, // {text, sub, t, dur}
    introT: 0, roundEndT: 0, fightT: 0,
    hitstop: 0, shake: 0,
    sparks: [], // {x,y,vx,vy,life,max,color,size}
    floats: [], // {x,y,txt,life,color}
    firstHitDone: false,
    p2KeySeen: false, p2KeyAt: -1, aiActive: false,
    aiT: 0, aiPlan: null,
    paused: false,
    selectMsg: null, selectMsgT: 0,
    startT: 0,
  };
}

export function startMatch(game, p1Char, p2Char) {
  game.fighters = [makeFighter(p1Char, 420, 1), makeFighter(p2Char, 860, -1)];
  game.round = 1;
  game.matchWinner = -1;
  game.p2KeySeen = false;
  game.p2KeyAt = -1;
  game.aiActive = false;
  game.firstHitDone = false;
  startRound(game);
}

function startRound(game) {
  const [a, b] = game.fighters;
  a.x = 420; b.x = 860;
  a.y = b.y = FIELD.groundY;
  a.vx = b.vx = a.vy = b.vy = 0;
  a.facing = 1; b.facing = -1;
  const ca = FIGHTERS[a.charIdx], cb = FIGHTERS[b.charIdx];
  a.hp = ca.hp; b.hp = cb.hp;
  a.maxHp = ca.hp; b.maxHp = cb.hp;
  a.displayHp = a.hp; b.displayHp = b.hp;
  a.super = 0; b.super = 0;
  a.state = b.state = 'idle';
  a.stateT = b.stateT = 0;
  a.attack = b.attack = null;
  a.onGround = b.onGround = true;
  game.timerFrames = TIMER_START * 60;
  game.timer = TIMER_START;
  game.roundReason = null;
  game.roundWinner = -1;
  game.sparks.length = 0;
  game.floats.length = 0;
  game.hitstop = 0;
  game.shake = 0;
  game.fightT = 0;
  game.screen = 'intro';
  game.introT = 0;
  setAnnounce(game, `ROUND ${game.round}`, '', 75);
}

export function setAnnounce(game, text, sub, dur = 70) {
  game.announce = { text, sub, t: 0, dur };
}

function setState(f, state) {
  f.state = state;
  f.stateT = 0;
  if (state !== 'punch' && state !== 'kick' && state !== 'special' && state !== 'jumpkick') {
    f.attack = null;
    f.attackHit = false;
  }
}

function startAttack(f, kind) {
  const data = ATTACKS[kind];
  f.attack = { kind, t: 0, data };
  f.attackHit = false;
  f.attackId += 1;
  setState(f, kind === 'jumpkick' ? 'jumpkick' : kind);
}

// --- hit detection ----------------------------------------------------------

function hurtbox(f) {
  const c = FIGHTERS[f.charIdx];
  const w = c.width, h = c.height * c.scale;
  return { x0: f.x - w / 2, x1: f.x + w / 2, y0: f.y - h, y1: f.y };
}

function attackBox(f) {
  const c = FIGHTERS[f.charIdx];
  const a = f.attack;
  if (!a) return null;
  let range, y0, y1;
  if (a.kind === 'punch') { range = c.punchRange; y0 = f.y - 88; y1 = f.y - 34; }
  else if (a.kind === 'kick') { range = c.kickRange; y0 = f.y - 82; y1 = f.y - 8; }
  else if (a.kind === 'jumpkick') { range = 88; y0 = f.y - 80; y1 = f.y - 6; }
  else { range = c.specialRange; y0 = f.y - 108; y1 = f.y - 4; } // special
  const x0 = f.facing > 0 ? f.x + 8 : f.x - range;
  const x1 = f.facing > 0 ? f.x + range : f.x - 8;
  return { x0, x1, y0, y1 };
}

function boxesOverlap(a, b) {
  return a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
}

function spawnSpark(game, x, y, color, n = 10) {
  for (let i = 0; i < n; i++) {
    const ang = game.rng.range(0, Math.PI * 2);
    const sp = game.rng.range(2, 7);
    game.sparks.push({
      x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 1,
      life: 14, max: 14, color, size: game.rng.range(3, 7),
    });
  }
}

function applyHit(game, attacker, defender, dmg, kind) {
  const c = FIGHTERS[attacker.charIdx];
  const isSpecial = kind === 'special';
  const counter = defender.state === 'punch' || defender.state === 'kick' || defender.state === 'special';
  let finalDmg = dmg;
  if (counter) finalDmg = Math.round(dmg * 1.25);
  const hx = defender.x;
  const hy = defender.y - 70;

  if (defender.blocking && defender.onGround && !isSpecial) {
    // Chip damage through block.
    defender.hp = Math.max(0, defender.hp - CHIP_DAMAGE);
    defender.vx = defender.facing * 0; // pushed below by caller
    defender.x += attacker.facing * 4;
    setState(defender, 'block');
    defender.stateT = 0;
    game.floats.push({ x: hx, y: hy - 20, txt: `${CHIP_DAMAGE}`, life: 30, color: '#a5b4fc' });
    spawnSpark(game, defender.x - attacker.facing * 26, hy, '#a5b4fc', 6);
    game.hitstop = 2;
    return;
  }

  defender.hp = Math.max(0, defender.hp - finalDmg);
  attacker.super = Math.min(SUPER_MAX, attacker.super + SUPER_ON_HIT);
  defender.super = Math.min(SUPER_MAX, defender.super + SUPER_ON_HURT);
  game.floats.push({ x: hx, y: hy - 20, txt: `${finalDmg}`, life: 34, color: counter ? '#f2c94c' : '#ffffff' });
  spawnSpark(game, defender.x - attacker.facing * 26, hy, isSpecial ? '#ff2d78' : '#fde047', isSpecial ? 18 : 10);
  game.hitstop = ATTACKS[kind].hitstop;
  game.shake = ATTACKS[kind].shake;
  defender.flash = 4;

  if (!game.firstHitDone) {
    game.firstHitDone = true;
    setAnnounce(game, 'FIRST HIT', '', 55);
  }
  if (counter) setAnnounce(game, 'COUNTER!', '', 50);

  if (defender.hp <= 0) {
    setState(defender, 'ko');
    defender.vy = isSpecial ? SPECIAL_LAUNCH_VY : -4;
    defender.vx = attacker.facing * (isSpecial ? 9 : 5);
    defender.onGround = false;
    return;
  }
  if (isSpecial) {
    setState(defender, 'knockdown');
    defender.vy = SPECIAL_LAUNCH_VY;
    defender.vx = attacker.facing * 9;
    defender.onGround = false;
    return;
  }
  setState(defender, 'hurt');
  defender.vx = attacker.facing * ATTACKS[kind].knockback;
}

// --- AI ---------------------------------------------------------------------

function aiInput(game, me, foe) {
  const inp = { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };
  if (me.state === 'hurt' || me.state === 'knockdown' || me.state === 'ko' || me.state === 'win') return inp;
  const dist = Math.abs(foe.x - me.x);
  const toward = foe.x > me.x ? 'right' : 'left';
  const rng = game.rng;
  // Re-plan every ~18 frames.
  if (game.aiT <= 0 || !game.aiPlan) {
    game.aiT = 16 + rng.int(0, 14);
    const r = rng.next();
    if (dist > 170) game.aiPlan = r < 0.75 ? 'approach' : 'jump';
    else if (dist > 110) game.aiPlan = r < 0.5 ? 'approach' : (r < 0.8 ? 'punch' : 'kick');
    else game.aiPlan = r < 0.45 ? 'punch' : r < 0.75 ? 'kick' : (r < 0.85 ? 'block' : 'jump');
  }
  game.aiT -= 1;
  const plan = game.aiPlan;
  if (plan === 'approach' || plan === 'jump') inp[toward] = true;
  if (plan === 'jump') inp.jump = true;
  if (plan === 'block') inp.block = true;
  if (plan === 'punch' && me.onGround && !me.attack) inp.punch = true;
  if (plan === 'kick' && me.onGround && !me.attack) inp.kick = true;
  if (me.super >= SUPER_MAX && dist < 160 && rng.chance(0.5)) inp.special = true;
  // Sometimes block when the foe is mid-attack.
  if (foe.attack && foe.attack.t < 6 && dist < 160 && rng.chance(0.3)) inp.block = true;
  return inp;
}

// --- main update ------------------------------------------------------------

export function update(game, input) {
  game.t += 1;
  if (game.announce) {
    game.announce.t += 1;
    if (game.announce.t >= game.announce.dur) game.announce = null;
  }
  if (game.selectMsgT > 0) {
    game.selectMsgT -= 1;
    if (game.selectMsgT === 0) game.selectMsg = null;
  }
  // Particles and floats always animate.
  for (const s of game.sparks) { s.x += s.vx; s.y += s.vy; s.vy += 0.25; s.life -= 1; }
  game.sparks = game.sparks.filter((s) => s.life > 0);
  for (const f of game.floats) { f.y -= 1.4; f.life -= 1; }
  game.floats = game.floats.filter((f) => f.life > 0);
  if (game.shake > 0) game.shake = Math.max(0, game.shake - 0.6);

  switch (game.screen) {
    case 'title': updateTitle(game, input); break;
    case 'select': updateSelect(game, input); break;
    case 'intro': updateIntro(game, input); break;
    case 'fight': updateFight(game, input); break;
    case 'roundEnd': updateRoundEnd(game, input); break;
    case 'matchEnd': updateMatchEnd(game, input); break;
  }
  // Health bar display values ease toward real hp.
  for (const f of game.fighters) {
    if (f.displayHp > f.hp) f.displayHp = Math.max(f.hp, f.displayHp - 0.6);
    else f.displayHp = f.hp;
    if (f.flash > 0) f.flash -= 1;
  }
}

function updateTitle(game, input) {
  if (input.enterPressed || input.click) {
    game.screen = 'select';
    game.p1Sel = 0; game.p2Sel = 1;
    game.p1Confirmed = false; game.p2Confirmed = false;
  }
}

function updateSelect(game, input) {
  const p1 = input.p1, p2 = input.p2;
  // Mouse click on a card picks for P1 then P2.
  if (input.clickCard !== undefined && input.clickCard !== null) {
    const idx = input.clickCard;
    if (!game.p1Confirmed) {
      game.p1Sel = idx;
      game.p1Confirmed = true;
    } else if (!game.p2Confirmed) {
      if (idx === game.p1Sel) {
        game.selectMsg = 'TAKEN — PICK ANOTHER';
        game.selectMsgT = 60;
      } else {
        game.p2Sel = idx;
        game.p2Confirmed = true;
      }
    }
  }
  if (p1.leftPressed) game.p1Sel = (game.p1Sel + FIGHTERS.length - 1) % FIGHTERS.length;
  if (p1.rightPressed) game.p1Sel = (game.p1Sel + 1) % FIGHTERS.length;
  if (p2.leftPressed) game.p2Sel = (game.p2Sel + FIGHTERS.length - 1) % FIGHTERS.length;
  if (p2.rightPressed) game.p2Sel = (game.p2Sel + 1) % FIGHTERS.length;
  if (p1.punchPressed || p1.kickPressed || input.enterPressed) game.p1Confirmed = true;
  if (p2.punchPressed || p2.kickPressed) {
    if (game.p2Sel === game.p1Sel && game.p1Confirmed) {
      game.selectMsg = 'TAKEN — PICK ANOTHER';
      game.selectMsgT = 60;
    } else {
      game.p2Confirmed = true;
    }
  }
  if (input.clickFight) game.p1Confirmed = game.p2Confirmed = true;
  if (game.p1Confirmed && game.p2Confirmed) {
    startMatch(game, game.p1Sel, game.p2Sel);
  }
}

function updateIntro(game, input) {
  game.introT += 1;
  if (game.introT === 75) {
    game.screen = 'fight';
    setAnnounce(game, 'FIGHT!', '', 40);
    game.startT = game.t;
  }
}

function fighterStep(game, f, foe, inp) {
  const c = FIGHTERS[f.charIdx];
  f.stateT += 1;
  const busy = f.state === 'punch' || f.state === 'kick' || f.state === 'special'
    || f.state === 'hurt' || f.state === 'knockdown' || f.state === 'ko' || f.state === 'win';
  const airborne = !f.onGround;

  // Blocking: held, grounded, not busy.
  f.blocking = !!inp.block && f.onGround && !busy;
  if (f.blocking && f.state !== 'block') setState(f, 'block');
  if (!f.blocking && f.state === 'block') setState(f, 'idle');

  if (!busy && f.onGround) {
    // Movement.
    let move = 0;
    if (inp.left) move -= 1;
    if (inp.right) move += 1;
    if (move !== 0 && !f.blocking) {
      f.vx = move * c.walk;
      if (f.state !== 'walk') setState(f, 'walk');
    } else {
      f.vx = 0;
      if (f.state === 'walk') setState(f, 'idle');
    }
    if (inp.jumpPressed) {
      f.vy = c.jump;
      f.onGround = false;
      setState(f, 'jump');
    }
    if (inp.punchPressed) startAttack(f, 'punch');
    else if (inp.kickPressed) startAttack(f, 'kick');
    else if (inp.specialPressed && f.super >= SUPER_MAX) {
      f.super = 0;
      startAttack(f, 'special');
    }
  } else if (airborne && inp.kickPressed && !f.attack) {
    startAttack(f, 'jumpkick');
  }

  // Attack timing.
  if (f.attack) {
    const a = f.attack;
    a.t += 1;
    const total = a.data.startup + a.data.active + a.data.recover;
    const active = a.t > a.data.startup && a.t <= a.data.startup + a.data.active;
    if (active && !f.attackHit) {
      const box = attackBox(f);
      if (box && boxesOverlap(box, hurtbox(foe)) && foe.state !== 'ko' && foe.state !== 'knockdown') {
        f.attackHit = true;
        const dmg = a.kind === 'punch' ? c.punchDmg : a.kind === 'kick' ? c.kickDmg
          : a.kind === 'jumpkick' ? c.kickDmg : c.specialDmg;
        applyHit(game, f, foe, dmg, a.kind);
      }
    }
    if (a.kind === 'jumpkick' && f.onGround) {
      f.attack = null;
      if (f.state === 'jumpkick') setState(f, 'idle');
    } else if (a.t >= total) {
      f.attack = null;
      if (f.state === 'punch' || f.state === 'kick' || f.state === 'special') setState(f, 'idle');
    }
  }

  // Hurt / blockstun / knockdown timers.
  if (f.state === 'hurt' && f.stateT >= HURT_FRAMES) setState(f, 'idle');
  if (f.state === 'block' && !f.blocking) setState(f, 'idle');
  if (f.state === 'knockdown' && f.stateT >= KNOCKDOWN_FRAMES && f.onGround) setState(f, 'idle');

  // Gravity + integration.
  f.vy += GRAVITY;
  f.x += f.vx;
  f.y += f.vy;
  if (f.y >= FIELD.groundY) {
    f.y = FIELD.groundY;
    f.vy = 0;
    if (!f.onGround) {
      f.onGround = true;
      if (f.state === 'jump' || f.state === 'jumpkick') {
        f.attack = null;
        setState(f, 'idle');
      }
    }
  }
  // Friction on the ground for knocked fighters.
  if (f.onGround && (f.state === 'hurt' || f.state === 'knockdown' || f.state === 'ko')) {
    f.vx *= 0.86;
    if (Math.abs(f.vx) < 0.1) f.vx = 0;
  }
  if (!f.onGround && f.state === 'ko') {
    // KO'd fighter bounces once then lies still.
    if (f.y >= FIELD.groundY) { f.y = FIELD.groundY; f.vy = 0; f.vx = 0; f.onGround = true; }
  }
  f.x = Math.max(MIN_X, Math.min(MAX_X, f.x));

  // Face the opponent (unless down).
  if (f.state !== 'ko' && f.state !== 'knockdown' && f.state !== 'win') {
    f.facing = foe.x >= f.x ? 1 : -1;
  }
}

function updateFight(game, input) {
  if (input.escPressed) {
    game.paused = !game.paused;
    return;
  }
  if (game.paused) return;
  game.fightT += 1;

  // P2 AI takeover: no P2 key within 5 seconds of fight start.
  if (!game.p2KeySeen) {
    if (input.p2.anyKey) {
      game.p2KeySeen = true;
    } else if (game.fightT > 5 * 60) {
      game.aiActive = true;
    }
  }
  const p1in = input.p1;
  const p2in = game.aiActive ? aiInput(game, game.fighters[1], game.fighters[0]) : input.p2;

  if (game.hitstop > 0) {
    game.hitstop -= 1;
    return;
  }

  const [a, b] = game.fighters;
  fighterStep(game, a, b, p1in);
  fighterStep(game, b, a, p2in);

  // Push apart when overlapping.
  const minDist = (FIGHTERS[a.charIdx].width + FIGHTERS[b.charIdx].width) / 2 - 4;
  const dx = b.x - a.x;
  if (Math.abs(dx) < minDist && Math.abs(a.y - b.y) < 60) {
    const push = (minDist - Math.abs(dx)) / 2;
    const dir = dx >= 0 ? 1 : -1;
    a.x = Math.max(MIN_X, a.x - push * dir);
    b.x = Math.min(MAX_X, b.x + push * dir);
  }

  // Timer.
  game.timerFrames -= 1;
  game.timer = Math.max(0, Math.ceil(game.timerFrames / 60));
  if (game.timerFrames <= 0) {
    endRound(game, 'TIME');
    return;
  }
  // KO check.
  if (a.hp <= 0 && b.hp <= 0) endRound(game, 'DRAW');
  else if (a.hp <= 0) endRound(game, 'KO', 1);
  else if (b.hp <= 0) endRound(game, 'KO', 0);
}

function endRound(game, reason, winner = -1) {
  const [a, b] = game.fighters;
  game.roundReason = reason;
  if (reason === 'KO') {
    game.roundWinner = winner;
    game.fighters[winner].roundsWon += 1;
    setState(game.fighters[winner], 'win');
    setAnnounce(game, 'K.O.!', '', 110);
  } else if (reason === 'TIME') {
    if (a.hp === b.hp) {
      game.roundWinner = -1;
      setAnnounce(game, 'DRAW', 'TIME UP', 110);
    } else {
      game.roundWinner = a.hp > b.hp ? 0 : 1;
      game.fighters[game.roundWinner].roundsWon += 1;
      setState(game.fighters[game.roundWinner], 'win');
      setAnnounce(game, 'TIME UP', '', 110);
    }
  } else {
    game.roundWinner = -1;
    setAnnounce(game, 'DRAW', '', 110);
  }
  game.screen = 'roundEnd';
  game.roundEndT = 0;
}

function updateRoundEnd(game, input) {
  game.roundEndT += 1;
  // Loser stays down; winner idles in win pose.
  if (game.roundEndT > 130) {
    const [a, b] = game.fighters;
    if (a.roundsWon >= ROUNDS_TO_WIN || b.roundsWon >= ROUNDS_TO_WIN) {
      game.matchWinner = a.roundsWon >= ROUNDS_TO_WIN ? 0 : 1;
      game.screen = 'matchEnd';
      const w = game.fighters[game.matchWinner];
      setState(w, 'win');
      setAnnounce(game, `${FIGHTERS[w.charIdx].name} WINS!`, '', 200);
    } else {
      // A draw replays the same round number — no win awarded to either side.
      if (game.roundWinner !== -1) game.round += 1;
      startRound(game);
    }
  }
}

function updateMatchEnd(game, input) {
  if (input.rPressed || input.enterPressed || input.click) {
    // Rematch with the same characters.
    const p1 = game.fighters[0].charIdx;
    const p2 = game.fighters[1].charIdx;
    game.fighters[0].roundsWon = 0;
    game.fighters[1].roundsWon = 0;
    game.round = 1;
    game.matchWinner = -1;
    game.firstHitDone = false;
    startMatch(game, p1, p2);
  }
}
