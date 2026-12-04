/** Shared layout metrics so the DOM HUD and the canvas bars stay aligned. */
export const SIDE_PANEL_WIDTH = 500;
export const SIDE_PANEL_RESERVE = SIDE_PANEL_WIDTH + 26;
export const SIDE_PANEL_BREAKPOINT = 1180;
export const COMPACT_BREAKPOINT = 720;

/** Top of the bar board (below the money header). */
export const HEADER_HEIGHT = 116;
export const HEADER_HEIGHT_COMPACT = 92;

/** Space under the bar baseline (the shelf the bars stand on). */
export const BOARD_BOTTOM = 40;
export const BOARD_BOTTOM_COMPACT = 30;

/** Fraction of the board height where the SORTED! banner is centered. */
export const BANNER_FRACTION = 0.24;

export function sidePanelInset(width: number): number {
    return width >= SIDE_PANEL_BREAKPOINT ? SIDE_PANEL_RESERVE : 0;
}

export interface BarArea {
    left: number;
    top: number;
    width: number;
    height: number;
    baseline: number;
    compact: boolean;
}

const area: BarArea = { left: 0, top: 0, width: 0, height: 0, baseline: 0, compact: false };

/** Board rect for the canvas bars. Returns a reused object (no per-frame allocation). */
export function barArea(width: number, height: number): BarArea {
    const compact = width < COMPACT_BREAKPOINT;
    const pad = compact ? 16 : 30;
    const top = compact ? HEADER_HEIGHT_COMPACT : HEADER_HEIGHT;
    const baseline = height - (compact ? BOARD_BOTTOM_COMPACT : BOARD_BOTTOM);
    const right = width - sidePanelInset(width) - pad;
    area.left = pad;
    area.top = top;
    area.width = Math.max(40, right - pad);
    area.height = Math.max(60, baseline - top);
    area.baseline = top + area.height;
    area.compact = compact;
    return area;
}
