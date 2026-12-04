import * as J from "jamango";
import { REQUEST_PROGRESS, SYNC_STATE } from "../shared/commands";
import { sanitizeSave } from "../shared/save";
import type { RoundInfo, StatePayload } from "../shared/types";
import { handleResult } from "./actions";
import { receiveRound } from "./round";
import { bumpRev, refreshDisplay, state } from "./state";

/**
 * Receives the server's authoritative snapshots. The client never sends its save:
 * it only asks for the current state until the first snapshot arrives.
 */

const FAST_REQUEST_INTERVAL = 1.1;
const SLOW_REQUEST_INTERVAL = 5;
const FAST_REQUESTS = 5;
const MAX_BARS_SANE = 1000;

let requestTimer = 0;
let requestCount = 0;
let unlisten: (() => void) | null = null;

function validRound(raw: unknown): RoundInfo | null {
    if (!raw || typeof raw !== "object") return null;
    const round = raw as Record<string, unknown>;
    const { id, seed, n, algo } = round;
    if (typeof id !== "number" || typeof seed !== "number" || typeof algo !== "string") return null;
    if (typeof n !== "number" || !Number.isInteger(n) || n < 1 || n > MAX_BARS_SANE) return null;
    return { id, seed, n, algo };
}

/** Panels only depend on these fields; avoid re-rendering them on every round payment. */
function panelKey(): string {
    return `${state.active}|${state.owned.join(",")}|${JSON.stringify(state.upgrades)}`;
}

function applyServerState(data: StatePayload): void {
    if (!state.ready || !data) return;
    const round = validRound(data.round);
    if (!round) return;

    const before = panelKey();
    const save = sanitizeSave(data.save);
    state.money = save.money;
    state.owned = save.owned;
    state.active = save.active;
    state.upgrades = save.upgrades;
    state.totalSorted = save.totalSorted;
    state.totalRounds = save.totalRounds;
    state.casesOpened = save.casesOpened;
    state.playtime = save.playtime;

    // Claimed rounds are either confirmed here (`paid` may name a round that is no longer
    // current), still owed by the server (its current round, or a replaced round it parked
    // until due), or were dropped by the server; only the owed ones stay.
    if (data.paid) state.claimed.delete(data.paid.roundId);
    const parked = typeof data.parkedRoundId === "number" ? data.parkedRoundId : -1;
    for (const id of Array.from(state.claimed.keys())) {
        if (id !== round.id && id !== parked) state.claimed.delete(id);
    }

    receiveRound(round);
    const firstSync = !state.synced;
    state.synced = true;
    if (data.result) handleResult(data.result);
    refreshDisplay();
    if (firstSync || panelKey() !== before) bumpRev();
}

export function initNet(): void {
    requestTimer = FAST_REQUEST_INTERVAL;
    requestCount = 0;
    if (unlisten) unlisten();
    unlisten = J.net.listen(SYNC_STATE, (data) => applyServerState(data));
}

/** Asks for the authoritative state until it arrives (fast at first, then slowly forever). */
export function tickNet(dt: number): void {
    if (!state.ready || state.synced) return;
    requestTimer += dt;
    const interval = requestCount < FAST_REQUESTS ? FAST_REQUEST_INTERVAL : SLOW_REQUEST_INTERVAL;
    if (requestTimer < interval) return;
    requestTimer = 0;
    requestCount++;
    J.net.send(REQUEST_PROGRESS, {});
}
