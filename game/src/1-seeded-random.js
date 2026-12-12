// Tideworn Tarot — 1. Seeded randomness and small shared helpers.
// Every random choice in a run flows through one mulberry32 stream, so a
// ?seed= value fully reproduces the map, the shuffles and the rewards.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (lo, hi) => lo + next() * (hi - lo),
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
    shuffle(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
    weighted(entries) {
      // entries: [[weight, value], ...]
      const total = entries.reduce((s, e) => s + e[0], 0);
      let roll = next() * total;
      for (const [w, v] of entries) { roll -= w; if (roll <= 0) return v; }
      return entries[entries.length - 1][1];
    },
  };
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;

// A fresh, independent stream for pure decoration (stars, waves) so the
// artwork never perturbs the gameplay stream.
export function decorRng(salt) {
  return makeRng(0x9e3779b9 ^ (salt * 2654435761));
}
