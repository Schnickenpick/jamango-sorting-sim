import * as J from "jamango";
import { REQUEST_PROGRESS, SAVE_PROGRESS, SYNC_PROGRESS } from "../shared/commands";
import { applySave, state, toSaveData } from "./game";

const SAVE_INTERVAL = 4;
const REQUEST_INTERVAL = 1.1;
const MAX_REQUESTS = 5;

let received = false;
let requestTimer = 0;
let requestCount = 0;
let saveTimer = 0;
let unlisten: (() => void) | null = null;

export function initPersistence(): void {
    received = false;
    requestTimer = 0;
    requestCount = 0;
    saveTimer = 0;

    if (unlisten) unlisten();
    unlisten = J.net.listen(SYNC_PROGRESS, (data) => {
        if (received) return;
        received = true;
        applySave(data.save);
    });
}

export function tickPersistence(dt: number): void {
    if (!state.ready) return;

    if (!state.saveLoaded) {
        requestTimer += dt;
        if (requestTimer >= REQUEST_INTERVAL && requestCount < MAX_REQUESTS) {
            requestTimer = 0;
            requestCount++;
            J.net.send(REQUEST_PROGRESS, {});
        } else if (requestCount >= MAX_REQUESTS && requestTimer >= 2.5) {
            // Nothing came back (e.g. offline or a fresh save). Continue with defaults.
            state.saveLoaded = true;
        }
        return;
    }

    if (!state.dirty) {
        saveTimer = 0;
        return;
    }

    saveTimer += dt;
    if (saveTimer < SAVE_INTERVAL) return;
    saveTimer = 0;
    state.dirty = false;
    J.net.send(SAVE_PROGRESS, { save: toSaveData() });
}
