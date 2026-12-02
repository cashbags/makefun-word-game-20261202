[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/cashbags/makefun-word-game-20261202/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/cashbags/makefun-word-game-20261202/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# LETTERTIDE — Ride the tide, spell the sea

Link adjacent letters on a 6×6 sea of letters to spell words — but the
board never sits still: after every word and every 20 seconds, the tide
slides a row or column, so you read a moving board. Chase the floating
drift word for +40, build streaks for a 1.5× multiplier, and earn 12
feats across 3 rounds of 75 seconds. A complete, original word game
that runs offline in a desktop browser from static files — no network,
no build step.

- **6×6 tide board** — letters dealt from a frequency-weighted bag;
  every scored word vanishes and fresh letters drift in from above
- **The tide twist** — a row or column slides (wrapping) after each
  word and every 20 s, announced on screen; score within 5 s of a
  shift for the TIDE RIDER feat
- **Drift word** — a 4–6 letter target the board can actually spell,
  worth +40; catch 2 in a game for TIDE MASTER
- **2,200 words** — a shipped 3–7 letter dictionary (294×3, 662×4,
  601×5, 420×6, 223×7), checked against every guess
- **Scoring with teeth** — letter values by rarity (Q/Z 10, J/X 8),
  length bonuses (+5/+10/+15), streak ×3 pays 1.5×
- **12 feats** — FIRST DIP, LONG HAUL, SEVEN SEAS, TRIPLE CURRENT,
  RAGING TIDE, DRIFT CATCHER, TIDE RIDER, CENTURY, WORDSMITH,
  RARE CATCH, TIDE MASTER, FULL SAIL
- **3 rounds × 75 s** — each round ends on a results board with its
  score, words, best word and feats earned; the game ends on a full
  breakdown with every feat

## Play

Serve `game/` with any static server and open `game/index.html` in desktop
Chrome. Title screen: ENTER or click PLAY to start.

- **Spell:** click tiles (or arrows to move + Space to pick) — adjacent
  letters only, diagonals count; click the last tile to take it back
- **Submit:** ENTER or the SUBMIT button · **Undo:** Backspace
- **R** restart · **M** mute · **H** how-to-play

## Layout

- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` (Node 22, standard library only)
- `game/index.html` — canvas + module entry
- `game/src/config.js` — board size, rounds, tide, scoring, feats
- `game/src/rng.js` — seeded random numbers (mulberry32)
- `game/src/words.js` — the 2,200-word dictionary + validation
- `game/src/board.js` — board state, selection, tide, refill, rounds
- `game/src/scoring.js` — letter values, length bonus, streak, drift
- `game/src/feats.js` — the 12 feats and when they land
- `game/src/input.js` — mouse + keyboard
- `game/src/render.js` — canvas drawing: board, HUD, panels, results
- `game/src/audio.js` — synthesised WebAudio blips, no audio files
- `game/src/shots.js` — frozen staged states for the 4 screenshots
- `game/src/main.js` — game loop and state machine
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `screenshots/` — 4 real browser renders of the game's own code

Built for the [make.fun best word game bounty](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
($100, top 10 paid). Entry by [cashbags](https://github.com/cashbags).
Referral: https://make.fun/r/qrg7fvky
