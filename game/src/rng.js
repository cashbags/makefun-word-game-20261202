// rng.js — Seeded random numbers (mulberry32) for LETTERTIDE.
// One job: every random choice in the game flows from one seed, so a
// fixed seed replays the exact same board, tide and drift word.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Integer in [0, n) from the seeded stream.
export function randInt(rng, n) {
  return Math.floor(rng() * n);
}

// Pick one element of an array from the seeded stream.
export function randPick(rng, arr) {
  return arr[randInt(rng, arr.length)];
}
