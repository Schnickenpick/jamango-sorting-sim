export type AlgorithmTier = "common" | "rare" | "epic" | "legendary" | "mythic";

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

export interface Upgrades {
    bars: number;
    payout: number;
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
