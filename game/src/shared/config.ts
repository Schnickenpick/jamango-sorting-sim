import { STARTER_ALGORITHM } from "./algorithms";
import type { AlgorithmTier, Upgrades } from "./types";

export const STARTING_MONEY = 100;
export const MAX_BARS = 60;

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
    return 1 + Math.max(0, Math.floor(level));
}

export function speedForLevel(level: number): number {
    return 1 + Math.max(0, Math.floor(level)) * 0.35;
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
        baseCost: 50,
        growth: 1.6,
        maxLevel: 12,
        currentText: (level) => `${barsForLevel(level)} bars`,
        nextText: (level) => `${barsForLevel(level + 1)} bars`,
    },
    {
        id: "payout",
        name: "Money Per Bar",
        icon: "💰",
        description: "Every single bar is worth more when the round completes.",
        baseCost: 75,
        growth: 1.75,
        maxLevel: 15,
        currentText: (level) => `$${payoutForLevel(level)} / bar`,
        nextText: (level) => `$${payoutForLevel(level + 1)} / bar`,
    },
    {
        id: "speed",
        name: "Sort Speed",
        icon: "⚡",
        description: "Runs the sorting algorithm faster. Applies immediately.",
        baseCost: 60,
        growth: 1.7,
        maxLevel: 12,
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
        price: 150,
        description: "A humble crate. Most drops are common, but luck happens.",
        odds: { common: 70, rare: 25, epic: 5, legendary: 0, mythic: 0 },
    },
    {
        id: "silver",
        name: "Silver Crate",
        tier: "rare",
        price: 700,
        description: "Better odds and a real chance at something epic.",
        odds: { common: 30, rare: 45, epic: 20, legendary: 5, mythic: 0 },
    },
    {
        id: "golden",
        name: "Golden Crate",
        tier: "epic",
        price: 2800,
        description: "Epic is the most likely drop, with legendary and mythic teases.",
        odds: { common: 10, rare: 30, epic: 40, legendary: 17, mythic: 3 },
    },
    {
        id: "crystal",
        name: "Crystal Crate",
        tier: "legendary",
        price: 11000,
        description: "Legendary odds. A genuine shot at a mythic algorithm.",
        odds: { common: 2, rare: 10, epic: 33, legendary: 40, mythic: 15 },
    },
    {
        id: "cosmic",
        name: "Cosmic Crate",
        tier: "mythic",
        price: 35000,
        description: "The endgame crate. Mythics are the headline act.",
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
