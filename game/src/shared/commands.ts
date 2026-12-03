import * as J from "jamango";
import type { SaveData } from "./types";

export const REQUEST_PROGRESS = J.net.defineCommand<Record<string, never>>("ss_request_progress");

export const SYNC_PROGRESS = J.net.defineCommand<{ save: SaveData | null }>("ss_sync_progress");

export const SAVE_PROGRESS = J.net.defineCommand<{ save: SaveData }>("ss_save_progress");
