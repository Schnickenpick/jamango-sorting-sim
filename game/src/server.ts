import * as J from "jamango";
import { REQUEST_PROGRESS, SAVE_PROGRESS, SYNC_PROGRESS } from "./shared/commands";
import { sanitizeSave } from "./shared/save";
import type { SaveData } from "./shared/types";

type PersistentValue = Parameters<typeof J.setPlayerPersistentData>[1];

function persist(playerId: number, save: SaveData): void {
    J.setPlayerPersistentData(playerId, save as unknown as PersistentValue);
}

function loadSave(playerId: number): SaveData {
    const raw = J.getPlayerPersistentData(playerId);
    const save = sanitizeSave(raw);
    if (raw === undefined || raw === null) persist(playerId, save);
    return save;
}

J.onPlayerJoin((playerId) => {
    const save = loadSave(playerId);
    J.net.send(SYNC_PROGRESS, { save }, playerId);
});

J.net.listen(REQUEST_PROGRESS, (_data, playerId) => {
    if (playerId === undefined) return;
    J.net.send(SYNC_PROGRESS, { save: loadSave(playerId) }, playerId);
});

J.net.listen(SAVE_PROGRESS, (data, playerId) => {
    if (playerId === undefined) return;
    persist(playerId, sanitizeSave(data?.save));
});
