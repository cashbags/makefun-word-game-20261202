// shots.js — LETTERTIDE's screenshot scenes behind ?shot=cover|play|streak|end.
// One job: play the real rules forward from a fresh seeded world to a
// fixed scene, so each screenshot is what a short game really looks
// like and the same seed always gives the same frame. The autopilot
// only calls the same select/submit/tick functions a player uses.
import { findAnyWord, findPath, selectTile, startGame, submitPath, tick } from './board.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_ROUND_END } from './render.js';

const STEP = 1 / 30;

// Play one word through the real input path: find it, tap its tiles, submit.
function playWord(state, word) {
  const path = findPath(state, word);
  if (!path) return null;
  for (const i of path) selectTile(state, i);
  return submitPath(state);
}

// Play any word the board can spell, up to `count` times.
function playAnyWords(state, count) {
  let played = 0;
  for (let i = 0; i < count; i += 1) {
    const found = findAnyWord(state);
    if (!found) break;
    if (!playWord(state, found.word)) break;
    played += 1;
  }
  return played;
}

// Let the clock run `seconds` forward in fixed steps.
function runClock(state, seconds) {
  for (let t = 0; t < seconds; t += STEP) tick(state, STEP);
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * cover: the title screen with the how-to-play panel. play: mid-round,
 * two words scored, a third word half-spelled, feedback readable.
 * streak: the drift word caught plus two more words, streak x3 live.
 * end: round 1 played out to its results board.
 */
export function stageShot(name, world) {
  const state = world.state;
  if (name === 'play') {
    startGame(state);
    playAnyWords(state, 2);
    runClock(state, 12);
    // Leave a third word half-spelled on the board.
    const found = findAnyWord(state);
    if (found && found.path.length >= 2) {
      selectTile(state, found.path[0]);
      selectTile(state, found.path[1]);
    }
    return { screen: SCREEN_PLAY };
  }
  if (name === 'streak') {
    startGame(state);
    // Catch the drift word first, then two more for a live streak.
    const drift = state.driftWord;
    playWord(state, drift);
    playAnyWords(state, 2);
    runClock(state, 8);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    startGame(state);
    playAnyWords(state, 4);
    runClock(state, 6);
    // Run the clock out: the round ends on its results board.
    state.timeLeft = 0.4;
    runClock(state, 1);
    return { screen: SCREEN_ROUND_END };
  }
  // cover and anything else: the title screen with its how-to-play panel.
  return { screen: SCREEN_TITLE };
}
