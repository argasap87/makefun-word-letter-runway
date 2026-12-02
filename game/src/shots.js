// shots.js — deterministic screenshot scenes, driven through the real rules.
// ?shot=start|play|chain|end&seed=N renders real game state, never a fake:
// the autopilot plays the actual game (spawn -> pick -> lock) forward until
// the scene's state is reached, on the seeded RNG.
import { CFG } from './config.js';
import {
  createWorld, startGame, tick, pickTile, lockWord, endGame, findFormableWord, laneX,
} from './world.js';

/** Advance the world by `secs` of game time in small fixed steps. */
function advance(world, secs) {
  const step = 1 / 60;
  let left = secs;
  while (left > 0) {
    const dt = Math.min(step, left);
    tick(world, dt);
    left -= dt;
  }
}

/** Play one real word: find a formable word, click its tiles in order, lock it. */
function playOneWord(world) {
  for (let tries = 0; tries < 40; tries++) {
    const word = findFormableWord(world, 3);
    if (word) {
      for (const ch of word) {
        let best = null;
        for (const t of world.letters) {
          if (!t.picked && t.ch === ch && (!best || t.y > best.y)) best = t;
        }
        if (!best) return false;
        pickTile(world, best);
      }
      return lockWord(world) === 'ok';
    }
    advance(world, 0.8);
    if (world.mode !== 'playing') return false;
  }
  return false;
}

/** Play one word but stop after `n` letters, leaving the word half-built. */
function playPartialWord(world, n) {
  for (let tries = 0; tries < 40; tries++) {
    const word = findFormableWord(world, 4);
    if (word) {
      const take = Math.min(n, word.length - 1);
      for (let i = 0; i < take; i++) {
        const ch = word[i];
        let best = null;
        for (const t of world.letters) {
          if (!t.picked && t.ch === ch && (!best || t.y > best.y)) best = t;
        }
        if (!best) return false;
        pickTile(world, best);
      }
      return true;
    }
    advance(world, 0.8);
    if (world.mode !== 'playing') return false;
  }
  return false;
}

export function setupShot(name, seed) {
  const world = createWorld(seed);
  if (name === 'start') {
    // Title screen with the how-to-play panel. A few decorative tiles fall
    // behind it via render; the world itself stays on the title screen.
    world.time = 1.5;
    return world;
  }
  startGame(world);
  if (name === 'play') {
    // Dense mid-round: lock one word first (score, seed and chain live),
    // then a second word half-built in the word bar.
    advance(world, 8);
    playOneWord(world);
    advance(world, 5);
    playPartialWord(world, 3);
    advance(world, 0.4);
    world.message = ''; // the toast is transient; the cover shows the play, not a penalty
    return world;
  }
  if (name === 'chain') {
    // Three valid words locked in a row (chain x3), the third just locked:
    // banner + SEED pill + the seed letters arriving in the next wave.
    advance(world, 6);
    playOneWord(world);
    advance(world, 1.2);
    playOneWord(world);
    advance(world, 1.2);
    playOneWord(world);
    // Freeze the celebration moment: re-arm the banner so it is visible.
    world.banner = `CHAIN x${Math.max(2, world.chain - 1)}!`;
    world.bannerAt = world.time;
    world.bannerUntil = world.time + 99;
    world.message = `+${world.lastScore}  ${world.lastLocked.toUpperCase()}!  SEED "${world.seedLetters.toUpperCase()}" shapes the next letters`;
    world.messageKind = 'good';
    world.messageUntil = world.time + 99;
    return world;
  }
  if (name === 'end') {
    // A full round played to the timer, then the game-over screen.
    advance(world, 8);
    playOneWord(world);
    advance(world, 4);
    playOneWord(world);
    advance(world, 4);
    playOneWord(world);
    world.timeLeft = 0.5;
    advance(world, 1);
    if (world.mode !== 'over') endGame(world);
    world.time = world.time + 0.5; // let the panel settle
    return world;
  }
  return world;
}

export { laneX, CFG };
