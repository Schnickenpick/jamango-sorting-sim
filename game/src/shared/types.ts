export type AlgorithmTier =
    | "common"
    | "rare"
    | "epic"
    | "legendary"
    | "mythic"
    | "exotic"
    | "divine"
    | "secret";

export type SortOp =
    | { kind: "compare"; a: number; b: number }
    | { kind: "swap"; a: number; b: number }
    | { kind: "set"; index: number; value: number };

export interface AlgorithmMeta {
    id: string;
    name: string;
    tier: AlgorithmTier;
    description: string;
    /** Multiplies the step rate, so rarer algorithms feel snappier. */
    speed: number;
    /** Multiplies money earned per bar. */
    bonus: number;
}

/**
 * Upgrade level by upgrade id (see `UPGRADES` in config.ts). The original ids
 * `bars`, `payout` and `speed` keep their meaning, so v1 saves stay valid.
 */
export type Upgrades = Record<string, number>;

/** The stat an upgrade feeds into. All stats are combined by `computeStats`. */
export type UpgradeStat = "bars" | "payout" | "speed";

export interface ComputedStats {
    /** Bars per round, already clamped to MAX_BARS. */
    bars: number;
    /** Money per locked bar before the algorithm bonus. */
    payoutPerBar: number;
    /** Step-rate multiplier from upgrades (algorithm speed is applied separately). */
    speed: number;
}

export interface SaveData {
    v: 1;
    money: number;
    owned: string[];
    active: string;
    upgrades: Upgrades;
    totalSorted: number;
    totalRounds: number;
    /** Lifetime crates opened, refunds included (leaderboard). Missing in old saves: 0. */
    casesOpened: number;
    /** Lifetime whole seconds played, accrued by the server from session time (leaderboard). */
    playtime: number;
}

export type Panel = "upgrades" | "shop" | "algorithms" | null;

export interface Reveal {
    kind: "algorithm" | "refund";
    boxName: string;
    boxId?: string;
    algorithmId?: string;
    refund?: number;
    /** Refund reason: full collection or no eligible drop for the rolled tier. */
    reason?: "complete" | "no-drop";
}

/** A sort round issued by the server. Both sides derive the bar permutation from `seed`. */
export interface RoundInfo {
    id: number;
    seed: number;
    n: number;
    algo: string;
}

export type ActionKind = "upgrade" | "crate" | "select";

export type ActionError = "funds" | "maxed" | "locked" | "invalid" | "not-owned" | "already-active";

/** Server verdict on a client request (buy upgrade, open crate, select algorithm). */
export interface ActionResult {
    reqId: number;
    kind: ActionKind;
    ok: boolean;
    error?: ActionError;
    /** Money still missing when `error === "funds"`. */
    shortfall?: number;
    upgradeId?: string;
    level?: number;
    algorithmId?: string;
    reveal?: Reveal;
    autoEquipped?: boolean;
}

/** Authoritative snapshot the server sends after every change. */
export interface StatePayload {
    save: SaveData;
    round: RoundInfo;
    /** Set when this message confirms a finished round. */
    paid?: { roundId: number; amount: number };
    /** A claimed round the server replaced before it was due; it is still owed and will be `paid` later. */
    parkedRoundId?: number;
    result?: ActionResult;
}
