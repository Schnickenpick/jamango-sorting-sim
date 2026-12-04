import { ALGORITHMS } from "../shared/algorithms";
import {
    LOOT_BOXES,
    TIER_ORDER,
    UPGRADES,
    getUpgrade,
    isUpgradeUnlocked,
    upgradeCost,
    upgradeLevel,
} from "../shared/config";
import type { LootBoxDef, UpgradeDef } from "../shared/config";
import { formatMoney, formatMoneyCompact } from "../shared/format";
import type { ActionKind, AlgorithmMeta, Panel } from "../shared/types";
import { boxHasNewDrops, buyUpgrade, isActionPending, openBox, selectAlgorithm, state } from "./game";
import { isCaseBusy, startCasePending } from "./caseOpening";
import { chunkyButton, el, iconEl, priceButton, replayClass, setTierVars, setTint, tierChip } from "./uiDom";
import { isPending, markPending } from "./uiPending";
import { crateIcon, tierGlyph, tierView } from "./uiTier";

// ---------- affordability (updated per money change without rebuilding) ----------

type Afford = "can" | "soon" | "cant";

interface PriceRef {
    button: HTMLButtonElement;
    cost: number;
    afford: Afford | null;
}

const priceRefs: PriceRef[] = [];

const SOON_TITLE = "Affordable after this round's earnings are confirmed";

function trackPrice(button: HTMLButtonElement, cost: number): void {
    priceRefs.push({ button, cost, afford: null });
}

/**
 * `spendable` is server-confirmed money (what a purchase can actually use); `shown` is the HUD
 * balance including unconfirmed round earnings. Prices only `shown` covers get the "soon" hint.
 */
export function syncAffordability(spendable: number, shown: number): void {
    for (const ref of priceRefs) {
        const afford: Afford = spendable >= ref.cost ? "can" : shown >= ref.cost ? "soon" : "cant";
        if (afford === ref.afford) continue;
        ref.button.classList.toggle("cant", afford === "cant");
        ref.button.classList.toggle("soon", afford === "soon");
        if (afford === "soon") ref.button.title = SOON_TITLE;
        else ref.button.removeAttribute("title");
        ref.afford = afford;
    }
}

function priceText(value: number): string {
    return value >= 1_000_000 ? formatMoneyCompact(value) : formatMoney(value);
}

/**
 * Shared press handler. Actions are server requests: they pre-check (and explain any refusal
 * with a toast) and return false when nothing was sent. Only a sent request goes pending; the
 * panel then rebuilds (rev bump) with the pending spinner derived from `state.pending`.
 */
function pressAction(button: HTMLButtonElement, action: () => boolean): void {
    if (isPending(button)) return;
    if (isActionPending() || !action()) {
        replayClass(button, "nope");
        return;
    }
    markPending(button);
}

/** True when this button's request is the one in flight. */
function isRequestInFlight(kind: ActionKind, key: string): boolean {
    return state.pending !== null && state.pending.kind === kind && state.pending.key === key;
}

/** Built-in pending look for a rebuilt button whose request is still in flight. */
function showInFlight(button: HTMLButtonElement, kind: ActionKind, key: string): void {
    if (isRequestInFlight(kind, key)) button.classList.add("pending");
}

function progressCard(icon: string, label: string, have: number, total: number): HTMLElement {
    const card = el("div", "ss-progress-card");
    const row = el("div", "ss-progress-row");
    row.appendChild(el("b", undefined, `${icon} ${label}`));
    row.appendChild(el("span", undefined, `${have} / ${total}`));
    card.appendChild(row);
    const track = el("div", "ss-track");
    const fill = el("div", "ss-track-fill rainbow");
    fill.style.width = `${total > 0 ? Math.round((have / total) * 100) : 0}%`;
    track.appendChild(fill);
    card.appendChild(track);
    return card;
}

function groupHead(icon: string, label: string, count: string): HTMLElement {
    const head = el("div", "ss-group-head");
    head.appendChild(iconEl("ss-group-ico", icon));
    head.appendChild(el("h3", undefined, label));
    if (count) head.appendChild(el("span", "ss-group-count", count));
    head.appendChild(el("div", "ss-group-line"));
    return head;
}

// ---------- upgrades ----------

const STAT_META: Record<string, { label: string; icon: string; color: string }> = {
    bars: { label: "Bars", icon: "📊", color: "#4cc9ff" },
    payout: { label: "Money", icon: "💰", color: "#ffd23f" },
    speed: { label: "Speed", icon: "⚡", color: "#c38bff" },
};

function statOf(def: UpgradeDef): string {
    return def.stat;
}

function statMeta(stat: string): { label: string; icon: string; color: string } {
    return STAT_META[stat] ?? { label: stat.charAt(0).toUpperCase() + stat.slice(1), icon: "✨", color: "#7ef0c1" };
}

/** "Unlocks at Money Per Bar Lv 8 (now Lv 3)", from the upgrade's `unlockAt`. */
function unlockText(def: UpgradeDef): string {
    const req = def.unlockAt;
    if (!req) return "Locked: keep upgrading to unlock";
    const name = getUpgrade(req.upgrade)?.name ?? req.upgrade;
    return `Unlocks at ${name} Lv ${req.level} (now Lv ${upgradeLevel(state.upgrades, req.upgrade)})`;
}

function upgradeCard(def: UpgradeDef, color: string): HTMLElement {
    const level = upgradeLevel(state.upgrades, def.id);
    const maxed = level >= def.maxLevel;
    const unlocked = isUpgradeUnlocked(state.upgrades, def);
    const card = el("div", unlocked ? "ss-card" : "ss-card locked");
    setTint(card, color);
    card.title = def.description;

    card.appendChild(el("div", "ss-card-icon", unlocked ? def.icon : "🔒"));
    const main = el("div", "ss-card-main");
    const title = el("div", "ss-card-title");
    title.appendChild(el("b", undefined, def.name));
    title.appendChild(el("span", "ss-lv", `LV ${level}/${def.maxLevel}`));
    main.appendChild(title);

    let sub: string;
    if (!unlocked) sub = unlockText(def);
    else if (maxed) sub = `${def.currentText(level)} · maxed out!`;
    else sub = `${def.currentText(level)} → ${def.nextText(level)}`;
    main.appendChild(el("div", "ss-card-sub", sub));
    main.appendChild(el("div", "ss-card-desc", def.description));

    const track = el("div", "ss-track small");
    const fill = el("div", "ss-track-fill");
    fill.style.width = `${Math.round((Math.min(level, def.maxLevel) / Math.max(1, def.maxLevel)) * 100)}%`;
    track.appendChild(fill);
    main.appendChild(track);
    card.appendChild(main);

    if (!unlocked) card.appendChild(chunkyButton("LOCKED", "gray", null));
    else if (maxed) card.appendChild(chunkyButton("MAX ✓", "owned", null));
    else {
        const cost = upgradeCost(def, level);
        const button = priceButton("UPGRADE", priceText(cost), (btn) => pressAction(btn, () => buyUpgrade(def.id)));
        showInFlight(button, "upgrade", def.id);
        trackPrice(button, cost);
        card.appendChild(button);
    }
    return card;
}

function buildUpgrades(): HTMLElement {
    const stack = el("div", "ss-stack");
    const groups = new Map<string, UpgradeDef[]>();
    for (const def of UPGRADES) {
        const stat = statOf(def);
        const list = groups.get(stat);
        if (list) list.push(def);
        else groups.set(stat, [def]);
    }

    for (const [stat, defs] of groups) {
        const meta = statMeta(stat);
        const section = el("section", "ss-group");
        setTint(section, meta.color);
        section.appendChild(groupHead(meta.icon, meta.label, defs.length > 1 ? `${defs.length}` : ""));
        const list = el("div", "ss-list");
        for (const def of defs) list.appendChild(upgradeCard(def, meta.color));
        section.appendChild(list);
        stack.appendChild(section);
    }
    return stack;
}

// ---------- crates ----------

function oddsBar(box: LootBoxDef): HTMLElement {
    const wrap = el("div", "ss-odds-wrap");
    const bar = el("div", "ss-odds");
    const legend = el("div", "ss-odds-legend");
    let total = 0;
    for (const tier of TIER_ORDER) total += Math.max(0, box.odds[tier] ?? 0);
    for (const tier of TIER_ORDER) {
        const weight = Math.max(0, box.odds[tier] ?? 0);
        if (weight <= 0 || total <= 0) continue;
        const pct = (weight / total) * 100;
        const color = tierView(tier).color;
        const segment = el("span");
        segment.style.width = `${pct}%`;
        segment.style.background = color;
        bar.appendChild(segment);
        const item = el("span", "ss-odds-item");
        item.title = tierView(tier).label;
        const dot = el("i");
        dot.style.background = color;
        item.appendChild(dot);
        item.appendChild(document.createTextNode(`${pct >= 1 ? Math.round(pct) : pct.toFixed(1)}%`));
        legend.appendChild(item);
    }
    wrap.append(bar, legend);
    return wrap;
}

function crateCard(box: LootBoxDef): HTMLElement {
    const hasNew = boxHasNewDrops(box);
    const card = el("div", hasNew ? "ss-crate" : "ss-crate done");
    setTierVars(card, box.tier);
    card.title = box.description;

    const art = el("div", "ss-crate-art");
    art.appendChild(el("span", "ss-crate-emoji", crateIcon(box as LootBoxDef & { icon?: unknown })));
    const chip = tierChip(box.tier);
    chip.classList.add("ss-crate-chip");
    art.appendChild(chip);
    card.appendChild(art);
    card.appendChild(el("b", "ss-crate-name", box.name));
    card.appendChild(oddsBar(box));

    if (!hasNew) {
        card.appendChild(chunkyButton("COMPLETE ✓", "owned", null));
        return card;
    }
    const button = priceButton("OPEN", priceText(box.price), (btn) => {
        if (isCaseBusy()) return;
        pressAction(btn, () => {
            // The crate rattles in its charge phase until the server's reveal arrives
            // (revealSeq bump) or the request fails / times out (toast).
            if (!openBox(box.id)) return false;
            startCasePending(box.id);
            return true;
        });
    });
    showInFlight(button, "crate", box.id);
    trackPrice(button, box.price);
    card.appendChild(button);
    return card;
}

function buildShop(): HTMLElement {
    const stack = el("div", "ss-stack");
    stack.appendChild(progressCard("🧠", "Algorithms found", state.owned.length, ALGORITHMS.length));
    const grid = el("div", "ss-crate-grid");
    for (const box of LOOT_BOXES) grid.appendChild(crateCard(box));
    stack.appendChild(grid);
    return stack;
}

// ---------- algorithms ----------

function algorithmCard(algorithm: AlgorithmMeta): HTMLElement {
    const owned = state.owned.includes(algorithm.id);
    const active = state.active === algorithm.id;
    const card = el("div", `ss-algo${active ? " active" : owned ? " owned" : " locked"}`);
    setTierVars(card, algorithm.tier);
    card.title = algorithm.description;

    card.appendChild(iconEl("ss-algo-ico", active ? "⭐" : owned ? tierGlyph(algorithm.tier) : "🔒"));
    card.appendChild(el("b", "ss-algo-name", algorithm.name));
    const stats = el("div", "ss-algo-stats");
    stats.appendChild(el("span", undefined, `💰×${algorithm.bonus.toFixed(2)}`));
    stats.appendChild(el("span", undefined, `⚡×${algorithm.speed.toFixed(2)}`));
    card.appendChild(stats);

    if (active) card.appendChild(chunkyButton("ACTIVE", "owned", null));
    else if (owned) {
        const equip = chunkyButton("EQUIP", "blue", (btn) => pressAction(btn, () => selectAlgorithm(algorithm.id)));
        showInFlight(equip, "select", algorithm.id);
        card.appendChild(equip);
    } else card.appendChild(chunkyButton("LOCKED", "gray", null));
    return card;
}

function buildAlgorithms(): HTMLElement {
    const stack = el("div", "ss-stack");
    stack.appendChild(progressCard("📚", "Collection", state.owned.length, ALGORITHMS.length));

    for (const tier of TIER_ORDER) {
        const algorithms = ALGORITHMS.filter((algorithm) => algorithm.tier === tier);
        if (algorithms.length === 0) continue;
        const owned = algorithms.filter((algorithm) => state.owned.includes(algorithm.id)).length;
        const section = el("section", "ss-group");
        setTierVars(section, tier);
        section.appendChild(groupHead(tierGlyph(tier), tierView(tier).label, `${owned}/${algorithms.length}`));
        const grid = el("div", "ss-algo-grid");
        for (const algorithm of algorithms) grid.appendChild(algorithmCard(algorithm));
        section.appendChild(grid);
        stack.appendChild(section);
    }
    return stack;
}

export function buildPanelBody(panel: Exclude<Panel, null>): HTMLElement {
    priceRefs.length = 0;
    const body = panel === "upgrades" ? buildUpgrades() : panel === "shop" ? buildShop() : buildAlgorithms();
    // One request at a time: dim the other buttons while the server answers.
    body.classList.toggle("busy", isActionPending());
    return body;
}
