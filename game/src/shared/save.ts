import { ALGORITHM_BY_ID, STARTER_ALGORITHM } from "./algorithms";
import { STARTING_MONEY, TIER_ORDER, maxUpgradeLevel, tierRank } from "./config";
import type { SaveData, Upgrades } from "./types";

export function createDefaultSave(): SaveData {
    return {
        v: 1,
        money: STARTING_MONEY,
        owned: [STARTER_ALGORITHM],
        active: STARTER_ALGORITHM,
        upgrades: { bars: 0, payout: 0, speed: 0 },
        totalSorted: 0,
        totalRounds: 0,
    };
}

function finiteNumber(value: unknown, fallback: number, min: number, max: number): number {
    const parsed = typeof value === "number" ? value : Number(value);
    if (!Number.isFinite(parsed)) return fallback;
    return Math.max(min, Math.min(max, parsed));
}

function intLevel(value: unknown, max: number): number {
    return Math.floor(finiteNumber(value, 0, 0, max));
}

export function sanitizeSave(raw: unknown): SaveData {
    const save = createDefaultSave();
    if (!raw || typeof raw !== "object") return save;

    const source = raw as Record<string, any>;
    save.money = Math.floor(finiteNumber(source.money, save.money, 0, 1_000_000_000_000));

    const owned = new Set<string>([STARTER_ALGORITHM]);
    if (Array.isArray(source.owned)) {
        for (const id of source.owned) {
            if (typeof id === "string" && ALGORITHM_BY_ID[id]) owned.add(id);
        }
    }
    save.owned = Array.from(owned);

    if (typeof source.active === "string" && owned.has(source.active)) {
        save.active = source.active;
    } else {
        save.active = [...owned].sort(
            (a, b) => tierRank(ALGORITHM_BY_ID[b].tier) - tierRank(ALGORITHM_BY_ID[a].tier),
        )[0] ?? STARTER_ALGORITHM;
    }

    const upgrades = source.upgrades && typeof source.upgrades === "object" ? source.upgrades : {};
    const ids: (keyof Upgrades)[] = ["bars", "payout", "speed"];
    for (const id of ids) {
        save.upgrades[id] = intLevel(upgrades[id], maxUpgradeLevel(id));
    }

    save.totalSorted = Math.floor(finiteNumber(source.totalSorted, 0, 0, 1_000_000_000_000));
    save.totalRounds = Math.floor(finiteNumber(source.totalRounds, 0, 0, 1_000_000_000_000));
    return save;
}

export function cloneSave(save: SaveData): SaveData {
    return {
        v: 1,
        money: save.money,
        owned: [...save.owned],
        active: save.active,
        upgrades: { ...save.upgrades },
        totalSorted: save.totalSorted,
        totalRounds: save.totalRounds,
    };
}

// Keeps the tier list referenced so future save migrations can validate tier strings.
export const KNOWN_TIERS = TIER_ORDER;
