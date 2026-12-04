import { ALGORITHMS, ALGORITHM_BY_ID } from "../shared/algorithms";
import { LOOT_BOXES, TIER_INFO, getLootBox } from "../shared/config";
import type { LootBoxDef } from "../shared/config";
import { closeReveal, selectAlgorithm, state } from "./game";
import type { AlgorithmMeta, AlgorithmTier, Reveal } from "../shared/types";
import { actionButton, el, miniStat, setTierVars, tierChip } from "./uiDom";

/** Number of reel slots before the winning slot, and extra slots after it. */
const WIN_INDEX = 48;
const TAIL_SLOTS = 10;

const TIER_GLYPH: Record<AlgorithmTier, string> = {
    common: "•",
    rare: "◆",
    epic: "✦",
    legendary: "★",
    mythic: "✷",
};

function weightedFiller(pool: AlgorithmMeta[], box: LootBoxDef | undefined): AlgorithmMeta {
    if (pool.length === 0) return ALGORITHMS[0];
    if (!box) return pool[Math.floor(Math.random() * pool.length)];

    let total = 0;
    for (const algorithm of pool) total += box.odds[algorithm.tier] ?? 0;
    if (total <= 0) return pool[Math.floor(Math.random() * pool.length)];

    let roll = Math.random() * total;
    for (const algorithm of pool) {
        roll -= box.odds[algorithm.tier] ?? 0;
        if (roll <= 0) return algorithm;
    }
    return pool[pool.length - 1];
}

function reelTile(algorithm: AlgorithmMeta, winner: boolean): HTMLElement {
    const tile = el("div", winner ? "ss-reel-tile winner" : "ss-reel-tile");
    setTierVars(tile, algorithm.tier);
    tile.appendChild(el("span", "ss-reel-glyph", TIER_GLYPH[algorithm.tier]));
    tile.appendChild(el("span", "ss-reel-name", algorithm.name));
    tile.appendChild(el("span", "ss-reel-tier", TIER_INFO[algorithm.tier].label));
    return tile;
}

function caseResultBody(algorithm: AlgorithmMeta): HTMLElement {
    const body = el("div", "ss-case-result");
    const badge = tierChip(algorithm.tier);
    badge.className = "ss-reveal-tier";
    body.appendChild(badge);
    body.appendChild(el("h2", "ss-reveal-title", algorithm.name));
    body.appendChild(el("p", "ss-reveal-desc", algorithm.description));

    const stats = el("div", "ss-reveal-stats");
    stats.appendChild(miniStat("Payout", `×${algorithm.bonus.toFixed(2)}`));
    stats.appendChild(miniStat("Step rate", `×${algorithm.speed.toFixed(2)}`));
    stats.appendChild(miniStat("Rarity", TIER_INFO[algorithm.tier].label));
    body.appendChild(stats);

    const actions = el("div", "ss-reveal-actions");
    const active = state.active === algorithm.id;
    const equip = actionButton(active ? "EQUIPPED" : "EQUIP NOW", active, () => {
        selectAlgorithm(algorithm.id);
        closeReveal();
    });
    if (active) equip.classList.add("owned");
    actions.appendChild(equip);
    actions.appendChild(actionButton("CONTINUE", false, () => closeReveal()));
    body.appendChild(actions);
    return body;
}

/**
 * CS2-style crate reveal: a horizontal reel of algorithm cards that spins and
 * decelerates with the won algorithm under the center marker.
 */
export function buildCaseReveal(reveal: Reveal): HTMLElement {
    const algorithm = reveal.algorithmId ? ALGORITHM_BY_ID[reveal.algorithmId] : undefined;
    const card = el("div", "ss-reveal-card ss-case-card");

    if (!algorithm) {
        card.appendChild(el("h2", "ss-reveal-title", "Unknown drop"));
        const actions = el("div", "ss-reveal-actions");
        actions.appendChild(actionButton("CONTINUE", false, () => closeReveal()));
        card.appendChild(actions);
        return card;
    }

    setTierVars(card, algorithm.tier);
    const box = reveal.boxId ? getLootBox(reveal.boxId) : LOOT_BOXES.find((b) => b.name === reveal.boxName);
    const pool = box ? ALGORITHMS.filter((a) => (box.odds[a.tier] ?? 0) > 0) : ALGORITHMS;

    card.appendChild(el("div", "ss-reveal-kicker", `Opening · ${reveal.boxName}`));

    const reel = el("div", "ss-reel");
    const viewport = el("div", "ss-reel-viewport");
    const track = el("div", "ss-reel-track");
    track.style.setProperty("--reel-end", "0px");

    const total = WIN_INDEX + 1 + TAIL_SLOTS;
    for (let i = 0; i < total; i++) {
        const isWinner = i === WIN_INDEX;
        track.appendChild(reelTile(isWinner ? algorithm : weightedFiller(pool, box), isWinner));
    }

    viewport.appendChild(track);
    reel.appendChild(viewport);
    reel.appendChild(el("div", "ss-reel-fade left"));
    reel.appendChild(el("div", "ss-reel-fade right"));
    const marker = el("div", "ss-reel-marker");
    marker.appendChild(el("span", "ss-reel-marker-cap top"));
    marker.appendChild(el("span", "ss-reel-marker-cap bottom"));
    reel.appendChild(marker);
    reel.appendChild(el("div", "ss-reel-skip", "CLICK TO SKIP"));
    card.appendChild(reel);

    card.appendChild(caseResultBody(algorithm));
    card.dataset.winIndex = String(WIN_INDEX);
    return card;
}

function finishReel(card: HTMLElement, track: HTMLElement): void {
    track.style.transform = "translate3d(var(--reel-end), 0, 0)";
    track.classList.remove("spinning");
    card.classList.add("revealed");
}

const SPIN_MS = 4800;
const SPIN_MS_REDUCED = 1100;
const SPIN_EASE = "cubic-bezier(0.12, 0.82, 0.1, 1)";

/** Positions the reel and starts the spin once the card is in the DOM. */
export function startCaseReveal(card: HTMLElement): void {
    const track = card.querySelector<HTMLElement>(".ss-reel-track");
    const reel = card.querySelector<HTMLElement>(".ss-reel");
    const viewport = card.querySelector<HTMLElement>(".ss-reel-viewport");
    if (!track || !viewport) return;

    const winIndex = Number(card.dataset.winIndex ?? "0");
    const winner = track.children[winIndex] as HTMLElement | undefined;
    if (!winner) return;

    // Layout px via offsets (not rects) so ancestor transforms such as the
    // card's pop-in scale can't skew the measurement, and the track's own
    // padding is included automatically.
    track.style.transform = "translate3d(0, 0, 0)";
    void track.offsetWidth;

    let viewportW = viewport.clientWidth;
    let winnerCenter = winner.offsetLeft + winner.offsetWidth / 2;
    // Safety net: if the reel has not been laid out yet, offsets collapse to 0.
    if (!(winnerCenter > 0)) {
        const tile = track.firstElementChild as HTMLElement | null;
        const tileW = tile?.offsetWidth || 104;
        const view = card.ownerDocument.defaultView;
        const gap = view ? parseFloat(view.getComputedStyle(track).columnGap || "0") || 10 : 10;
        winnerCenter = winIndex * (tileW + gap) + tileW / 2;
    }
    if (!(viewportW > 0)) viewportW = card.clientWidth || 600;
    const end = viewportW / 2 - winnerCenter;
    track.style.setProperty("--reel-end", `${end}px`);

    let done = false;
    const finish = (): void => {
        if (done) return;
        done = true;
        finishReel(card, track);
    };

    reel?.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        event.stopPropagation();
        skip();
    });

    // Web Animations API: does not depend on the stylesheet's @keyframes and
    // keeps working if CSS animations are suppressed by the host.
    const view = card.ownerDocument.defaultView;
    const reduced =
        !!view &&
        typeof view.matchMedia === "function" &&
        view.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let animation: Animation | null = null;
    if (typeof track.animate === "function") {
        animation = track.animate(
            [
                { transform: "translate3d(0, 0, 0)" },
                { transform: `translate3d(${end}px, 0, 0)` },
            ],
            {
                duration: reduced ? SPIN_MS_REDUCED : SPIN_MS,
                easing: SPIN_EASE,
                fill: "forwards",
            },
        );
        animation.finished.then(finish, finish);
    } else {
        track.classList.add("spinning");
        track.addEventListener("animationend", finish, { once: true });
    }

    function skip(): void {
        if (done) return;
        if (animation) {
            animation.finish();
            finish();
        } else {
            finish();
        }
    }
}
