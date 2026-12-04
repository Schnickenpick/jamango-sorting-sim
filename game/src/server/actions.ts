import { getAlgorithm } from "../shared/algorithms";
import { getLootBox, getUpgrade, isUpgradeUnlocked, tierRank, upgradeCost, upgradeLevel } from "../shared/config";
import { resolveCrate } from "../shared/crates";
import { MONEY_CAP, algorithmMeta } from "../shared/economy";
import { COUNTER_CAP } from "../shared/leaderboards";
import type { ActionResult } from "../shared/types";
import { accrueProgress, replaceRound } from "./rounds";
import { ensureFiniteMoney, persistNow } from "./sessions";
import type { Session } from "./sessions";

/**
 * Server-side validation and application of player requests. Each returns the verdict to send back.
 * Ids are client-supplied: every lookup is prototype-safe (see getUpgrade / getAlgorithm / getLootBox).
 * Accepted changes are persisted right away: they are rare and valuable.
 */

/** Defense in depth: a price must be a finite positive number, whatever the config or lookup produced. */
function isValidCost(cost: unknown, what: string, session: Session): cost is number {
    if (typeof cost === "number" && Number.isFinite(cost) && cost > 0) return true;
    console.error(`[sorting-sim] player ${session.playerId}: rejected ${what} with invalid cost ${String(cost)}`);
    return false;
}

export function buyUpgrade(session: Session, reqId: number, id: string, now: number): ActionResult {
    const def = getUpgrade(id);
    const result: ActionResult = { reqId, kind: "upgrade", ok: false, upgradeId: def ? def.id : undefined };
    if (!def) return { ...result, error: "invalid" };

    ensureFiniteMoney(session);
    const save = session.save;
    if (!isUpgradeUnlocked(save.upgrades, def)) return { ...result, error: "locked" };

    const level = upgradeLevel(save.upgrades, def.id);
    if (level >= def.maxLevel) return { ...result, error: "maxed", level };

    const cost = upgradeCost(def, level);
    if (!isValidCost(cost, `upgrade ${def.id}`, session)) return { ...result, error: "invalid", level };
    if (!(save.money >= cost)) return { ...result, error: "funds", shortfall: cost - save.money, level };

    // Any upgrade may change the step rate; close the current timing segment at the old rate first.
    accrueProgress(session, now);
    save.money -= cost;
    save.upgrades[def.id] = level + 1;
    // Bar count changes apply from the next round: the current round keeps its issued size.
    persistNow(session, now);
    return { ...result, ok: true, level: level + 1 };
}

export function openCrate(session: Session, reqId: number, boxId: string, now: number): ActionResult {
    const result: ActionResult = { reqId, kind: "crate", ok: false };
    const box = getLootBox(boxId);
    if (!box) return { ...result, error: "invalid" };
    if (!isValidCost(box.price, `crate ${box.id}`, session)) return { ...result, error: "invalid" };

    ensureFiniteMoney(session);
    const save = session.save;
    if (!(save.money >= box.price)) return { ...result, error: "funds", shortfall: box.price - save.money };

    save.money -= box.price;
    // Every paid opening counts for the leaderboard, refunds included.
    save.casesOpened = Math.min(COUNTER_CAP, save.casesOpened + 1);
    const reveal = resolveCrate(box, save.owned, Math.random);
    let autoEquipped = false;

    if (reveal.kind === "refund") {
        save.money = Math.min(MONEY_CAP, save.money + (reveal.refund ?? 0));
    } else if (reveal.algorithmId) {
        const algorithm = getAlgorithm(reveal.algorithmId);
        if (algorithm && !save.owned.includes(algorithm.id)) {
            save.owned.push(algorithm.id);
            if (tierRank(algorithm.tier) > tierRank(algorithmMeta(save.active).tier)) {
                save.active = algorithm.id;
                autoEquipped = true;
                // Pays (or parks) a claim on the old round before replacing it.
                replaceRound(session, now, true);
            }
        }
    }

    persistNow(session, now);
    return { ...result, ok: true, reveal, autoEquipped, algorithmId: reveal.algorithmId };
}

export function selectAlgorithm(session: Session, reqId: number, id: string, now: number): ActionResult {
    const algorithm = getAlgorithm(id);
    const result: ActionResult = { reqId, kind: "select", ok: false, algorithmId: algorithm ? algorithm.id : undefined };
    if (!algorithm) return { ...result, error: "invalid" };
    const save = session.save;
    if (!save.owned.includes(algorithm.id)) return { ...result, error: "not-owned" };
    if (save.active === algorithm.id) return { ...result, error: "already-active" };

    save.active = algorithm.id;
    // New algorithm -> new op count, so the round restarts (same shuffle seed, fresh timer).
    // A claim on the old round is paid now if due, otherwise parked (see replaceRound).
    replaceRound(session, now, true);
    persistNow(session, now);
    return { ...result, ok: true };
}
