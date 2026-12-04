/** Crate opening overlay: charging crate, reel, rarity burst, result cards. */
export const CASE_CSS = `
.ss-case {
  position: fixed;
  inset: 0;
  display: none;
  z-index: 90;
  pointer-events: auto;
  background: radial-gradient(circle at 50% 40%, rgba(74, 40, 170, 0.86), rgba(14, 6, 36, 0.94) 75%);
}
/* The game's "X found!" toast would spoil the reel, so it waits behind the overlay. */
#ss-root.ss-case-open .ss-toast { display: none; }
.ss-case.open { display: block; animation: ss-fade-in 0.2s ease-out; }
.ss-case.quake .ss-case-inner { animation: ss-quake 0.5s linear; }
.ss-case-flash {
  position: absolute;
  inset: 0;
  background: #fff;
  opacity: 0;
  pointer-events: none;
  z-index: 3;
}
.ss-case-flash.go { animation: ss-flash 0.6s ease-out forwards; }
.ss-case-scroll {
  position: absolute;
  inset: 0;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 18px 14px 26px;
}
.ss-case-inner {
  margin: auto 0;
  width: min(780px, 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}
.ss-case-title {
  max-width: 100%;
  font: 700 28px/1.1 var(--font);
  color: #fff;
  text-align: center;
  text-shadow: var(--stroke), 0 5px 0 var(--ink);
}
.ss-case-stage { position: relative; width: 100%; height: 200px; }
.ss-case-hint {
  font: 700 13px/1 var(--font);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: #fff;
  text-shadow: var(--stroke-sm);
  animation: ss-blink 0.8s ease-in-out infinite alternate;
}
.ss-case-hint.gone { visibility: hidden; animation: none; }

/* ---------- charging crate ---------- */
.ss-bigcrate {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 160px;
  height: 160px;
  margin: -80px 0 0 -80px;
  pointer-events: none;
}
.ss-bigcrate-glow {
  position: absolute;
  inset: -40px;
  border-radius: 50%;
  background: radial-gradient(circle, var(--c, #fff) 0%, transparent 65%);
  opacity: 0.5;
}
.ss-bigcrate-art {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  border: 5px solid var(--ink);
  border-radius: 30px;
  background:
    repeating-linear-gradient(-45deg, rgba(255, 255, 255, 0.16) 0 14px, transparent 14px 28px),
    radial-gradient(circle at 50% 40%, var(--c-light, #ddd), var(--c, #aaa) 65%, var(--c-dark, #555));
  box-shadow: 0 8px 0 var(--ink), inset 0 -8px 0 rgba(0, 0, 0, 0.18), inset 0 6px 0 rgba(255, 255, 255, 0.35);
  font-size: 86px;
  line-height: 1;
}
.ss-bigcrate.charge { animation: ss-charge 0.95s cubic-bezier(0.5, 0, 0.75, 0.4) forwards; }
.ss-bigcrate.charge .ss-bigcrate-art { animation: ss-rattle 0.13s linear infinite; }
.ss-bigcrate.charge .ss-bigcrate-glow { animation: ss-glow-pulse 0.4s ease-in-out infinite alternate; }
.ss-bigcrate.pop { animation: ss-crate-pop 0.32s ease-in forwards; }

/* ---------- reel ---------- */
.ss-reel {
  position: absolute;
  inset: 12px 0;
  border: 4px solid var(--ink);
  border-radius: 24px;
  background-color: #2b1a62;
  background-image: repeating-linear-gradient(90deg, rgba(255, 255, 255, 0.04) 0 2px, transparent 2px 40px);
  box-shadow: 0 7px 0 var(--ink), inset 0 6px 0 rgba(0, 0, 0, 0.25);
  overflow: hidden;
  opacity: 0;
  transform: scale(0.85);
  pointer-events: none;
}
.ss-reel.in { animation: ss-reel-in 0.38s cubic-bezier(0.3, 1.6, 0.5, 1) forwards; pointer-events: auto; }
.ss-reel-viewport { position: absolute; inset: 0; overflow: hidden; }
.ss-reel-track {
  position: relative;
  display: flex;
  align-items: stretch;
  gap: 10px;
  height: 100%;
  padding: 14px 0;
}
.ss-tile {
  position: relative;
  flex: 0 0 auto;
  width: 118px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 8px 6px;
  border: 3px solid var(--ink);
  border-radius: 18px;
  background: linear-gradient(180deg, var(--c-light), var(--c) 70%, var(--c-dark));
  box-shadow: inset 0 -6px 0 rgba(0, 0, 0, 0.2), inset 0 4px 0 rgba(255, 255, 255, 0.4);
  text-align: center;
  transition: transform 0.12s ease-out;
}
.ss-tile.ss-glow {
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.35), transparent 60%),
    conic-gradient(from 0deg, #ff5fa2, #ffd23f, #7dff8f, #4cc9ff, #c38bff, #ff5fa2);
}
.ss-tile.hot { transform: scale(1.06); }
/* Color emoji look muddy under the ink text-shadow outline. */
#ss-root .ss-emoji { text-shadow: none; }
.ss-tile-glyph { font: 700 36px/1 var(--font); color: #fff; text-shadow: var(--stroke), 0 3px 0 var(--ink); }
.ss-tile-name {
  min-height: 2.3em;
  display: flex;
  align-items: center;
  font: 700 13px/1.12 var(--font);
  color: #fff;
  text-shadow: var(--stroke-sm);
}
.ss-tile-tier {
  padding: 2px 7px;
  border-radius: 99px;
  background: var(--ink);
  color: #fff;
  font: 700 10px/1.2 var(--font);
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.ss-reel.done .ss-tile { opacity: 0.4; transition: opacity 0.3s ease, transform 0.12s ease-out; }
.ss-reel.done .ss-tile.won { opacity: 1; z-index: 2; animation: ss-won 0.6s cubic-bezier(0.3, 1.8, 0.5, 1) forwards; }
.ss-reel-marker {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 50%;
  width: 8px;
  margin-left: -4px;
  background: #ffd23f;
  border-left: 2px solid var(--ink);
  border-right: 2px solid var(--ink);
  transform-origin: 50% 0;
  z-index: 4;
  pointer-events: none;
}
.ss-reel-marker::before, .ss-reel-marker::after {
  content: "";
  position: absolute;
  left: 50%;
  width: 22px;
  height: 22px;
  margin-left: -11px;
  border: 3px solid var(--ink);
  border-radius: 5px;
  background: #ffd23f;
  transform: rotate(45deg);
}
.ss-reel-marker::before { top: -13px; }
.ss-reel-marker::after { bottom: -13px; }
.ss-reel.done .ss-reel-marker { opacity: 0; transition: opacity 0.25s ease; }
.ss-reel-marker.tick-a { animation: ss-tick-a 0.14s ease-out; }
.ss-reel-marker.tick-b { animation: ss-tick-b 0.14s ease-out; }
.ss-reel-fade { position: absolute; top: 0; bottom: 0; width: 70px; z-index: 3; pointer-events: none; }
.ss-reel-fade.left { left: 0; background: linear-gradient(90deg, rgba(27, 16, 54, 0.9), transparent); }
.ss-reel-fade.right { right: 0; background: linear-gradient(270deg, rgba(27, 16, 54, 0.9), transparent); }

/* ---------- result card ---------- */
.ss-case-slot { position: relative; width: 100%; display: flex; justify-content: center; padding-top: 52px; }
.ss-case-slot:empty { display: none; }
/* Rays live behind the card, centered on the prize icon (slot padding - prize overlap + half prize). */
.ss-case-slot > .ss-fx { top: 46px; z-index: 0; }
.ss-result {
  position: relative;
  z-index: 1;
  width: min(470px, 100%);
  padding: 0 20px 20px;
  border: 4px solid var(--ink);
  border-radius: 28px;
  background: linear-gradient(180deg, #fff 30%, var(--c-light) 170%);
  box-shadow: 0 8px 0 var(--ink);
  text-align: center;
  animation: ss-result-in 0.55s cubic-bezier(0.3, 1.5, 0.5, 1) both;
}
.ss-result.ss-glow { box-shadow: 0 8px 0 var(--ink), 0 0 0 5px #fff, 0 0 40px 12px var(--c); }
.ss-result-prize { position: relative; width: 112px; height: 112px; margin: -62px auto 8px; }
.ss-result-icon {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  border: 4px solid var(--ink);
  border-radius: 30px;
  background: linear-gradient(180deg, var(--c-light), var(--c) 70%, var(--c-dark));
  box-shadow: 0 6px 0 var(--ink), inset 0 5px 0 rgba(255, 255, 255, 0.4);
  color: #fff;
  font: 700 58px/1 var(--font);
  text-shadow: var(--stroke), 0 4px 0 var(--ink);
  animation: ss-prize-pop 0.7s cubic-bezier(0.3, 1.8, 0.5, 1) both;
  z-index: 2;
}
.ss-result.ss-glow .ss-result-icon { background: conic-gradient(from 0deg, #ff5fa2, #ffd23f, #7dff8f, #4cc9ff, #c38bff, #ff5fa2); }
.ss-result-kicker {
  margin-bottom: 6px;
  font: 700 14px/1.2 var(--font);
  letter-spacing: 0.16em;
  color: var(--c-dark);
}
.ss-result-title {
  margin: 8px 0 4px;
  font: 700 36px/1.05 var(--font);
  color: var(--c);
  text-shadow: var(--stroke), 0 5px 0 var(--ink);
}
.ss-result.fx-4 .ss-result-title, .ss-result.ss-glow .ss-result-title { animation: ss-title-wobble 1.4s ease-in-out infinite; }
.ss-result.ss-glow .ss-result-title { color: #fff; }
.ss-result-desc { margin: 8px auto 0; max-width: 370px; font: 500 14px/1.4 var(--font); color: rgba(27, 16, 54, 0.75); }
.ss-result-stats { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; margin: 14px 0 4px; }
.ss-stat-pill {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 5px 13px 5px 5px;
  border: 3px solid var(--ink);
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 4px 0 var(--ink);
  text-align: left;
}
.ss-stat-ico {
  width: 32px;
  height: 32px;
  display: grid;
  place-items: center;
  border: 2px solid var(--ink);
  border-radius: 50%;
  background: var(--c-light);
  font-size: 16px;
}
.ss-stat-text span { display: block; font: 600 10px/1.2 var(--font); letter-spacing: 0.1em; text-transform: uppercase; color: rgba(27, 16, 54, 0.6); }
.ss-stat-text b { font: 700 18px/1.1 var(--font); }
.ss-result-actions { display: flex; gap: 10px; margin-top: 16px; }
.ss-result-actions .ss-btn { flex: 1; min-width: 0; min-height: 52px; font-size: 18px; }
.ss-result-refund {
  margin: 4px 0;
  font: 700 50px/1.05 var(--font);
  color: #8dff9c;
  text-shadow: var(--stroke), 0 5px 0 var(--ink);
  font-variant-numeric: tabular-nums;
}

/* ---------- rarity burst ---------- */
.ss-fx { position: absolute; left: 50%; top: 50%; width: 0; height: 0; pointer-events: none; z-index: 1; --ray: 240px; --ring: 2.2; }
.ss-fx.fx-1 { --ray: 280px; --ring: 2.6; }
.ss-fx.fx-2 { --ray: 340px; --ring: 3; }
.ss-fx.fx-3 { --ray: 420px; --ring: 3.6; }
.ss-fx.fx-4 { --ray: 520px; --ring: 4.3; }
.ss-fx-rays {
  position: absolute;
  left: calc(var(--ray) / -2);
  top: calc(var(--ray) / -2);
  width: var(--ray);
  height: var(--ray);
  opacity: 0;
  animation: ss-rays-in 0.6s ease-out forwards;
}
.ss-fx-rays::before {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: repeating-conic-gradient(from 0deg, var(--c) 0deg 9deg, transparent 9deg 24deg);
  -webkit-mask-image: radial-gradient(circle, #000 25%, transparent 70%);
  mask-image: radial-gradient(circle, #000 25%, transparent 70%);
  animation: ss-spin 10s linear infinite;
}
.ss-fx.fx-glow .ss-fx-rays::before {
  background: repeating-conic-gradient(from 0deg, #ff5fa2 0deg 10deg, transparent 10deg 20deg,
    #ffd23f 20deg 30deg, transparent 30deg 40deg, #4cc9ff 40deg 50deg, transparent 50deg 60deg);
  animation-duration: 6s;
}
.ss-fx-ring {
  position: absolute;
  left: -56px;
  top: -56px;
  width: 112px;
  height: 112px;
  border: 8px solid var(--c);
  border-radius: 50%;
  box-shadow: 0 0 0 4px #fff;
  opacity: 0;
  animation: ss-ring 0.7s ease-out forwards;
}
.ss-fx-ring.two { border-color: #fff; box-shadow: 0 0 0 4px var(--c); animation-delay: 0.16s; }
.ss-spark {
  position: absolute;
  left: 0;
  top: 0;
  font: 700 var(--sz, 18px)/1 var(--font);
  color: var(--c);
  text-shadow: 0 2px 0 var(--ink), 1px 0 0 var(--ink), -1px 0 0 var(--ink);
  opacity: 0;
  animation: ss-spark 0.95s cubic-bezier(0.15, 0.8, 0.3, 1) var(--dl, 0s) forwards;
}
.ss-spark.s1 { color: #fff; }
.ss-spark.s2 { color: #ffd23f; }
`;
