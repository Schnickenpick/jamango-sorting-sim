import * as J from "jamango";
import { LOOT_BOXES, getLootBox } from "../shared/config";
import type { LootBoxDef } from "../shared/config";
import { formatMoney } from "../shared/format";
import type { AlgorithmMeta, Reveal } from "../shared/types";
import { closeReveal, selectAlgorithm, state } from "./game";
import { buildResultCard, fillReel, revealAlgorithm, revealLook } from "./uiCaseFx";
import { el, replayClass, setTierVars } from "./uiDom";
import { crateIcon } from "./uiTier";

/**
 * Crate opening overlay. Phases (all advanced from onGameRender dt, no timers):
 *   charge  crate pumps up and rattles. Also covers the wait for an async server reveal.
 *   burst   crate pops with a flash, the reel slides in.
 *   spin    reel decelerates (ease-out quart) and lands at a random spot inside the prize tile.
 *   settle  short glide to dead center.
 *   result  rarity-scaled burst, flash, and the result card.
 * Skip with a tap or Esc at any time once the reveal is known.
 */
type Phase = "charge" | "burst" | "spin" | "settle" | "result";

const WIN_INDEX = 46;
const TAIL_TILES = 8;
const START_C = 3;
const CHARGE_MIN = 0.95;
const BURST_T = 0.32;
const SPIN_T = 5.2;
const SPIN_T_REDUCED = 1.3;
const SETTLE_T = 0.42;
const REFUND_COUNT_T = 0.9;
const PENDING_MAX = 10;
const FAIL_GRACE = 0.4;

interface Run {
    phase: Phase;
    t: number;
    age: number;
    boxId: string | null;
    reveal: Reveal | null;
    toastSeq: number;
    failAt: number;
    inner: HTMLElement;
    title: HTMLElement;
    crate: HTMLElement;
    reel: HTMLElement;
    viewport: HTMLElement;
    track: HTMLElement;
    marker: HTMLElement;
    hint: HTMLElement;
    slot: HTMLElement;
    tiles: HTMLElement[];
    c0: number;
    c1: number;
    tickIdx: number;
    tickFlip: boolean;
    hot: HTMLElement | null;
    first: number;
    stride: number;
    viewW: number;
    innerW: number;
    spinT: number;
    refundEl: HTMLElement | null;
    refundShown: number;
    equip: HTMLButtonElement | null;
    equipped: HTMLButtonElement | null;
    activeShown: boolean | null;
}

let host: HTMLElement | null = null;
let scroller: HTMLElement | null = null;
let flash: HTMLElement | null = null;
let run: Run | null = null;
let lastRevealSeq = -1;
let lastTickSound = 0;

// ---------- optional audio (assets.ts currently has no audio; these no-op until added) ----------

function findSound(names: string[]): string | null {
    const audio = ((J as unknown as { assets?: { audio?: Record<string, { id?: string }> } }).assets?.audio ??
        {}) as Record<string, { id?: string }>;
    for (const name of names) if (audio[name]?.id) return audio[name].id as string;
    return null;
}

function playSound(names: string[], volume: number, detune = 0): void {
    const id = findSound(names);
    if (id) J.playSound(id, { volume, detune });
}

// ---------- setup ----------

export function initCaseOverlay(root: HTMLElement): void {
    host = el("div", "ss-case");
    flash = el("div", "ss-case-flash");
    scroller = el("div", "ss-case-scroll");
    host.append(flash, scroller);
    host.addEventListener("pointerdown", onBackdrop);
    root.appendChild(host);
    run = null;
    // Pick up a reveal that is already showing (hot reload), otherwise wait for the next one.
    lastRevealSeq = state.ui.reveal ? -1 : state.ui.revealSeq;
}

function onBackdrop(event: PointerEvent): void {
    if (!run) return;
    event.preventDefault();
    if (run.phase === "result") {
        if (event.target === host || event.target === scroller) closeRun();
        return;
    }
    skip(run);
}

function findBox(boxId: string | null, reveal: Reveal | null): LootBoxDef | undefined {
    const id = boxId ?? reveal?.boxId;
    if (id) return getLootBox(id);
    return reveal ? LOOT_BOXES.find((box) => box.name === reveal.boxName) : undefined;
}

function prefersReducedMotion(): boolean {
    // `window` is undefined in Jamango scripts; guard every access.
    if (typeof window === "undefined" || !window || typeof window.matchMedia !== "function") return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function startRun(boxId: string | null, reveal: Reveal | null): void {
    if (!host || !scroller) return;
    const box = findBox(boxId, reveal);
    const inner = el("div", "ss-case-inner");
    if (box) setTierVars(inner, box.tier);

    const title = el("div", "ss-case-title", `Opening ${box?.name ?? reveal?.boxName ?? "crate"}…`);
    const stage = el("div", "ss-case-stage");
    const crate = el("div", "ss-bigcrate charge");
    const art = el("div", "ss-bigcrate-art");
    art.appendChild(el("span", undefined, box ? crateIcon(box as LootBoxDef & { icon?: unknown }) : "📦"));
    crate.append(el("div", "ss-bigcrate-glow"), art);

    const reel = el("div", "ss-reel");
    const viewport = el("div", "ss-reel-viewport");
    const track = el("div", "ss-reel-track");
    viewport.appendChild(track);
    const marker = el("div", "ss-reel-marker");
    reel.append(viewport, el("div", "ss-reel-fade left"), el("div", "ss-reel-fade right"), marker);
    stage.append(crate, reel);

    const hint = el("div", "ss-case-hint", reveal ? "Tap or Esc to skip" : "Opening…");
    const slot = el("div", "ss-case-slot");
    inner.append(title, stage, hint, slot);
    scroller.replaceChildren(inner);
    host.classList.add("open");
    host.parentElement?.classList.add("ss-case-open");
    J.setPointerLock("unlocked");

    const reduced = prefersReducedMotion();
    run = {
        phase: "charge",
        t: 0,
        age: 0,
        boxId: box?.id ?? boxId,
        reveal,
        toastSeq: state.ui.toastSeq,
        failAt: -1,
        inner,
        title,
        crate,
        reel,
        viewport,
        track,
        marker,
        hint,
        slot,
        tiles: [],
        c0: START_C,
        c1: WIN_INDEX,
        tickIdx: -1,
        tickFlip: false,
        hot: null,
        first: 0,
        stride: 1,
        viewW: 0,
        innerW: -1,
        spinT: reduced ? SPIN_T_REDUCED : SPIN_T,
        refundEl: null,
        refundShown: -1,
        equip: null,
        equipped: null,
        activeShown: null,
    };
}

/** Hides the overlay without touching game state. */
function teardown(): void {
    if (host) host.classList.remove("open", "quake");
    host?.parentElement?.classList.remove("ss-case-open");
    scroller?.replaceChildren();
    run = null;
}

/** User dismissed the overlay: also clear the game's reveal. */
function closeRun(): void {
    teardown();
    if (state.ui.reveal) closeReveal();
}

// ---------- reel ----------

function buildReel(r: Run): void {
    if (r.tiles.length > 0 || !r.reveal) return;
    r.tiles = fillReel(r.track, r.reveal, findBox(r.boxId, r.reveal), WIN_INDEX, WIN_INDEX + 1 + TAIL_TILES);
    r.c1 = WIN_INDEX + (Math.random() * 2 - 1) * 0.36;
}

function measure(r: Run): void {
    const a = r.tiles[0];
    const b = r.tiles[1];
    if (!a || !b) return;
    r.first = a.offsetLeft + a.offsetWidth / 2;
    r.stride = b.offsetLeft - a.offsetLeft || a.offsetWidth + 10 || 120;
    r.viewW = r.viewport.clientWidth || 600;
    r.innerW = r.viewport.clientWidth;
}

function applyReel(r: Run, c: number): void {
    if (r.viewport.clientWidth !== r.innerW) measure(r);
    const x = r.viewW / 2 - (r.first + c * r.stride);
    r.track.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
    const idx = Math.round(c);
    if (idx === r.tickIdx) return;
    r.tickIdx = idx;
    r.hot?.classList.remove("hot");
    r.hot = r.tiles[idx] ?? null;
    r.hot?.classList.add("hot");
    // Alternating animation names restart the marker flick without a forced reflow.
    r.tickFlip = !r.tickFlip;
    r.marker.classList.toggle("tick-a", r.tickFlip);
    r.marker.classList.toggle("tick-b", !r.tickFlip);
    if (r.phase === "spin" && r.age - lastTickSound > 0.045) {
        lastTickSound = r.age;
        playSound(["ReelTick", "Tick", "Click"], 0.25);
    }
}

const easeOutQuart = (u: number): number => 1 - Math.pow(1 - u, 4);
const easeInOutCubic = (u: number): number => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);

// ---------- phases ----------

function enterBurst(r: Run): void {
    r.phase = "burst";
    r.t = 0;
    buildReel(r);
    r.crate.classList.remove("charge");
    r.crate.classList.add("pop");
    r.reel.classList.add("in");
    r.hint.textContent = "Tap or Esc to skip";
    fireFlash(0.45);
    measure(r);
    applyReel(r, r.c0);
}

function enterResult(r: Run): void {
    if (!r.reveal || !host) return;
    r.phase = "result";
    r.t = 0;
    applyReel(r, WIN_INDEX);
    r.reel.classList.add("done");
    r.tiles[WIN_INDEX]?.classList.add("won");
    r.hint.classList.add("gone");

    const look = revealLook(r.reveal);
    const parts = buildResultCard(r.reveal, equipAndClose, closeRun);
    if (parts.rays) r.slot.replaceChildren(parts.rays, parts.card);
    else r.slot.replaceChildren(parts.card);
    r.refundEl = parts.refundValue;
    r.equip = parts.equip;
    r.equipped = parts.equipped;
    r.activeShown = null;
    r.title.textContent = r.reveal.kind === "refund" ? r.reveal.boxName : "You got…";
    fireFlash(0.25 + look.level * 0.16);
    if (look.level >= 3) replayClass(host, "quake");
    playSound(["CrateReveal", "Reveal", "Win"], 0.5, look.level * 150);
}

function equipAndClose(algorithm: AlgorithmMeta): void {
    if (state.active !== algorithm.id) selectAlgorithm(algorithm.id);
    closeRun();
}

function fireFlash(strength: number): void {
    if (!flash) return;
    flash.style.setProperty("--flash", Math.min(0.9, strength).toFixed(2));
    replayClass(flash, "go");
}

function skip(r: Run): void {
    if (!r.reveal || r.phase === "result") return;
    if (r.phase === "charge") enterBurst(r);
    enterResult(r);
}

function tickCharge(r: Run): void {
    if (r.reveal) {
        if (r.t >= (prefersReducedMotion() ? 0.3 : CHARGE_MIN)) enterBurst(r);
        return;
    }
    // Waiting on a server reveal: bail out if the request clearly failed or timed out.
    if (r.failAt < 0 && state.ui.toastSeq !== r.toastSeq && state.ui.toast) r.failAt = r.age;
    if ((r.failAt >= 0 && r.age - r.failAt > FAIL_GRACE) || r.age > PENDING_MAX) {
        closeRun();
    }
}

function tickResult(r: Run): void {
    if (r.refundEl && r.reveal) {
        const target = Math.max(0, r.reveal.refund ?? 0);
        const value = Math.round(target * easeOutQuart(Math.min(1, r.t / REFUND_COUNT_T)));
        if (value !== r.refundShown) {
            r.refundShown = value;
            r.refundEl.textContent = `+${formatMoney(value)}`;
        }
    }
    const algorithm = r.reveal ? revealAlgorithm(r.reveal) : undefined;
    if (algorithm && r.equip && r.equipped) {
        const active = state.active === algorithm.id;
        if (active !== r.activeShown) {
            r.activeShown = active;
            r.equip.classList.toggle("ss-hidden", active);
            r.equipped.classList.toggle("ss-hidden", !active);
        }
    }
}

function advance(r: Run, dt: number): void {
    r.t += dt;
    r.age += dt;
    if (r.phase === "charge") {
        tickCharge(r);
    } else if (r.phase === "burst") {
        if (r.t >= BURST_T) {
            r.phase = "spin";
            r.t = 0;
        }
    } else if (r.phase === "spin") {
        const u = Math.min(1, r.t / r.spinT);
        applyReel(r, r.c0 + (r.c1 - r.c0) * easeOutQuart(u));
        if (u >= 1) {
            r.phase = "settle";
            r.t = 0;
        }
    } else if (r.phase === "settle") {
        const u = Math.min(1, r.t / SETTLE_T);
        applyReel(r, r.c1 + (WIN_INDEX - r.c1) * easeInOutCubic(u));
        if (u >= 1) enterResult(r);
    } else {
        tickResult(r);
    }
}

// ---------- public API ----------

/** Opens the overlay in its charge phase before the reveal exists (request in flight). */
export function startCasePending(boxId: string): void {
    if (run) return;
    startRun(boxId, null);
}

export function isCaseBusy(): boolean {
    return run !== null;
}

/** Esc: skip while spinning, close on the result. Returns true when consumed. */
export function caseEscape(): boolean {
    if (!run) return false;
    if (run.phase === "result") closeRun();
    else skip(run);
    return true;
}

export function syncCase(dt: number): void {
    if (!host) return;
    const seq = state.ui.revealSeq;
    if (seq !== lastRevealSeq) {
        lastRevealSeq = seq;
        const reveal = state.ui.reveal;
        if (reveal) {
            if (run && !run.reveal) {
                run.reveal = reveal;
                run.hint.textContent = "Tap or Esc to skip";
            } else {
                if (run) teardown();
                startRun(reveal.boxId ?? null, reveal);
            }
        } else if (run && run.reveal) {
            // Reveal was cleared elsewhere: drop the overlay too.
            teardown();
        }
    }
    if (run) advance(run, dt);
}
