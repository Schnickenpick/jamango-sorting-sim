import { SIDE_PANEL_BREAKPOINT, SIDE_PANEL_RESERVE, SIDE_PANEL_WIDTH } from "./layout";

export const UI_STYLE_ID = "ss-ui-style";

export const UI_CSS = `
#ss-root {
  --side-w: ${SIDE_PANEL_WIDTH}px;
  --side-reserve: ${SIDE_PANEL_RESERVE}px;
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 60;
  color: #f8fafc;
  font-family: Quicksand, "Segoe UI", system-ui, sans-serif;
  -webkit-user-select: none;
  user-select: none;
}
#ss-root * { box-sizing: border-box; }
#ss-root button { font-family: inherit; }

/* ---------- Top bar ---------- */
.ss-head {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  min-height: 78px;
  padding: 10px var(--side-reserve) 0 14px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: start;
  gap: 12px;
  pointer-events: none;
}
.ss-head-left { min-width: 0; display: flex; justify-content: flex-start; }
.ss-head-right { min-width: 0; display: flex; justify-content: flex-end; gap: 7px; }

.ss-algo-badge {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 8px 12px 8px 10px;
  border-radius: 12px;
  background: linear-gradient(160deg, rgba(15, 23, 42, 0.94), rgba(8, 12, 26, 0.94));
  border: 1px solid rgba(148, 163, 184, 0.22);
  border-left: 3px solid var(--tier, #38bdf8);
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.35);
  max-width: 100%;
}
.ss-algo-content { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.ss-algo-name {
  font-size: 12px;
  font-weight: 900;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ss-algo-line { display: flex; align-items: center; gap: 6px; min-width: 0; }
.ss-algo-payout {
  font-size: 9px;
  font-weight: 900;
  letter-spacing: 0.07em;
  color: #fde047;
  white-space: nowrap;
}
.ss-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #22d3ee;
  box-shadow: 0 0 10px currentColor;
  flex-shrink: 0;
}

.ss-money-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  line-height: 1;
  padding-top: 1px;
}
.ss-money-value {
  font-size: clamp(30px, 3.7vw, 48px);
  font-weight: 900;
  letter-spacing: -0.03em;
  color: #4ade80;
  text-shadow: 0 0 26px rgba(74, 222, 128, 0.35), 0 2px 8px rgba(0, 0, 0, 0.85);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.ss-status {
  margin-top: 5px;
  font-size: 9px;
  font-weight: 900;
  letter-spacing: 0.24em;
  color: #67e8f9;
}
.ss-status.sorted {
  color: #86efac;
  animation: ss-pulse 0.7s ease-in-out infinite alternate;
}

.ss-head-stats { display: flex; gap: 5px; flex-wrap: wrap; justify-content: flex-end; }
.ss-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 5px 7px;
  border-radius: 8px;
  background: rgba(8, 13, 28, 0.9);
  border: 1px solid rgba(148, 163, 184, 0.16);
  box-shadow: 0 5px 14px rgba(0, 0, 0, 0.24);
  font-size: 10px;
  color: #94a3b8;
  white-space: nowrap;
}
.ss-chip b { font-size: 11px; font-weight: 900; color: #e2e8f0; }
.ss-chip-ico { font-size: 10px; opacity: 0.9; }

.ss-nav { display: none; gap: 5px; pointer-events: auto; }
.ss-nav-btn {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border-radius: 9px;
  border: 1px solid rgba(148, 163, 184, 0.24);
  background: linear-gradient(160deg, rgba(23, 34, 60, 0.96), rgba(9, 14, 30, 0.96));
  color: #e2e8f0;
  font-size: 15px;
  cursor: pointer;
  pointer-events: auto;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.3);
}
.ss-nav-btn:hover { border-color: rgba(103, 232, 249, 0.55); }
.ss-nav-btn:active { transform: scale(0.96); }

/* ---------- Tier chip ---------- */
.ss-tier-chip {
  padding: 2px 7px;
  border-radius: 99px;
  font-size: 8px;
  font-weight: 900;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  background: var(--tier-soft, rgba(148, 163, 184, 0.18));
  color: var(--tier, #cbd5e1);
  border: 1px solid color-mix(in srgb, var(--tier, #cbd5e1) 45%, transparent);
  white-space: nowrap;
}

/* ---------- Right side panel ---------- */
.ss-side {
  position: absolute;
  top: 8px;
  right: 8px;
  bottom: 8px;
  width: var(--side-w);
  display: flex;
  flex-direction: column;
  border-radius: 16px;
  background:
    radial-gradient(circle at 10% 0%, rgba(56, 189, 248, 0.1), transparent 38%),
    radial-gradient(circle at 95% 100%, rgba(236, 72, 153, 0.09), transparent 42%),
    linear-gradient(165deg, #0d1730, #070b17 62%);
  border: 1px solid rgba(148, 163, 184, 0.24);
  border-left: 2px solid rgba(34, 211, 238, 0.5);
  box-shadow: 0 24px 80px rgba(0, 0, 0, 0.62);
  overflow: hidden;
  pointer-events: auto;
  z-index: 72;
}
.ss-side-head {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 9px;
  flex-shrink: 0;
  border-bottom: 1px solid rgba(148, 163, 184, 0.14);
}
.ss-tabs { display: flex; gap: 5px; flex: 1; min-width: 0; }
.ss-tab {
  flex: 1;
  min-width: 0;
  padding: 7px 4px;
  border-radius: 8px;
  border: 1px solid transparent;
  background: rgba(148, 163, 184, 0.07);
  color: #94a3b8;
  font-size: 9px;
  font-weight: 900;
  letter-spacing: 0.03em;
  cursor: pointer;
  pointer-events: auto;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ss-tab:hover { color: #e2e8f0; background: rgba(148, 163, 184, 0.13); }
.ss-tab.active {
  color: #08111f;
  background: linear-gradient(135deg, #67e8f9, #a5b4fc);
}

.ss-side-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 9px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  scrollbar-width: thin;
  scrollbar-color: rgba(148, 163, 184, 0.3) transparent;
}
.ss-side-body::-webkit-scrollbar { width: 6px; }
.ss-side-body::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.28); border-radius: 99px; }

.ss-icon-btn {
  width: 32px;
  height: 32px;
  display: grid;
  place-items: center;
  border-radius: 9px;
  border: 1px solid rgba(148, 163, 184, 0.24);
  background: rgba(15, 23, 42, 0.9);
  color: #cbd5e1;
  font-size: 13px;
  font-weight: 900;
  cursor: pointer;
  pointer-events: auto;
  flex-shrink: 0;
}
.ss-icon-btn:hover { border-color: rgba(248, 113, 113, 0.6); color: #fca5a5; }
.ss-side-close { display: none; }

.ss-scrim { display: none; }

/* ---------- Side rows ---------- */
.ss-list { display: flex; flex-direction: column; gap: 7px; }
.ss-row {
  --tier: #94a3b8;
  --tier-soft: rgba(148, 163, 184, 0.14);
  position: relative;
  display: grid;
  grid-template-columns: 40px minmax(0, 1fr) auto;
  align-items: center;
  gap: 8px;
  padding: 8px;
  border-radius: 11px;
  border: 1px solid color-mix(in srgb, var(--tier) 28%, rgba(148, 163, 184, 0.14));
  background:
    radial-gradient(circle at 0% 0%, var(--tier-soft), transparent 58%),
    linear-gradient(160deg, rgba(19, 30, 54, 0.92), rgba(9, 14, 29, 0.92));
  box-shadow: 0 7px 18px rgba(0, 0, 0, 0.2);
  overflow: hidden;
}
.ss-row::before {
  content: "";
  position: absolute;
  inset: 0 auto 0 0;
  width: 2px;
  background: var(--tier);
  opacity: 0.65;
}
.ss-row-icon {
  width: 40px;
  height: 40px;
  display: grid;
  place-items: center;
  border-radius: 9px;
  background: var(--tier-soft);
  border: 1px solid color-mix(in srgb, var(--tier) 30%, transparent);
  font-size: 17px;
}
.ss-row-main { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.ss-row-title { display: flex; align-items: baseline; gap: 5px; min-width: 0; }
.ss-row-title b {
  font-size: 12px;
  font-weight: 900;
  color: #f1f5f9;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ss-row-title span {
  font-size: 7.5px;
  font-weight: 900;
  letter-spacing: 0.08em;
  color: var(--tier);
  text-transform: uppercase;
  white-space: nowrap;
}
.ss-row-sub {
  font-size: 9.5px;
  line-height: 1.3;
  color: #94a3b8;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}
.ss-row-track {
  height: 3px;
  border-radius: 99px;
  overflow: hidden;
  margin-top: 2px;
  background: rgba(2, 6, 18, 0.6);
}
.ss-row-fill { height: 100%; border-radius: 99px; background: var(--tier); }

.ss-row-action {
  min-width: 64px;
  max-width: 92px;
  padding: 8px 8px;
  border-radius: 8px;
  border: 1px solid color-mix(in srgb, var(--tier) 48%, transparent);
  background: linear-gradient(135deg, var(--tier-soft), rgba(15, 23, 42, 0.65));
  color: var(--tier);
  font-size: 9.5px;
  font-weight: 900;
  letter-spacing: 0.02em;
  cursor: pointer;
  pointer-events: auto;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: transform 0.12s ease, background 0.12s ease;
}
.ss-row-action:hover:not(:disabled) {
  transform: translateY(-1px);
  background: linear-gradient(135deg, color-mix(in srgb, var(--tier) 28%, transparent), rgba(15, 23, 42, 0.72));
}
.ss-row-action:active:not(:disabled) { transform: scale(0.98); }
.ss-row-action:disabled { opacity: 0.45; cursor: default; }
.ss-row-action.owned {
  color: #86efac;
  border-color: rgba(74, 222, 128, 0.3);
  background: rgba(74, 222, 128, 0.1);
}
.ss-row-action.locked {
  color: #64748b;
  border-color: rgba(148, 163, 184, 0.14);
  background: rgba(148, 163, 184, 0.06);
}

/* ---------- Tier groups ---------- */
.ss-group { display: flex; flex-direction: column; gap: 6px; margin-bottom: 4px; }
.ss-group:last-child { margin-bottom: 0; }
.ss-group-head { display: flex; align-items: center; gap: 7px; padding: 2px 2px 0; }
.ss-group-head h3 {
  margin: 0;
  color: var(--tier, #cbd5e1);
  font-size: 9px;
  font-weight: 900;
  letter-spacing: 0.18em;
  text-transform: uppercase;
}
.ss-group-count {
  padding: 1px 6px;
  border-radius: 99px;
  background: var(--tier-soft, rgba(148, 163, 184, 0.14));
  color: var(--tier, #cbd5e1);
  font-size: 8px;
  font-weight: 900;
  letter-spacing: 0.06em;
}
.ss-group-line {
  flex: 1;
  height: 1px;
  background: linear-gradient(90deg, var(--tier-soft, rgba(148, 163, 184, 0.14)), transparent);
}

/* ---------- Collection + odds ---------- */
.ss-collection {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 9px 10px;
  border-radius: 10px;
  background: rgba(148, 163, 184, 0.06);
  border: 1px solid rgba(148, 163, 184, 0.12);
}
.ss-collection-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.ss-collection-row b { font-size: 10px; font-weight: 900; color: #e2e8f0; }
.ss-collection-row span { font-size: 9px; font-weight: 900; color: #67e8f9; }
.ss-collection-track { height: 5px; border-radius: 99px; overflow: hidden; background: rgba(2, 6, 18, 0.55); }
.ss-collection-fill {
  height: 100%;
  border-radius: 99px;
  background: linear-gradient(90deg, #22d3ee, #6366f1 50%, #ec4899);
}
.ss-odds {
  display: flex;
  height: 4px;
  border-radius: 99px;
  overflow: hidden;
  background: rgba(2, 6, 18, 0.5);
  margin-top: 2px;
}
.ss-odds span { height: 100%; }

/* ---------- Shuffle ---------- */
.ss-shuffle {
  position: absolute;
  top: 42%;
  left: calc((100vw - var(--side-reserve)) / 2);
  transform: translateX(-50%);
  display: none;
  flex-direction: column;
  align-items: center;
  gap: 7px;
  z-index: 62;
  pointer-events: none;
}
.ss-shuffle.show { display: flex; }
.ss-shuffle-btn {
  pointer-events: auto;
  padding: 12px 34px;
  border-radius: 10px;
  border: 1px solid rgba(74, 222, 128, 0.65);
  background: linear-gradient(180deg, #22c55e, #15803d);
  color: #f0fdf4;
  font-size: 15px;
  font-weight: 900;
  letter-spacing: 0.18em;
  cursor: pointer;
  box-shadow: 0 0 26px rgba(34, 197, 94, 0.35), 0 10px 30px rgba(0, 0, 0, 0.45);
}
.ss-shuffle-btn:hover { transform: translateY(-1px); background: linear-gradient(180deg, #34d399, #15803d); }
.ss-shuffle-btn:active { transform: scale(0.985); }
.ss-shuffle-sub {
  font-size: 10px;
  font-weight: 900;
  letter-spacing: 0.1em;
  color: #94a3b8;
  text-shadow: 0 2px 6px rgba(0, 0, 0, 0.9);
}

/* ---------- Toast ---------- */
.ss-toast {
  position: absolute;
  top: 84px;
  left: calc((100vw - var(--side-reserve)) / 2);
  transform: translateX(-50%) translateY(-6px);
  max-width: min(520px, calc(100vw - 32px));
  padding: 9px 16px;
  border-radius: 12px;
  background: rgba(8, 13, 28, 0.96);
  border: 1px solid rgba(148, 163, 184, 0.3);
  box-shadow: 0 14px 40px rgba(0, 0, 0, 0.5);
  font-size: 13px;
  font-weight: 800;
  text-align: center;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.18s ease, transform 0.18s ease;
  z-index: 75;
}
.ss-toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }

/* ---------- Reveal ---------- */
.ss-reveal {
  position: fixed;
  inset: 0;
  display: none;
  align-items: center;
  justify-content: center;
  padding: 18px;
  background: rgba(2, 6, 18, 0.82);
  pointer-events: auto;
  z-index: 80;
}
.ss-reveal.open { display: flex; }
.ss-reveal-card {
  --tier: #22d3ee;
  --tier-soft: rgba(34, 211, 238, 0.18);
  width: min(430px, 100%);
  padding: 26px 22px 20px;
  border-radius: 22px;
  text-align: center;
  background:
    radial-gradient(circle at 50% 0%, var(--tier-soft), transparent 58%),
    linear-gradient(165deg, #101c37, #070b17 68%);
  border: 1px solid color-mix(in srgb, var(--tier) 48%, transparent);
  box-shadow: 0 30px 100px rgba(0, 0, 0, 0.75), 0 0 40px var(--tier-soft);
  animation: ss-reveal-pop 0.55s cubic-bezier(0.2, 1.4, 0.4, 1);
}
.ss-reveal-kicker {
  font-size: 9px;
  font-weight: 900;
  letter-spacing: 0.3em;
  color: #64748b;
  text-transform: uppercase;
}
.ss-reveal-tier {
  display: inline-block;
  margin: 12px 0 8px;
  padding: 4px 11px;
  border-radius: 99px;
  background: var(--tier-soft);
  border: 1px solid color-mix(in srgb, var(--tier) 42%, transparent);
  color: var(--tier);
  font-size: 10px;
  font-weight: 900;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}
.ss-reveal-title {
  margin: 0;
  font-size: 31px;
  line-height: 1.05;
  font-weight: 900;
  letter-spacing: -0.02em;
  color: #f8fafc;
  text-shadow: 0 0 30px var(--tier-soft);
}
.ss-reveal-desc {
  margin: 10px auto 0;
  max-width: 330px;
  color: #9aa8bd;
  font-size: 12px;
  line-height: 1.5;
}
.ss-reveal-stats { display: flex; justify-content: center; gap: 8px; margin: 16px 0; }
.ss-reveal-stats .ss-mini-stat { min-width: 84px; }
.ss-reveal-actions { display: flex; gap: 9px; margin-top: 6px; }
.ss-reveal-refund { font-size: 38px; font-weight: 900; color: #fde047; margin: 16px 0 6px; }

.ss-mini-stat {
  display: flex;
  flex-direction: column;
  gap: 1px;
  padding: 6px 9px;
  border-radius: 8px;
  background: rgba(148, 163, 184, 0.08);
  border: 1px solid rgba(148, 163, 184, 0.1);
}
.ss-mini-stat span {
  font-size: 7px;
  font-weight: 900;
  letter-spacing: 0.15em;
  color: #64748b;
  text-transform: uppercase;
}
.ss-mini-stat b { font-size: 12px; color: #e2e8f0; }

.ss-action {
  width: 100%;
  margin-top: auto;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid color-mix(in srgb, var(--tier) 45%, transparent);
  background: linear-gradient(135deg, var(--tier-soft), rgba(15, 23, 42, 0.6));
  color: var(--tier);
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 0.08em;
  cursor: pointer;
  pointer-events: auto;
  transition: transform 0.12s ease, background 0.12s ease;
}
.ss-action:hover:not(:disabled) {
  transform: translateY(-1px);
  background: linear-gradient(135deg, color-mix(in srgb, var(--tier) 28%, transparent), rgba(15, 23, 42, 0.7));
}
.ss-action:active:not(:disabled) { transform: translateY(0) scale(0.985); }
.ss-action:disabled { opacity: 0.48; cursor: default; }
.ss-action.owned {
  background: rgba(74, 222, 128, 0.1);
  border-color: rgba(74, 222, 128, 0.28);
  color: #86efac;
}
.ss-action.locked {
  color: #64748b;
  border-color: rgba(148, 163, 184, 0.14);
  background: rgba(148, 163, 184, 0.06);
}
.ss-reveal-actions .ss-action { margin: 0; flex: 1; padding: 12px; }

@keyframes ss-reveal-pop {
  0% { opacity: 0; transform: scale(0.82) translateY(16px); }
  60% { opacity: 1; transform: scale(1.03) translateY(0); }
  100% { opacity: 1; transform: scale(1) translateY(0); }
}
@keyframes ss-pulse {
  from { opacity: 0.72; }
  to { opacity: 1; }
}

/* ---------- Responsive ---------- */
@media (max-width: ${SIDE_PANEL_BREAKPOINT - 1}px) {
  #ss-root { --side-reserve: 0px; --side-w: min(92vw, 360px); }
  .ss-head { padding-right: 10px; min-height: 66px; }
  .ss-head-stats { display: none; }
  .ss-nav { display: flex; }
  .ss-side {
    top: 6px;
    right: 6px;
    bottom: 6px;
    transform: translateX(calc(100% + 12px));
    transition: transform 0.22s ease;
    z-index: 78;
  }
  .ss-side.open { transform: translateX(0); }
  .ss-side-close { display: grid; }
  .ss-scrim.open {
    display: block;
    position: fixed;
    inset: 0;
    background: rgba(2, 6, 18, 0.55);
    pointer-events: auto;
    z-index: 77;
  }
  .ss-shuffle { top: 46%; }
}
@media (max-width: 700px) {
  .ss-head { padding-left: 8px; padding-right: 8px; gap: 6px; }
  .ss-algo-badge { padding: 6px 8px 6px 7px; gap: 6px; }
  .ss-algo-name { font-size: 10px; }
  .ss-algo-line { display: none; }
  .ss-money-value { font-size: 28px; }
  .ss-status { font-size: 8px; letter-spacing: 0.18em; }
  .ss-nav-btn { width: 30px; height: 30px; font-size: 14px; }
  .ss-toast { top: 70px; font-size: 11px; }
  .ss-shuffle { top: 46%; }
  .ss-shuffle-btn { padding: 10px 26px; font-size: 13px; }
}
`;
