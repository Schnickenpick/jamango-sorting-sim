import { STARTER_ALGORITHM } from "./algorithms";
import { formatMoneyShort } from "./format";
import type { AlgorithmTier, Upgrades } from "./types";

export const STARTING_MONEY = 250;
export const MAX_BARS = 60;

/** Global income scaling. Every per-bar payout is multiplied by this. */
export const INCOME_MULTIPLIER = 3;

/** Extra payout for finishing a round, as a fraction of the per-bar total. */
export const SOLVE_BONUS_FRACTION = 0.25;

export const TIER_ORDER: AlgorithmTier[] = ["common", "rare", "epic", "legendary", "mythic"];

export const TIER_INFO: Record<
    AlgorithmTier,
    { label: string; color: string; soft: string; rank: number }
> = {
    common: { label: "Common", color: "#94a3b8", soft: "rgba(148,163,184,0.18)", rank: 0 },
    rare: { label: "Rare", color: "#38bdf8", soft: "rgba(56,189,248,0.18)", rank: 1 },
    epic: { label: "Epic", color: "#a855f7", soft: "rgba(168,85,247,0.18)", rank: 2 },
    legendary: { label: "Legendary", color: "#fbbf24", soft: "rgba(251,191,36,0.18)", rank: 3 },
    mythic: { label: "Mythic", color: "#fb3b8c", soft: "rgba(251,59,140,0.18)", rank: 4 },
};

export function tierRank(tier: AlgorithmTier): number {
    return TIER_INFO[tier].rank;
}

export function barsForLevel(level: number): number {
    return Math.min(MAX_BARS, 12 + Math.max(0, Math.floor(level)) * 4);
}

export function payoutForLevel(level: number): number {
    const base = Math.pow(1.7, Math.max(0, Math.floor(level)));
    return Math.max(1, Math.round(base * INCOME_MULTIPLIER));
}

export function speedForLevel(level: number): number {
    return 1 + Math.max(0, Math.floor(level)) * 0.3;
}

export interface UpgradeDef {
    id: keyof Upgrades;
    name: string;
    icon: string;
    description: string;
    baseCost: number;
    growth: number;
    maxLevel: number;
    currentText: (level: number) => string;
    nextText: (level: number) => string;
}

export const UPGRADES: UpgradeDef[] = [
    {
        id: "bars",
        name: "Bar Count",
        icon: "📊",
        description: "More bars means a bigger payout every round, but longer sorts.",
        baseCost: 30,
        growth: 2.1,
        maxLevel: 12,
        currentText: (level) => `${barsForLevel(level)} bars`,
        nextText: (level) => `${barsForLevel(level + 1)} bars`,
    },
    {
        id: "payout",
        name: "Money Per Bar",
        icon: "💰",
        description: "Every bar pays out the moment it locks into its sorted spot. Finishing the round adds a solve bonus.",
        baseCost: 50,
        growth: 2.1,
        maxLevel: 20,
        currentText: (level) => `${formatMoneyShort(payoutForLevel(level))} / bar`,
        nextText: (level) => `${formatMoneyShort(payoutForLevel(level + 1))} / bar`,
    },
    {
        id: "speed",
        name: "Sort Speed",
        icon: "⚡",
        description: "Runs the sorting algorithm faster. Applies immediately.",
        baseCost: 40,
        growth: 2.1,
        maxLevel: 15,
        currentText: (level) => `${speedForLevel(level).toFixed(2)}x`,
        nextText: (level) => `${speedForLevel(level + 1).toFixed(2)}x`,
    },
];

export function getUpgrade(id: keyof Upgrades): UpgradeDef {
    return UPGRADES.find((upgrade) => upgrade.id === id) ?? UPGRADES[0];
}

export function upgradeCost(def: UpgradeDef, level: number): number {
    return Math.floor(def.baseCost * Math.pow(def.growth, level));
}

export interface LootBoxDef {
    id: string;
    name: string;
    tier: AlgorithmTier;
    price: number;
    description: string;
    odds: Record<AlgorithmTier, number>;
}

export const LOOT_BOXES: LootBoxDef[] = [
    {
        id: "wooden",
        name: "Wooden Crate",
        tier: "common",
        price: 200,
        description: "A humble crate. Tops out at epic, so it dries up once the low tiers are collected.",
        odds: { common: 70, rare: 25, epic: 5, legendary: 0, mythic: 0 },
    },
    {
        id: "silver",
        name: "Silver Crate",
        tier: "rare",
        price: 1_500,
        description: "Better odds and a real chance at something epic or legendary.",
        odds: { common: 30, rare: 45, epic: 20, legendary: 5, mythic: 0 },
    },
    {
        id: "golden",
        name: "Golden Crate",
        tier: "epic",
        price: 15_000,
        description: "Epic is the most likely drop, with a rare 3% mythic roll.",
        odds: { common: 10, rare: 30, epic: 40, legendary: 17, mythic: 3 },
    },
    {
        id: "crystal",
        name: "Crystal Crate",
        tier: "legendary",
        price: 150_000,
        description: "Legendary odds and a 15% mythic roll. Never a guaranteed mythic.",
        odds: { common: 2, rare: 10, epic: 33, legendary: 40, mythic: 15 },
    },
    {
        id: "cosmic",
        name: "Cosmic Crate",
        tier: "mythic",
        price: 1_000_000,
        description: "The endgame crate. 40% mythic odds, and the best shot at the last algorithm.",
        odds: { common: 0, rare: 4, epic: 16, legendary: 40, mythic: 40 },
    },
];

export function getLootBox(id: string): LootBoxDef | undefined {
    return LOOT_BOXES.find((box) => box.id === id);
}

export function maxUpgradeLevel(id: keyof Upgrades): number {
    return getUpgrade(id).maxLevel;
}

export const STARTER = STARTER_ALGORITHM;
