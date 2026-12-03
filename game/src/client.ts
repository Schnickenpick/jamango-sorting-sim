import * as J from "jamango";
import { renderBars } from "./client/bars";
import { closePanel, closeReveal, initGame, setPanel, state, tickGame } from "./client/game";
import { initPersistence, tickPersistence } from "./client/persistence";
import { initUI, isUIReady, syncUI } from "./client/ui";

function isLocalPlayer(playerId: number | undefined): boolean {
    return playerId !== undefined && playerId === J.getLocalPlayer();
}

J.onGameStart(() => {
    initGame();
    initPersistence();
    initUI();
    J.setCursor("default");
});

J.onGameRender(() => {
    if (!isUIReady() && J.uiElement) initUI();
    syncUI();
});

J.onGameTick((dt) => {
    tickGame(dt);
    tickPersistence(dt);
});

J.onGameUiCanvas((ctx, width, height, dt, time) => {
    renderBars(ctx, width, height, dt, time);
});

J.onControlPress("KeyU", (playerId) => {
    if (!isLocalPlayer(playerId)) return;
    setPanel("upgrades");
});

J.onControlPress("KeyB", (playerId) => {
    if (!isLocalPlayer(playerId)) return;
    setPanel("shop");
});

J.onControlPress("KeyA", (playerId) => {
    if (!isLocalPlayer(playerId)) return;
    setPanel("algorithms");
});

J.onControlPress("Escape", (playerId) => {
    if (!isLocalPlayer(playerId)) return;
    if (state.ui.reveal) {
        closeReveal();
    } else if (state.ui.sideOpen) {
        closePanel();
    }
});
