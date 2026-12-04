import * as J from "jamango";
import { BOARD_IDS } from "../shared/leaderboards";
import type { BoardKey } from "../shared/leaderboards";

/**
 * Client-side leaderboard reads with a small cache. `getTopScores` / `getPlayerScore` are
 * documented as "Environment: both" and the README reads them on the client, so no server
 * command is needed; the server only writes (server/leaderboards.ts).
 * Fetches happen only when the modal is opened or a tab is switched, never from a tick.
 */

/** A board is refetched at most this often (seconds). */
export const REFRESH_INTERVAL = 15;
/** After a failure, a retry is allowed after this many seconds. */
const ERROR_RETRY_INTERVAL = 4;
/** A request that hasn't answered after this long is shown as an error (late answers are dropped). */
const FETCH_TIMEOUT = 12;
export const TOP_COUNT = 10;

export interface BoardRow {
    place: number;
    name: string;
    score: number;
    me: boolean;
}

export interface BoardCache {
    status: "idle" | "loading" | "ready" | "error";
    rows: BoardRow[];
    /** Local player's own entry, if they have a score. */
    me: { place: number; score: number } | null;
    fetchedAt: number;
    startedAt: number;
    /** Bumped whenever the cache content or status changes (UI last-value key). */
    rev: number;
    /** Request generation: answers from an older generation are ignored. */
    gen: number;
}

function emptyCache(): BoardCache {
    return { status: "idle", rows: [], me: null, fetchedAt: -Infinity, startedAt: 0, rev: 0, gen: 0 };
}

const caches: Record<BoardKey, BoardCache> = {
    cases: emptyCache(),
    money: emptyCache(),
    playtime: emptyCache(),
};

function nowSeconds(): number {
    return Date.now() / 1000;
}

export function getBoard(key: BoardKey): BoardCache {
    return caches[key];
}

function asInt(value: unknown): number {
    return typeof value === "number" && Number.isFinite(value) ? Math.floor(value) : 0;
}

function localPlayer(): number | undefined {
    try {
        return J.getLocalPlayer();
    } catch {
        return undefined;
    }
}

function applyResult(key: BoardKey, gen: number, top: unknown, mine: unknown): void {
    const cache = caches[key];
    if (cache.gen !== gen) return;
    const me =
        mine && typeof mine === "object" && asInt((mine as { place?: unknown }).place) > 0
            ? (mine as { place: number; score: number; accountId?: string })
            : null;
    const local = localPlayer();
    const list = Array.isArray(top) ? top.slice(0, TOP_COUNT) : [];
    cache.rows = list.map((entry, index) => {
        const e = (entry ?? {}) as { place?: unknown; score?: unknown; playerUsername?: unknown; playerId?: unknown; accountId?: unknown };
        const place = asInt(e.place) > 0 ? asInt(e.place) : index + 1;
        const isMe =
            (me !== null && typeof e.accountId === "string" && e.accountId !== "" && e.accountId === me.accountId) ||
            (local !== undefined && e.playerId === local);
        const name = typeof e.playerUsername === "string" && e.playerUsername.trim() !== "" ? e.playerUsername : "Player";
        return { place, name, score: Math.max(0, asInt(e.score)), me: isMe };
    });
    cache.me = me ? { place: asInt(me.place), score: Math.max(0, asInt(me.score)) } : null;
    cache.status = "ready";
    cache.fetchedAt = nowSeconds();
    cache.rev++;
}

function applyError(key: BoardKey, gen: number, error: unknown): void {
    const cache = caches[key];
    if (cache.gen !== gen) return;
    cache.status = "error";
    cache.fetchedAt = nowSeconds();
    cache.rev++;
    console.warn(`[sorting-sim] loading leaderboard "${key}" failed:`, error);
}

function startFetch(key: BoardKey): void {
    const cache = caches[key];
    const gen = ++cache.gen;
    cache.status = "loading";
    cache.startedAt = nowSeconds();
    cache.rev++;
    const id = BOARD_IDS[key];
    const local = localPlayer();
    try {
        // The own entry is optional: its failure must not hide the top list.
        const mine =
            local === undefined
                ? Promise.resolve(null)
                : J.leaderboards.getPlayerScore(id, local).catch(() => null);
        Promise.all([J.leaderboards.getTopScores(id), mine]).then(
            ([top, own]) => applyResult(key, gen, top, own),
            (error) => applyError(key, gen, error),
        );
    } catch (error) {
        applyError(key, gen, error);
    }
}

/**
 * Fetches the board if its cache is stale: at most every REFRESH_INTERVAL seconds after a
 * success, ERROR_RETRY_INTERVAL after a failure, never while a request is in flight.
 */
export function refreshBoard(key: BoardKey): void {
    const cache = caches[key];
    if (cache.status === "loading") return;
    const age = nowSeconds() - cache.fetchedAt;
    if (cache.status === "ready" && age < REFRESH_INTERVAL) return;
    if (cache.status === "error" && age < ERROR_RETRY_INTERVAL) return;
    startFetch(key);
}

/** Times out a request that never answered. Call only while the leaderboard is visible. */
export function checkBoardTimeout(key: BoardKey): void {
    const cache = caches[key];
    if (cache.status !== "loading" || nowSeconds() - cache.startedAt < FETCH_TIMEOUT) return;
    cache.gen++;
    applyError(key, cache.gen, new Error("timed out"));
}
