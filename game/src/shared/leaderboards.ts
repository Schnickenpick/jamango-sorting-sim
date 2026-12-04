import * as J from "jamango";
import { MONEY_CAP } from "./economy";
import type { SaveData } from "./types";

/**
 * Leaderboard definitions shared by client (reads) and server (writes). All boards are "highest":
 * the engine keeps each player's best score, so the money board shows the peak balance reached.
 */

export type BoardKey = "cases" | "money" | "playtime";

export const BOARD_KEYS: readonly BoardKey[] = ["cases", "money", "playtime"];

/** Upper bound for the lifetime counters stored in the save (casesOpened, playtime seconds). */
export const COUNTER_CAP = 1_000_000_000_000;

/**
 * Money is submitted in units of MONEY_SCORE_UNIT dollars. MONEY_CAP (1e12) is far below
 * Number.MAX_SAFE_INTEGER, so 1 keeps scores exact in JS. If the backend ever turns out to cap
 * scores at 32 bits, switch this to 1000 (max score 1e9) together with a new board id: old
 * "highest" scores in dollars would otherwise outrank the new ones forever.
 */
export const MONEY_SCORE_UNIT = 1;

export const BOARD_IDS: Record<BoardKey, ReturnType<typeof J.leaderboards.defineLeaderboard>> = {
    cases: J.leaderboards.defineLeaderboard("ss_cases_opened", { mode: "highest" }),
    money: J.leaderboards.defineLeaderboard("ss_money", { mode: "highest" }),
    playtime: J.leaderboards.defineLeaderboard("ss_playtime", { mode: "highest" }),
};

function intIn(value: unknown, max: number): number {
    if (typeof value !== "number" || !Number.isFinite(value)) return 0;
    return Math.floor(Math.max(0, Math.min(max, value)));
}

/** Integer score for a board, derived only from (server-side) save values. */
export function boardScore(save: SaveData, key: BoardKey): number {
    switch (key) {
        case "cases":
            return intIn(save.casesOpened, COUNTER_CAP);
        case "money":
            return Math.floor(intIn(save.money, MONEY_CAP) / MONEY_SCORE_UNIT);
        case "playtime":
            return intIn(save.playtime, COUNTER_CAP);
    }
}

/** "3h 12m", "12m", "45s". */
export function formatPlaytime(seconds: number): string {
    const total = intIn(seconds, COUNTER_CAP);
    if (total < 60) return `${total}s`;
    const minutes = Math.floor(total / 60);
    if (minutes < 60) return `${minutes}m`;
    return `${Math.floor(minutes / 60).toLocaleString("en-US")}h ${minutes % 60}m`;
}
