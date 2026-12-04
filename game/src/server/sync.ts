import * as J from "jamango";
import { SYNC_STATE } from "../shared/commands";
import { cloneSave } from "../shared/save";
import type { StatePayload } from "../shared/types";
import type { Session } from "./sessions";

/** Sends the authoritative snapshot (save + current round) to the player, plus an optional payment/result. */
export function sendState(session: Session, extra: Pick<StatePayload, "paid" | "result"> = {}): void {
    if (!session.round) return;
    const payload: StatePayload = {
        save: cloneSave(session.save),
        round: { ...session.round.info },
    };
    if (extra.paid) payload.paid = extra.paid;
    if (session.parkedClaim) payload.parkedRoundId = session.parkedClaim.info.id;
    if (extra.result) payload.result = extra.result;
    J.net.send(SYNC_STATE, payload, session.playerId);
}
