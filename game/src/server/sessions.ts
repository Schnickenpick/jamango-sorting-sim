import * as J from "jamango";
import { MONEY_CAP } from "../shared/economy";
import { cloneSave, sanitizeSave } from "../shared/save";
import type { RoundInfo, SaveData } from "../shared/types";

type PersistentValue = Parameters<typeof J.setPlayerPersistentData>[1];

/**
 * Minimum seconds between throttled persistent-data writes for one player (round payments; the first
 * change after a quiet period writes immediately). Purchases and algorithm changes use `persistNow`.
 */
const PERSIST_INTERVAL = 5;
/** Request rate limit (token bucket): burst size and refill per second. */
const TOKEN_CAP = 20;
const TOKEN_RATE = 6;

export interface RoundState {
    info: RoundInfo;
    /** Ops the algorithm needs for this permutation (counted on the server). */
    opCount: number;
    /** Step progress accrued before the current speed segment (see rounds.ts). */
    progressOps: number;
    /** Server time the current speed segment started. */
    segStart: number;
    /** Client said the round is done; paid as soon as the time bound allows. */
    claimPending: boolean;
    /** Server time the round was issued (minimum round duration check). */
    issuedAt: number;
}

/**
 * A claimed round that was replaced (algorithm switch, crate auto-equip) before it was due.
 * It keeps its own due time and is paid by `tickClaims`; the next round starts once it is due,
 * so the parked round's remaining time never overlaps with the new round's.
 */
export interface ParkedClaim {
    info: RoundInfo;
    dueAt: number;
}

/** In-memory, authoritative state for one connected player. */
export interface Session {
    playerId: number;
    save: SaveData;
    round: RoundState | null;
    parkedClaim: ParkedClaim | null;
    dirty: boolean;
    /** Last money value known to be sane (loaded or persisted); the fallback if money ever turns non-finite. */
    lastGoodMoney: number;
    lastPersist: number;
    tokens: number;
    tokenAt: number;
    lastResync: number;
}

const sessions = new Map<number, Session>();

/** Wall-clock seconds. Players cannot influence it, unlike client-reported timing. */
export function serverNow(): number {
    return Date.now() / 1000;
}

export function getSession(playerId: number | undefined): Session | undefined {
    return playerId === undefined ? undefined : sessions.get(playerId);
}

export function allSessions(): IterableIterator<Session> {
    return sessions.values();
}

/**
 * Defense in depth: money must be a finite number in [0, MONEY_CAP]. A non-finite balance falls
 * back to the last sane value, an out-of-range one is clamped; either way the problem is logged.
 */
export function ensureFiniteMoney(session: Session): void {
    const money = session.save.money;
    if (typeof money === "number" && Number.isFinite(money) && money >= 0 && money <= MONEY_CAP) return;
    const fixed =
        typeof money === "number" && Number.isFinite(money) ? Math.max(0, Math.min(MONEY_CAP, money)) : session.lastGoodMoney;
    console.error(`[sorting-sim] player ${session.playerId}: invalid money ${String(money)}, reset to ${fixed}`);
    session.save.money = fixed;
}

/** Writes the save. Never throws: a failed write stays dirty and is retried by `tickPersistence`. */
function persist(session: Session, now: number): boolean {
    session.lastPersist = now;
    try {
        ensureFiniteMoney(session);
        J.setPlayerPersistentData(session.playerId, cloneSave(session.save) as unknown as PersistentValue);
        session.dirty = false;
        session.lastGoodMoney = session.save.money;
        return true;
    } catch (error) {
        console.error(`[sorting-sim] persisting player ${session.playerId} failed:`, error);
        return false;
    }
}

function loadPersistentData(playerId: number): unknown {
    try {
        return J.getPlayerPersistentData(playerId);
    } catch (error) {
        console.error(`[sorting-sim] loading player ${playerId} failed:`, error);
        return undefined;
    }
}

/**
 * Returns the player's session, loading and sanitizing their save if needed. Only call from
 * `onPlayerJoin` (pass its persistent data); requests never create sessions. Nothing is written
 * here: a defaulted save (data missing at load) must never overwrite stored progress, so the
 * first write only happens after a real change.
 */
export function openSession(playerId: number, now: number, persistentData?: unknown): Session {
    const existing = sessions.get(playerId);
    if (existing) return existing;

    const raw = persistentData !== undefined ? persistentData : loadPersistentData(playerId);
    const save = sanitizeSave(raw);
    const session: Session = {
        playerId,
        save,
        round: null,
        parkedClaim: null,
        dirty: false,
        lastGoodMoney: save.money,
        lastPersist: -Infinity,
        tokens: TOKEN_CAP,
        tokenAt: now,
        lastResync: -Infinity,
    };
    sessions.set(playerId, session);
    return session;
}

/** Flushes unsaved progress and always drops the session, even if the write fails. */
export function closeSession(playerId: number, now: number): void {
    const session = sessions.get(playerId);
    if (!session) return;
    try {
        if (session.dirty) persist(session, now);
    } finally {
        sessions.delete(playerId);
    }
}

/** Marks the save changed; written by `tickPersistence` within PERSIST_INTERVAL (round payments). */
export function markDirty(session: Session): void {
    session.dirty = true;
}

/** Writes right away. For rare, valuable changes (purchases, algorithm changes). */
export function persistNow(session: Session, now: number): void {
    session.dirty = true;
    persist(session, now);
}

/** Writes changed saves, at most once per PERSIST_INTERVAL per player. One failing write never blocks the others. */
export function tickPersistence(now: number): void {
    for (const session of sessions.values()) {
        if (session.dirty && now - session.lastPersist >= PERSIST_INTERVAL) persist(session, now);
    }
}

/** Consumes one request token. False means the player is spamming and the request should be dropped. */
export function takeToken(session: Session, now: number): boolean {
    session.tokens = Math.min(TOKEN_CAP, session.tokens + Math.max(0, now - session.tokenAt) * TOKEN_RATE);
    session.tokenAt = now;
    if (session.tokens < 1) return false;
    session.tokens -= 1;
    return true;
}
