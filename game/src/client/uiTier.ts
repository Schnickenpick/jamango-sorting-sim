import { TIER_INFO, TIER_ORDER } from "../shared/config";
import type { AlgorithmTier } from "../shared/types";

/**
 * Data-driven tier helpers. Everything here iterates TIER_ORDER / TIER_INFO, so new
 * tiers (and their `glyph` / `glow` fields) from the content side just work.
 */
export interface TierView {
    label: string;
    /** Display colour: the tier colour, or INK_ACCENT for dark "ink" tiers (see isInkColor). */
    color: string;
    rank: number;
    glow: boolean;
    /** The tier colour is too dark for the purple theme; the UI shows it as a starry void. */
    ink: boolean;
}

/** Luminous stand-in for dark tier colours (glows, rays, odds segments, toast text). */
export const INK_ACCENT = "#c4b5fd";

const FALLBACK: TierView = { label: "???", color: "#a3a3c2", rank: 0, glow: false, ink: false };
const FALLBACK_GLYPHS = ["•", "◆", "✦", "★", "✷", "❖", "✺", "✪"];
const CRATE_ICONS = ["📦", "🎁", "🏆", "💎", "🌌", "🔮", "👑", "🕳️"];

/** True for colours too dark to read on the dark-purple theme (e.g. the secret tier's #1e1b4b). */
export function isInkColor(color: string): boolean {
    const match = /^#([0-9a-f]{6})$/i.exec(color.trim());
    if (!match) return false;
    const value = parseInt(match[1], 16);
    const channel = (shift: number): number => {
        const c = ((value >> shift) & 255) / 255;
        return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    };
    const luminance = 0.2126 * channel(16) + 0.7152 * channel(8) + 0.0722 * channel(0);
    return luminance < 0.06;
}

const viewCache = new Map<string, TierView>();

export function tierView(tier: AlgorithmTier | string): TierView {
    const cached = viewCache.get(tier);
    if (cached) return cached;
    const info = (TIER_INFO as Record<string, { label: string; color: string; rank: number; glow?: boolean }>)[
        tier
    ];
    if (!info) return FALLBACK;
    const ink = isInkColor(info.color);
    const view: TierView = {
        label: info.label,
        color: ink ? INK_ACCENT : info.color,
        rank: info.rank,
        glow: info.glow === true,
        ink,
    };
    viewCache.set(tier, view);
    return view;
}

function maxRank(): number {
    let max = 1;
    for (const tier of TIER_ORDER) max = Math.max(max, tierView(tier).rank);
    return max;
}

/** 0..4 effect intensity, scaled to however many tiers exist. */
export function tierLevel(tier: AlgorithmTier | string): number {
    const rank = tierView(tier).rank;
    return Math.max(0, Math.min(4, Math.round((rank / maxRank()) * 4)));
}

/** The tier's own glyph from TIER_INFO (falls back by rank for unknown tiers). */
export function tierGlyph(tier: AlgorithmTier | string): string {
    const glyph = (TIER_INFO as Record<string, { glyph?: string }>)[tier]?.glyph;
    if (typeof glyph === "string" && glyph) return glyph;
    const rank = tierView(tier).rank;
    return FALLBACK_GLYPHS[Math.min(FALLBACK_GLYPHS.length - 1, Math.max(0, rank))];
}

export function crateIcon(box: { tier: AlgorithmTier | string; icon?: unknown }): string {
    if (typeof box.icon === "string" && box.icon) return box.icon;
    const rank = tierView(box.tier).rank;
    return CRATE_ICONS[Math.min(CRATE_ICONS.length - 1, Math.max(0, rank))];
}
