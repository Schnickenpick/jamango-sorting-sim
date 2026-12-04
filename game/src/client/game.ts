import * as J from "jamango";
import { ALGORITHMS, ALGORITHM_BY_ID, STARTER_ALGORITHM, createSort } from "../shared/algorithms";
import {
    LOOT_BOXES,
    SOLVE_BONUS_FRACTION,
    STARTING_MONEY,
    TIER_INFO,
    TIER_ORDER,
    barsForLevel,
    getLootBox,
    payoutForLevel,
    speedForLevel,
    tierRank,
    upgradeCost,
    getUpgrade,
} from "../shared/config";
import type { LootBoxDef } from "../shared/config";
import { formatMoney } from "../shared/format";
import { sanitizeSave } from "../shared/save";
import type { AlgorithmMeta, AlgorithmTier, Panel, Reveal, SaveData, SortOp } from "../shared/types";

const MAX_STEPS_PER_TICK = 90;

interface CelebrateState {
    t: number;
    credited: number;
    flashStarts: number[];
    stagger: number;
    hold: number;
    perBar: number;
    bonus: number;
    total: number;
}

interface UiState {
    panel: Panel;
    sideOpen: boolean;
    reveal: Reveal | null;
    revealSeq: number;
    toast: { text: string; color: string; ttl: number } | null;
    toastSeq: number;
    lastPayout: number;
}

export interface GameState extends SaveData {
    ready: boolean;
    phase: "sorting" | "celebrate";
    bars: number[];
    n: number;
    gen: Generator<SortOp, void, unknown> | null;
    stepBudget: number;
    highlight: number[];
    highlightTtl: number;
    paidBars: boolean[];
    lockFx: number[];
    roundEarned: number;
    celebrate: CelebrateState;
    time: number;
    rev: number;
    saveLoaded: boolean;
    dirty: boolean;
    ui: UiState;
}

function freshState(): GameState {
    return {
        v: 1,
        money: STARTING_MONEY,
        owned: [STARTER_ALGORITHM],
        active: STARTER_ALGORITHM,
        upgrades: { bars: 0, payout: 0, speed: 0 },
        totalSorted: 0,
        totalRounds: 0,
        ready: false,
        phase: "sorting",
        bars: [],
        n: 0,
        gen: null,
        stepBudget: 0,
        highlight: [],
        highlightTtl: 0,
        paidBars: [],
        lockFx: [],
        roundEarned: 0,
        celebrate: {
            t: 0,
            credited: 0,
            flashStarts: [],
            stagger: 0.08,
            hold: 0.85,
            perBar: 0,
            bonus: 0,
            total: 0,
        },
        time: 0,
        rev: 0,
        saveLoaded: false,
        dirty: false,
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

export function initGame(): void {
    Object.assign(state, freshState());
    state.ready = true;
    startRound();

    J.setCrosshair(false);
    J.setBlockSelector(false);
    J.setUISettings({
        mobileRightButtons: false,
        mobileInteractButton: false,
        mobileEmoteButton: false,
    });
    J.setWorldSettings({ chatEnabled: false });
    J.setPointerLock("unlocked");
    notify("Every bar pays as it locks into place. Finish the sort for a solve bonus.", "#a5f3fc", 7);
}

export function currentAlgorithm(): AlgorithmMeta {
    return ALGORITHM_BY_ID[state.active] ?? ALGORITHM_BY_ID[STARTER_ALGORITHM];
}

export function perBarReward(): number {
    return Math.max(1, Math.round(payoutForLevel(state.upgrades.payout) * currentAlgorithm().bonus));
}

export function roundPayout(): number {
    return state.n * perBarReward() + solveBonus();
}

/** Bonus paid once when the round finishes sorting. */
export function solveBonus(): number {
    return Math.max(1, Math.round(state.n * perBarReward() * SOLVE_BONUS_FRACTION));
}

export function currentSpeed(): number {
    return speedForLevel(state.upgrades.speed);
}

function stepsPerSecond(): number {
    const base = 16 + state.n * 0.6;
    return base * currentSpeed() * currentAlgorithm().speed;
}

function randomPermutation(n: number): number[] {
    const values = Array.from({ length: n }, (_, i) => i + 1);
    for (let i = n - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [values[i], values[j]] = [values[j], values[i]];
    }
    return values;
}

export function startRound(): void {
    state.n = barsForLevel(state.upgrades.bars);
    state.bars = randomPermutation(state.n);
    state.phase = "sorting";
    state.gen = createSort(state.active, state.bars);
    state.stepBudget = 0;
    state.highlight = [];
    state.highlightTtl = 0;
    state.paidBars = new Array(state.n).fill(false);
    state.lockFx = new Array(state.n).fill(-1);
    state.roundEarned = 0;
    state.celebrate = {
        t: 0,
        credited: 0,
        flashStarts: new Array(state.n).fill(-1),
        stagger: 0.08,
        hold: 0.85,
        perBar: 0,
        bonus: 0,
        total: 0,
    };
}

export function markDirty(): void {
    state.dirty = true;
}

function bumpRev(): void {
    state.rev++;
}

export function notify(text: string, color = "#e2e8f0", ttl = 3.2): void {
    state.ui.toast = { text, color, ttl };
    state.ui.toastSeq++;
}

function applyOp(op: SortOp): number[] {
    if (op.kind === "compare") return [op.a, op.b];
    if (op.kind === "swap") {
        [state.bars[op.a], state.bars[op.b]] = [state.bars[op.b], state.bars[op.a]];
        return [op.a, op.b];
    }
    state.bars[op.index] = op.value;
    return [op.index];
}

function payBar(index: number, perBar: number): void {
    if (state.paidBars[index]) return;
    state.paidBars[index] = true;
    state.lockFx[index] = state.time;
    state.money += perBar;
    state.roundEarned += perBar;
    state.totalSorted += 1;
    state.dirty = true;
}

/** Pays every bar that has reached its final position but has not been paid yet. */
function creditSortedBars(perBar: number): void {
    for (let i = 0; i < state.n; i++) {
        if (state.bars[i] === i + 1) payBar(i, perBar);
    }
}

/** Pays any bar still outstanding — used when the round is already fully sorted. */
function creditRemainingBars(perBar: number): void {
    for (let i = 0; i < state.n; i++) payBar(i, perBar);
}

function startCelebration(): void {
    const perBar = perBarReward();
    const bonus = solveBonus();
    creditRemainingBars(perBar);
    state.money += bonus;
    state.roundEarned += bonus;
    state.phase = "celebrate";
    state.gen = null;
    state.highlight = [];
    state.highlightTtl = 0;
    state.celebrate = {
        t: 0,
        credited: 0,
        flashStarts: new Array(state.n).fill(-1),
        stagger: Math.min(0.08, 1.4 / Math.max(1, state.n)),
        hold: 0.85,
        perBar,
        bonus,
        total: state.roundEarned,
    };
    state.ui.lastPayout = state.roundEarned;
    state.totalRounds++;
    markDirty();
}

function tickSorting(dt: number): void {
    if (!state.gen) return;
    state.stepBudget += dt * stepsPerSecond();
    const active = new Set<number>();
    const perBar = perBarReward();
    let steps = 0;

    while (state.stepBudget >= 1 && steps < MAX_STEPS_PER_TICK) {
        const result = state.gen.next();
        if (result.done) {
            creditSortedBars(perBar);
            startCelebration();
            break;
        }
        const op = result.value as SortOp;
        for (const index of applyOp(op)) active.add(index);
        state.stepBudget -= 1;
        steps++;
    }

    if (state.phase !== "sorting") return;
    creditSortedBars(perBar);
    if (steps >= MAX_STEPS_PER_TICK) state.stepBudget = Math.min(state.stepBudget, 1);
    if (active.size > 0) {
        state.highlight = Array.from(active);
        state.highlightTtl = 0.11;
    }
}

function tickCelebrate(dt: number): void {
    const celebration = state.celebrate;
    celebration.t += dt;

    while (celebration.credited < state.n) {
        const order = celebration.credited;
        const start = order * celebration.stagger;
        if (celebration.t < start) break;
        const index = state.n - 1 - order;
        celebration.flashStarts[index] = celebration.t;
        celebration.credited++;
    }

    const lastStart = (state.n - 1) * celebration.stagger;
    if (celebration.t >= lastStart + celebration.hold) startRound();
}

/** Credits any bars still waiting on their flash, then shuffles immediately. */
export function shuffleNow(): void {
    if (state.phase !== "celebrate") return;
    creditRemainingBars(perBarReward());
    startRound();
}

export function tickGame(dt: number): void {
    if (!state.ready) return;
    state.time += dt;

    if (state.ui.toast) {
        state.ui.toast.ttl -= dt;
        if (state.ui.toast.ttl <= 0) {
            state.ui.toast = null;
            state.ui.toastSeq++;
        }
    }

    if (state.phase === "sorting") tickSorting(dt);
    else tickCelebrate(dt);

    if (state.highlightTtl > 0) {
        state.highlightTtl -= dt;
        if (state.highlightTtl <= 0) {
            state.highlightTtl = 0;
            state.highlight = [];
        }
    }
}

export function isFlashing(index: number): boolean {
    if (state.phase !== "celebrate") return false;
    const start = state.celebrate.flashStarts[index];
    return start >= 0 && state.celebrate.t - start <= 0.24;
}

export function buyUpgrade(id: keyof typeof state.upgrades): boolean {
    const def = getUpgrade(id);
    const level = state.upgrades[id];
    if (level >= def.maxLevel) {
        notify(`${def.name} is already max level.`, "#94a3b8");
        return false;
    }

    const cost = upgradeCost(def, level);
    if (state.money < cost) {
        notify(`Need ${formatMoney(cost - state.money)} more for ${def.name}.`, "#f87171");
        return false;
    }

    state.money -= cost;
    state.upgrades[id] = level + 1;
    if (id === "bars") startRound();
    markDirty();
    bumpRev();
    notify(`${def.name} upgraded to level ${level + 1}!`, "#4ade80");
    return true;
}

function rollBoxTier(boxTier: AlgorithmTier, odds: Record<AlgorithmTier, number>): AlgorithmTier {
    const total = TIER_ORDER.reduce((sum, tier) => sum + Math.max(0, odds[tier] ?? 0), 0);
    let roll = Math.random() * total;
    for (const tier of TIER_ORDER) {
        roll -= Math.max(0, odds[tier] ?? 0);
        if (roll <= 0) return tier;
    }
    return boxTier;
}

/** True when this crate can still roll a tier the player is missing. */
export function boxHasNewDrops(box: LootBoxDef): boolean {
    return ALGORITHMS.some(
        (algorithm) => !state.owned.includes(algorithm.id) && (box.odds[algorithm.tier] ?? 0) > 0,
    );
}

/**
 * Rolls a crate tier, then awards the best unowned algorithm at or below that tier
 * that the crate is allowed to drop. Rarer tiers are never guaranteed.
 */
function pickBoxDrop(box: LootBoxDef): AlgorithmMeta | null {
    const rolledRank = tierRank(rollBoxTier(box.tier, box.odds));
    let bestRank = -1;
    const pool: AlgorithmMeta[] = [];

    for (const algorithm of ALGORITHMS) {
        if (state.owned.includes(algorithm.id)) continue;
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
    return pool[Math.floor(Math.random() * pool.length)];
}

export function openBox(boxId: string): Reveal | null {
    const box = getLootBox(boxId);
    if (!box) return null;

    if (state.money < box.price) {
        notify(`Need ${formatMoney(box.price - state.money)} more to open the ${box.name}.`, "#f87171");
        return null;
    }

    state.money -= box.price;
    const unowned = ALGORITHMS.filter((algorithm) => !state.owned.includes(algorithm.id));

    let reveal: Reveal;
    if (unowned.length === 0) {
        const refund = Math.floor(box.price * 0.25);
        state.money += refund;
        reveal = { kind: "refund", boxName: box.name, boxId: box.id, refund, reason: "complete" };
        notify(`Collection complete! ${formatMoney(refund)} refunded.`, TIER_INFO.mythic.color, 4);
    } else {
        const algorithm = pickBoxDrop(box);
        if (!algorithm) {
            const refund = Math.floor(box.price * 0.25);
            state.money += refund;
            reveal = { kind: "refund", boxName: box.name, boxId: box.id, refund, reason: "no-drop" };
            notify(
                `No new algorithm in that roll. ${formatMoney(refund)} refunded.`,
                TIER_INFO.legendary.color,
                4,
            );
        } else {
            state.owned.push(algorithm.id);

            const autoEquip = tierRank(algorithm.tier) > tierRank(currentAlgorithm().tier);
            if (autoEquip) {
                state.active = algorithm.id;
                startRound();
            }

            reveal = { kind: "algorithm", boxName: box.name, boxId: box.id, algorithmId: algorithm.id };
            notify(
                `${TIER_INFO[algorithm.tier].label} algorithm found!${autoEquip ? " Auto-equipped." : ""}`,
                TIER_INFO[algorithm.tier].color,
                4.2,
            );
        }
    }

    state.ui.reveal = reveal;
    state.ui.revealSeq++;
    markDirty();
    bumpRev();
    return reveal;
}

export function selectAlgorithm(id: string): boolean {
    if (!state.owned.includes(id) || !ALGORITHM_BY_ID[id]) return false;
    if (state.active === id) {
        notify("That algorithm is already equipped.", TIER_INFO[ALGORITHM_BY_ID[id].tier].color);
        return false;
    }
    state.active = id;
    startRound();
    markDirty();
    bumpRev();
    notify(`Equipped ${ALGORITHM_BY_ID[id].name}.`, TIER_INFO[ALGORITHM_BY_ID[id].tier].color);
    return true;
}

export function setPanel(panel: Exclude<Panel, null>): void {
    state.ui.panel = panel;
    state.ui.sideOpen = true;
    bumpRev();
    J.setPointerLock("unlocked");
}

export function closePanel(): void {
    state.ui.sideOpen = false;
    bumpRev();
}

export function closeReveal(): void {
    state.ui.reveal = null;
    state.ui.revealSeq++;
    bumpRev();
}

export function toSaveData(): SaveData {
    return {
        v: 1,
        money: Math.floor(state.money),
        owned: [...state.owned],
        active: state.active,
        upgrades: { ...state.upgrades },
        totalSorted: state.totalSorted,
        totalRounds: state.totalRounds,
    };
}

export function applySave(raw: unknown): void {
    if (raw !== null && raw !== undefined) {
        const save = sanitizeSave(raw);
        state.money = save.money;
        state.owned = save.owned;
        state.active = save.active;
        state.upgrades = save.upgrades;
        state.totalSorted = save.totalSorted;
        state.totalRounds = save.totalRounds;
    }

    state.saveLoaded = true;
    state.dirty = false;
    startRound();
    bumpRev();
}

export function getLootBoxes(): typeof LOOT_BOXES {
    return LOOT_BOXES;
}
