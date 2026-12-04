# Jamango Game Project Overview
<!-- jamango-ai-context v1.0 -->

- You are working on a multiplayer, browser-based game built with the Jamango Engine & API.
- Import the API with: `import * as J from "jamango"`.
- API reference: node_modules/jamango/api.ts
- Patterns & UI guide: node_modules/jamango/README.md
- Always-visible UI pattern (HUDs, leaderboards, kill feeds): node_modules/jamango/HUD-PATTERN.md
- Asset IDs for this world: node_modules/jamango/assets.ts

## Core Concepts
Jamango is a voxel-based multiplayer game engine. Positions are in block units — [1, 2, 1] = 1 block right, 2 up, 1 forward.

- **Blocks**: Blocks exist on a voxel grid. Blocks can be placed, removed, and sculpted.
- **Entities**: Everything in the world that isn't a block is an entity — Props, Characters and Areas are all entities.
- **Props**: Built from block structures in the editor. Can move, scale, rotate, have physics, have traits. Can be spawned client-side (local only) or server-side (synced).
- **Characters**: Players and NPCs. Emotes, animations, movement. Animation speed can be changed while playing, and negative speeds play backwards. Server only for spawning in current engine.
- **Areas**: Invisible collision volumes (box/sphere). Engine-optimized — generally prefer over manual distance checks.
- **Ribbons**: Client-only path geometry with procedural arrows. Numeric ribbon IDs are not entity IDs; ribbons have no transforms, traits, physics, scene-tree nodes, or networking.
- **Traits**: Data attached to any entity/area/block/world. Auto-sync to all clients via setTrait(). Added via wrench tool in editor.
- **Commands**: Typed network messages (net.defineCommand) for client↔server communication.

## Project Structure
- src/client.ts — Client entry point (UI, input, visuals, audio, particles, client-based game logic)
- src/server.ts — Server entry point (game state, spawning, validation, persistence, server-based game logic)
- src/shared/ — Traits (shared/traits.ts), commands (shared/commands.ts), constants, helpers
- Shared modules can branch on `J.net.isServer`.
- Systems follow init()/tick(dt) pattern, registered in onGameStart/onGameTick
- Keep src/client.ts and src/server.ts as lightweight entry points, rather than nesting logic.
- Keep files small and ideally focused on a single responsibility

## Networking: Client vs Server
- Movement is client-authoritative, and character/player position is automatically synced with server
- Moving characters (including players) needs to be performed on the client (e.g. setEntityPosition() for character to teleport)

| What | Client | Server |
|------|--------|--------|
| Props | Local-only (not visible to others) | Synced to all players |
| Characters | Cannot spawn | Required |
| Blocks | Synced automatically (same as server) | Synced to all players |
| Particles | Client only (J.spawnParticles or prop-based) | Cannot spawn |
| Ribbons | Required (local visual only) | Cannot create |
| UI | Required (J.uiElement / J.onGameUiCanvas) | N/A |

- Client: UI, input, visuals, player movement/velocity/teleportation, local-only props, particles
- Server: Game state, scoring, spawning characters/blocks, leaderboards, persistence
- Minimize server load & favor client logic where feasible.
- Network traffic should not exceed 30kb per player per second.
- Shared code must not have side effects on import.

## Traits
- Traits can be defined anywhere based on creator preference.
- Traits should be the preferred way to attach data to entities.
- It is recommended to define traits in src/shared/traits.ts and use J.schema (not generic type params):

```
const PlayerHealthTrait = J.defineTrait("PlayerHealth");  // code-only
const BouncyTrait = J.defineTrait("Bouncy",   // editor-visible once creator uses wrench tool - makes it easy for creator to add trait in-world
  J.schema.object({ force: J.schema.number({ defaultValue: 10, label: "Force" }) }),
  { name: "Bouncy", description: "Bounces entities", color: "#ffe100", icon: "🦘" });
```

- Auto-sync to all clients on setTrait(). Sync is batched per tick.
- To appear in editor wrench: MUST have J.schema + metadata AND be imported in client.ts

## Commands
Commands are the ONLY way to communicate between client and server.
Define commands in shared, then use net.send (or net.sendToAll) and net.listen on either side:
```
export const BUY = net.defineCommand<{ key: string }>("buy");
net.listen(BUY, (data, playerId) => { ... });
net.send(BUY, { key: "sword" });
```

## UI
- Two ways to draw UI, both client-only and both on the smooth interpolated render timer: HTML elements updated in J.onGameRender, or canvas drawing in J.onGameUiCanvas (2D context in CSS pixels — DPI handled by the engine — cleared each frame, composited into the game canvas).
- Canvas UI interactivity: J.getPointer() polls the mouse/primary-touch in the same CSS-pixel space (x, y, isDown, justPressed, justReleased, locked, touch) — hit-test rects against it; skip hit-testing while `locked`.
- HTML UI mounts under J.uiElement (can be undefined — always check). Vanilla DOM only, NO frameworks.
- One UI entry point: initialize all UI from a single function (e.g., initUI()) called in client.ts. UI modules export init/update functions — they should NOT append to the DOM on import.
- Pointer lock is enabled by default. For interactive panels (shops, inventory), release with `J.setPointerLock("unlocked")` and restore gameplay with `J.setPointerLock("auto")` — this keeps the engine's click-to-lock in sync (don't call `document.exitPointerLock()` / `requestPointerLock()` directly). Use `J.setCursor(css)` to style the cursor over the game area.
- For a game that wants a cursor at all times, `J.setMouseMode("pointerFree")` keeps gameplay live while only steering the camera on right-button hold (the right button then no longer fires the item's secondary). Desktop only.
- Mobile: hide built-in controls with `J.setUISettings({ mobileRightButtons: false, mobileInteractButton: false, mobileEmoteButton: false })`
- Avoid duplicate DOM: check if elements exist before creating. Use keyed `<style>` tags to prevent duplicate stylesheets.
- World-space UI (waypoints, labels): J.getScreenPosition() gives screen coordinates — position DOM elements with absolute left/top, or draw at that point in the canvas overlay.
- See README.md for full UI guide with component patterns and examples.
- For always-visible HTML UI (HUDs, leaderboards, kill feeds, ammo counters): follow HUD-PATTERN.md. Build the DOM once, store refs, use `textContent` with a last-value cache, drive animations via CSS `@keyframes` toggled by class. NEVER write `innerHTML` inside `onGameTick`, NEVER recompute scale/opacity in JS per tick, NEVER use `filter: drop-shadow` (use `text-shadow`).

## Player Input
- Use J.onControlPress/J.onControlRelease for key bindings, not raw DOM events. Key capture is client-side; handlers fire on client and host.
- Keys are physical KeyboardEvent.code values relative to a US QWERTY keyboard, so they work on every layout. Common codes: letters KeyA to KeyZ, digits Digit0 to Digit9, function F1 to F12, arrows ArrowUp/ArrowDown/ArrowLeft/ArrowRight, modifiers Shift/Control/Alt/Meta, plus Space, Enter, Tab, Escape, Backspace, Delete, Backquote, Minus, Equal, BracketLeft, BracketRight, Semicolon, Quote, Comma, Period, Slash, and Numpad0 to Numpad9. Combos join with "+" like "Control+KeyB".
- J.getCharacterInput(playerId) returns continuous input state (movement, camera, joystick).
- Key bindings don't work on mobile. For cross-platform actions, extract the logic into a shared function and call it from both the key binding and a mobile UI button:
```
function useAbility() { /* action logic */ }
J.onControlPress("KeyQ", () => useAbility());     // desktop
myButton.addEventListener("pointerdown", () => useAbility()); // mobile UI button (inside J.uiElement)
```

## Code Execution
- Code runs in BOTH edit and play mode. J.on* hooks only fire in play mode.
- ALL gameplay logic MUST be inside hooks (onGameStart, onGameTick, etc.). Code outside hooks runs during editing.
- Module-scope constants and defineTrait() are OK outside hooks.
- Do NOT use setInterval/setTimeout — use J.onGameTick with time checks instead. The engine cannot clean up timers between mode switches.
- console.log appears in the IN-GAME CHAT, however it also appears in the browser dev console where it is more feature full (searchable, collapsible, etc.). Recommend for debugging.
- If a script fails to compile, the engine keeps running the last successfully compiled version. Check the browser dev console for compilation errors.
- Runtime errors in scripts are caught and shown as red messages in the browser dev console.

## Performance
- Jamango runs in the browser and targets low-end devices (Chromebooks). Be conscious of performance bottlenecks.
- Avoid heavy computation in onGameTick — it runs every frame on every client.
- Minimize DOM updates in UI — only re-render when values change.
- Use areas for collision detection instead of manual distance checks (engine-optimized).

## Physics & Data
- Positions are BLOCK UNITS, not meters.
- Always use dt — timestep is variable (max 0.1s).
- Movement is client-sided. addEntityVelocity or setEntityVelocity for characters should happen on client.
- Use areas for collision detection, not manual distance checks in onGameTick.
- Persistent data: per-player-per-world. Play mode and edit mode have SEPARATE storage.
- Visual offset/quaternion/scale and setEntityOutline are client-only cosmetics separate from physics.
- Call `J.setRagdoll(id, true)` on the runtime that simulates the character. `false` restores normal movement.
- After enabling, call `J.addRagdollImpulse(id, origin, radius, impulse)` on that same runtime to push the ragdoll outward from a world-space origin.

## Camera
- Use the default Jamango camera where possible. The camera is one distance in world units, 0 = first person, anything else = third person. Players zoom with the scroll wheel (pinch on touch); setCameraDistanceRange(min, max) limits that range, setCameraDistance(d) sets it now, setCameraOffset(right, up) shifts the orbit point for an over-the-shoulder view. setCameraFree() can detach for cinematics but is experimental; setLocalPlayerCamera() reattaches.

## Leaderboards
- Define with J.leaderboards.defineLeaderboard() in shared code. Set scores on server with setPlayerScore (integer scores only). API is async (returns Promises). Scores persist across sessions. Modes: "lowest" (time trials) or "highest" (score chase). See README.md for full example.

## Rewarded ads and purchases
- Define world products with J.defineWorldProduct() in shared code. They are unrelated to the Jamango shop's products. The server copies name, description and price into each purchase.
- client.ts: call J.showRewardedAd(product) only for a product defined without a price, and only from a player's click on your button, never on a timer, on death or several in a row. Hide the button while J.isRewardedAdAvailable() is false.
- client.ts: J.promptPurchase(product) opens Jamango's own dialog for the product's price.jtokens; a product defined without a price is only given for ads. Hide the "Buy" button while J.isPurchaseAvailable() is false.
- server.ts: give the product in J.onWorldProductReceived(product, (playerId) => ...) and save it with setPlayerPersistentData. Never give it from client.ts: a player can fake that.
- Something kept forever, like a VIP pass: set it in the player's save inside J.onWorldProductReceived.
- At most 50 rewarded ads per player per game per day. Keep every product reachable without ads too.

## Key API (see docs.md for full reference)
- Lifecycle: onGameStart, onGameTick, onGameRender, onPlayerJoin, onPlayerLeave
- Entities: spawnProp, spawnCharacter, removeEntity, getEntityPosition, setEntityPosition, setEntityOutline
- Traits: defineTrait, setTrait, getTrait, getAllWithTraits
- Commands: net.defineCommand, net.send, net.sendToAll, net.listen
- Physics: setEntityVelocity, addEntityImpulse, raycast, spawnBoxArea, spawnSphereArea
- Collisions: onEntityCollisionStart/End, onBlockCollisionStart/End
- Blocks: setBlock, setBlocks (batched, use for many blocks at once), getBlockShape, getBlockType
- UI: uiElement, onGameUiCanvas, getPointer, setCrosshair, setBlockSelector, getScreenPosition, setUISettings
- Ribbons: createRibbon, setRibbonGeometry, setRibbonStyle, setRibbonVisible, removeRibbon
- Audio: playSound, playSoundAtPosition, playSoundAtEntity, setSoundVolume, setSoundFilter, stopSound | Chat: sendChatMessage
- Persistent Data: getPlayerPersistentData, setPlayerPersistentData, leaderboards.defineLeaderboard, leaderboards.getPlayerScore, leaderboards.setPlayerScore, leaderboards.getTopScores, leaderboards.getScoresForPlayers
- Rewarded ads and purchases: defineWorldProduct, isRewardedAdAvailable, showRewardedAd, isPurchaseAvailable, promptPurchase, onWorldProductReceived

## Your Game
- AFK sorting simulator: a fully client-side GUI game drawn with `J.onGameUiCanvas` (bars/background) plus vanilla DOM under `J.uiElement` (HUD, modals, loot reveals).
- Bars are randomized each round and auto-sorted by the equipped algorithm. Compared/swapped bars flash white; every bar pays out the moment it locks into its final slot, then completed rounds flash every bar high-to-low and add a solve bonus before restarting.
- Three upgrades (bar count, money per bar, sort speed) and five loot crates that unlock ten algorithms across common → mythic tiers.
- Progress is stored per player with `J.getPlayerPersistentData` / `J.setPlayerPersistentData`; client requests/saves through commands in `src/shared/commands.ts`.
- Balance tuning lives in `src/shared/config.ts`; algorithm generators and metadata live in `src/shared/algorithms.ts`; central runtime state is `src/client/game.ts`.
