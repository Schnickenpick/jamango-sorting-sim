/**
 * Deterministic PRNG (mulberry32). Client and server both build a round's bar
 * permutation from the server-issued seed, so they must produce identical sequences.
 */
export function createRng(seed: number): () => number {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/** Values 1..n shuffled with Fisher-Yates using the seeded PRNG. */
export function shuffledBars(n: number, seed: number): number[] {
    const rng = createRng(seed);
    const values = Array.from({ length: n }, (_, i) => i + 1);
    for (let i = n - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        const tmp = values[i];
        values[i] = values[j];
        values[j] = tmp;
    }
    return values;
}
