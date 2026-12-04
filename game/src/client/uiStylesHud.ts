import { BANNER_FRACTION, BOARD_BOTTOM, HEADER_HEIGHT } from "./layout";

/** Base tokens, chunky buttons, header HUD, popups, toast and shuffle. */
export const HUD_CSS = `
#ss-root {
  --ink: #1b1036;
  --font: "Fredoka", "Baloo 2", "Nunito", Quicksand, "Arial Rounded MT Bold", "Segoe UI", system-ui, sans-serif;
  --stroke: 0 2px 0 var(--ink), 2px 0 0 var(--ink), -2px 0 0 var(--ink), 0 -2px 0 var(--ink),
    1.5px 1.5px 0 var(--ink), -1.5px 1.5px 0 var(--ink), 1.5px -1.5px 0 var(--ink), -1.5px -1.5px 0 var(--ink);
  --stroke-sm: 0 1px 0 var(--ink), 1px 0 0 var(--ink), -1px 0 0 var(--ink), 0 -1px 0 var(--ink),
    1px 1px 0 var(--ink), -1px 1px 0 var(--ink), 1px -1px 0 var(--ink), -1px -1px 0 var(--ink);
  --rainbow: linear-gradient(90deg, #ff5fa2, #ffd23f, #7dff8f, #4cc9ff, #c38bff);
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 60;
  color: var(--ink);
  font-family: var(--font);
  font-weight: 600;
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}
#ss-root * { box-sizing: border-box; }
#ss-root button { font-family: inherit; }
.ss-hidden { display: none !important; }
.ss-tint {
  --c-dark: color-mix(in srgb, var(--c) 58%, #1b1036);
  --c-light: color-mix(in srgb, var(--c) 40%, #ffffff);
}

/* ---------- chunky buttons ---------- */
.ss-btn {
  --b: #3ee06b;
  --bd: #1e9e46;
  position: relative;
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1px;
  min-width: 104px;
  min-height: 46px;
  padding: 7px 14px;
  border: 3px solid var(--ink);
  border-radius: 16px;
  background: linear-gradient(180deg, color-mix(in srgb, var(--b) 70%, #fff) 0%, var(--b) 50%, var(--bd) 100%);
  color: #fff;
  font: 700 16px/1 var(--font);
  letter-spacing: 0.03em;
  text-shadow: var(--stroke-sm);
  box-shadow: 0 5px 0 var(--ink), inset 0 -4px 0 rgba(0, 0, 0, 0.16), inset 0 3px 0 rgba(255, 255, 255, 0.45);
  cursor: pointer;
  pointer-events: auto;
  white-space: nowrap;
  transition: transform 0.18s cubic-bezier(0.34, 1.8, 0.5, 1), box-shadow 0.18s ease;
}
.ss-btn:hover:not(:disabled) {
  transform: translateY(-3px) scale(1.04);
  box-shadow: 0 8px 0 var(--ink), inset 0 -4px 0 rgba(0, 0, 0, 0.16), inset 0 3px 0 rgba(255, 255, 255, 0.45);
}
.ss-btn:active:not(:disabled) {
  transform: translateY(4px) scale(0.97);
  box-shadow: 0 1px 0 var(--ink), inset 0 -2px 0 rgba(0, 0, 0, 0.16), inset 0 3px 0 rgba(255, 255, 255, 0.45);
  transition-duration: 0.05s;
}
.ss-btn:disabled { cursor: default; }
.ss-btn-blue { --b: #4cc9ff; --bd: #1f8fd1; }
.ss-btn-yellow { --b: #ffd23f; --bd: #e08e00; }
.ss-btn-pink { --b: #ff5fa2; --bd: #d02f74; }
.ss-btn-gray { --b: #b3aed0; --bd: #7c7699; }
.ss-btn-owned {
  --b: #9af5cf;
  --bd: #45c993;
  box-shadow: 0 3px 0 var(--ink), inset 0 3px 0 rgba(255, 255, 255, 0.45);
}
.ss-btn.cant { --b: #ff7b7b; --bd: #c93a3a; }
.ss-btn.soon { --b: #ffd23f; --bd: #e08e00; }
.ss-btn.soon .ss-btn-cost::after { content: " ⏳"; font-size: 0.7em; }
.ss-btn.nope { animation: ss-nope 0.42s cubic-bezier(0.3, 1.5, 0.5, 1); }
.ss-btn-price .ss-btn-label { font-size: 11px; opacity: 0.95; letter-spacing: 0.1em; }
.ss-btn-cost { font-size: 18px; font-weight: 700; }
.ss-btn.pending { cursor: progress; }
.ss-btn.pending > * { opacity: 0.25; }
.ss-btn.pending::after {
  content: "";
  position: absolute;
  left: 50%;
  top: 50%;
  width: 20px;
  height: 20px;
  margin: -10px 0 0 -10px;
  border-radius: 50%;
  border: 4px solid #fff;
  border-top-color: var(--ink);
  animation: ss-spin 0.6s linear infinite;
}

/* ---------- tier chip ---------- */
.ss-tier-chip {
  display: inline-block;
  padding: 2px 9px;
  border: 2px solid var(--ink);
  border-radius: 99px;
  background: var(--c, #b3aed0);
  color: #fff;
  font: 700 11px/1.3 var(--font);
  letter-spacing: 0.08em;
  text-transform: uppercase;
  text-shadow: var(--stroke-sm);
  white-space: nowrap;
}
.ss-tier-chip.ss-glow { background: var(--rainbow); }

/* ---------- header ---------- */
.ss-head {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  padding: 12px var(--side-reserve) 0 16px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: start;
  gap: 12px;
  pointer-events: none;
}
.ss-head-left { min-width: 0; display: flex; justify-content: flex-start; }
.ss-head-right { min-width: 0; display: flex; justify-content: flex-end; gap: 8px; }

.ss-algo-badge {
  display: flex;
  align-items: center;
  gap: 10px;
  max-width: 100%;
  min-width: 0;
  padding: 6px 14px 6px 6px;
  border: 3px solid var(--ink);
  border-radius: 18px;
  background: linear-gradient(180deg, var(--c-light, #ddd), var(--c, #bbb));
  box-shadow: 0 5px 0 var(--ink), inset 0 3px 0 rgba(255, 255, 255, 0.45);
  pointer-events: auto;
}
.ss-algo-badge.bump { animation: ss-bump 0.45s cubic-bezier(0.3, 1.8, 0.5, 1); }
.ss-algo-badge.ss-glow { box-shadow: 0 5px 0 var(--ink), 0 0 0 3px #fff, 0 0 18px 4px var(--c); }
.ss-algo-icon {
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  display: grid;
  place-items: center;
  border: 3px solid var(--ink);
  border-radius: 12px;
  background: #fff;
  color: var(--c-dark, var(--ink));
  font: 700 22px/1 var(--font);
}
.ss-algo-text { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.ss-algo-name {
  font: 700 17px/1.1 var(--font);
  color: #fff;
  text-shadow: var(--stroke-sm), 0 2px 0 var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ss-algo-line { display: flex; align-items: center; gap: 6px; min-width: 0; }
.ss-algo-badge .ss-tier-chip { background: #fff; color: var(--c-dark); text-shadow: none; }
.ss-algo-payout {
  padding: 2px 8px;
  border-radius: 99px;
  background: var(--ink);
  color: #ffe36e;
  font: 700 11px/1.3 var(--font);
  white-space: nowrap;
}

.ss-money-wrap { position: relative; display: flex; flex-direction: column; align-items: center; }
.ss-money {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 22px 6px 7px;
  border: 4px solid var(--ink);
  border-radius: 999px;
  background: linear-gradient(180deg, #8dff9c, #36d65e 55%, #20a548);
  box-shadow: 0 6px 0 var(--ink), inset 0 -5px 0 rgba(0, 0, 0, 0.14), inset 0 4px 0 rgba(255, 255, 255, 0.5);
}
.ss-money.bump { animation: ss-bump 0.32s cubic-bezier(0.3, 1.8, 0.5, 1); }
.ss-money.jackpot { animation: ss-jackpot 0.75s cubic-bezier(0.3, 1.6, 0.5, 1); }
.ss-money.jackpot .ss-coin { animation: ss-coin-flip 0.75s ease-out; }
.ss-coin {
  width: 38px;
  height: 38px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border: 3px solid var(--ink);
  border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, #fff7b8, #ffd23f 45%, #f0a000);
  box-shadow: inset 0 -3px 0 rgba(0, 0, 0, 0.18);
  color: #a35f00;
  font: 700 22px/1 var(--font);
}
.ss-money-value {
  font: 700 clamp(28px, 3.3vw, 40px)/1 var(--font);
  color: #fff;
  text-shadow: var(--stroke), 0 4px 0 var(--ink);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.ss-status {
  margin-top: 7px;
  padding: 2px 12px;
  border: 3px solid var(--ink);
  border-radius: 99px;
  background: #fff;
  box-shadow: 0 3px 0 var(--ink);
  font: 700 12px/1.3 var(--font);
  letter-spacing: 0.14em;
  color: var(--ink);
}
.ss-status.sorted { background: #ffd23f; animation: ss-wiggle 0.5s ease-in-out infinite alternate; }

.ss-pops { position: absolute; left: 50%; top: 96px; width: 0; height: 0; pointer-events: none; z-index: 2; }
.ss-pop {
  position: absolute;
  left: 0;
  top: 0;
  opacity: 0;
  white-space: nowrap;
  font: 700 22px/1 var(--font);
  color: #8dff9c;
  text-shadow: var(--stroke), 0 4px 0 var(--ink);
  transform: translate(-50%, 0);
}
.ss-pop.go { animation: ss-pop-rise 0.95s cubic-bezier(0.2, 1.2, 0.4, 1) forwards; }
.ss-pop.big { font-size: 36px; color: #ffd23f; }
.ss-pop.big.go { animation: ss-pop-big 1.4s cubic-bezier(0.2, 1.4, 0.4, 1) forwards; }
.ss-pop.neg { color: #ff8a8a; top: -40px; }
.ss-pop.neg.go { animation: ss-pop-fall 1s ease-out forwards; }

.ss-head-stats { display: flex; gap: 6px; flex-wrap: wrap; justify-content: flex-end; }
.ss-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 11px 4px 7px;
  border: 3px solid var(--ink);
  border-radius: 99px;
  background: #fff;
  box-shadow: 0 3px 0 var(--ink);
  font: 700 14px/1.2 var(--font);
  white-space: nowrap;
  pointer-events: auto;
}
.ss-chip-ico { font-size: 13px; }

.ss-nav { display: none; gap: 7px; }
.ss-nav-btn {
  width: 46px;
  height: 46px;
  display: grid;
  place-items: center;
  border: 3px solid var(--ink);
  border-radius: 15px;
  background: linear-gradient(180deg, var(--c-light), var(--c));
  box-shadow: 0 4px 0 var(--ink), inset 0 3px 0 rgba(255, 255, 255, 0.45);
  font-size: 21px;
  cursor: pointer;
  pointer-events: auto;
  transition: transform 0.18s cubic-bezier(0.34, 1.8, 0.5, 1);
}
.ss-nav-btn:hover { transform: translateY(-3px) rotate(-4deg) scale(1.06); }
.ss-nav-btn:active { transform: translateY(3px) scale(0.94); transition-duration: 0.05s; }

/* ---------- shuffle ---------- */
.ss-shuffle {
  position: absolute;
  /* Mirrors bars.ts: SORTED! banner sits at BANNER_FRACTION of the board height. */
  top: calc(${HEADER_HEIGHT}px + (100vh - ${HEADER_HEIGHT + BOARD_BOTTOM}px) * ${BANNER_FRACTION} + 104px);
  left: calc((100vw - var(--side-reserve)) / 2);
  transform: translateX(-50%);
  display: none;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  z-index: 62;
  pointer-events: none;
}
.ss-shuffle.show { display: flex; animation: ss-center-in 0.45s cubic-bezier(0.3, 1.7, 0.5, 1); }
.ss-shuffle-btn { min-height: 52px; padding: 8px 28px; font-size: 20px; }
.ss-shuffle-sub {
  font: 700 12px/1 var(--font);
  letter-spacing: 0.08em;
  color: #fff;
  text-shadow: var(--stroke-sm);
}

/* ---------- toast ---------- */
.ss-toast {
  position: absolute;
  top: ${HEADER_HEIGHT + 6}px;
  left: calc((100vw - var(--side-reserve)) / 2);
  transform: translateX(-50%);
  max-width: min(520px, calc(100vw - 32px));
  padding: 9px 18px;
  border: 3px solid var(--ink);
  border-radius: 18px;
  background: #2b1a62;
  box-shadow: 0 5px 0 var(--ink), inset 0 0 0 2px var(--tc, #4cc9ff);
  color: var(--tc, #fff);
  font: 700 15px/1.3 var(--font);
  text-align: center;
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  z-index: 75;
}
.ss-toast.show { opacity: 1; visibility: visible; animation: ss-center-in 0.45s cubic-bezier(0.3, 1.7, 0.5, 1); }
`;
