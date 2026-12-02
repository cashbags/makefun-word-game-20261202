// main.js — LETTERTIDE's entry point and game loop.
// One job: wire the canvas, the input, the sound and the render loop
// together, and expose the world for the play-test. A ?shot= URL stages
// one frozen screenshot scene instead of starting the live loop.
import { createGame, tick } from './board.js';
import { attachInput } from './input.js';
import { render, VIEW_W, VIEW_H } from './render.js';
import { makeSfx } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) && seedParam !== 0
  ? seedParam
  : shotName ? 1 : (Date.now() % 100000) + 1;

const world = {
  state: createGame(seed),
  ui: { time: 0, hoverButton: null },
  screen: 'title',
  shotName: shotName || null,
};
world.state.seed = seed;

const sfx = makeSfx(() => world.state.muted);
attachInput(canvas, world, sfx);

// Keep the 16:10 canvas fitted to the window without stretching.
function fit() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}
window.addEventListener('resize', fit);
fit();

function syncScreen() {
  world.screen = world.state.phase;
}

if (shotName) {
  // A staged screenshot: play the real rules forward to the scene,
  // then render one frozen frame.
  const staged = stageShot(shotName, world);
  world.screen = staged.screen;
  render(ctx, world);
} else {
  let last = performance.now();
  let lastShiftSeen = -99;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    world.ui.time += dt;
    const before = world.state.phase;
    tick(world.state, dt);
    if (world.state.phase !== before) {
      if (world.state.phase === 'roundEnd' || world.state.phase === 'gameEnd') sfx('fanfare');
    }
    // The tide whooshes once per shift: lastShiftAt moves when it lands.
    if (world.state.lastShiftAt !== lastShiftSeen) {
      lastShiftSeen = world.state.lastShiftAt;
      if (world.state.phase === 'play' && world.state.lastShiftAt >= 0) sfx('tide');
    }
    syncScreen();
    render(ctx, world);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

window.__world = world;
