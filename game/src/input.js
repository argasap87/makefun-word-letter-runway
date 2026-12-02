// input.js — mouse + keyboard for LETTER RUNWAY.
// Click a tile to add its letter, type letters to pick them, Enter locks the
// word, Backspace undoes one letter, P pauses, M mutes, Space/R starts.
import { CFG } from './config.js';
import {
  pickAt, pickLetter, unpickLast, lockWord, startGame, togglePause,
} from './world.js';

function canvasPos(canvas, ev) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = CFG.W / rect.width;
  const scaleY = CFG.H / rect.height;
  return { x: (ev.clientX - rect.left) * scaleX, y: (ev.clientY - rect.top) * scaleY };
}

function hitSubmit(world, x, y) {
  return x >= 980 && x <= 1130 && y >= 576 && y <= 640;
}

function hitClear(world, x, y) {
  return x >= 1145 && x <= 1200 && y >= 576 && y <= 640;
}

export function attachInput(canvas, world, audio) {
  canvas.addEventListener('pointerdown', (ev) => {
    const { x, y } = canvasPos(canvas, ev);
    if (world.mode === 'title') { startGame(world); return; }
    if (world.mode === 'over') { startGame(world); return; }
    if (world.mode !== 'playing') return;
    if (hitSubmit(world, x, y)) { lockWord(world); return; }
    if (hitClear(world, x, y)) {
      // Clear button: unpick every letter.
      while (unpickLast(world)) { /* drain */ }
      return;
    }
    pickAt(world, x, y);
  });

  window.addEventListener('keydown', (ev) => {
    const key = ev.key;
    if (key === 'm' || key === 'M') {
      world.muted = !world.muted;
      if (audio) audio.setMuted(world.muted);
      return;
    }
    if (world.mode === 'title' && (key === ' ' || key === 'Enter')) {
      ev.preventDefault();
      startGame(world);
      return;
    }
    if (world.mode === 'over' && (key === ' ' || key === 'r' || key === 'R' || key === 'Enter')) {
      ev.preventDefault();
      startGame(world);
      return;
    }
    if (key === 'p' || key === 'P') {
      togglePause(world);
      return;
    }
    if (world.mode !== 'playing') return;
    if (key === 'Enter') {
      ev.preventDefault();
      lockWord(world);
    } else if (key === 'Backspace') {
      ev.preventDefault();
      unpickLast(world);
    } else if (key === 'Escape') {
      while (unpickLast(world)) { /* drain */ }
    } else if (/^[a-zA-Z]$/.test(key)) {
      pickLetter(world, key.toLowerCase());
    }
  });
}
