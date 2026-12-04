import { STARTER_ALGORITHM, getAlgorithm } from "./algorithms";
import { SOLVE_BONUS_FRACTION, computeStats, isUpgradeUnlocked } from "./config";
import type { AlgorithmMeta, ComputedStats, Upgrades } from "./types";

/**
 * Shared economy formulas. Client and server must agree on these exactly:
 * the client animates/predicts with them, the server pays with them.
 */

/** Same cap `sanitizeSave` applies on load, so a live balance never exceeds what can be stored. */
export const MONEY_CAP = 1_000_000_000_000;

/**
 * Anti-cheat slack for the round timing check: a round claim is only paid once the
 * server has seen at least this fraction of the round's op count elapse at the
 * player's step rate. Honest clients always take >= 100% (plus network latency).
 */
export const ROUND_TIME_TOLERANCE = 0.8;

/** Between-round celebration timing (client animation, also used by the server's minimum round time). */
export const CELEBRATE_STAGGER = 0.08;
export const CELEBRATE_HOLD = 0.85;

/** Length of the celebration that plays after an n-bar round. */
/** Per-bar stagger of the celebration wave; shortens for many bars so it always fits in ~1.4s. */
export function celebrationStagger(n: number): number {
    return Math.min(CELEBRATE_STAGGER, 1.4 / Math.max(1, n));
}

export function celebrationSeconds(n: number): number {
    return Math.max(0, n - 1) * celebrationStagger(n) + CELEBRATE_HOLD;
}

/**
 * Minimum wall-clock seconds between a round being issued and being paid. The next round is
 * issued while the previous celebration plays, so honest clients always need at least this long;
 * it stops non-animating clients from farming fast algorithms far faster than real play.
 */
export function minRoundSeconds(n: number): number {
    return celebrationSeconds(n) * ROUND_TIME_TOLERANCE;
}

/** Stats are derived only by config.ts; re-exported here so economy callers have one import. */
export { computeStats, isUpgradeUnlocked };
export type Stats = ComputedStats;

export function algorithmMeta(id: string): AlgorithmMeta {
    return getAlgorithm(id) ?? getAlgorithm(STARTER_ALGORITHM);
}

/** Money one bar pays when it locks into place, for the given upgrades and algorithm. */
export function perBarFor(upgrades: Upgrades, algorithmId: string): number {
    return Math.max(1, Math.round(computeStats(upgrades).payoutPerBar * algorithmMeta(algorithmId).bonus));
}

/** Bonus paid once when a round of `n` bars finishes sorting. */
export function solveBonusFor(n: number, perBar: number): number {
    return Math.max(1, Math.round(n * perBar * SOLVE_BONUS_FRACTION));
}

/** Full payout of a finished round: every bar plus the solve bonus. */
export function roundPayoutFor(n: number, perBar: number): number {
    return n * perBar + solveBonusFor(n, perBar);
}

/** Sort operations (compare/swap/set) animated per second. */
export function stepsPerSecond(n: number, upgrades: Upgrades, algorithmId: string): number {
    const base = 16 + n * 0.6;
    return base * computeStats(upgrades).speed * algorithmMeta(algorithmId).speed;
}
