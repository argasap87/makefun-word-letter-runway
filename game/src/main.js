// main.js — boot, game loop, WebAudio bleeps (oscillator only, no assets),
// the aria-live status line, and the ?shot= scene switch for screenshots.
import { CFG } from './config.js';
import { createWorld, tick, startGame } from './world.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { setupShot } from './shots.js';

// ---- sound: tiny WebAudio bleeps, oscillator only ----
function makeAudio() {
  let ctx = null;
  let muted = false;
  function ensure() {
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = AC ? new AC() : null;
      } catch { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  function beep(freq, dur, type = 'sine', vol = 0.12, when = 0) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    try {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = type;
      o.frequency.value = freq;
      g.gain.setValueAtTime(vol, ac.currentTime + when);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + when + dur);
      o.connect(g).connect(ac.destination);
      o.start(ac.currentTime + when);
      o.stop(ac.currentTime + when + dur + 0.02);
    } catch { /* sound is decoration; never break the game */ }
  }
  return {
    setMuted(m) { muted = m; },
    play(event, world) {
      if (muted) return;
      if (event === 'tick') beep(880, 0.06, 'square', 0.05);
      else if (event === 'lock') {
        const base = 520 + Math.min(world.chain, 8) * 60;
        beep(base, 0.09, 'sine', 0.12);
        beep(base * 1.25, 0.09, 'sine', 0.12, 0.08);
        beep(base * 1.5, 0.14, 'sine', 0.12, 0.16);
      } else if (event === 'bad') beep(160, 0.16, 'sawtooth', 0.08);
      else if (event === 'miss') { beep(320, 0.12, 'sawtooth', 0.08); beep(210, 0.18, 'sawtooth', 0.08, 0.1); }
      else if (event === 'over') {
        [523, 659, 784, 1047].forEach((f, i) => beep(f, 0.16, 'triangle', 0.12, i * 0.14));
      }
    },
  };
}

// ---- boot ----
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('sr-status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || '1') || 1;

const audio = makeAudio();
let world;
if (shot) {
  world = setupShot(shot, seed);
} else {
  world = createWorld(seed);
}
attachInput(canvas, world, audio);

// Test hooks: the play-test drives the real game through these.
window.LR = {
  world,
  startGame: () => startGame(world),
  CFG,
};

let lastStatus = 0;
function announce() {
  if (!statusEl) return;
  const w = world;
  const mm = Math.max(0, Math.ceil(w.timeLeft));
  statusEl.textContent =
    w.mode === 'title' ? 'Letter Runway. Press Space to start.'
    : w.mode === 'over'
      ? `Game over. Final score ${w.score}. ${w.wordsFound} words found. Longest word ${w.longestWord || 'none'}. Best chain ${Math.max(1, w.bestChain)}.`
      : `Score ${w.score}. ${mm} seconds left. Chain times ${Math.max(1, w.chain)}. ${w.wordsFound} words found. Seed ${w.seedLetters || 'none'}.`;
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) tick(world, dt); // screenshot scenes are pre-simulated, frozen in time
  else world.time += dt; // keep title blink / banner animation alive in shots
  while (world.events.length > 0) audio.play(world.events.shift(), world);
  render(ctx, world);
  if (now - lastStatus > 1000) {
    lastStatus = now;
    announce();
  }
  requestAnimationFrame(frame);
}
announce();
requestAnimationFrame(frame);
