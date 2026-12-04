import { ALGORITHMS, getAlgorithm } from "../shared/algorithms";
import type { LootBoxDef } from "../shared/config";
import { formatMoney } from "../shared/format";
import type { AlgorithmMeta, Reveal } from "../shared/types";
import { chunkyButton, el, iconEl, setTierVars, setTint, statPill, tierChip } from "./uiDom";
import { tierGlyph, tierLevel, tierView } from "./uiTier";

/** DOM builders for the crate reveal: reel tiles, rarity burst, result cards. */

export const REFUND_COLOR = "#ffd23f";

export interface RevealLook {
    color: string;
    level: number;
    glow: boolean;
    /** Dark "ink" tier (secret): shown as a starry void with a luminous accent. */
    ink: boolean;
}

function tintLook(node: HTMLElement, look: RevealLook): void {
    setTint(node, look.color);
    node.classList.toggle("ss-ink", look.ink);
}

export function revealAlgorithm(reveal: Reveal): AlgorithmMeta | undefined {
    return reveal.kind === "algorithm" && reveal.algorithmId ? getAlgorithm(reveal.algorithmId) : undefined;
}

export function revealLook(reveal: Reveal): RevealLook {
    const algorithm = revealAlgorithm(reveal);
    if (algorithm) {
        const view = tierView(algorithm.tier);
        return { color: view.color, level: tierLevel(algorithm.tier), glow: view.glow, ink: view.ink };
    }
    const complete = reveal.kind === "refund" && reveal.reason === "complete";
    return { color: REFUND_COLOR, level: complete ? 3 : 1, glow: complete, ink: false };
}

// ---------- reel ----------

function weightedFiller(pool: AlgorithmMeta[], box: LootBoxDef | undefined): AlgorithmMeta {
    if (pool.length === 0) return ALGORITHMS[0];
    if (!box) return pool[Math.floor(Math.random() * pool.length)];
    let total = 0;
    for (const algorithm of pool) total += Math.max(0, box.odds[algorithm.tier] ?? 0);
    if (total <= 0) return pool[Math.floor(Math.random() * pool.length)];
    let roll = Math.random() * total;
    for (const algorithm of pool) {
        roll -= Math.max(0, box.odds[algorithm.tier] ?? 0);
        if (roll <= 0) return algorithm;
    }
    return pool[pool.length - 1];
}

function algoTile(algorithm: AlgorithmMeta): HTMLElement {
    const tile = el("div", "ss-tile");
    setTierVars(tile, algorithm.tier);
    tile.appendChild(iconEl("ss-tile-glyph", tierGlyph(algorithm.tier)));
    tile.appendChild(el("span", "ss-tile-name", algorithm.name));
    tile.appendChild(el("span", "ss-tile-tier", tierView(algorithm.tier).label));
    return tile;
}

function refundTile(): HTMLElement {
    const tile = el("div", "ss-tile refund");
    setTint(tile, REFUND_COLOR);
    tile.appendChild(el("span", "ss-tile-glyph ss-emoji", "💰"));
    tile.appendChild(el("span", "ss-tile-name", "Coin Refund"));
    tile.appendChild(el("span", "ss-tile-tier", "Refund"));
    return tile;
}

/** Fills the track with weighted filler, the prize at winIndex, and sometimes a near miss beside it. */
export function fillReel(
    track: HTMLElement,
    reveal: Reveal,
    box: LootBoxDef | undefined,
    winIndex: number,
    total: number,
): HTMLElement[] {
    const pool = box ? ALGORITHMS.filter((a) => (box.odds[a.tier] ?? 0) > 0) : ALGORITHMS;
    const winner = revealAlgorithm(reveal);
    const picks: AlgorithmMeta[] = [];
    for (let i = 0; i < total; i++) picks.push(weightedFiller(pool, box));

    // Near miss: park one of the rarest possible drops right next to the prize.
    let topRank = -1;
    for (const algorithm of pool) topRank = Math.max(topRank, tierView(algorithm.tier).rank);
    const winnerRank = winner ? tierView(winner.tier).rank : -1;
    if (topRank > winnerRank && Math.random() < 0.45) {
        const rare = pool.filter((a) => tierView(a.tier).rank === topRank);
        picks[winIndex + (Math.random() < 0.5 ? 1 : -1)] = rare[Math.floor(Math.random() * rare.length)];
    }

    const tiles: HTMLElement[] = [];
    for (let i = 0; i < total; i++) {
        const tile = i === winIndex ? (winner ? algoTile(winner) : refundTile()) : algoTile(picks[i]);
        track.appendChild(tile);
        tiles.push(tile);
    }
    return tiles;
}

// ---------- rarity burst ----------

const SPARK_GLYPHS = ["★", "✦", "●", "✸"];
const COIN_GLYPHS = ["$", "🪙", "$", "✦"];

function fxLayer(look: RevealLook): HTMLElement {
    const fx = el("div", `ss-fx fx-${look.level}${look.glow ? " fx-glow" : ""}`);
    tintLook(fx, look);
    return fx;
}

/** Spinning rays, placed behind the result card so they never cover its text. */
export function buildRays(look: RevealLook): HTMLElement | null {
    if (look.level < 1 && !look.glow) return null;
    const fx = fxLayer(look);
    fx.appendChild(el("div", "ss-fx-rays"));
    return fx;
}

/** One-shot rings and sparks around the prize icon. Size and density scale with rarity level (0..4). */
export function buildBurst(look: RevealLook, coins: boolean): HTMLElement {
    const fx = fxLayer(look);
    fx.appendChild(el("div", "ss-fx-ring"));
    if (look.level >= 3) fx.appendChild(el("div", "ss-fx-ring two"));

    const glyphs = coins ? COIN_GLYPHS : SPARK_GLYPHS;
    const count = 6 + look.level * 5 + (look.glow ? 10 : 0);
    const reach = 70 + look.level * 28;
    for (let i = 0; i < count; i++) {
        const spark = el("span", `ss-spark s${i % 3}`, glyphs[i % glyphs.length]);
        const angle = (360 / count) * i + Math.random() * 18;
        spark.style.setProperty("--a", `${angle.toFixed(0)}deg`);
        spark.style.setProperty("--d", `${(reach * (0.6 + Math.random() * 0.6)).toFixed(0)}px`);
        spark.style.setProperty("--dl", `${(Math.random() * 0.18).toFixed(2)}s`);
        spark.style.setProperty("--sz", `${(14 + Math.random() * 10 + look.level * 2).toFixed(0)}px`);
        fx.appendChild(spark);
    }
    return fx;
}

// ---------- result cards ----------

export interface ResultParts {
    card: HTMLElement;
    rays: HTMLElement | null;
    refundValue: HTMLElement | null;
    equip: HTMLButtonElement | null;
    equipped: HTMLButtonElement | null;
}

function prize(icon: string, look: RevealLook, coins: boolean): HTMLElement {
    const wrap = el("div", "ss-result-prize");
    wrap.appendChild(buildBurst(look, coins));
    wrap.appendChild(iconEl("ss-result-icon", icon));
    return wrap;
}

export function buildResultCard(
    reveal: Reveal,
    onEquip: (algorithm: AlgorithmMeta) => void,
    onClose: () => void,
): ResultParts {
    const look = revealLook(reveal);
    const algorithm = revealAlgorithm(reveal);
    const card = el("div", `ss-result fx-${look.level}`);
    tintLook(card, look);
    card.classList.toggle("ss-glow", look.glow);
    const actions = el("div", "ss-result-actions");

    if (algorithm) {
        card.appendChild(prize(tierGlyph(algorithm.tier), look, false));
        card.appendChild(el("div", "ss-result-kicker", look.glow ? "✨ GLOWING DROP! ✨" : "NEW ALGORITHM!"));
        card.appendChild(tierChip(algorithm.tier));
        card.appendChild(el("h2", "ss-result-title", algorithm.name));
        card.appendChild(el("p", "ss-result-desc", algorithm.description));
        const stats = el("div", "ss-result-stats");
        stats.appendChild(statPill("💰", "Payout", `×${algorithm.bonus.toFixed(2)}`));
        stats.appendChild(statPill("⚡", "Speed", `×${algorithm.speed.toFixed(2)}`));
        card.appendChild(stats);

        const equip = chunkyButton("EQUIP NOW", "yellow", () => onEquip(algorithm));
        const equipped = chunkyButton("EQUIPPED ✓", "owned", null);
        actions.append(equip, equipped, chunkyButton("AWESOME!", "green", onClose));
        card.appendChild(actions);
        return { card, rays: buildRays(look), refundValue: null, equip, equipped };
    }

    const complete = reveal.reason === "complete";
    card.classList.add("refund");
    card.appendChild(prize(complete ? "🏆" : "💰", look, true));
    card.appendChild(el("div", "ss-result-kicker", complete ? "COLLECTION COMPLETE!" : "NOTHING NEW THIS TIME"));
    card.appendChild(el("h2", "ss-result-title", complete ? "You own them all!" : "Coins back!"));
    const refundValue = el("div", "ss-result-refund", "+$0");
    card.appendChild(refundValue);
    card.appendChild(
        el(
            "p",
            "ss-result-desc",
            complete
                ? `Every algorithm is yours. The ${reveal.boxName} paid back ${formatMoney(reveal.refund ?? 0)}.`
                : `That roll had nothing you're missing, so the ${reveal.boxName} refunded part of its price. Try again!`,
        ),
    );
    actions.appendChild(chunkyButton(complete ? "LEGENDARY!" : "OK!", "green", onClose));
    card.appendChild(actions);
    return { card, rays: buildRays(look), refundValue, equip: null, equipped: null };
}
