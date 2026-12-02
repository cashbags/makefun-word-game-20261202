// audio.js — LETTERTIDE's synthesised sounds.
// One job: small WebAudio blips, no audio files. The context is made
// lazily on the first user gesture; muted state lives on the game state.
let ctx = null;

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
    } catch (e) {
      return null;
    }
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, dur, type, gain) {
  const ac = ensureCtx();
  if (!ac) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  osc.connect(g);
  g.connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

// Play a named UI sound: tick, good, bad, tide, start, fanfare.
export function makeSfx(getMuted) {
  return function sfx(name) {
    if (getMuted()) return;
    if (name === 'tick') tone(660, 0.06, 'sine', 0.08);
    if (name === 'good') {
      tone(523, 0.09, 'sine', 0.12);
      setTimeout(() => tone(784, 0.12, 'sine', 0.12), 70);
    }
    if (name === 'bad') tone(160, 0.18, 'sawtooth', 0.07);
    if (name === 'tide') {
      tone(220, 0.25, 'sine', 0.08);
      setTimeout(() => tone(330, 0.25, 'sine', 0.08), 120);
    }
    if (name === 'start') {
      tone(392, 0.1, 'sine', 0.12);
      setTimeout(() => tone(523, 0.1, 'sine', 0.12), 90);
      setTimeout(() => tone(659, 0.16, 'sine', 0.12), 180);
    }
    if (name === 'fanfare') {
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.2, 'sine', 0.12), i * 110));
    }
  };
}
