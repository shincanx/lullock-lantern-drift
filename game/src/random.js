// Lullock — Lantern Drift: one small seeded random source, so a session
// can be replayed exactly (the screenshots use seed 1) and nothing in the
// night ever feels shuffled by accident.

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

// Pick a value in [min, max) from a seeded source.
export function range(random, min, max) {
  return min + random() * (max - min);
}
