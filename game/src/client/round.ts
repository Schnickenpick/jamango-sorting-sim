import * as J from "jamango";
import { createSort } from "../shared/algorithms";
import { REQUEST_PROGRESS, ROUND_COMPLETE } from "../shared/commands";
import { celebrationStagger, perBarFor, solveBonusFor, stepsPerSecond } from "../shared/economy";
import { shuffledBars } from "../shared/rng";
import type { RoundInfo, SortOp } from "../shared/types";
import { freshCelebrate, refreshDisplay, state } from "./state";

/**
 * Animates server-issued rounds. Per-bar payouts are shown optimistically; the
 * money only becomes real when the server confirms the claimed round.
 */

const MAX_STEPS_PER_TICK = 90;
/** Re-send "round complete" this often while waiting for the server's answer. */
const CLAIM_RESEND = 4;

/** Per-bar payout of the round being animated (uses the round's algorithm, as the server does). */
export function roundPerBar(): number {
    return perBarFor(state.upgrades, state.round?.algo ?? state.active);
}

export function startRound(info: RoundInfo): void {
    state.round = info;
    state.queuedRound = null;
    state.n = info.n;
    state.bars = shuffledBars(info.n, info.seed);
    state.phase = "sorting";
    state.gen = createSort(info.algo, state.bars);
    state.stepBudget = 0;
    state.highlight = [];
    state.highlightTtl = 0;
    state.paidBars = new Array(info.n).fill(false);
    state.lockFx = new Array(info.n).fill(-1);
    state.roundEarned = 0;
    state.roundBarsPaid = 0;
    state.claimTimer = 0;
    state.celebrate = freshCelebrate(info.n);
    refreshDisplay();
}

function celebrationOver(): boolean {
    const celebration = state.celebrate;
    return celebration.t >= (state.n - 1) * celebration.stagger + celebration.hold;
}

/** Accepts the server's current round: replaces an unfinished round, or queues behind a finished one. */
export function receiveRound(info: RoundInfo): void {
    const current = state.round;
    if (current && current.id === info.id) return;
    if (current && state.phase === "celebrate") {
        // Current round is finished and claimed: play the celebration out first.
        state.queuedRound = info;
        if (celebrationOver()) startRound(info);
        return;
    }
    // Nothing running, or the server replaced the unfinished round (algorithm switch, reconnect).
    startRound(info);
}

function sendClaim(): void {
    if (!state.round) return;
    state.claimTimer = 0;
    J.net.send(ROUND_COMPLETE, { roundId: state.round.id });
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
    state.roundEarned += perBar;
    state.roundBarsPaid += 1;
}

/** Shows a payout for every bar that reached its final position. */
function creditSortedBars(perBar: number): void {
    for (let i = 0; i < state.n; i++) {
        if (state.bars[i] === i + 1) payBar(i, perBar);
    }
}

function finishRound(): void {
    const n = state.n;
    const perBar = roundPerBar();
    const bonus = solveBonusFor(n, perBar);
    const total = n * perBar + bonus;
    for (let i = 0; i < n; i++) payBar(i, perBar);

    // The optimistic round earnings move into the claim until the server confirms them.
    if (state.round) state.claimed.set(state.round.id, { money: total, bars: n });
    state.roundEarned = 0;
    state.roundBarsPaid = 0;
    sendClaim();

    state.phase = "celebrate";
    state.gen = null;
    state.highlight = [];
    state.highlightTtl = 0;
    state.celebrate = freshCelebrate(n);
    state.celebrate.stagger = celebrationStagger(n);
    state.celebrate.perBar = perBar;
    state.celebrate.bonus = bonus;
    state.celebrate.total = total;
    state.ui.lastPayout = total;
}

function tickSorting(dt: number): void {
    if (!state.gen || !state.round) return;
    state.stepBudget += dt * stepsPerSecond(state.n, state.upgrades, state.round.algo);
    const active = new Set<number>();
    const perBar = roundPerBar();
    let steps = 0;

    while (state.stepBudget >= 1 && steps < MAX_STEPS_PER_TICK) {
        const result = state.gen.next();
        if (result.done) {
            finishRound();
            return;
        }
        for (const index of applyOp(result.value as SortOp)) active.add(index);
        state.stepBudget -= 1;
        steps++;
    }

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
        if (celebration.t < order * celebration.stagger) break;
        celebration.flashStarts[state.n - 1 - order] = celebration.t;
        celebration.credited++;
    }

    if (!celebrationOver()) return;
    if (state.queuedRound) {
        startRound(state.queuedRound);
        return;
    }
    // Waiting for the server: keep asking until it answers with the next round. The
    // progress request also recovers a server that lost the session (e.g. a restart).
    state.claimTimer += dt;
    if (state.claimTimer < CLAIM_RESEND) return;
    sendClaim();
    J.net.send(REQUEST_PROGRESS, {});
}

export function tickRound(dt: number): void {
    if (state.phase === "sorting") tickSorting(dt);
    else tickCelebrate(dt);

    if (state.highlightTtl > 0) {
        state.highlightTtl -= dt;
        if (state.highlightTtl <= 0) {
            state.highlightTtl = 0;
            state.highlight = [];
        }
    }
    refreshDisplay();
}

/** Skips the rest of the celebration if the next round is already here. */
export function shuffleNow(): void {
    if (state.phase !== "celebrate" || !state.queuedRound) return;
    startRound(state.queuedRound);
}

export function isFlashing(index: number): boolean {
    if (state.phase !== "celebrate") return false;
    const start = state.celebrate.flashStarts[index];
    return start >= 0 && state.celebrate.t - start <= 0.24;
}

/** True while the celebration is over but the next round has not arrived yet. */
export function isWaitingForRound(): boolean {
    return state.phase === "celebrate" && !state.queuedRound && celebrationOver();
}
