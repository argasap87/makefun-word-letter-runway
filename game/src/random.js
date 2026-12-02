// random.js — small seeded RNG (mulberry32) plus the weighted picks the game
// needs. Seeded so a screenshot scene (?shot=...&seed=N) renders the same
// letters every time.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one key from a {letter: weight} table. */
export function weightedPick(rng, table) {
  let total = 0;
  for (const k in table) total += table[k];
  let roll = rng() * total;
  for (const k in table) {
    roll -= table[k];
    if (roll <= 0) return k;
  }
  return Object.keys(table)[0];
}

export function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

export function range(rng, min, max) {
  return min + rng() * (max - min);
}

export function shuffle(rng, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
