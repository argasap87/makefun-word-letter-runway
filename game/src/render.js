// render.js — draws every screen of LETTER RUNWAY on one canvas.
// Bright, dense, readable at thumbnail size: chunky tiles, a huge word bar,
// and the rules strip always on screen during play.
import { CFG, VOWELS } from './config.js';
import { laneX, currentWord } from './world.js';

const C = CFG.COLORS;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

function text(ctx, s, x, y, size, color, weight = 800, align = 'center', font = 'Arial, sans-serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function laneBounds() {
  const runwayW = CFG.W - 160;
  return { x0: 80, w: runwayW / CFG.LANES };
}

export function drawBackground(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, CFG.H);
  g.addColorStop(0, C.bgTop);
  g.addColorStop(1, C.bgBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  // Faint moving chevrons down the runway, for momentum.
  ctx.save();
  ctx.globalAlpha = 0.06;
  ctx.fillStyle = '#ffffff';
  const off = (world.time * 40) % 90;
  for (let y = -90 + off; y < CFG.H; y += 90) {
    for (let x = 40; x < CFG.W; x += 160) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 34, y + 22);
      ctx.lineTo(x, y + 44);
      ctx.lineTo(x + 16, y + 22);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawRunway(ctx, world) {
  const { x0, w } = laneBounds();
  ctx.fillStyle = C.runway;
  rr(ctx, x0 - 8, CFG.LANE_TOP - 10, w * CFG.LANES + 16, CFG.LANE_BOTTOM - CFG.LANE_TOP + 20, 18);
  ctx.fill();
  for (let i = 0; i < CFG.LANES; i++) {
    const x = x0 + i * w;
    if (i % 2 === 0) {
      ctx.fillStyle = C.laneAlt;
      ctx.fillRect(x, CFG.LANE_TOP - 4, w, CFG.LANE_BOTTOM - CFG.LANE_TOP + 8);
    }
    ctx.strokeStyle = C.laneLine;
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 10]);
    ctx.beginPath();
    ctx.moveTo(x, CFG.LANE_TOP);
    ctx.lineTo(x, CFG.LANE_BOTTOM);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Checkered finish line at the bottom — cross it and the letter is gone.
  const fy = CFG.LANE_BOTTOM;
  const sq = 12;
  for (let x = x0 - 8; x < x0 + w * CFG.LANES + 8; x += sq) {
    ctx.fillStyle = (Math.floor((x - x0) / sq) % 2 === 0) ? '#ffffff' : '#111a3d';
    ctx.fillRect(x, fy, sq, 10);
  }
}

function drawTile(ctx, world, t) {
  const cx = laneX(t.lane);
  const s = CFG.TILE;
  const x = cx - s / 2;
  const y = t.y - s / 2;
  ctx.save();
  // Soft shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  rr(ctx, x + 3, y + 5, s, s, 16);
  ctx.fill();
  const face = t.picked ? C.tilePicked : (VOWELS.has(t.ch) ? C.tileVowel : C.tileFace);
  ctx.fillStyle = face;
  rr(ctx, x, y, s, s, 16);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = t.picked ? '#0a7a52' : C.tileEdge;
  rr(ctx, x, y, s, s, 16);
  ctx.stroke();
  text(ctx, t.ch.toUpperCase(), cx, t.y + 2, 46, '#16224f', 900);
  if (t.picked) {
    // Order badge: the tile's position in the current word.
    ctx.fillStyle = '#0a7a52';
    ctx.beginPath();
    ctx.arc(x + s - 8, y + 10, 15, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, String(t.pickedIndex + 1), x + s - 8, y + 11, 17, '#ffffff', 900);
  }
  ctx.restore();
}

function drawHud(ctx, world) {
  ctx.fillStyle = C.hudBg;
  ctx.fillRect(0, 0, CFG.W, 76);
  ctx.fillStyle = C.accent;
  ctx.fillRect(0, 76, CFG.W, 4);
  text(ctx, 'SCORE', 110, 24, 15, C.muted, 800);
  text(ctx, String(world.score), 110, 54, 34, '#ffffff', 900);
  const mm = Math.max(0, Math.ceil(world.timeLeft));
  const timeColor = mm <= 10 ? C.danger : '#ffffff';
  text(ctx, 'TIME', 640, 24, 15, C.muted, 800);
  text(ctx, `${Math.floor(mm / 60)}:${String(mm % 60).padStart(2, '0')}`, 640, 54, 34, timeColor, 900);
  text(ctx, 'CHAIN', 890, 24, 15, C.muted, 800);
  // HUD shows the chain banked so far (words locked in a row), matching the
  // CHAIN banner at lock time; the next word scores one higher.
  text(ctx, `x${Math.max(1, world.chain - 1)}`, 890, 54, 30, world.chain >= 3 ? C.accent : '#ffffff', 900);
  text(ctx, 'WORDS', 1010, 24, 15, C.muted, 800);
  text(ctx, String(world.wordsFound), 1010, 54, 30, '#ffffff', 900);
  // SEED pill — the twist, always visible.
  const seed = world.seedLetters ? world.seedLetters.toUpperCase() : '--';
  ctx.fillStyle = world.seedLetters ? C.accent2 : 'rgba(255,255,255,0.15)';
  rr(ctx, 1085, 16, 165, 44, 22);
  ctx.fill();
  text(ctx, `SEED ${seed}`, 1167, 39, 20, '#ffffff', 900);
}

function drawWordBar(ctx, world) {
  const barY = 576;
  ctx.fillStyle = C.wordBar;
  rr(ctx, 80, barY, 880, 64, 16);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = world.current.length > 0 ? C.mint : 'rgba(255,255,255,0.25)';
  rr(ctx, 80, barY, 880, 64, 16);
  ctx.stroke();
  const word = currentWord(world);
  if (word) {
    text(ctx, word.toUpperCase().split('').join(' '), 520, barY + 34, 44, '#ffffff', 900);
  } else {
    text(ctx, 'CLICK LETTERS TO SPELL A WORD…', 520, barY + 34, 22, C.muted, 700);
  }
  // SUBMIT + CLEAR buttons (mouse-friendly).
  const submitOn = word.length >= 3;
  ctx.fillStyle = submitOn ? C.mint : 'rgba(255,255,255,0.18)';
  rr(ctx, 980, barY, 150, 64, 16);
  ctx.fill();
  text(ctx, 'ENTER ⏎', 1055, barY + 22, 20, submitOn ? '#062b1d' : C.muted, 900);
  text(ctx, 'LOCK WORD', 1055, barY + 46, 13, submitOn ? '#062b1d' : C.muted, 800);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  rr(ctx, 1145, barY, 55, 64, 16);
  ctx.fill();
  text(ctx, '✕', 1172, barY + 34, 26, '#ffffff', 900);
}

function drawRulesStrip(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(0, 652, CFG.W, 68);
  text(
    ctx,
    'CLICK letters in order  •  ENTER locks the word  •  LAST 2 LETTERS seed the next batch  •  don’t let letters fly off!',
    640, 672, 19, '#ffffff', 800,
  );
  text(ctx, 'Type letters on keyboard  •  Backspace undo  •  P pause  •  M mute', 640, 700, 14, C.muted, 700);
}

function drawMessage(ctx, world) {
  if (!world.message || world.time > world.messageUntil) return;
  const colors = { good: C.mint, bad: C.danger, info: C.sky };
  const bg = colors[world.messageKind] || C.sky;
  ctx.save();
  ctx.font = '800 21px Arial, sans-serif';
  const w = ctx.measureText(world.message).width + 44;
  const x = (CFG.W - w) / 2;
  const y = 500;
  ctx.fillStyle = 'rgba(4,8,28,0.88)';
  rr(ctx, x, y, w, 44, 22);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = bg;
  rr(ctx, x, y, w, 44, 22);
  ctx.stroke();
  text(ctx, world.message, CFG.W / 2, y + 23, 21, '#ffffff', 800);
  ctx.restore();
}

function drawBanner(ctx, world) {
  if (!world.banner || world.time > world.bannerUntil) return;
  const age = world.bannerUntil - world.time; // time left on the banner
  const since = world.time - (world.bannerAt || 0); // time since it appeared
  // Pop in during the first 0.25s, then hold at full size (frozen banners in
  // screenshot scenes stay readable instead of ballooning).
  const scale = since < 0.25 ? 1 + (0.25 - since) * 0.8 : 1;
  ctx.save();
  ctx.translate(CFG.W / 2, 300);
  ctx.scale(scale, scale);
  ctx.globalAlpha = Math.min(1, age / 0.3);
  ctx.fillStyle = 'rgba(4,8,28,0.85)';
  rr(ctx, -260, -52, 520, 104, 24);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = C.accent;
  rr(ctx, -260, -52, 520, 104, 24);
  ctx.stroke();
  text(ctx, world.banner, 0, 2, 56, C.accent, 900);
  ctx.restore();
}

function drawTitle(ctx, world) {
  drawBackground(ctx, world);
  // Decorative falling tiles, kept to the side margins so they never cover text.
  const deco = ['L', 'E', 'T', 'T', 'E', 'R', 'R', 'U', 'N', 'W', 'A', 'Y'];
  deco.forEach((ch, i) => {
    const side = i % 2 === 0;
    const x = side ? 60 + (i % 6) * 34 : 1220 - (i % 6) * 34;
    const y = 110 + ((world.time * 26 + i * 53) % 480);
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = i % 2 ? C.tileVowel : C.tileFace;
    rr(ctx, x - 26, y - 26, 52, 52, 12);
    ctx.fill();
    ctx.globalAlpha = 0.4;
    text(ctx, ch, x, y + 1, 30, '#16224f', 900);
    ctx.restore();
  });
  text(ctx, 'LETTER RUNWAY', 640, 108, 84, '#ffffff', 900);
  text(ctx, 'Letters stream down the runway — click them in order to spell a word,', 640, 168, 24, C.accent, 800);
  text(ctx, 'and the word’s LAST TWO LETTERS seed the next letters that arrive.', 640, 198, 24, C.accent, 800);
  // How-to-play panel.
  ctx.fillStyle = 'rgba(6,10,32,0.88)';
  rr(ctx, 290, 232, 700, 268, 20);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = C.accent;
  rr(ctx, 290, 232, 700, 268, 20);
  ctx.stroke();
  text(ctx, 'HOW TO PLAY', 640, 264, 26, C.accent, 900);
  const lines = [
    '1.  CLICK letter tiles in order — or TYPE the letters.',
    '2.  ENTER locks a word of 3+ letters. Score = letters² × chain.',
    '3.  THE TWIST: the word’s LAST 2 LETTERS become the SEED —',
    '      the next letters are biased toward words starting with them.',
    '4.  A letter that flies off the bottom costs 5 pts.',
    '      An invalid lock breaks the chain.',
    '5.  90 seconds. Chain valid words in a row to multiply your score!',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 304 + i * 30, 20, '#ffffff', 700, 'center'));
  const blink = true;
  if (blink) text(ctx, '▶  PRESS SPACE OR CLICK TO START', 640, 556, 30, C.mint, 900);
  text(ctx, 'P pause   •   M mute   •   Backspace undo', 640, 606, 16, C.muted, 700);
  text(ctx, 'A word game with a twist — every word you play shapes the letters you get next.', 640, 668, 18, '#e8ecff', 700);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(4,8,28,0.72)';
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  text(ctx, 'PAUSED', 640, 320, 72, '#ffffff', 900);
  text(ctx, 'Press P to resume', 640, 392, 26, C.muted, 700);
}

function drawGameOver(ctx, world) {
  drawBackground(ctx, world);
  ctx.fillStyle = 'rgba(6,10,32,0.92)';
  rr(ctx, 340, 110, 600, 470, 24);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = C.accent;
  rr(ctx, 340, 110, 600, 470, 24);
  ctx.stroke();
  text(ctx, 'TIME’S UP!', 640, 168, 54, C.accent, 900);
  text(ctx, 'FINAL SCORE', 640, 222, 20, C.muted, 800);
  text(ctx, String(world.score), 640, 286, 84, '#ffffff', 900);
  const rows = [
    ['Words found', String(world.wordsFound)],
    ['Longest word', world.longestWord ? `${world.longestWord.toUpperCase()} (${world.longestLen})` : '—'],
    ['Best chain', `x${Math.max(1, world.bestChain)}`],
    ['Letters that flew off', String(world.missed)],
  ];
  rows.forEach(([label, value], i) => {
    const y = 366 + i * 40;
    text(ctx, label, 480, y, 22, C.muted, 700, 'left');
    text(ctx, value, 800, y, 22, '#ffffff', 900, 'right');
  });
  text(ctx, 'PRESS R OR SPACE TO PLAY AGAIN', 640, 546, 26, C.mint, 900);
}

export function render(ctx, world) {
  ctx.clearRect(0, 0, CFG.W, CFG.H);
  if (world.mode === 'title') {
    drawTitle(ctx, world);
    return;
  }
  drawBackground(ctx, world);
  drawRunway(ctx, world);
  // Tiles slide in from the runway's top edge: clip them to the runway so
  // none ever overlaps the HUD bar above it.
  ctx.save();
  ctx.beginPath();
  ctx.rect(72, CFG.LANE_TOP - 10, CFG.W - 144, CFG.LANE_BOTTOM - CFG.LANE_TOP + 20);
  ctx.clip();
  for (const t of world.letters) drawTile(ctx, world, t);
  ctx.restore();
  drawHud(ctx, world);
  drawWordBar(ctx, world);
  drawRulesStrip(ctx);
  drawMessage(ctx, world);
  drawBanner(ctx, world);
  if (world.mode === 'paused') drawPaused(ctx);
  if (world.mode === 'over') drawGameOver(ctx, world);
}
