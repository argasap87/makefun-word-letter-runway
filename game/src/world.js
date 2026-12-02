// world.js — the whole game state and rules of LETTER RUNWAY, no drawing here.
// Letters slide down 5 lanes. Click (or type) them in order to build the
// current word; Enter locks a valid word of 3+ letters. The word's LAST TWO
// letters become the SEED: the next letters that spawn are biased toward
// words that start with those two letters, so every word you play shapes
// the letters you get next. Score = letters^2 x chain. A letter that flies
// off the bottom costs 5 points; a failed lock breaks the chain. 90-second rounds.
import { CFG, LETTER_FREQ } from './config.js';
import { mulberry32, weightedPick, range } from './random.js';
import { isWord, wordsStartingWith, WORDS } from './words.js';

let nextTileId = 1;

export function laneX(lane) {
  const runwayW = CFG.W - 160;
  const laneW = runwayW / CFG.LANES;
  return 80 + lane * laneW + laneW / 2;
}

export function createWorld(seed = 1) {
  const rng = mulberry32(seed);
  const world = {
    rng,
    mode: 'title', // title | playing | paused | over
    time: 0, // wall-clock seconds since boot (drives animations)
    timeLeft: CFG.ROUND_SECONDS,
    elapsed: 0,
    letters: [], // {id, ch, lane, y, speed, picked, pickedIndex, born}
    current: [], // picked tiles, in the order clicked
    score: 0,
    chain: CFG.CHAIN_START,
    bestChain: 0,
    wordsFound: 0,
    longestWord: '',
    longestLen: 0,
    seedLetters: '', // last two letters of the last locked word
    spawnQueue: [], // letters guaranteed to arrive next (the seed letters)
    spawnTimer: 0,
    missed: 0,
    message: '', // feedback line ("NOT A WORD", "+36  RUNWAY!", ...)
    messageKind: '', // info | good | bad
    messageUntil: 0,
    banner: '', // big centre flash, e.g. "CHAIN x3!"
    bannerAt: 0,
    bannerUntil: 0,
    lastLocked: '',
    lastScore: 0,
    muted: false,
    events: [], // sound cues consumed by main.js: 'tick' | 'lock' | 'bad' | 'miss' | 'over'
    stats: { locks: 0, rejects: 0, flyOffs: 0 },
  };
  return world;
}

export function currentWord(world) {
  return world.current.map((t) => t.ch).join('');
}

/** Build the spawn pool: base English frequency, boosted with the letters of
 *  words that start with the current seed bigram, so the seed really shapes
 *  what arrives next. */
export function spawnPool(world) {
  const pool = { ...LETTER_FREQ };
  if (world.seedLetters.length === 2) {
    const starters = wordsStartingWith(world.seedLetters);
    for (const w of starters) {
      for (const ch of w) pool[ch] = (pool[ch] || 0) + 2.2;
    }
    // The seed letters themselves get the biggest boost.
    pool[world.seedLetters[0]] += 6;
    pool[world.seedLetters[1]] += 6;
  }
  return pool;
}

function spawnLetter(world) {
  let ch;
  if (world.spawnQueue.length > 0) {
    ch = world.spawnQueue.shift();
  } else {
    ch = weightedPick(world.rng, spawnPool(world));
  }
  // Avoid piling three of the same letter on screen at once.
  const same = world.letters.filter((t) => t.ch === ch && !t.picked).length;
  if (same >= 3) ch = weightedPick(world.rng, LETTER_FREQ);
  // Spread tiles down a lane: prefer a lane whose topmost tile has already
  // slid well clear of the runway entrance, so tiles never stack on each other.
  const clearLanes = [];
  for (let lane = 0; lane < CFG.LANES; lane++) {
    const top = Math.min(
      ...world.letters.filter((t) => t.lane === lane).map((t) => t.y),
      Infinity,
    );
    if (top > CFG.LANE_TOP + 110) clearLanes.push(lane);
  }
  const lane = clearLanes.length > 0
    ? clearLanes[Math.floor(world.rng() * clearLanes.length)]
    : Math.floor(world.rng() * CFG.LANES);
  world.letters.push({
    id: nextTileId++,
    ch,
    lane,
    y: CFG.LANE_TOP - CFG.TILE / 2 - world.rng() * 20,
    speed: range(world.rng, CFG.FALL_MIN, CFG.FALL_MAX),
    picked: false,
    pickedIndex: -1,
    born: world.time,
  });
}

export function startGame(world) {
  world.mode = 'playing';
  world.timeLeft = CFG.ROUND_SECONDS;
  world.elapsed = 0;
  world.letters = [];
  world.current = [];
  world.score = 0;
  world.chain = CFG.CHAIN_START;
  world.bestChain = 0;
  world.wordsFound = 0;
  world.longestWord = '';
  world.longestLen = 0;
  world.seedLetters = '';
  world.spawnQueue = [];
  world.spawnTimer = 0;
  world.missed = 0;
  world.message = '';
  world.banner = '';
  world.lastLocked = '';
  world.lastScore = 0;
  world.stats = { locks: 0, rejects: 0, flyOffs: 0 };
  // Opening deal: a full runway so the first seconds are already playable —
  // two staggered rows, one tile per lane per row, so nothing overlaps.
  for (let i = 0; i < 10; i++) {
    spawnLetter(world);
    const t = world.letters[i];
    t.lane = i % CFG.LANES;
    t.y = CFG.LANE_TOP + 40 + Math.floor(i / CFG.LANES) * 150 + (i % CFG.LANES) * 28;
  }
  setMessage(world, 'CLICK letters in order — ENTER locks the word!', 'info', 4);
}

function setMessage(world, text, kind, secs = 2.2) {
  world.message = text;
  world.messageKind = kind;
  world.messageUntil = world.time + secs;
}

function setBanner(world, text, secs = 1.6) {
  world.banner = text;
  world.bannerAt = world.time;
  world.bannerUntil = world.time + secs;
}

export function pickTile(world, tile) {
  if (world.mode !== 'playing' || tile.picked) return false;
  if (world.current.length >= CFG.MAX_WORD_LEN) {
    setMessage(world, `Max ${CFG.MAX_WORD_LEN} letters — press ENTER to lock!`, 'bad');
    world.events.push('bad');
    return false;
  }
  tile.picked = true;
  tile.pickedIndex = world.current.length;
  world.current.push(tile);
  world.events.push('tick');
  return true;
}

/** Click position (canvas coords) -> pick the tile under it, if any. */
export function pickAt(world, x, y) {
  if (world.mode !== 'playing') return false;
  let best = null;
  let bestD = Infinity;
  for (const t of world.letters) {
    if (t.picked) continue;
    const cx = laneX(t.lane);
    const dx = Math.abs(x - cx);
    const dy = Math.abs(y - t.y);
    if (dx <= CFG.TILE / 2 + 6 && dy <= CFG.TILE / 2 + 6) {
      const d = dx + dy;
      if (d < bestD) { bestD = d; best = t; }
    }
  }
  return best ? pickTile(world, best) : false;
}

/** Type a letter: pick the lowest (most urgent) matching tile on screen. */
export function pickLetter(world, ch) {
  if (world.mode !== 'playing') return false;
  let best = null;
  for (const t of world.letters) {
    if (t.picked || t.ch !== ch) continue;
    if (!best || t.y > best.y) best = t;
  }
  return best ? pickTile(world, best) : false;
}

export function unpickLast(world) {
  const t = world.current.pop();
  if (!t) return false;
  t.picked = false;
  t.pickedIndex = -1;
  return true;
}

export function clearCurrent(world) {
  for (const t of world.current) { t.picked = false; t.pickedIndex = -1; }
  world.current = [];
}

/** Enter / SUBMIT: lock the current word. Returns 'ok' | 'short' | 'notword'. */
export function lockWord(world) {
  if (world.mode !== 'playing') return 'idle';
  const word = currentWord(world);
  if (word.length < 3) {
    setMessage(world, 'Too short — words need 3+ letters!', 'bad');
    world.events.push('bad');
    return 'short';
  }
  if (!isWord(word)) {
    world.stats.rejects++;
    world.chain = CFG.CHAIN_START; // a miss breaks the chain
    setMessage(world, `"${word.toUpperCase()}" — NOT A WORD`, 'bad');
    world.events.push('bad');
    clearCurrent(world);
    return 'notword';
  }
  // Valid word: score = letters^2 x chain.
  const pts = word.length * word.length * world.chain;
  world.score += pts;
  world.lastLocked = word;
  world.lastScore = pts;
  world.wordsFound++;
  world.stats.locks++;
  if (word.length > world.longestLen) {
    world.longestLen = word.length;
    world.longestWord = word;
  }
  world.bestChain = Math.max(world.bestChain, world.chain);
  // THE SEED: the word's last two letters shape the next letters.
  world.seedLetters = word.slice(-2);
  // Guarantee the seed letters arrive in the next wave.
  world.spawnQueue.push(world.seedLetters[0], world.seedLetters[1]);
  setMessage(
    world,
    `+${pts}  ${word.toUpperCase()}!  SEED "${world.seedLetters.toUpperCase()}" shapes the next letters`,
    'good',
  );
  if (world.chain >= 2) setBanner(world, `CHAIN x${world.chain}!`, 1.6);
  world.events.push('lock');
  // Remove the used tiles with a pop (render reads lastLocked + time).
  for (const t of world.current) {
    world.letters = world.letters.filter((l) => l.id !== t.id);
  }
  world.current = [];
  world.chain += 1;
  return 'ok';
}

function flyOff(world, tile) {
  world.letters = world.letters.filter((l) => l.id !== tile.id);
  if (tile.picked) {
    // A picked tile escaping unpicks itself from the current word.
    world.current = world.current.filter((t) => t.id !== tile.id);
    world.current.forEach((t, i) => { t.pickedIndex = i; });
  }
  world.missed++;
  world.stats.flyOffs++;
  world.score = Math.max(0, world.score - CFG.FLY_OFF_PENALTY);
  // An escaped letter costs points but does NOT break the chain: the chain
  // is about words, and it breaks only on a failed lock (a miss) or the timer.
  setMessage(world, `"${tile.ch.toUpperCase()}" flew off!  -${CFG.FLY_OFF_PENALTY} pts`, 'bad');
  world.events.push('miss');
}

export function tick(world, dt) {
  world.time += dt;
  if (world.mode !== 'playing') return;
  world.elapsed += dt;
  world.timeLeft -= dt;
  if (world.timeLeft <= 0) {
    world.timeLeft = 0;
    endGame(world);
    return;
  }
  // Spawning speeds up slightly as the round goes on.
  const interval = Math.max(
    CFG.SPAWN_MIN,
    CFG.SPAWN_EVERY - world.elapsed * 0.003,
  );
  world.spawnTimer += dt;
  if (world.spawnTimer >= interval) {
    world.spawnTimer = 0;
    spawnLetter(world);
  }
  // Letters slide down; the ones that reach the end fly off.
  const escaped = [];
  for (const t of world.letters) {
    t.y += t.speed * dt;
    if (t.y - CFG.TILE / 2 > CFG.LANE_BOTTOM) escaped.push(t);
  }
  for (const t of escaped) flyOff(world, t);
}

export function endGame(world) {
  world.mode = 'over';
  world.bestChain = Math.max(world.bestChain, world.chain - 1 > 0 ? world.chain - 1 : 0);
  setMessage(world, '', 'info', 0);
  world.banner = '';
  world.events.push('over');
}

export function togglePause(world) {
  if (world.mode === 'playing') world.mode = 'paused';
  else if (world.mode === 'paused') world.mode = 'playing';
}

/** Find a word in the list that can be spelled from the tiles currently on
 *  screen (unpicked). Used by the screenshot autopilot and by tests. */
export function findFormableWord(world, minLen = 3) {
  const pool = {};
  for (const t of world.letters) {
    if (!t.picked) pool[t.ch] = (pool[t.ch] || 0) + 1;
  }
  const fits = (w) => {
    const need = {};
    for (const ch of w) {
      need[ch] = (need[ch] || 0) + 1;
      if (need[ch] > (pool[ch] || 0)) return false;
    }
    return true;
  };
  // Prefer longer, juicier words first.
  const candidates = [];
  for (const w of WORDS) {
    if (w.length >= minLen && fits(w)) candidates.push(w);
  }
  candidates.sort((a, b) => b.length - a.length || a.localeCompare(b));
  return candidates[0] || null;
}
