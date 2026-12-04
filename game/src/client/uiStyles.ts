import {
    BANNER_FRACTION,
    BOARD_BOTTOM_COMPACT,
    COMPACT_BREAKPOINT,
    HEADER_HEIGHT_COMPACT,
    SIDE_PANEL_BREAKPOINT,
    SIDE_PANEL_RESERVE,
    SIDE_PANEL_WIDTH,
} from "./layout";
import { CASE_CSS } from "./uiStylesCase";
import { HUD_CSS } from "./uiStylesHud";
import { LEADERBOARD_CSS } from "./uiStylesLeaderboard";
import { PANEL_CSS } from "./uiStylesPanel";
import { TIER_CSS } from "./uiStylesTier";

export const UI_STYLE_ID = "ss-ui-style";

/**
 * Fredoka is loaded from Google Fonts. @import must be the first rule of the sheet. If the
 * request is blocked, the --font stack falls back to rounded system fonts.
 */
const FONT_IMPORT = `@import url("https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&display=swap");`;

const VARS_CSS = `
#ss-root { --side-w: ${SIDE_PANEL_WIDTH}px; --side-reserve: ${SIDE_PANEL_RESERVE}px; }
`;

const KEYFRAMES_CSS = `
@keyframes ss-spin { to { transform: rotate(360deg); } }
@keyframes ss-fade-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes ss-blink { from { opacity: 0.55; } to { opacity: 1; } }
@keyframes ss-nope {
  0%, 100% { transform: translateX(0); }
  20% { transform: translateX(-7px) rotate(-3deg); }
  40% { transform: translateX(6px) rotate(3deg); }
  60% { transform: translateX(-4px); }
  80% { transform: translateX(3px); }
}
@keyframes ss-bump {
  0% { transform: scale(1); }
  40% { transform: scale(1.1, 0.94); }
  70% { transform: scale(0.97, 1.04); }
  100% { transform: scale(1); }
}
@keyframes ss-jackpot {
  0% { transform: scale(1) rotate(0); }
  25% { transform: scale(1.22, 0.9) rotate(-3deg); }
  50% { transform: scale(0.94, 1.1) rotate(2deg); }
  75% { transform: scale(1.05) rotate(-1deg); }
  100% { transform: scale(1) rotate(0); }
}
@keyframes ss-coin-flip { from { transform: rotateY(0); } to { transform: rotateY(720deg); } }
@keyframes ss-wiggle { from { transform: rotate(-4deg) scale(1.04); } to { transform: rotate(4deg) scale(1.08); } }
@keyframes ss-pop-rise {
  0% { opacity: 0; transform: translate(calc(-50% + var(--dx, 0px)), 8px) scale(0.4); }
  18% { opacity: 1; transform: translate(calc(-50% + var(--dx, 0px)), -8px) scale(1.18); }
  65% { opacity: 1; transform: translate(calc(-50% + var(--dx, 0px)), -30px) scale(1); }
  100% { opacity: 0; transform: translate(calc(-50% + var(--dx, 0px)), -50px) scale(0.85); }
}
@keyframes ss-pop-big {
  0% { opacity: 0; transform: translate(-50%, 14px) scale(0.3) rotate(-8deg); }
  20% { opacity: 1; transform: translate(-50%, -6px) scale(1.3) rotate(4deg); }
  35% { transform: translate(-50%, -10px) scale(1) rotate(-2deg); }
  75% { opacity: 1; transform: translate(-50%, -30px) scale(1.05) rotate(0); }
  100% { opacity: 0; transform: translate(-50%, -54px) scale(0.9); }
}
@keyframes ss-pop-fall {
  0% { opacity: 0; transform: translate(calc(-50% + var(--dx, 0px)), -6px) scale(0.6); }
  20% { opacity: 1; transform: translate(calc(-50% + var(--dx, 0px)), 4px) scale(1.1); }
  100% { opacity: 0; transform: translate(calc(-50% + var(--dx, 0px)), 40px) scale(0.9); }
}
@keyframes ss-bob { from { transform: translateY(2px) rotate(-4deg); } to { transform: translateY(-6px) rotate(4deg) scale(1.06); } }
@keyframes ss-center-in {
  0% { opacity: 0; transform: translateX(-50%) translateY(-10px) scale(0.6); }
  60% { opacity: 1; transform: translateX(-50%) translateY(2px) scale(1.08); }
  100% { opacity: 1; transform: translateX(-50%) translateY(0) scale(1); }
}
@keyframes ss-quake {
  0%, 100% { transform: translate(0, 0); }
  15% { transform: translate(-8px, 4px) rotate(-0.6deg); }
  30% { transform: translate(7px, -5px) rotate(0.6deg); }
  45% { transform: translate(-6px, -3px); }
  60% { transform: translate(5px, 4px); }
  80% { transform: translate(-3px, 1px); }
}
@keyframes ss-flash { from { opacity: var(--flash, 0.5); } to { opacity: 0; } }
@keyframes ss-charge {
  0% { transform: scale(0.5) rotate(-10deg); }
  22% { transform: scale(1.08) rotate(3deg); }
  32% { transform: scale(0.98) rotate(0); }
  100% { transform: scale(1.2) rotate(0); }
}
@keyframes ss-rattle {
  0% { transform: rotate(-4deg); }
  25% { transform: rotate(5deg) translateX(3px); }
  50% { transform: rotate(-5deg) translateY(-2px); }
  75% { transform: rotate(4deg) translateX(-3px); }
  100% { transform: rotate(-4deg); }
}
@keyframes ss-glow-pulse { from { opacity: 0.35; transform: scale(0.9); } to { opacity: 0.8; transform: scale(1.1); } }
@keyframes ss-crate-pop {
  0% { transform: scale(1.2); opacity: 1; }
  45% { transform: scale(1.5, 1.3); opacity: 1; }
  100% { transform: scale(0.2) rotate(25deg); opacity: 0; }
}
@keyframes ss-reel-in {
  0% { opacity: 0; transform: scale(0.85, 0.5); }
  60% { opacity: 1; transform: scale(1.03, 1.08); }
  100% { opacity: 1; transform: scale(1); }
}
@keyframes ss-won {
  0% { transform: scale(1); }
  40% { transform: scale(1.22) rotate(-3deg); }
  70% { transform: scale(1.08) rotate(2deg); }
  100% { transform: scale(1.14); }
}
@keyframes ss-tick-a { from { transform: rotate(-10deg); } to { transform: rotate(0); } }
@keyframes ss-tick-b { from { transform: rotate(-10deg); } to { transform: rotate(0); } }
@keyframes ss-result-in {
  0% { opacity: 0; transform: translateY(40px) scale(0.7); }
  60% { opacity: 1; transform: translateY(-6px) scale(1.04); }
  100% { opacity: 1; transform: translateY(0) scale(1); }
}
@keyframes ss-prize-pop {
  0% { transform: scale(0) rotate(-30deg); }
  55% { transform: scale(1.25) rotate(8deg); }
  75% { transform: scale(0.94) rotate(-3deg); }
  100% { transform: scale(1) rotate(0); }
}
@keyframes ss-title-wobble {
  0%, 100% { transform: rotate(-2deg) scale(1); }
  50% { transform: rotate(2deg) scale(1.05); }
}
@keyframes ss-rays-in { from { opacity: 0; transform: scale(0.3); } to { opacity: 0.85; transform: scale(1); } }
@keyframes ss-ring {
  0% { opacity: 1; transform: scale(0.3); }
  100% { opacity: 0; transform: scale(var(--ring, 2.4)); }
}
@keyframes ss-spark {
  0% { opacity: 1; transform: translate(-50%, -50%) rotate(var(--a)) translateY(0) scale(0.3); }
  70% { opacity: 1; }
  100% { opacity: 0; transform: translate(-50%, -50%) rotate(var(--a)) translateY(calc(var(--d) * -1)) scale(1); }
}
`;

const RESPONSIVE_CSS = `
@media (max-width: ${SIDE_PANEL_BREAKPOINT - 1}px) {
  #ss-root { --side-reserve: 0px; --side-w: min(94vw, ${SIDE_PANEL_WIDTH}px); }
  .ss-head { padding-right: 12px; }
  .ss-head-stats { display: none; }
  .ss-nav { display: flex; }
  .ss-side {
    top: 8px;
    right: 8px;
    bottom: 14px;
    transform: translateX(calc(100% + 24px));
    transition: transform 0.32s cubic-bezier(0.3, 1.3, 0.5, 1);
    z-index: 78;
  }
  .ss-side.open { transform: translateX(0); }
  .ss-close { display: grid; }
  .ss-tab-key { display: none; }
  .ss-scrim.open {
    display: block;
    position: fixed;
    inset: 0;
    background: rgba(14, 6, 36, 0.55);
    pointer-events: auto;
    z-index: 77;
  }
}
@media (max-width: ${COMPACT_BREAKPOINT - 1}px) {
  .ss-head { padding: 8px 8px 0; gap: 6px; }
  .ss-algo-badge { padding: 4px 9px 4px 4px; gap: 6px; border-radius: 14px; }
  .ss-algo-icon { width: 32px; height: 32px; font-size: 17px; border-radius: 10px; }
  .ss-algo-name { font-size: 13px; }
  .ss-algo-line { display: none; }
  .ss-money { padding: 4px 14px 4px 4px; gap: 6px; border-width: 3px; }
  .ss-coin { width: 28px; height: 28px; font-size: 16px; }
  .ss-money-value { font-size: 23px; }
  .ss-status { margin-top: 5px; font-size: 10px; padding: 1px 9px; border-width: 2px; }
  .ss-pops { top: 70px; }
  .ss-pop { font-size: 18px; }
  .ss-pop.big { font-size: 26px; }
  .ss-nav { gap: 5px; }
  .ss-nav-btn { width: 38px; height: 38px; font-size: 17px; border-radius: 12px; }
  .ss-toast { top: ${HEADER_HEIGHT_COMPACT + 4}px; font-size: 13px; padding: 7px 13px; }
  .ss-shuffle { top: calc(${HEADER_HEIGHT_COMPACT}px + (100vh - ${HEADER_HEIGHT_COMPACT + BOARD_BOTTOM_COMPACT}px) * ${BANNER_FRACTION} + 84px); }
  .ss-shuffle-btn { min-height: 44px; font-size: 16px; padding: 6px 20px; }
  .ss-case-title { font-size: 21px; }
  .ss-case-stage { height: 170px; }
  .ss-bigcrate { width: 130px; height: 130px; margin: -65px 0 0 -65px; }
  .ss-bigcrate-art { font-size: 68px; border-radius: 24px; }
  .ss-tile { width: 96px; gap: 3px; border-radius: 15px; }
  .ss-tile-glyph { font-size: 28px; }
  .ss-tile-name { font-size: 11px; }
  .ss-reel-fade { width: 40px; }
  .ss-result { padding: 0 14px 16px; border-radius: 24px; }
  .ss-result-prize { width: 92px; height: 92px; margin-top: -52px; }
  .ss-result-icon { font-size: 46px; border-radius: 24px; }
  .ss-result-title { font-size: 27px; }
  .ss-result-refund { font-size: 38px; }
  .ss-result-actions .ss-btn { min-height: 46px; font-size: 15px; }
  .ss-case-slot { padding-top: 44px; }
  .ss-case-slot > .ss-fx { top: 38px; }
}
@media (max-width: 520px) {
  .ss-side-head { padding: 9px; gap: 6px; }
  .ss-tab { padding: 8px 4px; font-size: 13px; gap: 4px; border-radius: 13px; }
  .ss-tab-key { display: none; }
  .ss-close { width: 40px; height: 40px; font-size: 17px; }
  .ss-side-body { padding: 10px 10px 18px; }
  .ss-card { grid-template-columns: 48px minmax(0, 1fr) auto; gap: 9px; padding: 9px; border-radius: 17px; }
  .ss-card-icon { width: 48px; height: 48px; font-size: 23px; border-radius: 14px; }
  .ss-card-title b { font-size: 15px; }
  .ss-card-sub { font-size: 12.5px; }
  .ss-card-desc { display: none; }
  .ss-card .ss-btn { min-width: 86px; padding: 6px 8px; }
  .ss-btn-cost { font-size: 15px; }
  .ss-crate-grid { grid-template-columns: repeat(auto-fill, minmax(148px, 1fr)); gap: 10px; }
  .ss-crate-art { height: 84px; }
  .ss-crate-emoji { font-size: 46px; }
  .ss-crate-name { font-size: 15px; }
  .ss-crate .ss-btn { min-width: 0; }
  .ss-algo-grid { grid-template-columns: repeat(auto-fill, minmax(118px, 1fr)); gap: 9px; }
  .ss-algo-name { font-size: 13.5px; }
  .ss-group-head h3 { font-size: 16px; }
}
@media (max-width: 430px) {
  .ss-algo-text { display: none; }
  .ss-algo-badge { padding: 4px; }
  .ss-card { grid-template-columns: 42px minmax(0, 1fr); }
  .ss-card-icon { width: 42px; height: 42px; font-size: 20px; }
  .ss-card .ss-btn { grid-column: 1 / -1; width: 100%; flex-direction: row; gap: 8px; min-height: 40px; }
  .ss-result-actions { flex-wrap: wrap; }
  .ss-result-stats .ss-stat-pill { padding-right: 9px; }
}
@media (prefers-reduced-motion: reduce) {
  .ss-bigcrate.charge .ss-bigcrate-art,
  .ss-fx-rays::before,
  .ss-result-title,
  .ss-status.sorted { animation: none !important; }
  .ss-case.quake .ss-case-inner { animation: none; }
}
`;

export const UI_CSS = [FONT_IMPORT, VARS_CSS, HUD_CSS, PANEL_CSS, CASE_CSS, TIER_CSS, LEADERBOARD_CSS, KEYFRAMES_CSS, RESPONSIVE_CSS].join("\n");
