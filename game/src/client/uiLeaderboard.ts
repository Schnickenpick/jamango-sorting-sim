import * as J from "jamango";
import { formatInt, formatMoneyCompact } from "../shared/format";
import { BOARD_KEYS, MONEY_SCORE_UNIT, formatPlaytime } from "../shared/leaderboards";
import type { BoardKey } from "../shared/leaderboards";
import { TOP_COUNT, checkBoardTimeout, getBoard, refreshBoard } from "./leaderboards";
import type { BoardCache } from "./leaderboards";
import { chunkyButton, el, setTint } from "./uiDom";

/**
 * Leaderboard modal: a small trophy pill at the bottom-left opens a centered overlay with one
 * tab per board. The DOM is built once; syncs only write textContent / classes when values change
 * and do nothing at all while the modal is closed.
 */

interface BoardView {
    label: string;
    icon: string;
    color: string;
    subtitle: string;
    format: (score: number) => string;
}

const BOARDS: Record<BoardKey, BoardView> = {
    cases: {
        label: "Cases",
        icon: "📦",
        color: "#ff5fa2",
        subtitle: "Most crates opened (refunds count too)",
        format: (score) => formatInt(score),
    },
    money: {
        label: "Money",
        icon: "💰",
        color: "#3ee06b",
        subtitle: "Biggest balance ever reached",
        format: (score) => formatMoneyCompact(score * MONEY_SCORE_UNIT),
    },
    playtime: {
        label: "Playtime",
        icon: "⏱️",
        color: "#4cc9ff",
        subtitle: "Total time spent sorting",
        format: (score) => formatPlaytime(score),
    },
};

const MEDALS = ["gold", "silver", "bronze"] as const;

interface Row {
    el: HTMLDivElement;
    rank: HTMLSpanElement;
    name: HTMLSpanElement;
    value: HTMLSpanElement;
    lastPlace: number;
    lastName: string;
    lastValue: string;
    lastMe: boolean;
}

interface Refs {
    overlay: HTMLDivElement;
    tabs: Map<BoardKey, HTMLButtonElement>;
    sub: HTMLDivElement;
    status: HTMLDivElement;
    statusText: HTMLSpanElement;
    retry: HTMLButtonElement;
    list: HTMLDivElement;
    rows: Row[];
    me: HTMLDivElement;
    meRank: HTMLSpanElement;
    meValue: HTMLSpanElement;
}

let refs: Refs | null = null;
let open = false;
let active: BoardKey = "cases";

const last = {
    open: undefined as boolean | undefined,
    tab: undefined as BoardKey | undefined,
    rev: -1,
};

function swallow(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
}

function setText(node: HTMLElement, text: string): void {
    if (node.textContent !== text) node.textContent = text;
}

function buildRow(): Row {
    const row = el("div", "ss-lb-row ss-hidden");
    const rank = el("span", "ss-lb-rank");
    const name = el("span", "ss-lb-name");
    const value = el("span", "ss-lb-val");
    row.append(rank, name, value);
    return { el: row, rank, name, value, lastPlace: -1, lastName: "", lastValue: "", lastMe: false };
}

function buildModal(root: HTMLElement): Refs {
    const overlay = el("div", "ss-lb");
    overlay.addEventListener("pointerdown", (event) => {
        if (event.target !== overlay) return;
        swallow(event);
        closeLeaderboard();
    });

    const card = el("div", "ss-lb-card");
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-label", "Leaderboards");
    card.addEventListener("pointerdown", (event) => event.stopPropagation());

    const head = el("div", "ss-lb-head");
    const title = el("div", "ss-lb-title");
    title.append(el("span", "ss-lb-title-ico", "🏆"), el("span", undefined, "Leaderboards"));
    const close = el("button", "ss-close", "✕");
    close.type = "button";
    close.title = "Close (Esc)";
    close.setAttribute("aria-label", "Close");
    close.addEventListener("pointerdown", (event) => {
        swallow(event);
        closeLeaderboard();
    });
    head.append(title, close);

    const tabsWrap = el("div", "ss-lb-tabs");
    const tabs = new Map<BoardKey, HTMLButtonElement>();
    for (const key of BOARD_KEYS) {
        const view = BOARDS[key];
        const button = el("button", "ss-tab");
        button.type = "button";
        setTint(button, view.color);
        button.append(el("span", "ss-tab-ico", view.icon), el("span", "ss-tab-label", view.label));
        button.addEventListener("pointerdown", (event) => {
            swallow(event);
            selectTab(key);
        });
        tabsWrap.appendChild(button);
        tabs.set(key, button);
    }

    const sub = el("div", "ss-lb-sub");
    const body = el("div", "ss-lb-body");
    const status = el("div", "ss-lb-status");
    const statusText = el("span", "ss-lb-status-text");
    const retry = chunkyButton("Try again", "yellow", () => refreshBoard(active));
    retry.classList.add("ss-lb-retry");
    status.append(statusText, retry);
    const list = el("div", "ss-lb-list");
    const rows: Row[] = [];
    for (let i = 0; i < TOP_COUNT; i++) {
        const row = buildRow();
        rows.push(row);
        list.appendChild(row.el);
    }
    body.append(status, list);

    const me = el("div", "ss-lb-me");
    const meRank = el("span", "ss-lb-rank");
    const meValue = el("span", "ss-lb-val");
    me.append(meRank, el("span", "ss-lb-name", "You"), meValue);

    const foot = el("div", "ss-lb-foot", "Scores update about every 30 seconds");
    card.append(head, tabsWrap, sub, body, me, foot);
    overlay.appendChild(card);
    root.appendChild(overlay);
    return { overlay, tabs, sub, status, statusText, retry, list, rows, me, meRank, meValue };
}

function buildButton(root: HTMLElement): void {
    const button = el("button", "ss-lb-btn");
    button.type = "button";
    button.title = "Leaderboards";
    button.setAttribute("aria-label", "Leaderboards");
    button.append(el("span", "ss-lb-btn-ico", "🏆"), el("span", "ss-lb-btn-label", "Top"));
    button.addEventListener("pointerdown", (event) => {
        swallow(event);
        if (open) closeLeaderboard();
        else openLeaderboard();
    });
    root.appendChild(button);
}

/** Called once per UI build (ui.ts). Resets to closed. */
export function buildLeaderboard(root: HTMLElement): void {
    buildButton(root);
    refs = buildModal(root);
    open = false;
    last.open = undefined;
    last.tab = undefined;
    last.rev = -1;
}

function selectTab(key: BoardKey): void {
    active = key;
    refreshBoard(key);
}

export function openLeaderboard(): void {
    if (open) return;
    open = true;
    // Same as the side panel: free the cursor while interacting (the game never re-locks it).
    J.setPointerLock("unlocked");
    refreshBoard(active);
}

export function closeLeaderboard(): void {
    open = false;
}

export function isLeaderboardOpen(): boolean {
    return open;
}

/** Esc closes the modal. Returns true when consumed. */
export function leaderboardEscape(): boolean {
    if (!open) return false;
    closeLeaderboard();
    return true;
}

function updateRow(row: Row, place: number, name: string, value: string, me: boolean): void {
    if (row.lastPlace !== place) {
        row.rank.textContent = `#${place}`;
        for (let i = 0; i < MEDALS.length; i++) row.el.classList.toggle(MEDALS[i], place === i + 1);
        row.lastPlace = place;
    }
    if (row.lastName !== name) {
        row.name.textContent = name;
        row.lastName = name;
    }
    if (row.lastValue !== value) {
        row.value.textContent = value;
        row.lastValue = value;
    }
    if (row.lastMe !== me) {
        row.el.classList.toggle("me", me);
        row.lastMe = me;
    }
}

function render(r: Refs, cache: BoardCache): void {
    const view = BOARDS[active];
    setText(r.sub, view.subtitle);

    const ready = cache.status === "ready";
    const empty = ready && cache.rows.length === 0;
    let message = "";
    if (cache.status === "loading" || cache.status === "idle") message = "Loading…";
    else if (cache.status === "error") message = "Couldn't load the leaderboard.";
    else if (empty) message = "No scores yet. Be the first!";
    setText(r.statusText, message);
    r.status.classList.toggle("ss-hidden", message === "");
    r.status.classList.toggle("loading", cache.status === "loading" || cache.status === "idle");
    r.retry.classList.toggle("ss-hidden", cache.status !== "error");

    r.list.classList.toggle("ss-hidden", !ready || empty);
    for (let i = 0; i < r.rows.length; i++) {
        const row = r.rows[i];
        const entry = ready ? cache.rows[i] : undefined;
        row.el.classList.toggle("ss-hidden", !entry);
        if (entry) updateRow(row, entry.place, entry.name, view.format(entry.score), entry.me);
    }

    r.me.classList.toggle("ss-hidden", !ready);
    if (ready) {
        setText(r.meRank, cache.me ? `#${formatInt(cache.me.place)}` : "–");
        setText(r.meValue, cache.me ? view.format(cache.me.score) : "Not ranked yet");
    }
}

/** Call every frame from the UI sync. Returns immediately while the modal stays closed. */
export function syncLeaderboard(): void {
    const r = refs;
    if (!r) return;
    if (open !== last.open) {
        r.overlay.classList.toggle("open", open);
        last.open = open;
        last.rev = -1;
    }
    if (!open) return;
    checkBoardTimeout(active);
    const cache = getBoard(active);
    if (active !== last.tab) {
        for (const [key, button] of r.tabs) button.classList.toggle("active", key === active);
    }
    if (active !== last.tab || cache.rev !== last.rev) {
        render(r, cache);
        last.tab = active;
        last.rev = cache.rev;
    }
}
