import * as J from "jamango";
import { computeStats, algorithmMeta, perBarFor, solveBonusFor } from "../shared/economy";
import { boxHasNewDrops as crateHasNewDrops } from "../shared/crates";
import type { LootBoxDef } from "../shared/config";
import type { AlgorithmMeta, Panel } from "../shared/types";
import { tickActions } from "./actions";
import { tickRound } from "./round";
import { bumpRev, freshState, notify, state } from "./state";

/**
 * Client game facade. UI modules import from here. The economy is server-authoritative:
 * actions are requests (see actions.ts), money/ownership come from server snapshots (net.ts),
 * and rounds are issued by the server and only animated here (round.ts).
 */

export { state, notify } from "./state";
export type { GameState } from "./state";
export { buyUpgrade, openBox, selectAlgorithm, isActionPending } from "./actions";
export { shuffleNow, isFlashing, isWaitingForRound } from "./round";

export function initGame(): void {
    Object.assign(state, freshState());
    state.ready = true;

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

    tickActions();
    tickRound(dt);
}

/** The equipped algorithm (header display). */
export function currentAlgorithm(): AlgorithmMeta {
    return algorithmMeta(state.active);
}

/** Per-bar payout with the equipped algorithm. */
export function perBarReward(): number {
    return perBarFor(state.upgrades, state.active);
}

/** Solve bonus for the current bar count. */
export function solveBonus(): number {
    return solveBonusFor(state.n, perBarReward());
}

export function currentSpeed(): number {
    return computeStats(state.upgrades).speed;
}

/** True when this crate can still roll a tier the player is missing. */
export function boxHasNewDrops(box: LootBoxDef): boolean {
    return crateHasNewDrops(box, state.owned);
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
