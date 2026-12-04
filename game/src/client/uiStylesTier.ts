/**
 * Server-sync states (connecting, waiting for the next round, request in flight) and the
 * "ink" tier look. Ink tiers (the secret tier's #1e1b4b) are too dark for the purple theme,
 * so uiDom swaps --c for a luminous accent and adds .ss-ink; here they become a starry void
 * with white outlined text and a lavender glow. Must come after the panel and case sheets.
 */
export const TIER_CSS = `
#ss-root {
  --void:
    radial-gradient(circle at 18% 26%, #fff 0 1.2px, transparent 2px),
    radial-gradient(circle at 74% 62%, #e0e7ff 0 1px, transparent 1.8px),
    radial-gradient(circle at 57% 16%, #c4b5fd 0 1.1px, transparent 1.9px),
    radial-gradient(circle at 34% 80%, #fff 0 0.9px, transparent 1.6px),
    radial-gradient(circle at 88% 30%, #a5f3fc 0 0.9px, transparent 1.6px),
    radial-gradient(120% 120% at 50% 0%, #5b21b6 0%, #1e1b4b 55%, #0b0820 100%);
}

/* ---------- server sync states ---------- */
.ss-status.connecting {
  background: #4cc9ff;
  color: #fff;
  text-shadow: var(--stroke-sm);
  animation: ss-blink 0.6s ease-in-out infinite alternate;
}
.ss-money.connecting { background: linear-gradient(180deg, #e4e0f2, #b3aed0 55%, #8f89b0); }
.ss-shuffle.waiting .ss-shuffle-btn { --b: #b3aed0; --bd: #7c7699; cursor: progress; }
.ss-shuffle.waiting .ss-shuffle-sub { animation: ss-blink 0.6s ease-in-out infinite alternate; }
.ss-stack.busy .ss-btn:not(.pending):not(:disabled) { opacity: 0.6; cursor: progress; }

/* ---------- ink tiers: starry void ---------- */
.ss-tint.ss-ink { --c-dark: #1e1b4b; --c-light: #ddd6fe; }
.ss-tier-chip.ss-ink,
.ss-tier-chip.ss-ink.ss-glow,
.ss-algo-badge .ss-tier-chip.ss-ink {
  background: var(--void);
  color: #fff;
  text-shadow: var(--stroke-sm), 0 0 6px var(--c);
  box-shadow: 0 0 8px 1px var(--c);
}
.ss-algo-badge.ss-ink { background: var(--void); }
.ss-algo-badge.ss-ink .ss-algo-icon { text-shadow: 0 0 6px var(--c); }
.ss-group.ss-ink .ss-group-ico,
.ss-algo.ss-ink:not(.locked) .ss-algo-ico,
.ss-result.ss-ink .ss-result-icon {
  background: var(--void);
  text-shadow: var(--stroke-sm), 0 0 8px var(--c);
}
.ss-algo.ss-ink.owned, .ss-algo.ss-ink.active { box-shadow: 0 5px 0 var(--ink), 0 0 14px 2px var(--c); }
.ss-algo.ss-ink.active { box-shadow: 0 5px 0 var(--ink), 0 0 0 4px #ffd23f, 0 0 16px 4px var(--c); }
.ss-crate.ss-ink .ss-crate-art,
.ss-ink .ss-bigcrate-art {
  background: repeating-linear-gradient(-45deg, rgba(196, 181, 253, 0.14) 0 12px, transparent 12px 24px), var(--void);
}
.ss-tile.ss-ink { background: linear-gradient(180deg, rgba(255, 255, 255, 0.18), transparent 55%), var(--void); }
.ss-tile.ss-ink .ss-tile-glyph { text-shadow: var(--stroke), 0 0 10px var(--c); }
.ss-result.ss-ink .ss-result-title { color: #fff; text-shadow: var(--stroke), 0 5px 0 var(--ink), 0 0 18px var(--c); }
.ss-toast.ss-ink {
  background: var(--void);
  color: #fff;
  text-shadow: var(--stroke-sm), 0 0 8px var(--tc);
  box-shadow: 0 5px 0 var(--ink), inset 0 0 0 2px var(--tc), 0 0 16px 3px rgba(196, 181, 253, 0.5);
}
`;
