import { BOARD_BOTTOM, BOARD_BOTTOM_COMPACT, COMPACT_BREAKPOINT } from "./layout";

/**
 * Leaderboard trophy pill and modal. The pill sits in the strip under the bar baseline at the
 * bottom-left (the shelf area), so it never covers bars, the engine's top corners or the side panel.
 */
export const LEADERBOARD_CSS = `
/* ---------- trophy pill ---------- */
.ss-lb-btn {
  position: absolute;
  left: 10px;
  bottom: 3px;
  height: ${BOARD_BOTTOM - 6}px;
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 0 12px 0 7px;
  border: 3px solid var(--ink);
  border-radius: 999px;
  background: linear-gradient(180deg, #fff3a8, #ffd23f 55%, #f0a000);
  box-shadow: 0 3px 0 var(--ink), inset 0 2px 0 rgba(255, 255, 255, 0.6);
  color: #fff;
  font: 700 14px/1 var(--font);
  letter-spacing: 0.04em;
  text-shadow: var(--stroke-sm);
  cursor: pointer;
  pointer-events: auto;
  z-index: 70;
  transition: transform 0.18s cubic-bezier(0.34, 1.8, 0.5, 1);
}
/* Bigger invisible hit area for touch, without covering more of the board visually. */
.ss-lb-btn::after { content: ""; position: absolute; inset: -6px; }
.ss-lb-btn:hover { transform: translateY(-2px) rotate(-3deg) scale(1.06); }
.ss-lb-btn:active { transform: translateY(2px) scale(0.94); transition-duration: 0.05s; }
.ss-lb-btn-ico { font-size: 17px; line-height: 1; text-shadow: none; }

/* ---------- modal ---------- */
.ss-lb {
  position: fixed;
  inset: 0;
  display: none;
  align-items: center;
  justify-content: center;
  padding: 12px;
  background: rgba(14, 6, 36, 0.62);
  pointer-events: auto;
  z-index: 85;
}
.ss-lb.open { display: flex; animation: ss-fade-in 0.18s ease-out; }
.ss-lb-card {
  width: min(480px, 100%);
  max-height: 100%;
  display: flex;
  flex-direction: column;
  border: 4px solid var(--ink);
  border-radius: 28px;
  background-color: #5a3ed6;
  background-image: radial-gradient(rgba(255, 255, 255, 0.09) 3px, transparent 3.5px);
  background-size: 26px 26px;
  box-shadow: 0 8px 0 var(--ink);
  overflow: hidden;
}
.ss-lb.open .ss-lb-card { animation: ss-result-in 0.4s cubic-bezier(0.3, 1.6, 0.5, 1); }
.ss-lb-head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 10px 10px 16px;
  background: rgba(27, 16, 54, 0.28);
  border-bottom: 4px solid var(--ink);
  flex-shrink: 0;
}
.ss-lb-title {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  color: #fff;
  font: 700 23px/1.1 var(--font);
  text-shadow: var(--stroke), 0 4px 0 var(--ink);
  white-space: nowrap;
}
.ss-lb-title-ico { font-size: 24px; text-shadow: none; animation: ss-title-wobble 2.4s ease-in-out infinite; }
.ss-lb .ss-close { display: grid; }
.ss-lb-tabs { display: flex; gap: 8px; padding: 12px 12px 4px; flex-shrink: 0; }
.ss-lb-sub {
  padding: 6px 14px 8px;
  color: #fff;
  font: 600 13px/1.25 var(--font);
  text-align: center;
  text-shadow: var(--stroke-sm);
  flex-shrink: 0;
}
.ss-lb-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 2px 12px 10px;
  scrollbar-width: thin;
  scrollbar-color: rgba(255, 255, 255, 0.45) transparent;
}
.ss-lb-list { display: flex; flex-direction: column; gap: 7px; }
.ss-lb-row, .ss-lb-me {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
  padding: 7px 12px 7px 7px;
  border: 3px solid var(--ink);
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 4px 0 var(--ink);
  font: 700 15px/1.2 var(--font);
}
.ss-lb-rank {
  min-width: 42px;
  padding: 4px 7px;
  border: 2px solid var(--ink);
  border-radius: 99px;
  background: #e4e0f2;
  color: var(--ink);
  font: 700 13px/1.1 var(--font);
  text-align: center;
  font-variant-numeric: tabular-nums;
}
.ss-lb-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ss-lb-val { font-variant-numeric: tabular-nums; white-space: nowrap; color: #5a3ed6; }
.ss-lb-row.gold { background: linear-gradient(180deg, #fff8c9, #ffe36e); }
.ss-lb-row.gold .ss-lb-rank { background: linear-gradient(180deg, #fff3a8, #ffd23f 55%, #f0a000); color: #fff; text-shadow: var(--stroke-sm); }
.ss-lb-row.silver { background: linear-gradient(180deg, #ffffff, #e2e6f0); }
.ss-lb-row.silver .ss-lb-rank { background: linear-gradient(180deg, #ffffff, #c4cad8 55%, #8e96aa); color: #fff; text-shadow: var(--stroke-sm); }
.ss-lb-row.bronze { background: linear-gradient(180deg, #ffeedd, #f6c79a); }
.ss-lb-row.bronze .ss-lb-rank { background: linear-gradient(180deg, #ffd2a6, #e08a45 55%, #b0602a); color: #fff; text-shadow: var(--stroke-sm); }
.ss-lb-row.gold .ss-lb-rank::before { content: "🥇 "; text-shadow: none; }
.ss-lb-row.silver .ss-lb-rank::before { content: "🥈 "; text-shadow: none; }
.ss-lb-row.bronze .ss-lb-rank::before { content: "🥉 "; text-shadow: none; }
.ss-lb-row.me { box-shadow: 0 4px 0 var(--ink), 0 0 0 3px #4cc9ff; }
.ss-lb-row.me .ss-lb-name::after { content: " (you)"; color: #1f8fd1; }
.ss-lb-me {
  margin: 0 12px;
  flex-shrink: 0;
  background: linear-gradient(180deg, #bdeeff, #4cc9ff);
}
.ss-lb-me .ss-lb-rank { background: #fff; }
.ss-lb-me .ss-lb-name, .ss-lb-me .ss-lb-val { color: #fff; text-shadow: var(--stroke-sm); }
.ss-lb-status {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 26px 10px;
  color: #fff;
  font: 700 16px/1.3 var(--font);
  text-align: center;
  text-shadow: var(--stroke-sm);
}
.ss-lb-status.loading::before {
  content: "";
  width: 30px;
  height: 30px;
  border-radius: 50%;
  border: 5px solid #fff;
  border-top-color: var(--ink);
  animation: ss-spin 0.7s linear infinite;
}
.ss-lb-retry { min-height: 40px; }
.ss-lb-foot {
  padding: 9px 12px 12px;
  color: rgba(255, 255, 255, 0.8);
  font: 600 11px/1.2 var(--font);
  letter-spacing: 0.06em;
  text-align: center;
  flex-shrink: 0;
}

@media (max-width: ${COMPACT_BREAKPOINT - 1}px) {
  .ss-lb-btn { left: 6px; bottom: 2px; height: ${BOARD_BOTTOM_COMPACT - 4}px; padding: 0 8px 0 5px; font-size: 12px; border-width: 2px; }
  .ss-lb-btn-ico { font-size: 14px; }
}
@media (max-width: 520px) {
  .ss-lb { padding: 8px; }
  .ss-lb-card { border-radius: 22px; }
  .ss-lb-title { font-size: 19px; }
  .ss-lb-tabs { gap: 6px; padding: 10px 9px 2px; }
  .ss-lb .ss-tab { padding: 8px 4px; font-size: 13px; gap: 4px; border-radius: 13px; }
  .ss-lb-body { padding: 2px 9px 8px; }
  .ss-lb-row, .ss-lb-me { gap: 7px; padding: 6px 9px 6px 6px; font-size: 14px; border-radius: 14px; }
  .ss-lb-me { margin: 0 9px; }
  .ss-lb-rank { min-width: 36px; font-size: 12px; }
}
@media (prefers-reduced-motion: reduce) {
  .ss-lb-title-ico, .ss-lb.open .ss-lb-card { animation: none; }
}
`;
