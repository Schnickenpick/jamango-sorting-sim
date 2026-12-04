import * as J from "jamango";
import { getAlgorithm } from "../shared/algorithms";
import { BUY_UPGRADE, OPEN_CRATE, SELECT_ALGORITHM } from "../shared/commands";
import { TIER_INFO, TIER_ORDER, getLootBox, getUpgrade, isUpgradeUnlocked, upgradeCost, upgradeLevel } from "../shared/config";
import { computeStats } from "../shared/economy";
import { formatMoney } from "../shared/format";
import type { ActionKind, ActionResult } from "../shared/types";
import { bumpRev, notify, state } from "./state";

/**
 * Player actions become requests: the client pre-checks for instant feedback,
 * sends the request, and applies nothing until the server's verdict arrives.
 */

/** Seconds before an unanswered request is given up on and the buttons re-enable. */
const PENDING_TIMEOUT = 6;

let nextReqId = 1;

export function isActionPending(): boolean {
    return state.pending !== null;
}

function canRequest(): boolean {
    if (!state.synced) {
        notify("Connecting to the server…", "#94a3b8");
        return false;
    }
    return state.pending === null;
}

function beginRequest(kind: ActionKind, key: string): number {
    const reqId = nextReqId++;
    state.pending = { reqId, kind, key, sentAt: state.time };
    bumpRev();
    return reqId;
}

/** Explains a client-side shortfall, including money that is still waiting on round confirmation. */
function notifyShortfall(cost: number, what: string): void {
    if (state.displayMoney >= cost) {
        notify(`Your latest earnings are still being confirmed. Try again in a moment.`, "#fbbf24");
    } else {
        // Measured against the balance the HUD shows, so the number matches what the player sees.
        notify(`Need ${formatMoney(cost - state.displayMoney)} more ${what}.`, "#f87171");
    }
}

export function buyUpgrade(id: string): boolean {
    const def = getUpgrade(id);
    if (!def || !canRequest()) return false;
    if (!isUpgradeUnlocked(state.upgrades, def)) {
        notify(`${def.name} is still locked.`, "#94a3b8");
        return false;
    }
    const level = upgradeLevel(state.upgrades, def.id);
    if (level >= def.maxLevel) {
        notify(`${def.name} is already max level.`, "#94a3b8");
        return false;
    }
    const cost = upgradeCost(def, level);
    if (state.money < cost) {
        notifyShortfall(cost, `for ${def.name}`);
        return false;
    }
    J.net.send(BUY_UPGRADE, { reqId: beginRequest("upgrade", def.id), id: def.id });
    return true;
}

export function openBox(boxId: string): boolean {
    const box = getLootBox(boxId);
    if (!box || !canRequest()) return false;
    if (state.money < box.price) {
        notifyShortfall(box.price, `to open the ${box.name}`);
        return false;
    }
    J.net.send(OPEN_CRATE, { reqId: beginRequest("crate", box.id), boxId: box.id });
    return true;
}

export function selectAlgorithm(id: string): boolean {
    const algorithm = getAlgorithm(id);
    if (!algorithm || !state.owned.includes(id) || !canRequest()) return false;
    if (state.active === id) {
        notify("That algorithm is already equipped.", TIER_INFO[algorithm.tier].color);
        return false;
    }
    J.net.send(SELECT_ALGORITHM, { reqId: beginRequest("select", id), id });
    return true;
}

function notifyFailure(result: ActionResult): void {
    if (result.error === "funds") {
        notify(`Need ${formatMoney(result.shortfall ?? 0)} more.`, "#f87171");
    } else if (result.error === "maxed") {
        notify("Already max level.", "#94a3b8");
    } else if (result.error === "locked") {
        notify("That upgrade is still locked.", "#94a3b8");
    } else if (result.error === "already-active") {
        notify("That algorithm is already equipped.", "#94a3b8");
    } else {
        notify("The server rejected that action.", "#f87171");
    }
}

function notifyUpgrade(result: ActionResult): void {
    const def = getUpgrade(result.upgradeId);
    if (!def) return;
    // Bar count changes (any upgrade with stat "bars") apply from the next server-issued round.
    const later =
        def.stat === "bars" && computeStats(state.upgrades).bars !== state.n ? " New bar count starts next round." : "";
    notify(`${def.name} upgraded to level ${result.level}!${later}`, "#4ade80");
}

function notifyCrate(result: ActionResult): void {
    const reveal = result.reveal;
    if (!reveal) return;
    state.ui.reveal = reveal;
    state.ui.revealSeq++;

    if (reveal.kind === "refund") {
        const refund = formatMoney(reveal.refund ?? 0);
        if (reveal.reason === "complete") {
            const topTier = TIER_ORDER[TIER_ORDER.length - 1];
            notify(`Collection complete! ${refund} refunded.`, TIER_INFO[topTier].color, 4);
        } else {
            notify(`No new algorithm in that roll. ${refund} refunded.`, TIER_INFO.legendary.color, 4);
        }
        return;
    }
    const algorithm = getAlgorithm(reveal.algorithmId);
    if (!algorithm) return;
    const info = TIER_INFO[algorithm.tier];
    notify(`${info.label} algorithm found!${result.autoEquipped ? " Auto-equipped." : ""}`, info.color, 4.2);
}

function notifySelect(result: ActionResult): void {
    const algorithm = getAlgorithm(result.algorithmId);
    if (algorithm) notify(`Equipped ${algorithm.name}.`, TIER_INFO[algorithm.tier].color);
}

/** Applies the server's verdict. Runs even if the request already timed out locally (e.g. a late crate reveal). */
export function handleResult(result: ActionResult): void {
    if (state.pending && state.pending.reqId === result.reqId) {
        state.pending = null;
        bumpRev();
    }
    if (!result.ok) {
        notifyFailure(result);
        return;
    }
    if (result.kind === "upgrade") notifyUpgrade(result);
    else if (result.kind === "crate") notifyCrate(result);
    else notifySelect(result);
}

export function tickActions(): void {
    if (!state.pending || state.time - state.pending.sentAt < PENDING_TIMEOUT) return;
    state.pending = null;
    bumpRev();
    notify("The server did not respond. Try again.", "#f87171");
}
