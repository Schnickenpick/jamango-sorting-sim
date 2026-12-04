import * as J from "jamango";
import { renderBars } from "./client/bars";
import { closePanel, closeReveal, initGame, setPanel, state, tickGame } from "./client/game";
import { initNet, tickNet } from "./client/net";
import { handleUiEscape, initUI, isUIReady, syncUI } from "./client/ui";
import { closeLeaderboard } from "./client/uiLeaderboard";

function isLocalPlayer(playerId: number | undefined): boolean {
    return playerId !== undefined && playerId === J.getLocalPlayer();
}

J.onGameStart(() => {
    initGame();
    initNet();
    initUI();
    J.setCursor("default");
});

J.onGameRender((dt) => {
    if (!isUIReady() && J.uiElement) initUI();
    syncUI(dt);
});

J.onGameTick((dt) => {
    tickGame(dt);
    tickNet(dt);
});

J.onGameUiCanvas((ctx, width, height, dt, time) => {
    renderBars(ctx, width, height, dt, time);
});

J.onControlPress("KeyU", (playerId) => {
    if (!isLocalPlayer(playerId)) return;
    closeLeaderboard();
    setPanel("upgrades");
});

J.onControlPress("KeyB", (playerId) => {
    if (!isLocalPlayer(playerId)) return;
    closeLeaderboard();
    setPanel("shop");
});

J.onControlPress("KeyA", (playerId) => {
    if (!isLocalPlayer(playerId)) return;
    closeLeaderboard();
    setPanel("algorithms");
});

J.onControlPress("Escape", (playerId) => {
    if (!isLocalPlayer(playerId)) return;
    if (handleUiEscape()) return; // crate overlay (skip reel, then close result) or leaderboard modal
    if (state.ui.reveal) {
        closeReveal();
    } else if (state.ui.sideOpen) {
        closePanel();
    }
});
