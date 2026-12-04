import { formatInt, formatMoney, formatMoneyCompact, formatMoneyShort } from "../shared/format";
import type { Panel } from "../shared/types";
import {
    currentAlgorithm,
    currentSpeed,
    isWaitingForRound,
    perBarReward,
    setPanel,
    shuffleNow,
    solveBonus,
    state,
} from "./game";
import { el, replayClass, setTierVars, setTint } from "./uiDom";
import { INK_ACCENT, isInkColor, tierGlyph, tierView } from "./uiTier";

/** Always-visible HUD: money pill with "+$" popups, algorithm badge, stats, toast, shuffle. */
type OpenPanel = Exclude<Panel, null>;

export interface PanelTab {
    panel: OpenPanel;
    icon: string;
    label: string;
    key: string;
    color: string;
}

export const PANEL_TABS: PanelTab[] = [
    { panel: "upgrades", icon: "⚙️", label: "Upgrades", key: "U", color: "#ff9f1c" },
    { panel: "shop", icon: "🎁", label: "Crates", key: "B", color: "#ff5fa2" },
    { panel: "algorithms", icon: "🧠", label: "Algos", key: "A", color: "#4cc9ff" },
];

const POP_COUNT = 6;
const POP_INTERVAL = 0.35;

interface HudRefs {
    moneyPill: HTMLElement;
    money: HTMLElement;
    pops: HTMLElement[];
    status: HTMLElement;
    algo: HTMLElement;
    algoIcon: HTMLElement;
    algoName: HTMLElement;
    algoTier: HTMLElement;
    algoPayout: HTMLElement;
    sorted: HTMLElement;
    bars: HTMLElement;
    speed: HTMLElement;
    shuffle: HTMLElement;
    shuffleSub: HTMLElement;
    toast: HTMLElement;
}

let refs: HudRefs | null = null;

const last = {
    money: -1,
    sorted: -1,
    bars: -1,
    speed: "",
    algoId: "",
    payout: -1,
    status: "",
    toastSeq: -1,
    shuffleText: "",
    waiting: null as boolean | null,
};

/** Money popups follow the DISPLAYED balance (server money + optimistic round earnings). */
const pop = { idx: 0, timer: 0, gain: 0, seenMoney: -1, synced: false, celebrating: false, roundId: -1 };

/** Money value meaning "not synced yet" (shown as "$…"). */
const MONEY_UNSYNCED = -2;

function makeChip(icon: string, title: string): { node: HTMLElement; value: HTMLElement } {
    const node = el("div", "ss-chip");
    node.title = title;
    node.appendChild(el("span", "ss-chip-ico", icon));
    const value = el("b", undefined, "0");
    node.appendChild(value);
    return { node, value };
}

function navButton(tab: PanelTab): HTMLButtonElement {
    const button = el("button", "ss-nav-btn", tab.icon);
    button.type = "button";
    button.title = `${tab.label} (${tab.key})`;
    button.setAttribute("aria-label", tab.label);
    setTint(button, tab.color);
    button.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        event.stopPropagation();
        setPanel(tab.panel);
    });
    return button;
}

export function buildHud(root: HTMLElement): void {
    const head = el("header", "ss-head");

    const headLeft = el("div", "ss-head-left");
    const algo = el("div", "ss-algo-badge");
    const algoIcon = el("div", "ss-algo-icon", "●");
    const algoText = el("div", "ss-algo-text");
    const algoName = el("b", "ss-algo-name", "Bubble Sort");
    const algoLine = el("div", "ss-algo-line");
    const algoTier = el("span", "ss-tier-chip", "Common");
    const algoPayout = el("span", "ss-algo-payout", "+$1 / bar");
    algoLine.append(algoTier, algoPayout);
    algoText.append(algoName, algoLine);
    algo.append(algoIcon, algoText);
    headLeft.appendChild(algo);

    const moneyWrap = el("div", "ss-money-wrap");
    const moneyPill = el("div", "ss-money");
    moneyPill.appendChild(el("span", "ss-coin", "$"));
    const money = el("b", "ss-money-value", "$0");
    moneyPill.appendChild(money);
    const popLayer = el("div", "ss-pops");
    const pops: HTMLElement[] = [];
    for (let i = 0; i < POP_COUNT; i++) {
        const node = el("span", "ss-pop");
        popLayer.appendChild(node);
        pops.push(node);
    }
    const status = el("div", "ss-status", "SORTING…");
    moneyWrap.append(moneyPill, popLayer, status);

    const headRight = el("div", "ss-head-right");
    const stats = el("div", "ss-head-stats");
    const sorted = makeChip("✅", "Bars sorted (all time)");
    const bars = makeChip("📊", "Bars this round");
    const speed = makeChip("⚡", "Sort speed");
    stats.append(sorted.node, bars.node, speed.node);
    const nav = el("div", "ss-nav");
    for (const tab of PANEL_TABS) nav.appendChild(navButton(tab));
    headRight.append(stats, nav);
    head.append(headLeft, moneyWrap, headRight);

    const shuffle = el("div", "ss-shuffle");
    const shuffleButton = el("button", "ss-btn ss-btn-green ss-shuffle-btn");
    shuffleButton.type = "button";
    shuffleButton.appendChild(el("span", "ss-btn-label", "🔀 SHUFFLE!"));
    shuffleButton.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        event.stopPropagation();
        shuffleNow();
    });
    const shuffleSub = el("div", "ss-shuffle-sub", "");
    shuffle.append(shuffleButton, shuffleSub);

    const toast = el("div", "ss-toast");
    root.append(head, shuffle, toast);

    refs = {
        moneyPill,
        money,
        pops,
        status,
        algo,
        algoIcon,
        algoName,
        algoTier,
        algoPayout,
        sorted: sorted.value,
        bars: bars.value,
        speed: speed.value,
        shuffle,
        shuffleSub,
        toast,
    };
    last.money = -1;
    last.sorted = -1;
    last.bars = -1;
    last.speed = "";
    last.algoId = "";
    last.payout = -1;
    last.status = "";
    last.toastSeq = -1;
    last.shuffleText = "";
    last.waiting = null;
    pop.seenMoney = -1;
}

function emitPop(text: string, kind: string): void {
    if (!refs) return;
    const node = refs.pops[pop.idx % POP_COUNT];
    pop.idx++;
    node.textContent = text;
    node.className = kind ? `ss-pop ${kind}` : "ss-pop";
    node.style.setProperty("--dx", `${Math.round(Math.random() * 70 - 35)}px`);
    void node.offsetWidth;
    node.classList.add("go");
    replayClass(refs.moneyPill, kind === "big" ? "jackpot" : "bump");
}

/**
 * Batches displayed-money changes into juicy popups: small "+$" every ~0.35s, a big one when
 * a round finishes. Because this tracks `displayMoney`, a server confirmation of earnings that
 * were already shown optimistically changes nothing and pops nothing.
 */
function syncPops(money: number, dt: number): void {
    const celebrating = state.phase === "celebrate";
    const wasCelebrating = pop.celebrating;
    pop.celebrating = celebrating;
    const roundId = state.round ? state.round.id : -1;
    // The server restarted an unfinished round (algorithm switch): its unconfirmed earnings
    // vanish from the display. That is not spending, so re-baseline instead of a "-$" popup.
    const replaced = roundId !== pop.roundId && pop.roundId >= 0 && !wasCelebrating;
    pop.roundId = roundId;

    const baseline = !state.synced || !pop.synced || pop.seenMoney < 0 || replaced;
    pop.synced = state.synced;
    if (baseline) {
        pop.seenMoney = money;
        pop.gain = 0;
        return;
    }
    const delta = money - pop.seenMoney;
    pop.seenMoney = money;
    if (delta < 0) emitPop(`-${formatMoneyShort(-delta)}`, "neg");
    else pop.gain += delta;

    pop.timer += dt;
    const roundDone = celebrating && !wasCelebrating;
    if (roundDone && pop.gain > 0) {
        emitPop(`+${formatMoneyShort(pop.gain)}`, "big");
        pop.gain = 0;
        pop.timer = 0;
    } else if (pop.gain > 0 && pop.timer >= POP_INTERVAL) {
        emitPop(`+${formatMoneyShort(pop.gain)}`, "");
        pop.gain = 0;
        pop.timer = 0;
    }
}

function syncAlgorithm(force: boolean): void {
    if (!refs) return;
    const algorithm = currentAlgorithm();
    if (force || algorithm.id !== last.algoId) {
        refs.algoName.textContent = algorithm.name;
        refs.algoTier.textContent = tierView(algorithm.tier).label;
        refs.algoIcon.textContent = tierGlyph(algorithm.tier);
        setTierVars(refs.algoTier, algorithm.tier);
        setTierVars(refs.algo, algorithm.tier);
        if (last.algoId) replayClass(refs.algo, "bump");
        last.algoId = algorithm.id;
    }
    const payout = perBarReward();
    if (force || payout !== last.payout) {
        refs.algoPayout.textContent = `+${formatMoneyShort(payout)} / bar`;
        refs.algo.title = `Each bar pays ${formatMoney(payout)} when it locks into place. Solve bonus: ${formatMoney(solveBonus())}.`;
        last.payout = payout;
    }
}

function syncToast(force: boolean): void {
    if (!refs || (!force && state.ui.toastSeq === last.toastSeq)) return;
    last.toastSeq = state.ui.toastSeq;
    const toast = state.ui.toast;
    if (toast) {
        // Dark tier colours (secret ink) would vanish on the dark toast: use a glowing accent.
        const ink = isInkColor(toast.color);
        refs.toast.textContent = toast.text;
        refs.toast.style.setProperty("--tc", ink ? INK_ACCENT : toast.color);
        refs.toast.classList.toggle("ss-ink", ink);
        replayClass(refs.toast, "show");
    } else {
        refs.toast.classList.remove("show");
    }
}

function syncShuffle(): void {
    if (!refs) return;
    const celebrating = state.phase === "celebrate";
    refs.shuffle.classList.toggle("show", celebrating);
    if (!celebrating) return;
    // The next round comes from the server; until it arrives SHUFFLE has nothing to start.
    const waiting = isWaitingForRound();
    if (waiting !== last.waiting) {
        refs.shuffle.classList.toggle("waiting", waiting);
        last.waiting = waiting;
    }
    const celebration = state.celebrate;
    const lastStart = (state.n - 1) * celebration.stagger;
    const remaining = Math.max(0, lastStart + celebration.hold - celebration.t);
    const text = waiting ? "waiting for the server…" : `next round in ${remaining.toFixed(1)}s`;
    if (text !== last.shuffleText) {
        refs.shuffleSub.textContent = text;
        last.shuffleText = text;
    }
}

export function syncHud(force: boolean, dt: number): void {
    if (!refs) return;
    // Displayed balance: server-confirmed money plus round earnings awaiting confirmation.
    const money = state.synced ? Math.floor(state.displayMoney) : MONEY_UNSYNCED;
    if (force || money !== last.money) {
        refs.money.textContent = money === MONEY_UNSYNCED ? "$…" : formatMoneyCompact(money);
        last.money = money;
    }
    syncPops(money, dt);

    const totalSorted = Math.floor(state.displaySorted);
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
    syncAlgorithm(force);

    const status = !state.synced ? "connecting" : state.phase === "celebrate" ? "sorted" : "sorting";
    if (force || status !== last.status) {
        refs.status.textContent =
            status === "connecting" ? "📡 CONNECTING…" : status === "sorted" ? "SORTED!" : "SORTING…";
        refs.status.classList.toggle("sorted", status === "sorted");
        refs.status.classList.toggle("connecting", status === "connecting");
        refs.moneyPill.classList.toggle("connecting", status === "connecting");
        last.status = status;
    }
    syncToast(force);
    syncShuffle();
}
