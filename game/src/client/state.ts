import { STARTER_ALGORITHM } from "../shared/algorithms";
import { STARTING_MONEY, defaultUpgrades } from "../shared/config";
import { CELEBRATE_HOLD, CELEBRATE_STAGGER } from "../shared/economy";
import type { SortOp, ActionKind, Panel, Reveal, RoundInfo, SaveData } from "../shared/types";

export interface CelebrateState {
    t: number;
    credited: number;
    flashStarts: number[];
    stagger: number;
    hold: number;
    perBar: number;
    bonus: number;
    total: number;
}

export interface UiState {
    panel: Panel;
    sideOpen: boolean;
    reveal: Reveal | null;
    revealSeq: number;
    toast: { text: string; color: string; ttl: number } | null;
    toastSeq: number;
    lastPayout: number;
}

/** A request sent to the server that has not been answered yet. */
export interface PendingAction {
    reqId: number;
    kind: ActionKind;
    key: string;
    sentAt: number;
}

/** A finished round the client has claimed but the server has not confirmed yet. */
export interface ClaimedRound {
    money: number;
    bars: number;
}

/**
 * Client state. The SaveData fields (money, owned, active, upgrades, totals) are
 * ALWAYS the server's authoritative values; the client never changes them itself.
 * `displayMoney` / `displaySorted` add optimistic, not-yet-confirmed round earnings.
 */
export interface GameState extends SaveData {
    ready: boolean;
    /** True once the first authoritative snapshot arrived from the server. */
    synced: boolean;
    phase: "sorting" | "celebrate";
    /** Round being animated (issued by the server). */
    round: RoundInfo | null;
    /** Next round from the server, started once the celebration ends. */
    queuedRound: RoundInfo | null;
    claimed: Map<number, ClaimedRound>;
    claimTimer: number;
    bars: number[];
    n: number;
    gen: Generator<SortOp, void, unknown> | null;
    stepBudget: number;
    highlight: number[];
    highlightTtl: number;
    paidBars: boolean[];
    lockFx: number[];
    /** Optimistic per-bar earnings of the round currently sorting. */
    roundEarned: number;
    roundBarsPaid: number;
    displayMoney: number;
    displaySorted: number;
    celebrate: CelebrateState;
    time: number;
    rev: number;
    pending: PendingAction | null;
    ui: UiState;
}

export function freshCelebrate(n: number): CelebrateState {
    return {
        t: 0,
        credited: 0,
        flashStarts: new Array(n).fill(-1),
        stagger: CELEBRATE_STAGGER,
        hold: CELEBRATE_HOLD,
        perBar: 0,
        bonus: 0,
        total: 0,
    };
}

export function freshState(): GameState {
    return {
        v: 1,
        money: STARTING_MONEY,
        owned: [STARTER_ALGORITHM],
        active: STARTER_ALGORITHM,
        upgrades: defaultUpgrades(),
        totalSorted: 0,
        totalRounds: 0,
        casesOpened: 0,
        playtime: 0,
        ready: false,
        synced: false,
        phase: "sorting",
        round: null,
        queuedRound: null,
        claimed: new Map(),
        claimTimer: 0,
        bars: [],
        n: 0,
        gen: null,
        stepBudget: 0,
        highlight: [],
        highlightTtl: 0,
        paidBars: [],
        lockFx: [],
        roundEarned: 0,
        roundBarsPaid: 0,
        displayMoney: STARTING_MONEY,
        displaySorted: 0,
        celebrate: freshCelebrate(0),
        time: 0,
        rev: 0,
        pending: null,
        ui: {
            panel: "upgrades",
            sideOpen: false,
            reveal: null,
            revealSeq: 0,
            toast: null,
            toastSeq: 0,
            lastPayout: 0,
        },
    };
}

export const state: GameState = freshState();

export function bumpRev(): void {
    state.rev++;
}

export function notify(text: string, color = "#e2e8f0", ttl = 3.2): void {
    state.ui.toast = { text, color, ttl };
    state.ui.toastSeq++;
}

/** Recomputes the displayed balance: server money plus unconfirmed round earnings. */
export function refreshDisplay(): void {
    let money = state.money + state.roundEarned;
    let sorted = state.totalSorted + state.roundBarsPaid;
    for (const claim of state.claimed.values()) {
        money += claim.money;
        sorted += claim.bars;
    }
    state.displayMoney = money;
    state.displaySorted = sorted;
}
