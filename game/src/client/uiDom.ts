import { TIER_INFO } from "../shared/config";
import type { AlgorithmTier } from "../shared/types";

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

export function setTierVars(node: HTMLElement, tier: AlgorithmTier): void {
    const info = TIER_INFO[tier];
    node.style.setProperty("--tier", info.color);
    node.style.setProperty("--tier-soft", info.soft);
}

export function miniStat(label: string, value: string, next = false): HTMLDivElement {
    const stat = el("div", next ? "ss-mini-stat next" : "ss-mini-stat");
    stat.appendChild(el("span", undefined, label));
    stat.appendChild(el("b", undefined, value));
    return stat;
}

export function actionButton(label: string, disabled: boolean, onClick: () => void): HTMLButtonElement {
    const button = el("button", "ss-action", label);
    button.type = "button";
    button.disabled = disabled;
    if (!disabled) {
        button.addEventListener("pointerdown", (event) => {
            event.preventDefault();
            event.stopPropagation();
            onClick();
        });
    }
    return button;
}

export function rowAction(label: string, disabled: boolean, onClick: () => void): HTMLButtonElement {
    const button = el("button", "ss-row-action", label);
    button.type = "button";
    button.disabled = disabled;
    if (!disabled) {
        button.addEventListener("pointerdown", (event) => {
            event.preventDefault();
            event.stopPropagation();
            onClick();
        });
    }
    return button;
}

export function tierChip(tier: AlgorithmTier): HTMLSpanElement {
    const chip = el("span", "ss-tier-chip", TIER_INFO[tier].label);
    setTierVars(chip, tier);
    return chip;
}
