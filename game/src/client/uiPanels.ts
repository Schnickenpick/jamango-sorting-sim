import { ALGORITHMS } from "../shared/algorithms";
import { LOOT_BOXES, TIER_INFO, TIER_ORDER, UPGRADES, upgradeCost } from "../shared/config";
import { formatMoney, formatMoneyCompact } from "../shared/format";
import type { AlgorithmMeta, AlgorithmTier, Panel, Reveal } from "../shared/types";
import { buyUpgrade, boxHasNewDrops, closeReveal, openBox, selectAlgorithm, state } from "./game";
import { buildCaseReveal } from "./caseOpening";
import { actionButton, el, rowAction, setTierVars, tierChip } from "./uiDom";

const BOX_ICONS: Record<string, string> = {
    common: "📦",
    rare: "🎁",
    epic: "🏆",
    legendary: "💎",
    mythic: "🌌",
};

const UPGRADE_ACCENTS: Record<string, [string, string]> = {
    bars: ["#38bdf8", "rgba(56, 189, 248, 0.16)"],
    payout: ["#fbbf24", "rgba(251, 191, 36, 0.16)"],
    speed: ["#a855f7", "rgba(168, 85, 247, 0.16)"],
};

function setAccent(node: HTMLElement, color: string, soft: string): void {
    node.style.setProperty("--tier", color);
    node.style.setProperty("--tier-soft", soft);
}

function priceText(value: number): string {
    return value >= 1_000_000 ? formatMoneyCompact(value) : formatMoney(value);
}

interface RowParts {
    row: HTMLDivElement;
    main: HTMLDivElement;
}

function sideRow(icon: string, tier: AlgorithmTier, title: string, meta: string): RowParts {
    const row = el("div", "ss-row");
    setTierVars(row, tier);
    row.appendChild(el("div", "ss-row-icon", icon));

    const main = el("div", "ss-row-main");
    const titleRow = el("div", "ss-row-title");
    titleRow.appendChild(el("b", undefined, title));
    if (meta) titleRow.appendChild(el("span", undefined, meta));
    main.appendChild(titleRow);
    row.appendChild(main);

    return { row, main };
}

function rowSub(text: string): HTMLDivElement {
    return el("div", "ss-row-sub", text);
}

function rowTrack(fraction: number): HTMLDivElement {
    const track = el("div", "ss-row-track");
    const fill = el("div", "ss-row-fill");
    fill.style.width = `${Math.max(0, Math.min(1, fraction)) * 100}%`;
    track.appendChild(fill);
    return track;
}

function buildUpgrades(): HTMLElement {
    const list = el("div", "ss-list");

    for (const def of UPGRADES) {
        const level = state.upgrades[def.id];
        const maxed = level >= def.maxLevel;
        const cost = upgradeCost(def, level);
        const [color, soft] = UPGRADE_ACCENTS[def.id] ?? ["#38bdf8", "rgba(56, 189, 248, 0.16)"];

        const { row, main } = sideRow(def.icon, "common", def.name, `LV ${level}/${def.maxLevel}`);
        setAccent(row, color, soft);
        main.appendChild(rowSub(maxed ? "Fully upgraded" : `${def.currentText(level)} → ${def.nextText(level)}`));
        main.appendChild(rowTrack(level / def.maxLevel));

        const button = rowAction(maxed ? "MAX" : priceText(cost), maxed, () => buyUpgrade(def.id));
        if (maxed) button.classList.add("owned");
        row.appendChild(button);
        list.appendChild(row);
    }

    return list;
}

function oddsText(box: (typeof LOOT_BOXES)[number]): string {
    return TIER_ORDER.filter((tier) => (box.odds[tier] ?? 0) > 0)
        .map((tier) => `${TIER_INFO[tier].label} ${box.odds[tier]}%`)
        .join(" · ");
}

function oddsBar(box: (typeof LOOT_BOXES)[number]): HTMLElement {
    const bar = el("div", "ss-odds");
    for (const tier of TIER_ORDER) {
        const weight = box.odds[tier] ?? 0;
        if (weight <= 0) continue;
        const segment = el("span");
        segment.style.width = `${weight}%`;
        segment.style.background = TIER_INFO[tier].color;
        bar.appendChild(segment);
    }
    return bar;
}

function collectionBar(): HTMLElement {
    const owned = state.owned.length;
    const total = ALGORITHMS.length;
    const wrap = el("div", "ss-collection");

    const row = el("div", "ss-collection-row");
    row.appendChild(el("b", undefined, `Algorithms ${owned} / ${total}`));
    row.appendChild(el("span", undefined, `${Math.round((owned / total) * 100)}%`));
    wrap.appendChild(row);

    const track = el("div", "ss-collection-track");
    const fill = el("div", "ss-collection-fill");
    fill.style.width = `${Math.round((owned / total) * 100)}%`;
    track.appendChild(fill);
    wrap.appendChild(track);

    return wrap;
}

function buildShop(): HTMLElement {
    const list = el("div", "ss-list");
    list.appendChild(collectionBar());

    for (const box of LOOT_BOXES) {
        const info = TIER_INFO[box.tier];
        const hasNew = boxHasNewDrops(box);
        const { row, main } = sideRow(BOX_ICONS[box.tier] ?? "📦", box.tier, box.name, info.label);
        main.appendChild(rowSub(hasNew ? oddsText(box) : "All drops collected"));
        main.appendChild(oddsBar(box));
        const button = hasNew
            ? rowAction(priceText(box.price), false, () => openBox(box.id))
            : rowAction("COMPLETE", true, () => undefined);
        if (!hasNew) button.classList.add("owned");
        row.appendChild(button);
        list.appendChild(row);
    }

    return list;
}

function algorithmRow(algorithm: AlgorithmMeta): HTMLElement {
    const owned = state.owned.includes(algorithm.id);
    const active = state.active === algorithm.id;
    const meta = active ? "Equipped" : owned ? "Owned" : TIER_INFO[algorithm.tier].label;
    const { row, main } = sideRow(owned ? "🧠" : "🔒", algorithm.tier, algorithm.name, meta);
    main.appendChild(rowSub(`Payout ×${algorithm.bonus.toFixed(2)} · Step ×${algorithm.speed.toFixed(2)}`));

    if (active) {
        const button = rowAction("ACTIVE", true, () => undefined);
        button.classList.add("owned");
        row.appendChild(button);
    } else if (owned) {
        row.appendChild(rowAction("EQUIP", false, () => selectAlgorithm(algorithm.id)));
    } else {
        const button = rowAction("LOCKED", true, () => undefined);
        button.classList.add("locked");
        row.appendChild(button);
    }

    return row;
}

function buildAlgorithms(): HTMLElement {
    const wrap = el("div");

    for (const tier of TIER_ORDER) {
        const algorithms = ALGORITHMS.filter((algorithm) => algorithm.tier === tier);
        if (algorithms.length === 0) continue;
        const owned = algorithms.filter((algorithm) => state.owned.includes(algorithm.id)).length;

        const group = el("div", "ss-group");
        setTierVars(group, tier);

        const head = el("div", "ss-group-head");
        head.appendChild(el("h3", undefined, TIER_INFO[tier].label));
        head.appendChild(el("span", "ss-group-count", `${owned} / ${algorithms.length}`));
        head.appendChild(el("div", "ss-group-line"));
        group.appendChild(head);

        const list = el("div", "ss-list");
        for (const algorithm of algorithms) list.appendChild(algorithmRow(algorithm));
        group.appendChild(list);
        wrap.appendChild(group);
    }

    return wrap;
}

export function buildPanelBody(panel: Exclude<Panel, null>): HTMLElement {
    if (panel === "upgrades") return buildUpgrades();
    if (panel === "shop") return buildShop();
    return buildAlgorithms();
}

export function buildRevealCard(reveal: Reveal): HTMLElement {
    const card = el("div", "ss-reveal-card");

    if (reveal.kind === "refund") {
        const complete = reveal.reason !== "no-drop";
        setTierVars(card, complete ? "mythic" : "legendary");
        card.appendChild(el("div", "ss-reveal-kicker", `Crate opened · ${reveal.boxName}`));
        const badge = tierChip(complete ? "mythic" : "legendary");
        badge.className = "ss-reveal-tier";
        card.appendChild(badge);
        card.appendChild(el("h2", "ss-reveal-title", complete ? "Collection Complete" : "Nothing New"));
        card.appendChild(el("div", "ss-reveal-refund", `+${formatMoney(reveal.refund ?? 0)}`));
        card.appendChild(
            el(
                "p",
                "ss-reveal-desc",
                complete
                    ? `You already own every sorting algorithm. The ${reveal.boxName} refunded ${formatMoney(reveal.refund ?? 0)}.`
                    : `That roll had no unowned algorithm at or below its tier. The ${reveal.boxName} refunded ${formatMoney(reveal.refund ?? 0)} (25%). Better luck on the next crate.`,
            ),
        );
        const actions = el("div", "ss-reveal-actions");
        actions.appendChild(actionButton("CONTINUE", false, () => closeReveal()));
        card.appendChild(actions);
        return card;
    }

    return buildCaseReveal(reveal);
}
