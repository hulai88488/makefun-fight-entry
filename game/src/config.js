// Neon Fists — configuration: stage, fighters, rules, palette.
// Original characters and names; nothing copied from any commercial game.

export const FIELD = { width: 1280, height: 720, groundY: 620 };
export const STEP = 1 / 60;
export const TIMER_START = 99;
export const ROUNDS_TO_WIN = 2;
export const GRAVITY = 0.7;

export const PALETTE = {
  skyTop: '#0b0e1e',
  skyBottom: '#1b1440',
  skylineFar: '#141a30',
  skylineNear: '#1f2745',
  roof: '#2a3040',
  roofEdge: '#3d465e',
  neonPink: '#ff2d78',
  neonCyan: '#22d3ee',
  neonYellow: '#f2c94c',
  neonGreen: '#4ade80',
  white: '#f8fafc',
  dark: '#0d1020',
};

export const FONT = 'system-ui, "Segoe UI", sans-serif';

// Per-fighter stats. walk = px/frame, jump = initial vy, hp = max health.
// punch: fast/close, kick: slow/far, special: unique, costs a full super meter.
export const FIGHTERS = [
  {
    id: 'ash', name: 'ASH', title: 'Street Boxer', special: 'Rising Dragon',
    color: '#ff5a3c', dark: '#b3271a', accent: '#ffb347', skin: '#f2c09a',
    walk: 3.4, jump: -13.5, hp: 100, width: 54, height: 108, scale: 1.0,
    punchDmg: 5, punchRange: 74, kickDmg: 8, kickRange: 96,
    specialDmg: 20, specialRange: 130,
    spd: 3, pwr: 3, rng: 3,
    blurb: 'Balanced brawler. Fast hands, honest damage.',
  },
  {
    id: 'kiko', name: 'KIKO', title: 'Kickboxer', special: 'Cyclone Kick',
    color: '#22d3ee', dark: '#0e7490', accent: '#a5f3fc', skin: '#e8b98a',
    walk: 3.9, jump: -14.0, hp: 100, width: 52, height: 110, scale: 1.0,
    punchDmg: 4, punchRange: 78, kickDmg: 8, kickRange: 114,
    specialDmg: 20, specialRange: 135,
    spd: 4, pwr: 3, rng: 5,
    blurb: 'Long legs, longer reach. Keeps you at range.',
  },
  {
    id: 'bolo', name: 'BOLO', title: 'Heavyweight', special: 'Quake Slam',
    color: '#a78bfa', dark: '#6d28d9', accent: '#ddd6fe', skin: '#d9a06b',
    walk: 2.5, jump: -11.5, hp: 120, width: 74, height: 116, scale: 1.15,
    punchDmg: 7, punchRange: 78, kickDmg: 11, kickRange: 100,
    specialDmg: 22, specialRange: 130,
    spd: 2, pwr: 5, rng: 3,
    blurb: 'Slow, huge, hits like a truck. Soaks damage.',
  },
  {
    id: 'nyx', name: 'NYX', title: 'Shadow Ninja', special: 'Shadow Slash',
    color: '#60a5fa', dark: '#1e3a8a', accent: '#bfdbfe', skin: '#eec39a',
    walk: 4.3, jump: -14.5, hp: 90, width: 50, height: 106, scale: 0.98,
    punchDmg: 4, punchRange: 68, kickDmg: 7, kickRange: 92,
    specialDmg: 20, specialRange: 140,
    spd: 5, pwr: 2, rng: 3,
    blurb: 'Fastest on the roof. Blink in, slash, vanish.',
  },
];

// Attack frame data (frames at 60fps).
export const ATTACKS = {
  punch: { startup: 4, active: 4, recover: 8, knockback: 3, hitstop: 4, shake: 4 },
  kick: { startup: 8, active: 5, recover: 14, knockback: 6, hitstop: 5, shake: 6 },
  jumpkick: { startup: 0, active: 99, recover: 0, knockback: 5, hitstop: 4, shake: 5 },
  special: { startup: 10, active: 8, recover: 20, knockback: 14, hitstop: 8, shake: 10 },
};

export const HURT_FRAMES = 12;
export const BLOCKSTUN_FRAMES = 7;
export const KNOCKDOWN_FRAMES = 48;
export const CHIP_DAMAGE = 1;
export const SUPER_ON_HIT = 8;
export const SUPER_ON_HURT = 4;
export const SUPER_MAX = 100;
export const SPECIAL_LAUNCH_VY = -9.5;
