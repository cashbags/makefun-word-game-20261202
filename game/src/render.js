// render.js — LETTERTIDE's canvas drawing.
// One job: every pixel the player and the judge see. Deep-sea board,
// gold letter tiles, the HUD (round, timer, score, streak, drift word),
// the how-to-play panel on the title screen, and the round/game-end
// boards. All layout is in a fixed 1280x800 space.
import { BOARD_COLS, BOARD_ROWS, FEATS, ROUNDS, ROUND_SECONDS } from './config.js';
import { LETTER_VALUES } from './config.js';
import { pathWord } from './board.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_ROUND_END = 'roundEnd';
export const SCREEN_GAME_END = 'gameEnd';

export const VIEW_W = 1280;
export const VIEW_H = 800;

// Board geometry: 6x6 tiles of 92 px with 8 px gaps, centred left.
const TILE = 92;
const GAP = 8;
const BOARD_X = 344;
const BOARD_Y = 96;
const BOARD_W = BOARD_COLS * TILE + (BOARD_COLS - 1) * GAP;
const BOARD_H = BOARD_ROWS * TILE + (BOARD_ROWS - 1) * GAP;

function tileXY(index) {
  const r = Math.floor(index / BOARD_COLS);
  const c = index % BOARD_COLS;
  return { x: BOARD_X + c * (TILE + GAP), y: BOARD_Y + r * (TILE + GAP) };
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

function drawBackground(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#0a2e4d');
  g.addColorStop(0.55, '#0d4266');
  g.addColorStop(1, '#072238');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Slow swell lines, like water over the board.
  ctx.strokeStyle = 'rgba(120, 200, 240, 0.10)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    const y0 = 120 + i * 170;
    for (let x = 0; x <= VIEW_W; x += 16) {
      const y = y0 + Math.sin(x / 180 + t * 0.6 + i * 1.7) * 12;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // A few rising bubbles, placed from fixed seeds so the scene is calm.
  ctx.fillStyle = 'rgba(180, 230, 255, 0.25)';
  const bubbles = [[90, 700, 5], [220, 640, 3], [1180, 720, 6], [1090, 600, 4], [60, 420, 4], [1230, 420, 3]];
  for (const [bx, by, br] of bubbles) {
    const y = by - ((t * 12 + bx) % 260);
    ctx.beginPath();
    ctx.arc(bx, y, br, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHud(ctx, state) {
  ctx.fillStyle = 'rgba(4, 22, 38, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, 64);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('LETTERTIDE', 24, 26);
  ctx.fillStyle = '#9fd8ef';
  ctx.font = '15px Arial, sans-serif';
  ctx.fillText('Ride the tide, spell the sea.', 24, 50);
  // Round + timer.
  ctx.fillStyle = '#eaf6ff';
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`ROUND ${Math.max(state.round, 1)} / ${ROUNDS}`, 640, 22);
  const frac = Math.max(0, state.timeLeft / ROUND_SECONDS);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, 520, 38, 240, 12, 6);
  ctx.fill();
  ctx.fillStyle = frac < 0.25 ? '#ff6b6b' : '#2ec4b6';
  if (frac > 0) {
    roundRect(ctx, 520, 38, 240 * frac, 12, 6);
    ctx.fill();
  }
  ctx.fillStyle = '#eaf6ff';
  ctx.font = '13px Arial, sans-serif';
  ctx.fillText(`${Math.ceil(state.timeLeft)}s`, 640, 58);
  // Score + streak.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillText(`${state.score} pts`, 1256, 26);
  ctx.fillStyle = state.streak >= 3 ? '#7cf29c' : '#9fd8ef';
  ctx.font = '16px Arial, sans-serif';
  ctx.fillText(state.streak >= 2 ? `streak x${state.streak}` : 'no streak yet', 1256, 50);
  ctx.textAlign = 'left';
}

function drawSidePanels(ctx, state) {
  // Left: drift word, tide clock, feats.
  ctx.fillStyle = 'rgba(4, 22, 38, 0.6)';
  roundRect(ctx, 24, 88, 296, 250, 12);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 15px Arial, sans-serif';
  ctx.fillText('DRIFT WORD  +40', 44, 112);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px Arial, sans-serif';
  ctx.fillText(state.driftWord || '—', 44, 150);
  ctx.fillStyle = '#9fd8ef';
  ctx.font = '14px Arial, sans-serif';
  ctx.fillText('Spell it before the tide takes it.', 44, 180);
  ctx.fillStyle = '#eaf6ff';
  ctx.font = '15px Arial, sans-serif';
  const nextTide = Math.max(0, 20 - Math.floor(state.tideTimer));
  ctx.fillText(`Next tide shift: ${nextTide}s`, 44, 214);
  ctx.fillText(`Drift words caught: ${state.driftCaught}`, 44, 240);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 15px Arial, sans-serif';
  ctx.fillText(`FEATS  ${state.feats.size} / ${FEATS.length}`, 44, 272);
  ctx.fillStyle = '#9fd8ef';
  ctx.font = '14px Arial, sans-serif';
  const featNames = [...state.feats].slice(-2).map((id) => FEATS.find((f) => f.id === id).name);
  ctx.fillText(featNames.length > 0 ? `Latest: ${featNames.join(', ')}` : 'No feats yet — play a word!', 44, 298);
  ctx.fillText('12 feats hide in the game.', 44, 322);

  // Right: recent words, best word, controls.
  ctx.fillStyle = 'rgba(4, 22, 38, 0.6)';
  roundRect(ctx, 960, 88, 296, 250, 12);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 15px Arial, sans-serif';
  ctx.fillText('WORDS THIS ROUND', 980, 112);
  ctx.fillStyle = '#eaf6ff';
  ctx.font = '15px Arial, sans-serif';
  const recent = state.wordsPlayed.slice(-6);
  if (recent.length === 0) {
    ctx.fillStyle = '#9fd8ef';
    ctx.fillText('No words yet.', 980, 140);
  } else {
    recent.forEach((w, i) => {
      ctx.fillStyle = '#eaf6ff';
      ctx.fillText(`${w.word}  +${w.points}`, 980, 140 + i * 24);
    });
  }
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 15px Arial, sans-serif';
  ctx.fillText('BEST WORD', 980, 300);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.fillText(state.bestWord || '—', 980, 326);
}

function drawBoard(ctx, state) {
  // Board slab.
  ctx.fillStyle = 'rgba(3, 18, 32, 0.55)';
  roundRect(ctx, BOARD_X - 16, BOARD_Y - 16, BOARD_W + 32, BOARD_H + 32, 16);
  ctx.fill();
  const anim = state.tideAnim;
  const progress = anim ? Math.min(1, anim.t / 0.6) : 1;
  const offset = anim ? (1 - progress) * (TILE + GAP) : 0;
  // Selection path line, drawn under the tiles.
  if (state.path.length >= 2) {
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    state.path.forEach((idx, i) => {
      const { x, y } = tileXY(idx);
      const cx = x + TILE / 2;
      const cy = y + TILE / 2;
      if (i === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    });
    ctx.stroke();
  }
  for (let i = 0; i < state.grid.length; i += 1) {
    const { x, y } = tileXY(i);
    const r = Math.floor(i / BOARD_COLS);
    const c = i % BOARD_COLS;
    let dx = 0;
    let dy = 0;
    if (anim) {
      if (anim.kind === 'row' && r === anim.index) dx = -anim.dir * offset;
      if (anim.kind === 'col' && c === anim.index) dy = -anim.dir * offset;
    }
    const selected = state.path.includes(i);
    const isCursor = state.cursor === i;
    ctx.fillStyle = selected ? '#ffd166' : '#eaf6ff';
    roundRect(ctx, x + dx + 2, y + dy + 2, TILE - 4, TILE - 4, 12);
    ctx.fill();
    if (isCursor) {
      ctx.strokeStyle = '#2ec4b6';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      roundRect(ctx, x + dx + 2, y + dy + 2, TILE - 4, TILE - 4, 12);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.fillStyle = selected ? '#0a2e4d' : '#0d4266';
    ctx.font = 'bold 46px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.grid[i], x + dx + TILE / 2, y + dy + TILE / 2 + 2);
    const value = LETTER_VALUES[state.grid[i]] || 1;
    if (value > 1) {
      ctx.fillStyle = selected ? '#7a5b00' : '#5b7a99';
      ctx.font = 'bold 13px Arial, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(String(value), x + dx + TILE - 12, y + dy + TILE - 14);
    }
    ctx.textAlign = 'left';
  }
  // Tide banner just under the board.
  if (state.tideMessage && state.elapsed - state.lastShiftAt < 3) {
    ctx.fillStyle = '#2ec4b6';
    ctx.font = 'bold 17px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.tideMessage, BOARD_X + BOARD_W / 2, BOARD_Y + BOARD_H + 34);
    ctx.textAlign = 'left';
  }
}

function drawBottomBar(ctx, state, ui) {
  ctx.fillStyle = 'rgba(4, 22, 38, 0.72)';
  ctx.fillRect(0, 700, VIEW_W, 100);
  const word = pathWord(state);
  ctx.fillStyle = word.length > 0 ? '#ffffff' : '#5b7a99';
  ctx.font = 'bold 34px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(word.length > 0 ? word : 'Click letters to spell a word…', 24, 736);
  ctx.font = '15px Arial, sans-serif';
  ctx.fillStyle = state.feedback.kind === 'good' ? '#7cf29c' : state.feedback.kind === 'bad' ? '#ff8a8a' : '#9fd8ef';
  ctx.fillText(state.feedback.text, 24, 772);
  // Buttons.
  const buttons = [
    { id: 'submit', label: 'SUBMIT  (Enter)', x: 860, w: 190 },
    { id: 'clear', label: 'CLEAR  (Bksp)', x: 1066, w: 166 },
  ];
  for (const b of buttons) {
    const hover = ui.hoverButton === b.id;
    ctx.fillStyle = b.id === 'submit' ? (hover ? '#ffcf4d' : '#ffd166') : hover ? '#3a6a8a' : '#24455e';
    roundRect(ctx, b.x, 716, b.w, 44, 10);
    ctx.fill();
    ctx.fillStyle = b.id === 'submit' ? '#0a2e4d' : '#eaf6ff';
    ctx.font = 'bold 16px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + b.w / 2, 739);
  }
  ctx.textAlign = 'left';
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(3, 16, 28, 0.82)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 76px Arial, sans-serif';
  ctx.fillText('LETTERTIDE', 640, 110);
  ctx.fillStyle = '#eaf6ff';
  ctx.font = '26px Arial, sans-serif';
  ctx.fillText('Ride the tide, spell the sea.', 640, 152);
  // How-to-play panel: rules, controls and twist on one screen.
  ctx.fillStyle = 'rgba(13, 66, 102, 0.85)';
  roundRect(ctx, 190, 190, 900, 400, 16);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.fillText('HOW TO PLAY', 640, 228);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#eaf6ff';
  ctx.font = '19px Arial, sans-serif';
  const lines = [
    '1.  Link adjacent letters (any direction, incl. diagonals) to spell a word, 3–7 letters.',
    '2.  SUBMIT scores it: letter values + length bonus. Letters vanish, fresh ones drift in.',
    '3.  THE TIDE: after every word and every 20 s, a row or column slides — read a moving board.',
    '4.  DRIFT WORD: spell the word in the gold panel for +40 and a streak. Streak x3 pays 1.5x.',
    '5.  3 rounds of 75 seconds. 2,200 words in the list, 12 feats to earn. Best total wins.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 220, 268 + i * 34));
  ctx.fillStyle = '#9fd8ef';
  ctx.font = '17px Arial, sans-serif';
  ctx.fillText('Controls:  click tiles, or arrows to move + Space to pick, Backspace to undo,', 220, 470);
  ctx.fillText('Enter to submit, H for this panel, R to restart, M to mute.', 220, 496);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.fillText('3 rounds × 75 s  •  2,200 words  •  12 feats  •  the board never sits still', 220, 544);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.fillText('Press ENTER or click PLAY to start', 640, 640);
  // PLAY button.
  ctx.fillStyle = '#ffd166';
  roundRect(ctx, 540, 668, 200, 56, 12);
  ctx.fill();
  ctx.fillStyle = '#0a2e4d';
  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.fillText('▶  PLAY', 640, 697);
  ctx.textAlign = 'left';
}

function drawRoundEnd(ctx, state) {
  drawGameScene(ctx, state, { hoverButton: null });
  ctx.fillStyle = 'rgba(3, 16, 28, 0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const result = state.roundResults[state.roundResults.length - 1];
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 54px Arial, sans-serif';
  ctx.fillText(`ROUND ${state.round} COMPLETE`, 640, 190);
  ctx.fillStyle = '#eaf6ff';
  ctx.font = '26px Arial, sans-serif';
  ctx.fillText(`${result.score} points  •  ${result.words} words  •  best word ${result.best || '—'}`, 640, 250);
  ctx.fillStyle = '#7cf29c';
  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.fillText(`Total so far: ${state.score} pts`, 640, 300);
  if (state.roundFeats.length > 0) {
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 20px Arial, sans-serif';
    ctx.fillText('FEATS EARNED THIS ROUND', 640, 360);
    ctx.fillStyle = '#eaf6ff';
    ctx.font = '19px Arial, sans-serif';
    state.roundFeats.forEach((id, i) => {
      const f = FEATS.find((x) => x.id === id);
      ctx.fillText(`★ ${f.name} — ${f.desc}`, 640, 392 + i * 30);
    });
  }
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 24px Arial, sans-serif';
  const next = state.round < ROUNDS ? `Press ENTER for round ${state.round + 1}` : '';
  ctx.fillText(next, 640, 560);
  ctx.textAlign = 'left';
}

function drawGameEnd(ctx, state) {
  ctx.fillStyle = 'rgba(3, 16, 28, 0.86)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 54px Arial, sans-serif';
  ctx.fillText('THE TIDE GOES OUT', 640, 120);
  ctx.fillStyle = '#eaf6ff';
  ctx.font = '30px Arial, sans-serif';
  ctx.fillText(`Final score: ${state.score} points`, 640, 172);
  ctx.font = '20px Arial, sans-serif';
  state.roundResults.forEach((r, i) => {
    ctx.fillText(`Round ${r.round}: ${r.score} pts, ${r.words} words, best ${r.best || '—'}`, 640, 216 + i * 30);
  });
  ctx.fillStyle = '#7cf29c';
  ctx.font = '20px Arial, sans-serif';
  ctx.fillText(`Best word: ${state.bestWord || '—'}   •   Best streak: x${state.bestStreak}   •   Drift words: ${state.driftCaught}`, 640, 330);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.fillText(`FEATS  ${state.feats.size} / ${FEATS.length}`, 640, 380);
  ctx.fillStyle = '#eaf6ff';
  ctx.font = '17px Arial, sans-serif';
  FEATS.forEach((f, i) => {
    const got = state.feats.has(f.id);
    ctx.fillStyle = got ? '#7cf29c' : '#5b7a99';
    ctx.fillText(`${got ? '★' : '☆'} ${f.name} — ${f.desc}`, 640, 410 + i * 26);
  });
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.fillText('Press R or click to play again', 640, 740);
  ctx.textAlign = 'left';
}

// The live game scene: background, HUD, panels, board, bottom bar.
export function drawGameScene(ctx, state, ui) {
  drawBackground(ctx, ui.time || 0);
  drawHud(ctx, state);
  drawSidePanels(ctx, state);
  drawBoard(ctx, state);
  drawBottomBar(ctx, state, ui);
}

// Top-level draw: pick the screen by phase.
export function render(ctx, world) {
  const state = world.state;
  const ui = world.ui;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (state.phase === 'title') {
    drawBackground(ctx, ui.time || 0);
    drawTitle(ctx, state);
    return;
  }
  if (state.phase === 'roundEnd') {
    drawRoundEnd(ctx, state);
    return;
  }
  if (state.phase === 'gameEnd') {
    drawGameEnd(ctx, state);
    return;
  }
  drawGameScene(ctx, state, ui);
}

// Button hit areas in view coordinates, for the input handler.
export const BUTTONS = {
  submit: { x: 860, y: 716, w: 190, h: 44 },
  clear: { x: 1066, y: 716, w: 166, h: 44 },
  play: { x: 540, y: 668, w: 200, h: 56 },
};

export const BOARD_GEOMETRY = { x: BOARD_X, y: BOARD_Y, tile: TILE, gap: GAP, w: BOARD_W, h: BOARD_H };
