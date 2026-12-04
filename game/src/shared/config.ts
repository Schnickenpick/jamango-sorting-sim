import { STARTER_ALGORITHM } from "./algorithms";
import { formatMoneyShort } from "./format";
import type { AlgorithmTier, ComputedStats, UpgradeStat, Upgrades } from "./types";

export const STARTING_MONEY = 250;

/** Bars in a round with no bar upgrades. */
export const BASE_BARS = 12;
/** Hard cap on bars per round (keeps the canvas readable and the sorts short). */
export const MAX_BARS = 80;

/** Global income scaling. Every per-bar payout is multiplied by this. */
export const INCOME_MULTIPLIER = 3;

/** Extra payout for finishing a round, as a fraction of the per-bar total. */
export const SOLVE_BONUS_FRACTION = 0.25;

/** Fraction of the crate price refunded when a roll has nothing new to drop. */
export const CRATE_REFUND_FRACTION = 0.25;

export const TIER_ORDER: AlgorithmTier[] = [
    "common",
    "rare",
    "epic",
    "legendary",
    "mythic",
    "exotic",
    "divine",
    "secret",
];

export interface TierInfo {
    label: string;
    /** Solid accent colour (chips, borders, text on light backgrounds). */
    color: string;
    /** Translucent tint of `color` for backgrounds. */
    soft: string;
    rank: number;
    /** Small symbol for reel tiles and tier chips. */
    glyph: string;
    /** Top tiers ask the UI for an animated glow / shimmer. */
    glow?: boolean;
}

export const TIER_INFO: Record<AlgorithmTier, TierInfo> = {
    common: { label: "Common", color: "#94a3b8", soft: "rgba(148,163,184,0.18)", rank: 0, glyph: "•" },
    rare: { label: "Rare", color: "#38bdf8", soft: "rgba(56,189,248,0.18)", rank: 1, glyph: "◆" },
    epic: { label: "Epic", color: "#a855f7", soft: "rgba(168,85,247,0.18)", rank: 2, glyph: "✦" },
    legendary: { label: "Legendary", color: "#fbbf24", soft: "rgba(251,191,36,0.18)", rank: 3, glyph: "★" },
    mythic: { label: "Mythic", color: "#fb3b8c", soft: "rgba(251,59,140,0.18)", rank: 4, glyph: "✷" },
    exotic: { label: "Exotic", color: "#10b981", soft: "rgba(16,185,129,0.18)", rank: 5, glyph: "❖", glow: true },
    divine: { label: "Divine", color: "#ef4444", soft: "rgba(239,68,68,0.18)", rank: 6, glyph: "✺", glow: true },
    secret: { label: "Secret", color: "#1e1b4b", soft: "rgba(30,27,75,0.20)", rank: 7, glyph: "✪", glow: true },
};

export function tierRank(tier: AlgorithmTier): number {
    return Object.hasOwn(TIER_INFO, tier) ? TIER_INFO[tier].rank : 0;
}

/**
 * How an upgrade level turns into its stat contribution:
 * - "add": adds amount * level to the stat's base (summed across upgrades first)
 * - "mul": multiplies the stat by (1 + amount * level)
 * - "exp": multiplies the stat by amount ^ level
 */
export interface UpgradeEffect {
    mode: "add" | "mul" | "exp";
    amount: number;
}

export interface UpgradeDef {
    id: string;
    name: string;
    icon: string;
    description: string;
    stat: UpgradeStat;
    effect: UpgradeEffect;
    baseCost: number;
    growth: number;
    maxLevel: number;
    /** Locked until another upgrade reaches the given level (see isUpgradeUnlocked). */
    unlockAt?: { upgrade: string; level: number };
    currentText: (level: number) => string;
    nextText: (level: number) => string;
}

type UpgradeSpec = Omit<UpgradeDef, "currentText" | "nextText">;

function effectValue(effect: UpgradeEffect, level: number): number {
    const lv = Math.max(0, Math.floor(level));
    if (effect.mode === "add") return effect.amount * lv;
    if (effect.mode === "mul") return 1 + effect.amount * lv;
    return Math.pow(effect.amount, lv);
}

/** One upgrade's own contribution at a level, e.g. "+8 bars" or "x1.45 payout". */
function effectText(spec: UpgradeSpec, level: number): string {
    const value = effectValue(spec.effect, level);
    if (spec.effect.mode === "add") {
        if (spec.stat === "bars") return `+${value} bars`;
        return `+${value.toFixed(2)}x ${spec.stat}`;
    }
    return `x${value.toFixed(2)} ${spec.stat}`;
}

function defineUpgrade(spec: UpgradeSpec, text?: (level: number) => string): UpgradeDef {
    const describe = text ?? ((level: number) => effectText(spec, level));
    return { ...spec, currentText: describe, nextText: (level) => describe(level + 1) };
}

export const UPGRADES: UpgradeDef[] = [
    // Core upgrades: ids and numbers unchanged from v1, so old saves keep their stats.
    defineUpgrade(
        {
            id: "bars",
            name: "Bar Count",
            icon: "📊",
            description: "More bars means a bigger payout every round, but longer sorts.",
            stat: "bars",
            effect: { mode: "add", amount: 4 },
            baseCost: 30,
            growth: 3,
            maxLevel: 12,
        },
        (level) => `${computeStats({ bars: level }).bars} bars`,
    ),
    defineUpgrade(
        {
            id: "payout",
            name: "Money Per Bar",
            icon: "💰",
            description:
                "Every bar pays out the moment it locks into its sorted spot. Finishing the round adds a solve bonus.",
            stat: "payout",
            effect: { mode: "exp", amount: 1.7 },
            baseCost: 50,
            growth: 3,
            maxLevel: 20,
        },
        (level) => `${formatMoneyShort(computeStats({ payout: level }).payoutPerBar)} / bar`,
    ),
    defineUpgrade(
        {
            id: "speed",
            name: "Sort Speed",
            icon: "⚡",
            description: "Runs the sorting algorithm faster. Applies immediately.",
            stat: "speed",
            effect: { mode: "add", amount: 0.3 },
            baseCost: 40,
            growth: 2.8,
            maxLevel: 15,
        },
        (level) => `${computeStats({ speed: level }).speed.toFixed(2)}x`,
    ),
    // Cheap early boosters: small multipliers with a low base cost.
    defineUpgrade({
        id: "tips",
        name: "Tip Jar",
        icon: "💵",
        description: "Spectators toss coins at every sort. Cheap and small, and it stacks with Money Per Bar.",
        stat: "payout",
        effect: { mode: "mul", amount: 0.1 },
        baseCost: 25,
        growth: 2.2,
        maxLevel: 15,
    }),
    defineUpgrade({
        id: "overclock",
        name: "Overclock",
        icon: "🔥",
        description: "Push the CPU a little past its comfort zone. Cheap, small speed boosts.",
        stat: "speed",
        effect: { mode: "mul", amount: 0.06 },
        baseCost: 20,
        growth: 2.1,
        maxLevel: 15,
    }),
    // Late-game upgrades: unlock once a core upgrade is far enough along.
    defineUpgrade({
        id: "gilded",
        name: "Gilded Bars",
        icon: "🏅",
        description: "Plates every bar in solid gold. Expensive, but every level multiplies your payout.",
        stat: "payout",
        effect: { mode: "exp", amount: 1.2 },
        baseCost: 50_000_000,
        growth: 2.6,
        maxLevel: 10,
        unlockAt: { upgrade: "payout", level: 8 },
    }),
    defineUpgrade({
        id: "quantum",
        name: "Quantum Cores",
        icon: "🧿",
        description: "Sorts in several timelines at once. A big late-game speed multiplier.",
        stat: "speed",
        effect: { mode: "mul", amount: 0.2 },
        baseCost: 50_000_000,
        growth: 4,
        maxLevel: 5,
        unlockAt: { upgrade: "speed", level: 10 },
    }),
    defineUpgrade({
        id: "rack",
        name: "Extended Rack",
        icon: "🗄️",
        description: "Bolts extra rails onto a full rack. Two more bars per level, up to the hard cap.",
        stat: "bars",
        effect: { mode: "add", amount: 2 },
        baseCost: 300_000_000,
        growth: 2,
        maxLevel: 10,
        unlockAt: { upgrade: "bars", level: 12 },
    }),
];

// A Map, not a plain object: ids come from clients, and a plain-object lookup would resolve
// "constructor", "__proto__", "toString", ... to Object.prototype members.
const UPGRADE_MAP: ReadonlyMap<string, UpgradeDef> = new Map(UPGRADES.map((upgrade) => [upgrade.id, upgrade]));

/** Prototype-safe id lookup. Anything that is not a known upgrade id (including non-strings) gives undefined. */
export function getUpgrade(id: unknown): UpgradeDef | undefined {
    return typeof id === "string" ? UPGRADE_MAP.get(id) : undefined;
}

/** Every known upgrade at level 0. */
export function defaultUpgrades(): Upgrades {
    const upgrades: Upgrades = {};
    for (const def of UPGRADES) upgrades[def.id] = 0;
    return upgrades;
}

/** Level of an upgrade clamped to [0, maxLevel]. Unknown ids and junk values read as 0. */
export function upgradeLevel(upgrades: Upgrades | null | undefined, id: string): number {
    const def = getUpgrade(id);
    // Own properties only: an inherited value must never count as a level.
    if (!def || !upgrades || typeof upgrades !== "object" || !Object.hasOwn(upgrades, def.id)) return 0;
    const raw = upgrades[def.id];
    if (typeof raw !== "number" || !Number.isFinite(raw)) return 0;
    return Math.max(0, Math.min(def.maxLevel, Math.floor(raw)));
}

export function maxUpgradeLevel(id: string): number {
    return getUpgrade(id)?.maxLevel ?? 0;
}

export function isUpgradeUnlocked(upgrades: Upgrades | null | undefined, def: UpgradeDef): boolean {
    if (!def.unlockAt) return true;
    return upgradeLevel(upgrades, def.unlockAt.upgrade) >= def.unlockAt.level;
}

/**
 * The single source of truth for upgrade-driven stats (client and server).
 * Per stat: (base + every "add") * every "mul" * every "exp". Pure and deterministic.
 * Levels of locked upgrades still count; locking only gates buying.
 */
export function computeStats(upgrades: Upgrades | null | undefined): ComputedStats {
    let barsAdd = 0;
    let payoutAdd = 0;
    let speedAdd = 0;
    let barsMul = 1;
    let payoutMul = 1;
    let speedMul = 1;

    for (const def of UPGRADES) {
        const level = upgradeLevel(upgrades, def.id);
        if (level <= 0) continue;
        const value = effectValue(def.effect, level);
        if (def.effect.mode === "add") {
            if (def.stat === "bars") barsAdd += value;
            else if (def.stat === "payout") payoutAdd += value;
            else speedAdd += value;
        } else if (def.stat === "bars") barsMul *= value;
        else if (def.stat === "payout") payoutMul *= value;
        else speedMul *= value;
    }

    const bars = Math.max(2, Math.min(MAX_BARS, Math.floor((BASE_BARS + barsAdd) * barsMul)));
    const payoutPerBar = Math.max(1, Math.round((1 + payoutAdd) * payoutMul * INCOME_MULTIPLIER));
    const speed = (1 + speedAdd) * speedMul;
    return { bars, payoutPerBar, speed };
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
    /** Roll weight per tier (they sum to 100). Every tier is listed; 0 means the crate never drops it. */
    odds: Record<AlgorithmTier, number>;
}

/**
 * Progression ladder: each crate's own tier is its main drop (~50%), the next tier is only a
 * 1% teaser, and prices climb ~20x per crate. The teaser odds are kept below
 * (main odds / price ratio), so the cheapest way to get tier X is always crate X.
 * Balance target: a greedy player reaches the secret tier in roughly 2.5-3 hours.
 */
export const LOOT_BOXES: LootBoxDef[] = [
    {
        id: "wooden",
        name: "Wooden Crate",
        tier: "common",
        price: 200,
        description: "A humble crate full of commons, with the odd rare at the bottom.",
        odds: { common: 92, rare: 8, epic: 0, legendary: 0, mythic: 0, exotic: 0, divine: 0, secret: 0 },
    },
    {
        id: "silver",
        name: "Silver Crate",
        tier: "rare",
        price: 1_200,
        description: "The best place for rares, plus a 1% shot at something epic.",
        odds: { common: 40, rare: 59, epic: 1, legendary: 0, mythic: 0, exotic: 0, divine: 0, secret: 0 },
    },
    {
        id: "golden",
        name: "Golden Crate",
        tier: "epic",
        price: 30_000,
        description: "Epic is the most likely drop, with a 1% legendary roll.",
        odds: { common: 10, rare: 38, epic: 51, legendary: 1, mythic: 0, exotic: 0, divine: 0, secret: 0 },
    },
    {
        id: "crystal",
        name: "Crystal Crate",
        tier: "legendary",
        price: 1_000_000,
        description: "Legendary odds and a 1% mythic roll.",
        odds: { common: 0, rare: 10, epic: 38, legendary: 51, mythic: 1, exotic: 0, divine: 0, secret: 0 },
    },
    {
        id: "cosmic",
        name: "Cosmic Crate",
        tier: "mythic",
        price: 20_000_000,
        description: "Half of all rolls are mythic, and 1% are exotic.",
        odds: { common: 0, rare: 0, epic: 10, legendary: 39, mythic: 50, exotic: 1, divine: 0, secret: 0 },
    },
    {
        id: "nebula",
        name: "Nebula Crate",
        tier: "exotic",
        price: 500_000_000,
        description: "Swirling with exotic code. Mostly exotic and mythic, with a faint divine glimmer.",
        odds: { common: 0, rare: 0, epic: 0, legendary: 10, mythic: 39, exotic: 50, divine: 1, secret: 0 },
    },
    {
        id: "celestial",
        name: "Celestial Crate",
        tier: "divine",
        price: 12_000_000_000,
        description: "Blessed by the sorting gods. Divine is the main drop; secret is a 1% whisper.",
        odds: { common: 0, rare: 0, epic: 0, legendary: 0, mythic: 10, exotic: 39, divine: 50, secret: 1 },
    },
    {
        id: "void",
        name: "Void Crate",
        tier: "secret",
        price: 250_000_000_000,
        description: "Nobody knows what is inside. The only crate with a real shot (35%) at the secret algorithm.",
        odds: { common: 0, rare: 0, epic: 0, legendary: 0, mythic: 0, exotic: 15, divine: 50, secret: 35 },
    },
];

/** Id lookup (strict equality against the list, so prototype keys never match). Non-strings give undefined. */
export function getLootBox(id: unknown): LootBoxDef | undefined {
    return typeof id === "string" ? LOOT_BOXES.find((box) => box.id === id) : undefined;
}

export const STARTER = STARTER_ALGORITHM;
