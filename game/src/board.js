// board.js — LETTERTIDE's board, tide and round flow.
// One job: the game's state and rules, with no DOM in it, so the world
// test drives it headless. A 6x6 sea of letters; link adjacent letters
// to spell a word; scored words vanish, fresh letters drift in, and the
// tide slides a row or column after every word and every 20 seconds.
import {
  BOARD_COLS, BOARD_ROWS, DRIFT_BONUS, MAX_WORD, MIN_WORD, ROUND_SECONDS,
  ROUNDS, TIDE_EVERY_SECONDS,
} from './config.js';
import { LETTER_WEIGHTS } from './config.js';
import { makeRng, randInt, randPick } from './rng.js';
import { PREFIXES, WORDS, isWord } from './words.js';
import { wordPoints } from './scoring.js';
import { checkFeats } from './feats.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_ROUND_END = 'roundEnd';
export const PHASE_GAME_END = 'gameEnd';

// Deal one letter from the frequency-weighted bag.
export function dealLetter(rng) {
  let total = 0;
  for (const w of Object.values(LETTER_WEIGHTS)) total += w;
  let roll = rng() * total;
  for (const [letter, weight] of Object.entries(LETTER_WEIGHTS)) {
    roll -= weight;
    if (roll < 0) return letter;
  }
  return 'E';
}

// A fresh game. The seed fixes the board, the tide and the drift words,
// so the same seed always replays the same game.
export function createGame(seed) {
  const state = {
    seed, rng: makeRng(seed),
    phase: PHASE_TITLE, round: 0,
    grid: [], path: [], cursor: 0,
    score: 0, roundScore: 0, roundWords: 0, wordsTotal: 0,
    streak: 0, bestStreak: 0,
    driftWord: '', driftCaught: 0,
    feats: new Set(), newFeats: [], roundFeats: [],
    timeLeft: ROUND_SECONDS, elapsed: 0, tideTimer: 0, lastShiftAt: -99,
    tideAnim: null, tideMessage: '',
    feedback: { text: 'Press ENTER or click PLAY to start.', kind: 'info' },
    lastScored: null, roundResults: [], wordsPlayed: [], bestWord: '',
    muted: false,
  };
  return state;
}

// Fill the board with fresh letters from the seeded stream.
function dealBoard(state) {
  state.grid = [];
  for (let i = 0; i < BOARD_COLS * BOARD_ROWS; i += 1) state.grid.push(dealLetter(state.rng));
}

// Start a round: fresh board, fresh timer, a new drift word to chase.
export function newRound(state) {
  state.round += 1;
  state.path = [];
  state.roundScore = 0;
  state.roundWords = 0;
  state.wordsPlayed = [];
  state.roundFeats = [];
  state.timeLeft = ROUND_SECONDS;
  state.elapsed = 0;
  state.tideTimer = 0;
  state.lastShiftAt = -99;
  state.tideAnim = null;
  state.tideMessage = '';
  state.lastScored = null;
  dealBoard(state);
  pickDriftWord(state);
  state.feedback = { text: `Round ${state.round} — spell words, ride the tide!`, kind: 'info' };
  state.phase = PHASE_PLAY;
}

// Start the whole game from the title screen.
export function startGame(state) {
  state.score = 0;
  state.wordsTotal = 0;
  state.streak = 0;
  state.bestStreak = 0;
  state.driftCaught = 0;
  state.feats = new Set();
  state.newFeats = [];
  state.roundFeats = [];
  state.round = 0;
  state.roundResults = [];
  state.bestWord = '';
  newRound(state);
}

// The 8 neighbours of a cell (diagonals count — this is a sea, not a grid).
export function neighbours(index) {
  const r = Math.floor(index / BOARD_COLS);
  const c = index % BOARD_COLS;
  const out = [];
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < BOARD_ROWS && nc >= 0 && nc < BOARD_COLS) out.push(nr * BOARD_COLS + nc);
    }
  }
  return out;
}

// The word the current path spells.
export function pathWord(state) {
  return state.path.map((i) => state.grid[i]).join('');
}

// Tap a tile: add it when it is adjacent to the path's end, remove it
// when it is the path's last tile, ignore anything else.
export function selectTile(state, index) {
  if (state.phase !== PHASE_PLAY) return false;
  if (state.path.length > 0 && state.path[state.path.length - 1] === index) {
    state.path.pop();
    return true;
  }
  if (state.path.includes(index)) return false;
  if (state.path.length > 0) {
    const last = state.path[state.path.length - 1];
    if (!neighbours(last).includes(index)) return false;
  }
  if (state.path.length >= MAX_WORD) return false;
  state.path.push(index);
  return true;
}

export function clearPath(state) {
  state.path = [];
}

// Slide one row or column by one cell, wrapping around the edge.
// Returns a description for the banner ("Row 3 slides east").
export function tideShift(state) {
  const horizontal = state.rng() < 0.5;
  const dir = state.rng() < 0.5 ? 1 : -1;
  if (horizontal) {
    const row = randInt(state.rng, BOARD_ROWS);
    const start = row * BOARD_COLS;
    const slice = state.grid.slice(start, start + BOARD_COLS);
    for (let c = 0; c < BOARD_COLS; c += 1) {
      state.grid[start + c] = slice[(c - dir + BOARD_COLS) % BOARD_COLS];
    }
    state.tideAnim = { kind: 'row', index: row, dir, t: 0 };
    state.tideMessage = `TIDE — row ${row + 1} slides ${dir > 0 ? 'east' : 'west'}`;
  } else {
    const col = randInt(state.rng, BOARD_COLS);
    const slice = [];
    for (let r = 0; r < BOARD_ROWS; r += 1) slice.push(state.grid[r * BOARD_COLS + col]);
    for (let r = 0; r < BOARD_ROWS; r += 1) {
      state.grid[r * BOARD_COLS + col] = slice[(r - dir + BOARD_ROWS) % BOARD_ROWS];
    }
    state.tideAnim = { kind: 'col', index: col, dir, t: 0 };
    state.tideMessage = `TIDE — column ${col + 1} slides ${dir > 0 ? 'south' : 'north'}`;
  }
  state.lastShiftAt = state.elapsed;
  state.tideTimer = 0;
  return state.tideMessage;
}

// Letters above a gap fall down; fresh letters drift in at the top.
function refill(state, used) {
  const usedSet = new Set(used);
  for (let c = 0; c < BOARD_COLS; c += 1) {
    const kept = [];
    for (let r = BOARD_ROWS - 1; r >= 0; r -= 1) {
      const i = r * BOARD_COLS + c;
      if (!usedSet.has(i)) kept.push(state.grid[i]);
    }
    let r = BOARD_ROWS - 1;
    for (const letter of kept) {
      state.grid[r * BOARD_COLS + c] = letter;
      r -= 1;
    }
    while (r >= 0) {
      state.grid[r * BOARD_COLS + c] = dealLetter(state.rng);
      r -= 1;
    }
  }
}

// Depth-first search for `word` on the board, pruning on prefixes.
// Returns the tile indices spelling it, or null when it is not there.
export function findPath(state, word) {
  const target = word.toUpperCase();
  const path = [];
  const used = new Set();
  function dfs(pos, depth) {
    if (depth === target.length) return true;
    const here = pos === -1 ? null : state.grid[pos];
    const prefix = pos === -1 ? '' : target.slice(0, depth);
    if (depth > 0 && here !== target[depth - 1]) return false;
    if (depth > 0 && depth < target.length && !PREFIXES.has(prefix) && prefix !== target) return false;
    const next = pos === -1
      ? [...Array(BOARD_COLS * BOARD_ROWS).keys()].filter((i) => state.grid[i] === target[0])
      : neighbours(pos).filter((i) => !used.has(i) && state.grid[i] === target[depth]);
    for (const i of next) {
      used.add(i);
      path.push(i);
      if (dfs(i, depth + 1)) return true;
      path.pop();
      used.delete(i);
    }
    return false;
  }
  return dfs(-1, 0) ? path : null;
}

// The first word in the dictionary that the board can spell (length >= minLen).
export function findAnyWord(state, minLen = MIN_WORD) {
  for (const word of WORDS) {
    if (word.length < minLen) continue;
    const path = findPath(state, word);
    if (path) return { word, path };
  }
  return null;
}

// Pick a drift word the board can actually spell: a 4–6 letter word
// found on the board, chosen from the seeded stream.
export function pickDriftWord(state) {
  const found = [];
  for (const word of WORDS) {
    if (word.length < 4 || word.length > 6) continue;
    if (findPath(state, word)) found.push(word);
    if (found.length >= 120) break;
  }
  state.driftWord = found.length > 0 ? randPick(state.rng, found) : 'TIDE';
}

// Play the current path as a word. Scores, refills, shifts the tide,
// and checks feats; a miss breaks the streak and says why.
export function submitPath(state) {
  if (state.phase !== PHASE_PLAY) return null;
  const word = pathWord(state);
  if (word.length < MIN_WORD) {
    state.feedback = { text: `"${word || '…'}" is too short — words need ${MIN_WORD}+ letters.`, kind: 'bad' };
    state.streak = 0;
    state.path = [];
    return { ok: false, reason: 'short', word };
  }
  if (!isWord(word)) {
    state.feedback = { text: `"${word}" is not in the word list — streak lost.`, kind: 'bad' };
    state.streak = 0;
    state.path = [];
    return { ok: false, reason: 'not-word', word };
  }
  const newStreak = state.streak + 1;
  const isDrift = word === state.driftWord;
  const scored = wordPoints(word, newStreak, isDrift);
  const used = [...state.path];
  state.streak = newStreak;
  state.bestStreak = Math.max(state.bestStreak, newStreak);
  state.score += scored.points;
  state.roundScore += scored.points;
  state.roundWords += 1;
  state.wordsTotal += 1;
  state.wordsPlayed.push({ word, points: scored.points });
  if (!state.bestWord || word.length > state.bestWord.length) state.bestWord = word;
  if (isDrift) {
    state.driftCaught += 1;
    pickDriftWord(state);
  }
  state.lastScored = { word, points: scored.points, mult: scored.mult, drift: isDrift, at: state.elapsed };
  state.newFeats = checkFeats(state, { type: 'word', word, isDrift });
  state.roundFeats.push(...state.newFeats);
  refill(state, used);
  state.path = [];
  tideShift(state);
  const streakText = newStreak >= 3 ? ` — streak x${newStreak}` : '';
  const driftText = isDrift ? ` — DRIFT WORD +${DRIFT_BONUS}!` : '';
  state.feedback = { text: `"${word}" +${scored.points}${streakText}${driftText}`, kind: 'good' };
  return { ok: true, word, points: scored.points, isDrift, newFeats: state.newFeats };
}

// Advance the clock: the tide timer, the tide animation, the round end.
export function tick(state, dt) {
  if (state.phase !== PHASE_PLAY) return;
  state.elapsed += dt;
  state.timeLeft -= dt;
  state.tideTimer += dt;
  if (state.tideAnim) {
    state.tideAnim.t += dt;
    if (state.tideAnim.t >= 0.6) state.tideAnim = null;
  }
  if (state.tideTimer >= TIDE_EVERY_SECONDS) tideShift(state);
  if (state.timeLeft <= 0) endRound(state);
}

// Close the round, record it, and move on — or end the game.
export function endRound(state) {
  state.timeLeft = 0;
  state.path = [];
  state.roundResults.push({
    round: state.round, score: state.roundScore, words: state.roundWords,
    best: state.wordsPlayed.reduce((b, w) => (w.word.length > (b?.length || 0) ? w.word : b), ''),
  });
  state.feedback = { text: `Round ${state.round} over — ${state.roundScore} points, ${state.roundWords} words.`, kind: 'info' };
  if (state.round >= ROUNDS) {
    state.phase = PHASE_GAME_END;
    state.newFeats = checkFeats(state, { type: 'gameEnd' });
  } else {
    state.phase = PHASE_ROUND_END;
  }
}

// Move from a round-end screen into the next round.
export function nextRound(state) {
  if (state.phase !== PHASE_ROUND_END) return;
  newRound(state);
}
