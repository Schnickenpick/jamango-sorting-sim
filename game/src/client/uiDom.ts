import type { AlgorithmTier } from "../shared/types";
import { INK_ACCENT, isInkColor, tierView } from "./uiTier";

export function el<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    className?: string,
    text?: string,
): HTMLElementTagNameMap[K] {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

const PICTOGRAPHIC = /\p{Extended_Pictographic}/u;

/** Icon slot: color emoji get .ss-emoji (no ink outline), text glyphs like ★ keep it. */
export function iconEl(className: string, icon: string): HTMLDivElement {
    return el("div", PICTOGRAPHIC.test(icon) ? `${className} ss-emoji` : className, icon);
}

function applyTint(node: HTMLElement, color: string, ink: boolean): void {
    node.classList.add("ss-tint");
    node.classList.toggle("ss-ink", ink);
    node.style.setProperty("--c", color);
}

/**
 * Tints a node: CSS derives --c-dark / --c-light from --c via the .ss-tint class.
 * Colours too dark for the purple theme get a luminous accent plus .ss-ink (starry void look).
 */
export function setTint(node: HTMLElement, color: string): void {
    const ink = isInkColor(color);
    applyTint(node, ink ? INK_ACCENT : color, ink);
}

export function setTierVars(node: HTMLElement, tier: AlgorithmTier | string): void {
    const view = tierView(tier);
    applyTint(node, view.color, view.ink);
    node.classList.toggle("ss-glow", view.glow);
}

export function tierChip(tier: AlgorithmTier | string): HTMLSpanElement {
    const chip = el("span", "ss-tier-chip", tierView(tier).label);
    setTierVars(chip, tier);
    return chip;
}

export function statPill(icon: string, label: string, value: string): HTMLDivElement {
    const pill = el("div", "ss-stat-pill");
    pill.appendChild(el("span", "ss-stat-ico", icon));
    const text = el("div", "ss-stat-text");
    text.appendChild(el("span", undefined, label));
    text.appendChild(el("b", undefined, value));
    pill.appendChild(text);
    return pill;
}

export type ButtonVariant = "green" | "blue" | "yellow" | "pink" | "gray" | "owned";

/**
 * Chunky cartoon button. Uses pointerdown (no click delay on touch) and swallows the
 * event so it never reaches the scrim / reveal backdrop underneath.
 */
export function chunkyButton(
    label: string,
    variant: ButtonVariant,
    onPress: ((button: HTMLButtonElement) => void) | null,
): HTMLButtonElement {
    const button = el("button", `ss-btn ss-btn-${variant}`);
    button.type = "button";
    button.appendChild(el("span", "ss-btn-label", label));
    if (!onPress) {
        button.disabled = true;
        return button;
    }
    button.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        event.stopPropagation();
        onPress(button);
    });
    return button;
}

/** Two-line buy button: small caption over a big price. */
export function priceButton(
    caption: string,
    price: string,
    onPress: (button: HTMLButtonElement) => void,
): HTMLButtonElement {
    const button = chunkyButton(caption, "green", onPress);
    button.classList.add("ss-btn-price");
    button.appendChild(el("b", "ss-btn-cost", price));
    return button;
}

/** Restarts a CSS animation class (remove, reflow, add). Event-driven use only. */
export function replayClass(node: HTMLElement, cls: string): void {
    node.classList.remove(cls);
    void node.offsetWidth;
    node.classList.add(cls);
}
