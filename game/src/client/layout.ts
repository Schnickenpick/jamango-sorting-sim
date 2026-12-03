/** Shared layout metrics so the DOM HUD and the canvas bars stay aligned. */
export const SIDE_PANEL_WIDTH = 336;
export const SIDE_PANEL_RESERVE = SIDE_PANEL_WIDTH + 20;
export const SIDE_PANEL_BREAKPOINT = 1000;
export const HEADER_HEIGHT = 78;

export function sidePanelInset(width: number): number {
    return width >= SIDE_PANEL_BREAKPOINT ? SIDE_PANEL_RESERVE : 0;
}
