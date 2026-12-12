/** A small seeded random generator (mulberry32), so property tests are reproducible. */
export function createRandom(seed: number) {
  let state = seed >>> 0;

  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  return {
    next,
    /** An integer in [min, max]. */
    int(min: number, max: number) {
      return min + Math.floor(next() * (max - min + 1));
    },
    bool(probability = 0.5) {
      return next() < probability;
    },
    pick<T>(items: readonly T[]) {
      return items[Math.floor(next() * items.length)];
    },
    shuffle<T>(items: readonly T[]) {
      const copy = [...items];

      for (let index = copy.length - 1; index > 0; index -= 1) {
        const swapIndex = Math.floor(next() * (index + 1));
        [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
      }

      return copy;
    },
  };
}

export type Random = ReturnType<typeof createRandom>;
