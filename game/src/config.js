// config.js — every tunable number and colour for LETTER RUNWAY, in one place.
export const CFG = {
  W: 1280,
  H: 720,
  LANES: 5,
  LANE_TOP: 92,
  LANE_BOTTOM: 556,
  TILE: 78,
  ROUND_SECONDS: 90,
  SPAWN_EVERY: 0.6, // seconds between spawns (shrinks a little as the round goes on)
  SPAWN_MIN: 0.4,
  FALL_MIN: 45, // px per second, slowest lane drift
  FALL_MAX: 78,
  FLY_OFF_PENALTY: 5, // points lost when a letter escapes the runway
  MAX_WORD_LEN: 7,
  // Score for a locked word = letters^2 x chain multiplier.
  CHAIN_START: 1,
  COLORS: {
    bgTop: '#1b2a6b',
    bgBottom: '#0a1030',
    runway: '#16224f',
    laneLine: 'rgba(255,255,255,0.14)',
    laneAlt: 'rgba(255,255,255,0.03)',
    hudBg: '#060a20',
    hudText: '#ffffff',
    accent: '#ffd23f',
    accent2: '#ff5d8f',
    mint: '#2ee6a8',
    sky: '#4fc3ff',
    tileFace: '#fff8e7',
    tileEdge: '#1c2a5e',
    tileVowel: '#ffe9a8',
    tilePicked: '#2ee6a8',
    wordBar: '#101a45',
    danger: '#ff4d4d',
    muted: '#b9c4ee',
  },
};

// English letter frequency (percent) — the base spawn pool when no seed is set.
export const LETTER_FREQ = {
  a: 8.2, b: 1.5, c: 2.8, d: 4.3, e: 12.7, f: 2.2, g: 2.0, h: 6.1, i: 7.0,
  j: 0.2, k: 0.8, l: 4.0, m: 2.4, n: 6.7, o: 7.5, p: 1.9, q: 0.1, r: 6.0,
  s: 6.3, t: 9.1, u: 2.8, v: 1.0, w: 2.4, x: 0.2, y: 2.0, z: 0.1,
};

export const VOWELS = new Set(['a', 'e', 'i', 'o', 'u']);
