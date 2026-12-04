import * as J from "jamango";
import type { Panel } from "../shared/types";
import { closePanel, setPanel, state } from "./game";
import { caseEscape, initCaseOverlay, syncCase } from "./caseOpening";
import { el, setTint } from "./uiDom";
import { buildLeaderboard, leaderboardEscape, syncLeaderboard } from "./uiLeaderboard";
import { PANEL_TABS, buildHud, syncHud } from "./uiHud";
import { buildPanelBody, syncAffordability } from "./uiPanels";
import { clearPending, tickPending } from "./uiPending";
import { UI_CSS, UI_STYLE_ID } from "./uiStyles";

/** UI entry point: builds the DOM once and syncs it from onGameRender. */
type OpenPanel = Exclude<Panel, null>;

interface Refs {
    root: HTMLDivElement;
    scrim: HTMLElement;
    side: HTMLElement;
    tabs: Map<OpenPanel, HTMLButtonElement>;
    body: HTMLElement;
}

let refs: Refs | null = null;
let lastFrame = 0;

const last = {
    panel: undefined as OpenPanel | undefined,
    panelRev: -1,
    sideOpen: undefined as boolean | undefined,
    spendable: -1,
    shown: -1,
};

function injectStyles(): void {
    let style = document.getElementById(UI_STYLE_ID) as HTMLStyleElement | null;
    if (!style) {
        style = document.createElement("style");
        style.id = UI_STYLE_ID;
        document.head.appendChild(style);
    }
    if (style.textContent !== UI_CSS) style.textContent = UI_CSS;
}

function swallow(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
}

function buildSide(root: HTMLElement): Pick<Refs, "scrim" | "side" | "tabs" | "body"> {
    const scrim = el("div", "ss-scrim");
    scrim.addEventListener("pointerdown", (event) => {
        swallow(event);
        closePanel();
    });

    const side = el("aside", "ss-side");
    const head = el("div", "ss-side-head");
    const tabsWrap = el("div", "ss-tabs");
    const tabs = new Map<OpenPanel, HTMLButtonElement>();
    for (const tab of PANEL_TABS) {
        const button = el("button", "ss-tab");
        button.type = "button";
        setTint(button, tab.color);
        button.appendChild(el("span", "ss-tab-ico", tab.icon));
        button.appendChild(el("span", "ss-tab-label", tab.label));
        button.appendChild(el("kbd", "ss-tab-key", tab.key));
        button.addEventListener("pointerdown", (event) => {
            swallow(event);
            if (state.ui.panel !== tab.panel || !state.ui.sideOpen) setPanel(tab.panel);
        });
        tabsWrap.appendChild(button);
        tabs.set(tab.panel, button);
    }
    const close = el("button", "ss-close", "✕");
    close.type = "button";
    close.title = "Close";
    close.setAttribute("aria-label", "Close");
    close.addEventListener("pointerdown", (event) => {
        swallow(event);
        closePanel();
    });
    head.append(tabsWrap, close);

    const body = el("div", "ss-side-body");
    side.append(head, body);
    root.append(scrim, side);
    return { scrim, side, tabs, body };
}

function build(): void {
    const host = J.uiElement;
    if (!host) return;
    document.getElementById("ss-root")?.remove();
    clearPending();

    const root = el("div");
    root.id = "ss-root";
    buildHud(root);
    const side = buildSide(root);
    buildLeaderboard(root);
    initCaseOverlay(root);
    host.appendChild(root);

    refs = { root, ...side };
    last.panel = undefined;
    last.panelRev = -1;
    last.sideOpen = undefined;
    last.spendable = -1;
    last.shown = -1;
}

function activePanel(): OpenPanel {
    return state.ui.panel ?? "upgrades";
}

function syncPanel(force: boolean): void {
    if (!refs) return;
    const panel = activePanel();
    const panelChanged = panel !== last.panel;
    if (force || panelChanged || state.rev !== last.panelRev) {
        for (const [key, button] of refs.tabs) button.classList.toggle("active", key === panel);
        const scroll = refs.body.scrollTop;
        refs.body.replaceChildren(buildPanelBody(panel));
        refs.body.scrollTop = force || panelChanged ? 0 : scroll;
        last.panel = panel;
        last.panelRev = state.rev;
        last.spendable = -1;
    }
    // Affordability follows spendable money (server-confirmed only), the same balance the
    // client pre-check and the server use. The HUD's displayMoney only adds the "after this
    // round" hint for prices that unconfirmed round earnings will cover.
    const spendable = Math.floor(state.money);
    const shown = Math.floor(state.displayMoney);
    if (spendable !== last.spendable || shown !== last.shown) {
        syncAffordability(spendable, shown);
        last.spendable = spendable;
        last.shown = shown;
    }
    if (force || state.ui.sideOpen !== last.sideOpen) {
        refs.side.classList.toggle("open", state.ui.sideOpen);
        refs.scrim.classList.toggle("open", state.ui.sideOpen);
        last.sideOpen = state.ui.sideOpen;
    }
}

function frameDt(dt: number | undefined): number {
    const now = typeof performance !== "undefined" ? performance.now() : Date.now();
    const measured = lastFrame > 0 ? (now - lastFrame) / 1000 : 0;
    lastFrame = now;
    const value = typeof dt === "number" && dt >= 0 ? dt : measured;
    return Math.min(0.1, Math.max(0, value));
}

function syncAll(force: boolean, dt: number): void {
    if (!refs) return;
    syncHud(force, dt);
    syncPanel(force);
    tickPending(dt);
    syncCase(dt);
    syncLeaderboard();
}

export function initUI(): boolean {
    if (!J.uiElement) return false;
    injectStyles();
    build();
    if (!refs) return false;
    syncAll(true, 0);
    return true;
}

export function isUIReady(): boolean {
    return refs !== null;
}

/** Call from J.onGameRender. Pass the render dt; falls back to a measured frame delta. */
export function syncUI(dt?: number): void {
    syncAll(false, frameDt(dt));
}

/** Escape handling for UI overlays. Returns true when the UI consumed the key. */
export function handleUiEscape(): boolean {
    return caseEscape() || leaderboardEscape();
}
