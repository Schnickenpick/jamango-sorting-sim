import * as J from "jamango";
import { TIER_INFO } from "../shared/config";
import { formatInt, formatMoney, formatMoneyCompact, formatMoneyShort } from "../shared/format";
import type { Panel } from "../shared/types";
import {
    closePanel,
    closeReveal,
    currentAlgorithm,
    currentSpeed,
    perBarReward,
    setPanel,
    shuffleNow,
    solveBonus,
    state,
} from "./game";
import { buildPanelBody, buildRevealCard } from "./uiPanels";
import { startCaseReveal } from "./caseOpening";
import { el, setTierVars } from "./uiDom";
import { UI_CSS, UI_STYLE_ID } from "./uiStyles";

type OpenPanel = Exclude<Panel, null>;

interface Refs {
    root: HTMLDivElement;
    money: HTMLElement;
    status: HTMLElement;
    algoBadge: HTMLElement;
    algoDot: HTMLElement;
    algoName: HTMLElement;
    algoTier: HTMLElement;
    algoPayout: HTMLElement;
    sorted: HTMLElement;
    bars: HTMLElement;
    speed: HTMLElement;
    scrim: HTMLElement;
    side: HTMLElement;
    tabs: HTMLElement;
    body: HTMLElement;
    shuffle: HTMLElement;
    shuffleSub: HTMLElement;
    toast: HTMLElement;
    reveal: HTMLElement;
    revealCard: HTMLElement;
}

let refs: Refs | null = null;

const last = {
    money: -1,
    sorted: -1,
    bars: -1,
    speed: "",
    algoId: "",
    payout: -1,
    bonus: -1,
    sortedPhase: false,
    panel: undefined as OpenPanel | undefined,
    panelRev: -1,
    sideOpen: undefined as boolean | undefined,
    revealSeq: -1,
    toastSeq: -1,
    shuffleText: "",
};

function injectStyles(): void {
    let style = document.getElementById(UI_STYLE_ID) as HTMLStyleElement | null;
    if (!style) {
        style = document.createElement("style");
        style.id = UI_STYLE_ID;
        document.head.appendChild(style);
    }
    style.textContent = UI_CSS;
}

function makeChip(icon: string): { node: HTMLElement; value: HTMLElement } {
    const node = el("div", "ss-chip");
    node.appendChild(el("span", "ss-chip-ico", icon));
    const value = el("b", undefined, "0");
    node.appendChild(value);
    return { node, value };
}

function makeNavButton(emoji: string, label: string, panel: OpenPanel): HTMLButtonElement {
    const button = el("button", "ss-nav-btn", emoji);
    button.type = "button";
    button.title = label;
    button.setAttribute("aria-label", label);
    button.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        event.stopPropagation();
        setPanel(panel);
    });
    return button;
}

function build(): void {
    const host = J.uiElement;
    if (!host) return;

    const existing = document.getElementById("ss-root");
    if (existing) existing.remove();

    const root = el("div");
    root.id = "ss-root";

    // Top bar: algorithm on the left, money in the middle, stats/nav on the right.
    const head = el("header", "ss-head");

    const headLeft = el("div", "ss-head-left");
    const algoBadge = el("div", "ss-algo-badge");
    const algoDot = el("span", "ss-dot");
    const algoContent = el("div", "ss-algo-content");
    const algoName = el("b", "ss-algo-name", "Bubble Sort");
    const algoLine = el("div", "ss-algo-line");
    const algoTier = el("span", "ss-tier-chip", "Common");
    const algoPayout = el("span", "ss-algo-payout", "+$1 / bar");
    algoLine.append(algoTier, algoPayout);
    algoContent.append(algoName, algoLine);
    algoBadge.append(algoDot, algoContent);
    headLeft.appendChild(algoBadge);

    const moneyWrap = el("div", "ss-money-wrap");
    const money = el("div", "ss-money-value", "$100");
    const status = el("div", "ss-status", "SORTING");
    moneyWrap.append(money, status);

    const headRight = el("div", "ss-head-right");
    const stats = el("div", "ss-head-stats");
    const sorted = makeChip("✅");
    const bars = makeChip("📊");
    const speed = makeChip("⚡");
    stats.append(sorted.node, bars.node, speed.node);

    const nav = el("div", "ss-nav");
    nav.append(
        makeNavButton("⚙️", "Upgrades", "upgrades"),
        makeNavButton("🎁", "Crates", "shop"),
        makeNavButton("🧠", "Algorithms", "algorithms"),
    );
    headRight.append(stats, nav);

    head.append(headLeft, moneyWrap, headRight);

    // Mobile scrim behind the side drawer.
    const scrim = el("div", "ss-scrim");
    scrim.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        event.stopPropagation();
        closePanel();
    });

    // Always-visible side panel on wide screens, slide-in drawer on narrow screens.
    const side = el("aside", "ss-side");
    const sideHead = el("div", "ss-side-head");
    const tabs = el("div", "ss-tabs");
    const sideClose = el("button", "ss-icon-btn ss-side-close", "✕");
    sideClose.type = "button";
    sideClose.title = "Close";
    sideClose.setAttribute("aria-label", "Close");
    sideClose.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        event.stopPropagation();
        closePanel();
    });
    sideHead.append(tabs, sideClose);

    const body = el("div", "ss-side-body");
    side.append(sideHead, body);

    // Center shuffle action, shown while the sorted celebration plays.
    const shuffle = el("div", "ss-shuffle");
    const shuffleButton = el("button", "ss-shuffle-btn", "SHUFFLE");
    shuffleButton.type = "button";
    shuffleButton.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        event.stopPropagation();
        shuffleNow();
    });
    const shuffleSub = el("div", "ss-shuffle-sub", "auto shuffle in 0.0s");
    shuffle.append(shuffleButton, shuffleSub);

    const toast = el("div", "ss-toast");

    const reveal = el("div", "ss-reveal");
    const revealCard = el("div", "ss-reveal-wrap");
    reveal.appendChild(revealCard);
    reveal.addEventListener("pointerdown", (event) => {
        if (event.target === reveal) closeReveal();
    });

    root.append(head, scrim, side, shuffle, toast, reveal);
    host.appendChild(root);

    refs = {
        root,
        money,
        status,
        algoBadge,
        algoDot,
        algoName,
        algoTier,
        algoPayout,
        sorted: sorted.value,
        bars: bars.value,
        speed: speed.value,
        scrim,
        side,
        tabs,
        body,
        shuffle,
        shuffleSub,
        toast,
        reveal,
        revealCard,
    };

    last.money = -1;
    last.sorted = -1;
    last.bars = -1;
    last.speed = "";
    last.algoId = "";
    last.payout = -1;
    last.bonus = -1;
    last.sortedPhase = false;
    last.panel = undefined;
    last.panelRev = -1;
    last.sideOpen = undefined;
    last.revealSeq = -1;
    last.toastSeq = -1;
    last.shuffleText = "";
}

const PANEL_TABS: Array<[OpenPanel, string]> = [
    ["upgrades", "⚙️ Upgrades"],
    ["shop", "🎁 Crates"],
    ["algorithms", "🧠 Algos"],
];

function renderTabs(active: OpenPanel): void {
    if (!refs) return;
    refs.tabs.replaceChildren();
    for (const [panel, label] of PANEL_TABS) {
        const button = el("button", panel === active ? "ss-tab active" : "ss-tab", label);
        button.type = "button";
        button.addEventListener("pointerdown", (event) => {
            event.preventDefault();
            event.stopPropagation();
            if (state.ui.panel !== panel || !state.ui.sideOpen) setPanel(panel);
        });
        refs.tabs.appendChild(button);
    }
}

function activePanel(): OpenPanel {
    return state.ui.panel ?? "upgrades";
}

function syncPanel(resetScroll: boolean): void {
    if (!refs) return;
    const panel = activePanel();
    renderTabs(panel);
    refs.body.replaceChildren(buildPanelBody(panel));
    if (resetScroll) refs.body.scrollTop = 0;
}

function syncReveal(): void {
    if (!refs) return;
    const reveal = state.ui.reveal;
    if (reveal) {
        refs.reveal.classList.add("open");
        const card = buildRevealCard(reveal);
        refs.revealCard.replaceChildren(card);
        startCaseReveal(card);
    } else {
        refs.reveal.classList.remove("open");
        refs.revealCard.replaceChildren();
    }
}

function syncShuffle(): void {
    if (!refs) return;
    const celebrating = state.phase === "celebrate";
    refs.shuffle.classList.toggle("show", celebrating);
    if (!celebrating) return;

    const celebration = state.celebrate;
    const lastStart = (state.n - 1) * celebration.stagger;
    const remaining = Math.max(0, lastStart + celebration.hold - celebration.t);
    const text = `auto shuffle in ${remaining.toFixed(1)}s`;
    if (text !== last.shuffleText) {
        refs.shuffleSub.textContent = text;
        last.shuffleText = text;
    }
}

export function initUI(): boolean {
    if (!J.uiElement) return false;
    injectStyles();
    build();
    if (!refs) return false;
    syncUI(true);
    return true;
}

export function isUIReady(): boolean {
    return refs !== null;
}

export function syncUI(force = false): void {
    if (!refs) return;

    const money = Math.floor(state.money);
    if (force || money !== last.money) {
        refs.money.textContent = formatMoneyCompact(money);
        last.money = money;
    }

    const totalSorted = Math.floor(state.totalSorted);
    if (force || totalSorted !== last.sorted) {
        refs.sorted.textContent = formatInt(totalSorted);
        last.sorted = totalSorted;
    }

    if (force || state.n !== last.bars) {
        refs.bars.textContent = formatInt(state.n);
        last.bars = state.n;
    }

    const speed = `${(currentSpeed() * currentAlgorithm().speed).toFixed(2)}x`;
    if (force || speed !== last.speed) {
        refs.speed.textContent = speed;
        last.speed = speed;
    }

    const algorithm = currentAlgorithm();
    if (force || algorithm.id !== last.algoId) {
        const info = TIER_INFO[algorithm.tier];
        refs.algoName.textContent = algorithm.name;
        refs.algoTier.textContent = info.label;
        setTierVars(refs.algoTier, algorithm.tier);
        setTierVars(refs.algoBadge, algorithm.tier);
        refs.algoDot.style.background = info.color;
        refs.algoDot.style.color = info.color;
        last.algoId = algorithm.id;
    }

    const payout = perBarReward();
    const bonus = solveBonus();
    if (force || payout !== last.payout || bonus !== last.bonus) {
        refs.algoPayout.textContent = `+${formatMoneyShort(payout)} / bar`;
        refs.algoBadge.title = `Each bar pays ${formatMoney(payout)} when it locks into place. Full solve bonus: ${formatMoney(bonus)}.`;
        last.payout = payout;
        last.bonus = bonus;
    }

    const sortedPhase = state.phase === "celebrate";
    if (force || sortedPhase !== last.sortedPhase) {
        refs.status.textContent = sortedPhase ? "SORTED!" : "SORTING";
        refs.status.classList.toggle("sorted", sortedPhase);
        last.sortedPhase = sortedPhase;
    }

    const panel = activePanel();
    const panelChanged = panel !== last.panel;
    if (force || panelChanged || state.rev !== last.panelRev) {
        syncPanel(force || panelChanged);
        last.panel = panel;
        last.panelRev = state.rev;
    }

    if (force || state.ui.sideOpen !== last.sideOpen) {
        refs.side.classList.toggle("open", state.ui.sideOpen);
        refs.scrim.classList.toggle("open", state.ui.sideOpen);
        last.sideOpen = state.ui.sideOpen;
    }

    if (force || state.ui.revealSeq !== last.revealSeq) {
        last.revealSeq = state.ui.revealSeq;
        syncReveal();
    }

    if (force || state.ui.toastSeq !== last.toastSeq) {
        last.toastSeq = state.ui.toastSeq;
        const toast = state.ui.toast;
        if (toast) {
            refs.toast.textContent = toast.text;
            refs.toast.style.color = toast.color;
            refs.toast.classList.add("show");
        } else {
            refs.toast.classList.remove("show");
        }
    }

    syncShuffle();
}
