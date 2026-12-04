import * as J from "jamango";
import { BUY_UPGRADE, OPEN_CRATE, REQUEST_PROGRESS, ROUND_COMPLETE, SELECT_ALGORITHM } from "./shared/commands";
import { buyUpgrade, openCrate, selectAlgorithm } from "./server/actions";
import { endLeaderboardSession, startLeaderboardSession, tickLeaderboards } from "./server/leaderboards";
import { claimRound, issueRound, settleClaims, tickClaims } from "./server/rounds";
import { closeSession, getSession, openSession, serverNow, takeToken, tickPersistence } from "./server/sessions";
import type { Session } from "./server/sessions";
import { sendState } from "./server/sync";

/** Minimum seconds between unsolicited resyncs (stale claims, repeated progress requests). */
const RESYNC_INTERVAL = 1;

function asId(value: unknown): string {
    return typeof value === "string" ? value.slice(0, 32) : "";
}

function asNumber(value: unknown): number {
    return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

/**
 * Looks up the session for a request and applies the rate limit. Requests never create sessions
 * (only onPlayerJoin does), so players without one are ignored; the client keeps retrying.
 */
function sessionFor(playerId: number | undefined, now: number): Session | undefined {
    const session = getSession(playerId);
    if (!session || !takeToken(session, now)) return undefined;
    return session;
}

function resync(session: Session, now: number): void {
    if (now - session.lastResync < RESYNC_INTERVAL) return;
    session.lastResync = now;
    sendState(session);
}

J.onPlayerJoin((playerId, persistentData) => {
    const now = serverNow();
    const session = openSession(playerId, now, persistentData);
    if (!session.round) issueRound(session, now);
    startLeaderboardSession(session, now);
    sendState(session);
});

J.onPlayerLeave((playerId) => {
    const now = serverNow();
    const session = getSession(playerId);
    try {
        // Rounds that are already due are paid before the final write.
        if (session) settleClaims(session, now);
    } catch (error) {
        console.error(`[sorting-sim] settling claims for player ${playerId} failed:`, error);
    }
    // Credits the last playtime and pushes final scores; closeSession then writes the save.
    endLeaderboardSession(playerId, now);
    closeSession(playerId, now);
});

J.onGameTick(() => {
    const now = serverNow();
    tickClaims(now);
    tickLeaderboards(now);
    tickPersistence(now);
});

J.net.listen(REQUEST_PROGRESS, (_data, playerId) => {
    const now = serverNow();
    const session = sessionFor(playerId, now);
    if (!session) return;
    resync(session, now);
});

J.net.listen(ROUND_COMPLETE, (data, playerId) => {
    const now = serverNow();
    const session = sessionFor(playerId, now);
    if (!session) return;
    // A stale id means the client is out of step (e.g. its round was replaced); resend the current round.
    if (claimRound(session, asNumber(data?.roundId), now) === "stale") resync(session, now);
});

J.net.listen(BUY_UPGRADE, (data, playerId) => {
    const now = serverNow();
    const session = sessionFor(playerId, now);
    if (!session) return;
    sendState(session, { result: buyUpgrade(session, asNumber(data?.reqId), asId(data?.id), now) });
});

J.net.listen(OPEN_CRATE, (data, playerId) => {
    const now = serverNow();
    const session = sessionFor(playerId, now);
    if (!session) return;
    sendState(session, { result: openCrate(session, asNumber(data?.reqId), asId(data?.boxId), now) });
});

J.net.listen(SELECT_ALGORITHM, (data, playerId) => {
    const now = serverNow();
    const session = sessionFor(playerId, now);
    if (!session) return;
    sendState(session, { result: selectAlgorithm(session, asNumber(data?.reqId), asId(data?.id), now) });
});
