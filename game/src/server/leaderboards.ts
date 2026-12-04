import * as J from "jamango";
import { BOARD_IDS, BOARD_KEYS, COUNTER_CAP, boardScore } from "../shared/leaderboards";
import type { BoardKey } from "../shared/leaderboards";
import { allSessions, ensureFiniteMoney, getSession, markDirty } from "./sessions";
import type { Session } from "./sessions";

/**
 * Server-only leaderboard writes and playtime tracking. Scores come only from the server's save
 * values; the client never reports them. Reads happen on the client (see client/leaderboards.ts).
 */

/** Seconds of session time between playtime accruals into the save (written by tickPersistence). */
export const PLAYTIME_ACCRUE_INTERVAL = 15;
/**
 * Most seconds one accrual may add. Guards against server clock jumps or a stalled tick loop
 * (e.g. a backgrounded host tab): the excess is dropped rather than credited.
 */
export const MAX_ACCRUE_STEP = 120;
/** Minimum seconds between score pushes for one player. The first change after a quiet period pushes at once. */
export const SCORE_PUSH_INTERVAL = 30;
/** Once the push throttle has expired, scores are compared at most this often (seconds). */
const SCORE_CHECK_INTERVAL = 1;

interface Track {
    /** Server time up to which session time has been credited to save.playtime. */
    accrueAt: number;
    lastPush: number;
    lastCheck: number;
    /** Best score submitted this session per board ("highest" boards ignore anything lower). */
    pushed: Record<BoardKey, number>;
    /** Logs the first failing write per player only, so a broken backend can't flood the console. */
    errorLogged: boolean;
}

const tracks = new Map<number, Track>();

function trackFor(session: Session, now: number): Track {
    let track = tracks.get(session.playerId);
    if (!track) {
        track = { accrueAt: now, lastPush: -Infinity, lastCheck: -Infinity, pushed: { cases: 0, money: 0, playtime: 0 }, errorLogged: false };
        tracks.set(session.playerId, track);
    }
    return track;
}

/** Credits whole seconds of session time to save.playtime. Fractions carry over to the next accrual. */
function accruePlaytime(session: Session, track: Track, now: number): void {
    const elapsed = now - track.accrueAt;
    if (!(elapsed >= 1)) {
        if (!(elapsed >= 0)) track.accrueAt = now; // clock went backwards: restart the segment
        return;
    }
    const whole = Math.floor(Math.min(elapsed, MAX_ACCRUE_STEP));
    const save = session.save;
    const current = typeof save.playtime === "number" && Number.isFinite(save.playtime) ? save.playtime : 0;
    save.playtime = Math.min(COUNTER_CAP, Math.max(0, current) + whole);
    track.accrueAt = elapsed > MAX_ACCRUE_STEP ? now : track.accrueAt + whole;
    markDirty(session);
}

/** Submits every score that beats what this session already submitted. Never throws. */
function pushScores(session: Session, track: Track, now: number): void {
    ensureFiniteMoney(session);
    let pushedAny = false;
    for (const key of BOARD_KEYS) {
        const score = boardScore(session.save, key);
        if (!(score > track.pushed[key])) continue;
        try {
            J.leaderboards.setPlayerScore(BOARD_IDS[key], session.playerId, score);
            track.pushed[key] = score;
            pushedAny = true;
        } catch (error) {
            if (!track.errorLogged) {
                track.errorLogged = true;
                console.error(`[sorting-sim] leaderboard write for player ${session.playerId} failed:`, error);
            }
        }
    }
    // Quiet periods don't consume the throttle: the next change after one pushes right away.
    if (pushedAny) track.lastPush = now;
}

/** Call from onPlayerJoin after the session opened. Playtime counts from here. */
export function startLeaderboardSession(session: Session, now: number): void {
    tracks.delete(session.playerId);
    trackFor(session, now);
}

/**
 * Call from onPlayerLeave BEFORE closeSession: credits the remaining session time (closeSession
 * then writes it) and pushes final scores, ignoring the throttle.
 */
export function endLeaderboardSession(playerId: number, now: number): void {
    const session = getSession(playerId);
    const track = tracks.get(playerId);
    tracks.delete(playerId);
    if (!session || !track) return;
    try {
        accruePlaytime(session, track, now);
        pushScores(session, track, now);
    } catch (error) {
        console.error(`[sorting-sim] final leaderboard update for player ${playerId} failed:`, error);
    }
}

/** Call from the server onGameTick. Cheap when nothing is due: a few comparisons per player. */
export function tickLeaderboards(now: number): void {
    for (const session of allSessions()) {
        const track = trackFor(session, now);
        if (now - track.accrueAt >= PLAYTIME_ACCRUE_INTERVAL || now < track.accrueAt) accruePlaytime(session, track, now);
        if (now - track.lastPush >= SCORE_PUSH_INTERVAL && now - track.lastCheck >= SCORE_CHECK_INTERVAL) {
            track.lastCheck = now;
            pushScores(session, track, now);
        }
    }
}
