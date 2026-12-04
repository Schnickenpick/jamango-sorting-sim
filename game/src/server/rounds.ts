import { countSortOps } from "../shared/algorithms";
import { MONEY_CAP, ROUND_TIME_TOLERANCE, computeStats, minRoundSeconds, perBarFor, roundPayoutFor, stepsPerSecond } from "../shared/economy";
import { shuffledBars } from "../shared/rng";
import { allSessions, markDirty } from "./sessions";
import type { RoundState, Session } from "./sessions";
import { sendState } from "./sync";

/**
 * Income bound: the server issues every round (id + seed + bar count + algorithm) and
 * counts the algorithm's ops for that permutation. A round is only paid once the
 * step progress the player could have made since the round was issued reaches
 * ROUND_TIME_TOLERANCE x opCount. Progress is integrated piecewise so a mid-round
 * speed upgrade only speeds up the remaining part of the round.
 *
 * A claimed round is never lost when it is replaced (algorithm switch, crate auto-equip):
 * it is paid on the spot if due, otherwise parked with its own due time (see ParkedClaim).
 */

// Global, so ids never repeat within a server lifetime (even across rejoins).
let roundCounter = 0;

function randomSeed(): number {
    return Math.floor(Math.random() * 0x100000000) >>> 0;
}

/**
 * Starts a fresh round for the player's current bar count and active algorithm.
 * `keepSeed` re-uses the current permutation seed (algorithm switches), so switching
 * back and forth cannot be used to re-roll for an easy shuffle.
 * While a parked claim is outstanding the new round only starts accruing time once
 * that claim is due, so the two rounds' time never counts twice.
 */
export function issueRound(session: Session, now: number, keepSeed = false): void {
    const n = computeStats(session.save.upgrades).bars;
    const seed = keepSeed && session.round ? session.round.info.seed : randomSeed();
    const algo = session.save.active;
    const start = Math.max(now, session.parkedClaim?.dueAt ?? now);
    session.round = {
        info: { id: ++roundCounter, seed, n, algo },
        opCount: countSortOps(algo, shuffledBars(n, seed)),
        progressOps: 0,
        segStart: start,
        claimPending: false,
        issuedAt: start,
    };
}

function rateOf(session: Session, round: RoundState): number {
    return stepsPerSecond(round.info.n, session.save.upgrades, round.info.algo);
}

function progressAt(session: Session, round: RoundState, now: number): number {
    return round.progressOps + Math.max(0, now - round.segStart) * rateOf(session, round);
}

/** Folds the elapsed segment into progress. Call BEFORE changing anything that affects the step rate. */
export function accrueProgress(session: Session, now: number): void {
    const round = session.round;
    if (!round) return;
    round.progressOps = progressAt(session, round, now);
    // A round may start in the future (behind a parked claim); never move its start earlier.
    round.segStart = Math.max(round.segStart, now);
}

function isRoundDue(session: Session, round: RoundState, now: number): boolean {
    if (now - round.issuedAt < minRoundSeconds(round.info.n)) return false;
    return progressAt(session, round, now) >= round.opCount * ROUND_TIME_TOLERANCE;
}

/** Earliest time the round becomes due at the current step rate (same rule as isRoundDue). */
function dueTime(session: Session, round: RoundState, now: number): number {
    const minDue = round.issuedAt + minRoundSeconds(round.info.n);
    const remaining = round.opCount * ROUND_TIME_TOLERANCE - progressAt(session, round, now);
    if (remaining <= 0) return Math.max(now, minDue);
    const rate = rateOf(session, round);
    if (!(rate > 0)) return Infinity;
    return Math.max(minDue, Math.max(now, round.segStart) + remaining / rate);
}

/** Credits a finished round in full. Does not touch `session.round`. */
function creditRound(session: Session, info: RoundState["info"]): { roundId: number; amount: number } {
    const amount = roundPayoutFor(info.n, perBarFor(session.save.upgrades, info.algo));
    const save = session.save;
    save.money = Math.min(MONEY_CAP, save.money + amount);
    save.totalSorted += info.n;
    save.totalRounds += 1;
    markDirty(session);
    return { roundId: info.id, amount };
}

/** Pays the current round in full, then issues the next one. */
function payRound(session: Session, now: number): { roundId: number; amount: number } {
    const paid = creditRound(session, session.round.info);
    issueRound(session, now);
    return paid;
}

/** Pays the parked claim if it is due. Returns the payment (caller sends it) or null. */
function settleParked(session: Session, now: number): { roundId: number; amount: number } | null {
    const parked = session.parkedClaim;
    if (!parked || now < parked.dueAt) return null;
    session.parkedClaim = null;
    return creditRound(session, parked.info);
}

/**
 * Replaces the current round (algorithm switch, crate auto-equip). A claim on the old round is
 * paid now if due, otherwise parked and paid later by `tickClaims`. Payments are sent here with
 * the old round's id, so the client's claimed map reconciles; the caller sends its own snapshot.
 */
export function replaceRound(session: Session, now: number, keepSeed = false): void {
    const earlier = settleParked(session, now);
    if (earlier) sendState(session, { paid: earlier });

    const round = session.round;
    let paid: { roundId: number; amount: number } | null = null;
    if (round?.claimPending) {
        if (isRoundDue(session, round, now)) {
            paid = creditRound(session, round.info);
        } else if (!session.parkedClaim) {
            accrueProgress(session, now);
            const dueAt = dueTime(session, round, now);
            if (Number.isFinite(dueAt)) session.parkedClaim = { info: { ...round.info }, dueAt };
            else console.error(`[sorting-sim] player ${session.playerId}: round ${round.info.id} can never be due; claim dropped`);
        } else {
            // Unreachable for honest clients: a round issued behind a parked claim only starts once
            // that claim is due, so it can't be finished and claimed while the claim is still parked.
            console.error(`[sorting-sim] player ${session.playerId}: dropped claim on round ${round.info.id} (one already parked)`);
        }
    }
    issueRound(session, now, keepSeed);
    if (paid) sendState(session, { paid });
}

export type ClaimOutcome = "paid" | "pending" | "stale";

/** Handles "round complete". Early claims are parked and paid by `tickClaims` once due; duplicates are ignored. */
export function claimRound(session: Session, roundId: number, now: number): ClaimOutcome {
    if (session.parkedClaim && session.parkedClaim.info.id === roundId) return "pending";
    const round = session.round;
    if (!round || round.info.id !== roundId) return "stale";
    if (round.claimPending) return "pending";
    round.claimPending = true;
    if (!isRoundDue(session, round, now)) return "pending";
    sendState(session, { paid: payRound(session, now) });
    return "paid";
}

/** Pays claims whose time bound has been reached. Cheap: only claimed rounds are evaluated. */
export function tickClaims(now: number): void {
    for (const session of allSessions()) {
        const parked = settleParked(session, now);
        if (parked) sendState(session, { paid: parked });
        const round = session.round;
        if (!round?.claimPending || !isRoundDue(session, round, now)) continue;
        sendState(session, { paid: payRound(session, now) });
    }
}

/** Credits every claim that is already due without sending anything (the player is leaving). */
export function settleClaims(session: Session, now: number): void {
    settleParked(session, now);
    const round = session.round;
    if (round?.claimPending && isRoundDue(session, round, now)) {
        creditRound(session, round.info);
        round.claimPending = false;
    }
}
