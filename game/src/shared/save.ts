import { STARTER_ALGORITHM, getAlgorithm } from "./algorithms";
import { STARTING_MONEY, TIER_ORDER, UPGRADES, defaultUpgrades, tierRank } from "./config";
import type { SaveData } from "./types";

export function createDefaultSave(): SaveData {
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
            if (getAlgorithm(id)) owned.add(id);
        }
    }
    save.owned = Array.from(owned);

    if (typeof source.active === "string" && owned.has(source.active)) {
        save.active = source.active;
    } else {
        save.active = [...owned].sort(
            (a, b) => tierRank(getAlgorithm(b).tier) - tierRank(getAlgorithm(a).tier),
        )[0] ?? STARTER_ALGORITHM;
    }

    const upgrades = source.upgrades && typeof source.upgrades === "object" ? source.upgrades : {};
    // Only known upgrade ids survive (unknown ids are dropped); levels are clamped to each maxLevel.
    // Own properties only, so prototype keys in the source can't inject a level.
    for (const def of UPGRADES) {
        save.upgrades[def.id] = Object.hasOwn(upgrades, def.id) ? intLevel(upgrades[def.id], def.maxLevel) : 0;
    }

    save.totalSorted = Math.floor(finiteNumber(source.totalSorted, 0, 0, 1_000_000_000_000));
    save.totalRounds = Math.floor(finiteNumber(source.totalRounds, 0, 0, 1_000_000_000_000));
    // Added after v1 shipped: older saves lack them and start at 0 (no version bump needed).
    save.casesOpened = Math.floor(finiteNumber(source.casesOpened, 0, 0, 1_000_000_000_000));
    save.playtime = Math.floor(finiteNumber(source.playtime, 0, 0, 1_000_000_000_000));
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
        casesOpened: save.casesOpened,
        playtime: save.playtime,
    };
}

// Keeps the tier list referenced so future save migrations can validate tier strings.
export const KNOWN_TIERS = TIER_ORDER;
