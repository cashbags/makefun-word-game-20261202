// input.js — LETTERTIDE mouse + keyboard input.
// One job: turn clicks and keys into board actions. Click a tile to add
// it to the word (click the last tile to take it back); arrows move the
// keyboard cursor, Space picks, Backspace undoes, Enter submits.
import { BOARD_COLS, BOARD_ROWS } from './config.js';
import { BOARD_GEOMETRY, BUTTONS } from './render.js';
import { clearPath, nextRound, selectTile, startGame, submitPath } from './board.js';

// Which tile, if any, sits under view coordinates (x, y).
export function tileAt(x, y) {
  const g = BOARD_GEOMETRY;
  const lx = x - g.x;
  const ly = y - g.y;
  if (lx < 0 || ly < 0 || lx >= g.w || ly >= g.h) return -1;
  const c = Math.floor(lx / (g.tile + g.gap));
  const r = Math.floor(ly / (g.tile + g.gap));
  if (c >= BOARD_COLS || r >= BOARD_ROWS) return -1;
  const withinX = lx - c * (g.tile + g.gap) < g.tile;
  const withinY = ly - r * (g.tile + g.gap) < g.tile;
  return withinX && withinY ? r * BOARD_COLS + c : -1;
}

function buttonAt(x, y) {
  for (const [id, b] of Object.entries(BUTTONS)) {
    if (x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) return id;
  }
  return null;
}

// Convert a mouse event's client position into the 1280x800 view space.
function toView(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (canvas.width / rect.width),
    y: (event.clientY - rect.top) * (canvas.height / rect.height),
  };
}

// Wire the canvas and the keyboard to the world. `sfx` plays UI sounds.
export function attachInput(canvas, world, sfx) {
  const state = world.state;
  canvas.addEventListener('mousemove', (event) => {
    const { x, y } = toView(canvas, event);
    world.ui.hoverButton = buttonAt(x, y);
  });
  canvas.addEventListener('click', (event) => {
    const { x, y } = toView(canvas, event);
    const button = buttonAt(x, y);
    if (state.phase === 'title') {
      if (button === 'play') {
        sfx('start');
        startGame(state);
      }
      return;
    }
    if (state.phase === 'roundEnd') {
      // Any click advances to the next round; Enter does the same.
      nextRound(state);
      return;
    }
    if (state.phase === 'gameEnd') {
      startGame(state);
      return;
    }
    if (button === 'submit') {
      const result = submitPath(state);
      sfx(result && result.ok ? 'good' : 'bad');
      return;
    }
    if (button === 'clear') {
      clearPath(state);
      sfx('tick');
      return;
    }
    const tile = tileAt(x, y);
    if (tile >= 0) {
      if (selectTile(state, tile)) sfx('tick');
    }
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key;
    if (state.phase === 'title' && (key === 'Enter' || key === ' ')) {
      sfx('start');
      startGame(state);
      event.preventDefault();
      return;
    }
    if (state.phase === 'roundEnd' && key === 'Enter') {
      nextRound(state);
      event.preventDefault();
      return;
    }
    if (state.phase === 'gameEnd' && (key === 'r' || key === 'R' || key === 'Enter')) {
      startGame(state);
      event.preventDefault();
      return;
    }
    if (state.phase !== 'play') return;
    if (key === 'ArrowLeft' || key === 'ArrowRight' || key === 'ArrowUp' || key === 'ArrowDown') {
      const c = state.cursor % BOARD_COLS;
      const r = Math.floor(state.cursor / BOARD_COLS);
      if (key === 'ArrowLeft') state.cursor = r * BOARD_COLS + Math.max(0, c - 1);
      if (key === 'ArrowRight') state.cursor = r * BOARD_COLS + Math.min(BOARD_COLS - 1, c + 1);
      if (key === 'ArrowUp') state.cursor = Math.max(0, r - 1) * BOARD_COLS + c;
      if (key === 'ArrowDown') state.cursor = Math.min(BOARD_ROWS - 1, r + 1) * BOARD_COLS + c;
      event.preventDefault();
      return;
    }
    if (key === ' ') {
      if (selectTile(state, state.cursor)) sfx('tick');
      event.preventDefault();
      return;
    }
    if (key === 'Backspace') {
      state.path.pop();
      sfx('tick');
      event.preventDefault();
      return;
    }
    if (key === 'Enter') {
      const result = submitPath(state);
      sfx(result && result.ok ? 'good' : 'bad');
      event.preventDefault();
      return;
    }
    if (key === 'r' || key === 'R') {
      startGame(state);
      event.preventDefault();
      return;
    }
    if (key === 'm' || key === 'M') {
      state.muted = !state.muted;
      return;
    }
  });
}
