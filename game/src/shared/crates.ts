import { ALGORITHMS } from "./algorithms";
import { CRATE_REFUND_FRACTION, TIER_ORDER, tierRank } from "./config";
import type { LootBoxDef } from "./config";
import type { AlgorithmMeta, AlgorithmTier, Reveal } from "./types";

/** Pure crate rules. The server rolls them with its own RNG; the client only uses `boxHasNewDrops` for display. */

/** True when this crate can still roll a tier the player is missing. */
export function boxHasNewDrops(box: LootBoxDef, owned: readonly string[]): boolean {
    return ALGORITHMS.some((algorithm) => !owned.includes(algorithm.id) && (box.odds[algorithm.tier] ?? 0) > 0);
}

export function rollBoxTier(box: LootBoxDef, rng: () => number): AlgorithmTier {
    const total = TIER_ORDER.reduce((sum, tier) => sum + Math.max(0, box.odds[tier] ?? 0), 0);
    let roll = rng() * total;
    for (const tier of TIER_ORDER) {
        roll -= Math.max(0, box.odds[tier] ?? 0);
        if (roll <= 0) return tier;
    }
    return box.tier;
}

/**
 * Rolls a crate tier, then picks the best unowned algorithm at or below that tier
 * that the crate is allowed to drop. Rarer tiers are never guaranteed.
 */
export function pickBoxDrop(box: LootBoxDef, owned: readonly string[], rng: () => number): AlgorithmMeta | null {
    const rolledRank = tierRank(rollBoxTier(box, rng));
    let bestRank = -1;
    const pool: AlgorithmMeta[] = [];

    for (const algorithm of ALGORITHMS) {
        if (owned.includes(algorithm.id)) continue;
        if ((box.odds[algorithm.tier] ?? 0) <= 0) continue;
        const rank = tierRank(algorithm.tier);
        if (rank > rolledRank) continue;
        if (rank > bestRank) {
            bestRank = rank;
            pool.length = 0;
        }
        if (rank === bestRank) pool.push(algorithm);
    }

    if (pool.length === 0) return null;
    return pool[Math.floor(rng() * pool.length)];
}

export function crateRefund(box: LootBoxDef): number {
    return Math.floor(box.price * CRATE_REFUND_FRACTION);
}

/** Resolves one crate opening into a Reveal (a new algorithm, or a refund). Does not mutate anything. */
export function resolveCrate(box: LootBoxDef, owned: readonly string[], rng: () => number): Reveal {
    const base = { boxName: box.name, boxId: box.id };
    if (ALGORITHMS.every((algorithm) => owned.includes(algorithm.id))) {
        return { ...base, kind: "refund", refund: crateRefund(box), reason: "complete" };
    }
    const algorithm = pickBoxDrop(box, owned, rng);
    if (!algorithm) return { ...base, kind: "refund", refund: crateRefund(box), reason: "no-drop" };
    return { ...base, kind: "algorithm", algorithmId: algorithm.id };
}
