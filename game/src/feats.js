// feats.js — LETTERTIDE's 12 feats.
// One job: watch game events and award feats. checkFeats mutates the
// state's feat set and returns the ids newly earned, so the HUD can
// toast them the moment they land.
import { FEATS, TIDE_RIDER_WINDOW_SECONDS } from './config.js';

// The feat ids, in results-board order, for renderers that list them.
export const FEAT_IDS = FEATS.map((f) => f.id);

// Award every feat whose condition `event` now meets. `event` is one of:
// { type: 'word', word, isDrift } | { type: 'roundEnd' } | { type: 'gameEnd' }
export function checkFeats(state, event) {
  const earned = [];
  const award = (id) => {
    if (!state.feats.has(id)) {
      state.feats.add(id);
      earned.push(id);
    }
  };
  if (event.type === 'word') {
    if (state.wordsTotal >= 1) award('first-dip');
    if (event.word.length >= 6) award('long-haul');
    if (event.word.length === 7) award('seven-seas');
    if (state.streak >= 3) award('streak-3');
    if (state.streak >= 5) award('streak-5');
    if (event.isDrift) award('drift-catcher');
    if (state.elapsed - state.lastShiftAt <= TIDE_RIDER_WINDOW_SECONDS) award('tide-rider');
    if (state.roundScore >= 100) award('century');
    if (state.roundWords >= 10) award('wordsmith');
    if (/[QZJX]/.test(event.word)) award('rare-catch');
    if (state.driftCaught >= 2) award('tide-master');
  }
  if (event.type === 'gameEnd' && state.score >= 300) award('full-sail');
  return earned;
}
