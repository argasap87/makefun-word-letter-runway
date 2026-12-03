[![Build a Word Game People Want to Play competition](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/argasap87/makefun-word-letter-runway/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/argasap87/makefun-word-letter-runway/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# LETTER RUNWAY

**Letters stream down the runway — click them in order to spell a word, and the word's last two letters seed the next letters that arrive.**

A fresh twist on wordplay (not Wordle, Scrabble, or a crossword): letters slide down five runway lanes. Click them in order — or type them — to build the current word, then press Enter to lock a valid word of 3+ letters. The word's **last two letters become the SEED**, shown on screen, biasing which letters spawn next. Every word you play shapes the letters you get next, so chaining words that share letters is the skill. A letter that flies off the finish line costs 5 points and breaks your chain.

## Rules

- **Spell words** of 3–7 letters from the tiles on the runway. Validity is checked against a curated list of 2,155 common English words (`game/src/words.js`).
- **Score = letters² × chain multiplier.** The chain grows with each consecutive valid word and breaks on a failed lock (a word that isn't in the list) or when the round timer ends. The HUD shows the chain banked so far (words locked in a row); the next word scores at one higher.
- **The seed:** after every locked word, its last two letters are shown as the SEED and the next letters are biased toward words starting with those two letters (the seed letters themselves are guaranteed to arrive in the next wave).
- **Miss:** a letter that crosses the finish line costs 5 points. Locking a word that isn't in the list shows "NOT A WORD" and resets the chain.
- **Round:** 90 seconds. Words found, longest word, and best chain are shown on the game-over screen.

## Controls

| Input | Action |
|---|---|
| Click a tile / type a letter | Add it to the current word |
| Enter (or the on-screen LOCK button) | Lock the word |
| Backspace / Esc | Undo one letter / clear the word |
| Space | Start / restart |
| P | Pause |
| R | Restart from game over |
| M | Mute |

## How to run

No build step, no network — plain static files, playable offline in desktop Chrome:

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` directly in a browser (ES modules are loaded from relative paths; serving over HTTP is recommended).

Deterministic screenshot scenes (real game code, real state, seeded):

```
game/index.html?shot=start&seed=1   # title screen + how-to-play panel
game/index.html?shot=play&seed=1    # dense mid-round, word half-built
game/index.html?shot=chain&seed=1   # big word just locked, chain x3, new seed arriving
game/index.html?shot=end&seed=1     # game over with final score + stats
```

## Files

- `game/index.html` — the page (canvas + screen-reader status line)
- `game/src/config.js` — tunables and colours
- `game/src/random.js` — seeded RNG
- `game/src/input.js` — mouse + keyboard
- `game/src/words.js` — the 2,155-word list
- `game/src/world.js` — game state and rules (spawn, seed, scoring, timer)
- `game/src/render.js` — all drawing
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/main.js` — boot, game loop, WebAudio bleeps
- `main.ts` — copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — 4 screenshots (1280×720); the first by name is the cover

Sound is WebAudio oscillator bleeps only — no audio assets, no network requests. An `aria-live` status line announces score, words, and time for screen readers.
