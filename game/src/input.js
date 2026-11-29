// Neon Fists — keyboard + mouse input. Tracks held keys and per-frame pressed edges.
// P1: A/D move, W jump, S block, F punch, G kick, H special.
// P2: arrows move/jump/block, Comma punch, Period kick, Slash special.
// Enter confirm/start, R rematch, Esc pause. Mouse clicks for menus.

const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  punch: 'KeyF', kick: 'KeyG', special: 'KeyH',
};
const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  punch: 'Comma', kick: 'Period', special: 'Slash',
};
const P2_CODES = new Set(Object.values(P2_KEYS));

export function createInput() {
  return {
    held: new Set(),
    pressed: new Set(),
    click: null, // {x, y} in canvas coords, consumed per frame
    clickCard: null,
    clickFight: false,
    onKeyDown: null,
    onKeyUp: null,
    onClick: null,
  };
}

function playerState(input, keys) {
  const held = (code) => input.held.has(code);
  const pressed = (code) => input.pressed.has(code);
  return {
    left: held(keys.left), right: held(keys.right),
    jump: held(keys.jump), block: held(keys.block),
    jumpPressed: pressed(keys.jump),
    punchPressed: pressed(keys.punch),
    kickPressed: pressed(keys.kick),
    specialPressed: pressed(keys.special),
    leftPressed: pressed(keys.left), rightPressed: pressed(keys.right),
    anyKey: [...input.pressed].some((c) => P2_CODES.has(c)),
  };
}

// Build this frame's input snapshot, then clear the edge sets.
export function pollInput(input) {
  const snap = {
    p1: playerState(input, P1_KEYS),
    p2: playerState(input, P2_KEYS),
    enterPressed: input.pressed.has('Enter'),
    rPressed: input.pressed.has('KeyR'),
    escPressed: input.pressed.has('Escape'),
    click: input.click,
    clickCard: input.clickCard,
    clickFight: input.clickFight,
  };
  input.pressed.clear();
  input.click = null;
  input.clickCard = null;
  input.clickFight = false;
  return snap;
}

export function emptyInput() {
  return {
    p1: { left: false, right: false, jump: false, block: false, jumpPressed: false, punchPressed: false, kickPressed: false, specialPressed: false, leftPressed: false, rightPressed: false, anyKey: false },
    p2: { left: false, right: false, jump: false, block: false, jumpPressed: false, punchPressed: false, kickPressed: false, specialPressed: false, leftPressed: false, rightPressed: false, anyKey: false },
    enterPressed: false, rPressed: false, escPressed: false,
    click: null, clickCard: null, clickFight: false,
  };
}

export function attachInput(input, canvas) {
  const down = (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) input.pressed.add(e.code);
    input.held.add(e.code);
  };
  const up = (e) => input.held.delete(e.code);
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  const click = (e) => {
    const r = canvas.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 1280;
    const y = ((e.clientY - r.top) / r.height) * 720;
    input.click = { x, y };
  };
  canvas.addEventListener('mousedown', click);
  input.onKeyDown = down;
  input.onKeyUp = up;
  input.onClick = click;
}

export { P1_KEYS, P2_KEYS };
