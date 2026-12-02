// scoring.js — LETTERTIDE word scoring.
// One job: turn a played word into points. Letter values by rarity,
// a length bonus, a streak multiplier from the third word in a row,
// and the drift-word bonus. Pure arithmetic, no state.
import { DRIFT_BONUS, LETTER_VALUES, STREAK_BONUS_AT, STREAK_MULTIPLIER, lengthBonus } from './config.js';

// Points for `word` when the streak AFTER this word is `newStreak`.
// Returns the breakdown the HUD and the results board show.
export function wordPoints(word, newStreak, isDrift) {
  let base = 0;
  for (const ch of word) base += LETTER_VALUES[ch] || 1;
  base += lengthBonus(word.length);
  const mult = newStreak >= STREAK_BONUS_AT ? STREAK_MULTIPLIER : 1;
  const points = Math.round(base * mult) + (isDrift ? DRIFT_BONUS : 0);
  return { base, mult, drift: isDrift ? DRIFT_BONUS : 0, points };
}
