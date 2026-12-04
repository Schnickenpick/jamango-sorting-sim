# Sorting Sim (Jamango): Project Rules

## Your role: director, not builder
- Your main job is **directing** the work: break tasks down, delegate the building to subagents, review what they return, and keep the overall picture consistent. Write code yourself only for small, quick edits where a handoff would cost more than doing it.
- Use subagents (Agent tool) for implementation, research, and review. Choose the **model** and **reasoning effort** per task based on what it needs:
  - **haiku / low**: mechanical work like renames, copy and text tweaks, simple lookups, or reformatting.
  - **sonnet / medium**: normal feature work, UI panels, bug fixes with a clear cause, or contained refactors.
  - **opus / high**: game-economy and balance design, tricky bugs, cross-cutting refactors, persistence and networking changes, or reviewing someone else's work.
  - Use max effort only for really hard problems. Don't overspend on simple tasks.
- Give each subagent a self-contained brief: the goal, the files involved, the constraints (point it to `game/CLAUDE.md` for engine rules), and what "done" looks like. Run independent tasks in parallel.
- **Verify before reporting.** Read the diffs that come back and check them against the engine rules and this file. Don't pass a subagent's claims to the user unchecked.
- Commit or push only when the user asks.

## The game
An incremental/idle **sorting-algorithm simulator** built on the Jamango engine (browser-based, multiplayer-capable voxel engine; this game is basically a 2D UI game). Cartoony, candy-purple UI.
- A row of bars (12–80) is shuffled and sorted step by step by the **active algorithm**, drawn on the UI canvas (`client/bars.ts`).
- Each bar **pays money when it locks into its sorted spot**. Finishing a round adds a solve bonus, then a celebration plays and the next round starts.
- **Upgrades** (U): 8 upgrades, each boosting one stat (bars, payout or speed) through `effect` add/mul/exp. Some unlock via `unlockAt`. Stats come only from `computeStats()`.
- **Crate shop** (B): 8 crates (Wooden to Void) with per-tier odds, opened via a staged reel animation (`client/caseOpening.ts` + `uiCaseFx.ts`). Duplicates or a full collection give a refund.
- **Algorithms** (A): 21 sorts across 8 tiers (common, rare, epic, legendary, mythic, exotic, divine, secret), written as deterministic generators yielding compare/swap/set ops (`shared/algorithms.ts`).
- Balance target: a few hours to reach the secret tier.

## Code map (`game/src`)
- `client.ts` / `server.ts` are thin entry points.
- **Server is authoritative** (`server/`):
  - `sessions.ts`: in-memory saves, throttled persistence and the rate limit.
  - `rounds.ts`: issues rounds (seed, bar count, algorithm), counts ops, pays claims after a time bound.
  - `actions.ts`: validates upgrades, crates and algorithm selection.
  - `sync.ts`: sends the state snapshot.
  - `leaderboards.ts`: accrues `playtime` from session time and pushes the 3 leaderboard scores (cases, money, playtime) from the save, throttled to every 30s per player plus on leave.
- **Client:**
  - `client/game.ts` is a facade over `state.ts` (state + display values), `round.ts` (round animation + claims), `actions.ts` (requests + pending) and `net.ts` (applies server snapshots).
- **UI:**
  - `client/ui*.ts` holds the DOM UI and styles (split into `uiStyles*.ts`).
  - `bars.ts` and `uiCanvasBg.ts` handle canvas rendering.
- **Shared:**
  - `config.ts`: tiers, upgrades, crates, `computeStats`.
  - `economy.ts`: payout and speed formulas, timing tolerance, celebration timing.
  - `crates.ts`: crate roll rules. `rng.ts`: seeded PRNG.
  - `save.ts`: `sanitizeSave`. `commands.ts`: network commands.
  - `leaderboards.ts`: board ids (all "highest"), `boardScore`, `formatPlaytime`. The client reads boards directly (`client/leaderboards.ts`: cached, at most every 15s, only while the 🏆 modal in `client/uiLeaderboard.ts` is open).

## Rules and notes
- **Engine rules live in `game/CLAUDE.md`**, along with `game/node_modules/jamango/{api.ts,README.md,HUD-PATTERN.md}`. `DOCU.md` at the root is the full Jamango API reference. Follow them: no setTimeout/setInterval, all logic inside `J.on*` hooks, no innerHTML in tick, vanilla DOM only, and target low-end devices.
- **Known engine pitfall: `window` is `undefined` in Jamango scripts.** Accessing `window.devicePixelRatio`, `window.innerWidth` or `window.matchMedia` crashes the hook with `Error in hook: Cannot read properties of undefined (reading 'devicePixelRatio')`, and the whole UI breaks. `document` works.
  - Never touch `window.*`.
  - The UI canvas is already DPR-scaled by the engine. If you need the ratio for an offscreen cache, read `ctx.getTransform().a`.
  - Use element sizes (`clientWidth`) instead of `innerWidth`.
  - Guard any other browser global with `typeof X !== "undefined"`.
  - Subagents doing UI work must be told this.
- `game/` is synced to the Jamango browser editor, which writes `game/CLAUDE.md`, `AGENTS.md`, and the other rules files plus `node_modules/jamango` itself. **Don't put project rules there.** Put them in this file.
- **Never trust the client.** Every economy change must happen on the server via a validated request command. The client may only show optimistic values (`displayMoney`) that settle to the server state.
- Algorithms must stay deterministic and always terminate. The server replays them (`countSortOps`) for the anti-cheat timing check.
- Client and server must share timing and economy formulas through `shared/economy.ts`, never duplicated constants.
- Save format changes must stay backward-compatible through `sanitizeSave` (`shared/save.ts`). Bump `v` and migrate if needed.
- Balance numbers live in `shared/config.ts`. Change them there, not inline.
- Commit messages should be clear and descriptive.
