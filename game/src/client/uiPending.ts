import { state } from "./game";

/**
 * Generic "request in flight" state for buttons. Works whether game actions resolve
 * synchronously (today) or via a server round trip: a pending button clears as soon as
 * the game state revision or the toast changes (success or error), or after a timeout.
 */
const PENDING_TIMEOUT = 6;

interface PendingEntry {
    button: HTMLButtonElement;
    age: number;
    rev: number;
    toastSeq: number;
}

let entries: PendingEntry[] = [];

export function markPending(button: HTMLButtonElement): void {
    if (button.classList.contains("pending")) return;
    button.classList.add("pending");
    entries.push({ button, age: 0, rev: state.rev, toastSeq: state.ui.toastSeq });
}

export function isPending(button: HTMLButtonElement): boolean {
    return button.classList.contains("pending");
}

export function tickPending(dt: number): void {
    if (entries.length === 0) return;
    let keep = 0;
    for (const entry of entries) {
        entry.age += dt;
        const settled =
            !entry.button.isConnected ||
            entry.age > PENDING_TIMEOUT ||
            state.rev !== entry.rev ||
            state.ui.toastSeq !== entry.toastSeq;
        if (settled) entry.button.classList.remove("pending");
        else entries[keep++] = entry;
    }
    entries.length = keep;
}

export function clearPending(): void {
    for (const entry of entries) entry.button.classList.remove("pending");
    entries = [];
}
