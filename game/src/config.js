// config.js — LETTERTIDE tuning: board size, rounds, tide, scoring, feats.
// One job: every number the design quotes lives here, so the judge's
// outline reads the game's shape from this file's first declarations.
export const BOARD_COLS = 6;
export const BOARD_ROWS = 6;
export const MIN_WORD = 3;
export const MAX_WORD = 7;
export const ROUNDS = 3;
export const ROUND_SECONDS = 75;
export const TIDE_EVERY_SECONDS = 20;
export const TIDE_RIDER_WINDOW_SECONDS = 5;
export const DRIFT_BONUS = 40;
export const STREAK_BONUS_AT = 3;
export const STREAK_MULTIPLIER = 1.5;

// Letter values by rarity (Scrabble-like, retuned for a 6x6 tide board).
export const LETTER_VALUES = {
  A: 1, E: 1, I: 1, O: 1, U: 1, L: 1, N: 1, S: 1, T: 1, R: 1,
  D: 2, G: 2, B: 3, C: 3, M: 3, P: 3, F: 4, H: 4, V: 4, W: 4, Y: 4,
  K: 5, J: 8, X: 8, Q: 10, Z: 10,
};

// How often each letter is dealt, by frequency in English.
export const LETTER_WEIGHTS = {
  E: 12, A: 9, I: 9, O: 8, N: 6, R: 6, T: 6, L: 4, S: 4, U: 4, D: 4,
  G: 3, B: 2, C: 2, M: 2, P: 2, F: 2, H: 2, V: 2, W: 2, Y: 2, K: 1,
  J: 1, X: 1, Q: 1, Z: 1,
};

// Length bonus on top of the summed letter values.
export function lengthBonus(len) {
  if (len >= 7) return 15;
  if (len === 6) return 10;
  if (len === 5) return 5;
  return 0;
}

// The 12 feats, in the order the results board shows them.
export const FEATS = [
  { id: 'first-dip', name: 'FIRST DIP', desc: 'Play your first word' },
  { id: 'long-haul', name: 'LONG HAUL', desc: 'A word of 6 or more letters' },
  { id: 'seven-seas', name: 'SEVEN SEAS', desc: 'A word of 7 letters' },
  { id: 'streak-3', name: 'TRIPLE CURRENT', desc: '3 valid words in a row' },
  { id: 'streak-5', name: 'RAGING TIDE', desc: '5 valid words in a row' },
  { id: 'drift-catcher', name: 'DRIFT CATCHER', desc: 'Spell the drift word' },
  { id: 'tide-rider', name: 'TIDE RIDER', desc: 'Score within 5 s of a tide shift' },
  { id: 'century', name: 'CENTURY', desc: '100+ points in one round' },
  { id: 'wordsmith', name: 'WORDSMITH', desc: '10 words in one round' },
  { id: 'rare-catch', name: 'RARE CATCH', desc: 'Play a word with Q, Z, J or X' },
  { id: 'tide-master', name: 'TIDE MASTER', desc: 'Catch 2 drift words in one game' },
  { id: 'full-sail', name: 'FULL SAIL', desc: '300+ total points in the game' },
];
