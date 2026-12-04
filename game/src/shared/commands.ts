import * as J from "jamango";
import type { StatePayload } from "./types";

// Client -> server. Requests only: the server validates everything and owns the save.

export const REQUEST_PROGRESS = J.net.defineCommand<Record<string, never>>("ss_request_progress");

export const BUY_UPGRADE = J.net.defineCommand<{ reqId: number; id: string }>("ss_buy_upgrade");

export const OPEN_CRATE = J.net.defineCommand<{ reqId: number; boxId: string }>("ss_open_crate");

export const SELECT_ALGORITHM = J.net.defineCommand<{ reqId: number; id: string }>("ss_select_algorithm");

/** Sent when the client finished animating the round; the server checks the elapsed time and pays. */
export const ROUND_COMPLETE = J.net.defineCommand<{ roundId: number }>("ss_round_complete");

// Server -> client.

export const SYNC_STATE = J.net.defineCommand<StatePayload>("ss_sync_state");
