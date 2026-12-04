/** Side panel: tabs, groups, upgrade cards, crate grid, algorithm grid. */
export const PANEL_CSS = `
.ss-side {
  position: absolute;
  top: 10px;
  right: 10px;
  bottom: 18px;
  width: var(--side-w);
  display: flex;
  flex-direction: column;
  border: 4px solid var(--ink);
  border-radius: 28px;
  background-color: #5a3ed6;
  background-image: radial-gradient(rgba(255, 255, 255, 0.09) 3px, transparent 3.5px);
  background-size: 26px 26px;
  box-shadow: 0 8px 0 var(--ink);
  overflow: hidden;
  pointer-events: auto;
  z-index: 72;
}
.ss-side-head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px;
  flex-shrink: 0;
  background: rgba(27, 16, 54, 0.28);
  border-bottom: 4px solid var(--ink);
}
.ss-tabs { display: flex; gap: 8px; flex: 1; min-width: 0; }
.ss-tab {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 9px 6px;
  border: 3px solid var(--ink);
  border-radius: 16px;
  background: #fff;
  color: var(--c-dark);
  font: 700 16px/1 var(--font);
  box-shadow: 0 5px 0 var(--ink);
  cursor: pointer;
  pointer-events: auto;
  white-space: nowrap;
  overflow: hidden;
  transition: transform 0.18s cubic-bezier(0.34, 1.8, 0.5, 1), box-shadow 0.18s ease;
}
.ss-tab:hover:not(.active) { transform: translateY(-3px) scale(1.03); box-shadow: 0 8px 0 var(--ink); }
.ss-tab:active { transform: translateY(4px); box-shadow: 0 1px 0 var(--ink); transition-duration: 0.05s; }
.ss-tab.active {
  background: linear-gradient(180deg, var(--c-light), var(--c));
  color: #fff;
  text-shadow: var(--stroke-sm);
  transform: translateY(3px);
  box-shadow: 0 2px 0 var(--ink), inset 0 3px 0 rgba(255, 255, 255, 0.45);
}
.ss-tab-ico { font-size: 17px; text-shadow: none; }
.ss-tab-label { overflow: hidden; text-overflow: ellipsis; }
.ss-tab-key {
  padding: 2px 5px;
  border-radius: 6px;
  background: var(--ink);
  color: #fff;
  font: 700 10px/1 var(--font);
  text-shadow: none;
}
.ss-close {
  display: none;
  width: 46px;
  height: 46px;
  flex-shrink: 0;
  place-items: center;
  border: 3px solid var(--ink);
  border-radius: 50%;
  background: linear-gradient(180deg, #ff9a9a, #ff4d6d);
  box-shadow: 0 4px 0 var(--ink);
  color: #fff;
  font: 700 20px/1 var(--font);
  text-shadow: var(--stroke-sm);
  cursor: pointer;
  pointer-events: auto;
  transition: transform 0.18s cubic-bezier(0.34, 1.8, 0.5, 1);
}
.ss-close:hover { transform: rotate(90deg) scale(1.08); }
.ss-close:active { transform: scale(0.9); }
.ss-scrim { display: none; }

.ss-side-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 14px 14px 22px;
  scrollbar-width: thin;
  scrollbar-color: rgba(255, 255, 255, 0.45) transparent;
}
.ss-side-body::-webkit-scrollbar { width: 10px; }
.ss-side-body::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.4); border-radius: 99px; border: 2px solid transparent; background-clip: padding-box; }

.ss-stack { display: flex; flex-direction: column; gap: 18px; }
.ss-group { display: flex; flex-direction: column; gap: 10px; }
.ss-group-head { display: flex; align-items: center; gap: 8px; }
.ss-group-ico {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border: 3px solid var(--ink);
  border-radius: 50%;
  background: var(--c);
  box-shadow: 0 3px 0 var(--ink);
  color: #fff;
  font: 700 16px/1 var(--font);
  text-shadow: var(--stroke-sm);
}
.ss-group-head h3 {
  margin: 0;
  color: #fff;
  font: 700 19px/1 var(--font);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  text-shadow: var(--stroke-sm), 0 3px 0 var(--ink);
}
.ss-group-count {
  padding: 1px 9px;
  border: 2px solid var(--ink);
  border-radius: 99px;
  background: #fff;
  font: 700 12px/1.3 var(--font);
}
.ss-group-line { flex: 1; height: 4px; border-radius: 99px; background: rgba(255, 255, 255, 0.2); }
.ss-group.ss-glow .ss-group-ico { background: var(--rainbow); }
.ss-list { display: flex; flex-direction: column; gap: 12px; }

/* ---------- progress ---------- */
.ss-progress-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 11px 14px 13px;
  border: 3px solid var(--ink);
  border-radius: 18px;
  background: #fff;
  box-shadow: 0 5px 0 var(--ink);
}
.ss-progress-row { display: flex; justify-content: space-between; gap: 10px; font: 700 16px/1.2 var(--font); }
.ss-track {
  height: 14px;
  border: 3px solid var(--ink);
  border-radius: 99px;
  background: rgba(27, 16, 54, 0.14);
  overflow: hidden;
}
.ss-track.small { height: 12px; border-width: 2px; margin-top: 2px; }
.ss-track-fill {
  height: 100%;
  border-radius: 99px;
  background: linear-gradient(180deg, var(--c-light, #fff), var(--c, #4cc9ff));
  box-shadow: inset 0 -2px 0 rgba(0, 0, 0, 0.15);
}
.ss-track-fill.rainbow { background: var(--rainbow); }

/* ---------- upgrade cards ---------- */
.ss-card {
  display: grid;
  grid-template-columns: 60px minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border: 3px solid var(--ink);
  border-radius: 20px;
  background: linear-gradient(180deg, #fff 10%, var(--c-light) 170%);
  box-shadow: 0 5px 0 var(--ink);
}
.ss-card-icon {
  width: 60px;
  height: 60px;
  display: grid;
  place-items: center;
  border: 3px solid var(--ink);
  border-radius: 17px;
  background: linear-gradient(180deg, var(--c-light), var(--c));
  box-shadow: inset 0 -4px 0 rgba(0, 0, 0, 0.15), inset 0 3px 0 rgba(255, 255, 255, 0.5);
  font-size: 29px;
}
.ss-card-main { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.ss-card-title { display: flex; align-items: center; gap: 8px; min-width: 0; }
.ss-card-title b { font: 700 18px/1.15 var(--font); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ss-lv {
  flex-shrink: 0;
  padding: 2px 8px;
  border-radius: 99px;
  background: var(--ink);
  color: #fff;
  font: 700 11px/1.2 var(--font);
}
.ss-card-sub { font: 700 14px/1.25 var(--font); color: var(--c-dark); }
.ss-card-desc {
  font: 500 12px/1.3 var(--font);
  color: rgba(27, 16, 54, 0.62);
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}
.ss-card.locked { background: #dcd7ee; }
.ss-card.locked .ss-card-icon { background: #b3aed0; }
.ss-card.locked .ss-card-title b, .ss-card.locked .ss-card-sub { color: rgba(27, 16, 54, 0.55); }

/* ---------- crates ---------- */
.ss-crate-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 14px; }
.ss-crate {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 10px 12px;
  border: 3px solid var(--ink);
  border-radius: 22px;
  background: linear-gradient(180deg, #fff 20%, var(--c-light) 170%);
  box-shadow: 0 6px 0 var(--ink);
  transition: transform 0.2s cubic-bezier(0.34, 1.8, 0.5, 1);
}
.ss-crate:hover { transform: translateY(-3px) rotate(-1deg); }
.ss-crate-art {
  position: relative;
  height: 104px;
  display: grid;
  place-items: center;
  border: 3px solid var(--ink);
  border-radius: 16px;
  background:
    repeating-linear-gradient(-45deg, rgba(255, 255, 255, 0.16) 0 12px, transparent 12px 24px),
    radial-gradient(circle at 50% 40%, var(--c-light), var(--c) 65%, var(--c-dark));
  box-shadow: inset 0 -6px 0 rgba(0, 0, 0, 0.18);
  overflow: hidden;
}
.ss-crate.ss-glow .ss-crate-art {
  background:
    repeating-linear-gradient(-45deg, rgba(255, 255, 255, 0.22) 0 12px, transparent 12px 24px),
    conic-gradient(from 0deg, #ff5fa2, #ffd23f, #7dff8f, #4cc9ff, #c38bff, #ff5fa2);
}
.ss-crate-emoji { font-size: 58px; line-height: 1; }
.ss-crate:hover .ss-crate-emoji { animation: ss-bob 0.6s ease-in-out infinite alternate; }
.ss-crate-chip { position: absolute; top: 6px; left: 6px; }
.ss-crate-name { font: 700 17px/1.15 var(--font); text-align: center; }
.ss-odds-wrap { display: flex; flex-direction: column; gap: 5px; }
.ss-odds {
  display: flex;
  height: 14px;
  border: 2px solid var(--ink);
  border-radius: 99px;
  background: #fff;
  overflow: hidden;
}
.ss-odds span { height: 100%; border-right: 2px solid var(--ink); }
.ss-odds span:last-child { border-right: 0; }
.ss-odds-legend {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 3px 9px;
  font: 600 11.5px/1.2 var(--font);
  color: rgba(27, 16, 54, 0.78);
}
.ss-odds-item { white-space: nowrap; }
.ss-odds-item i {
  display: inline-block;
  width: 10px;
  height: 10px;
  margin-right: 3px;
  border: 2px solid var(--ink);
  border-radius: 50%;
  vertical-align: -1px;
}
.ss-crate .ss-btn { width: 100%; margin-top: auto; }
.ss-crate.done { background: #e4e0f2; }
.ss-crate.done .ss-crate-art { opacity: 0.6; }

/* ---------- algorithms ---------- */
.ss-algo-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(138px, 1fr)); gap: 12px; }
.ss-algo {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 10px 8px;
  border: 3px solid var(--ink);
  border-radius: 18px;
  background: linear-gradient(180deg, #fff 20%, var(--c-light) 170%);
  box-shadow: 0 5px 0 var(--ink);
  text-align: center;
  transition: transform 0.2s cubic-bezier(0.34, 1.8, 0.5, 1);
}
.ss-algo:hover { transform: translateY(-2px) scale(1.02); }
.ss-algo-ico {
  width: 48px;
  height: 48px;
  display: grid;
  place-items: center;
  border: 3px solid var(--ink);
  border-radius: 15px;
  background: linear-gradient(180deg, var(--c-light), var(--c));
  box-shadow: inset 0 -4px 0 rgba(0, 0, 0, 0.15), inset 0 3px 0 rgba(255, 255, 255, 0.5);
  color: #fff;
  font: 700 23px/1 var(--font);
  text-shadow: var(--stroke-sm);
}
.ss-algo.ss-glow .ss-algo-ico { background: conic-gradient(from 0deg, #ff5fa2, #ffd23f, #7dff8f, #4cc9ff, #c38bff, #ff5fa2); }
.ss-algo-name {
  min-height: 2.3em;
  display: flex;
  align-items: center;
  font: 700 15px/1.15 var(--font);
}
.ss-algo-stats { display: flex; flex-wrap: wrap; justify-content: center; gap: 4px; font: 700 11.5px/1.2 var(--font); }
.ss-algo-stats span { padding: 2px 7px; border-radius: 99px; background: rgba(27, 16, 54, 0.08); }
.ss-algo .ss-btn { width: 100%; min-width: 0; min-height: 38px; padding: 5px 8px; font-size: 14px; border-radius: 13px; }
.ss-algo.active { box-shadow: 0 5px 0 var(--ink), 0 0 0 4px #ffd23f; }
.ss-algo.locked { background: #e4e0f2; }
.ss-algo.locked .ss-algo-ico { background: #b3aed0; }
.ss-algo.locked .ss-algo-name { color: rgba(27, 16, 54, 0.55); }
`;
