import { formatMoneyShort } from "../shared/format";
import { isFlashing, state } from "./game";
import { roundPerBar } from "./round";
import { BANNER_FRACTION, barArea } from "./layout";
import { drawBackdrop } from "./uiCanvasBg";

/**
 * Cartoon bar board: candy-rainbow bars with ink outlines and offset shadows. Bars light up
 * and squash-and-stretch when they lock into place. No shadowBlur anywhere (too slow on
 * Chromebooks); depth comes from offset fills and strokes.
 */
const INK = "#1b1036";
const SHADOW = "rgba(27, 16, 54, 0.45)";
const SHINE = "rgba(255, 255, 255, 0.45)";
const FONT = "Fredoka, Quicksand, 'Segoe UI', sans-serif";
const POP_T = 0.45;
const LABEL_T = 0.9;
const CONFETTI = 26;
const CONFETTI_COLORS = ["#ff5fa2", "#ffd23f", "#7dff8f", "#4cc9ff", "#c38bff", "#ffffff"];

interface Palette {
    n: number;
    candy: string[];
    dull: string[];
}

const palette: Palette = { n: -1, candy: [], dull: [] };

/** Rainbow by value (pink → red → yellow → green → blue → purple), so a sorted row is a rainbow. */
function ensurePalette(n: number): void {
    if (palette.n === n) return;
    palette.n = n;
    palette.candy = [];
    palette.dull = [];
    for (let v = 1; v <= n; v++) {
        const t = n <= 1 ? 0 : (v - 1) / (n - 1);
        const hue = Math.round((330 + t * 300) % 360);
        palette.candy.push(`hsl(${hue}, 95%, 61%)`);
        palette.dull.push(`hsl(${hue}, 62%, 71%)`);
    }
}

function roundTop(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
    const radius = Math.max(0, Math.min(r, w / 2, h));
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + radius);
    ctx.arcTo(x, y, x + radius, y, radius);
    ctx.lineTo(x + w - radius, y);
    ctx.arcTo(x + w, y, x + w, y + radius, radius);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
}

/** Squash then stretch then settle, for e in [0, 1]. Returns the vertical scale. */
function squash(e: number): number {
    const k = 1 - e;
    return 1 - 0.32 * Math.cos(e * Math.PI * 3) * k * k;
}

function easeOutElastic(u: number): number {
    if (u <= 0) return 0;
    if (u >= 1) return 1;
    return Math.pow(2, -10 * u) * Math.sin((u * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1;
}

function hash(i: number, seed: number): number {
    const s = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
    return s - Math.floor(s);
}

function drawBar(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    fill: string,
    lw: number,
    shine: boolean,
): void {
    if (lw > 0) {
        ctx.fillStyle = SHADOW;
        roundTop(ctx, x + 3, y + 3, w, h - 3, r);
        ctx.fill();
    }
    ctx.fillStyle = fill;
    roundTop(ctx, x, y, w, h, r);
    ctx.fill();
    if (lw > 0) {
        ctx.lineWidth = lw;
        ctx.strokeStyle = INK;
        ctx.stroke();
    }
    if (shine && w >= 9 && h > 14) {
        ctx.fillStyle = SHINE;
        const sw = Math.max(2, w * 0.18);
        roundTop(ctx, x + w * 0.2, y + lw + 3, sw, h - lw - 9, sw / 2);
        ctx.fill();
    }
}

function outlinedText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, fill: string, lw: number): void {
    ctx.lineWidth = lw;
    ctx.strokeStyle = INK;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = fill;
    ctx.fillText(text, x, y);
}

function drawBanner(ctx: CanvasRenderingContext2D, cx: number, cy: number, areaW: number, time: number): void {
    const c = state.celebrate;
    const lastStart = (state.n - 1) * c.stagger;
    const fadeStart = lastStart + c.hold - 0.35;
    const fadeOut = fadeStart > 0 ? Math.max(0, 1 - (c.t - fadeStart) / 0.35) : 1;
    if (fadeOut <= 0.01) return;
    const scale = easeOutElastic(Math.min(1, c.t / 0.6));
    const size = Math.min(80, Math.max(36, areaW * 0.085));

    ctx.save();
    ctx.globalAlpha = fadeOut;
    ctx.translate(cx, cy);
    ctx.rotate(-0.05 + Math.sin(time * 4) * 0.025);
    ctx.scale(scale, scale);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.font = `700 ${size}px ${FONT}`;
    ctx.fillStyle = INK;
    ctx.fillText("SORTED!", 0, size * 0.1);
    outlinedText(ctx, "SORTED!", 0, 0, "#ffd23f", size * 0.16);

    const sub = size * 0.5;
    ctx.font = `700 ${sub}px ${FONT}`;
    ctx.fillStyle = INK;
    ctx.fillText(`+${formatMoneyShort(c.total)}`, 0, size * 0.88 + sub * 0.1);
    outlinedText(ctx, `+${formatMoneyShort(c.total)}`, 0, size * 0.88, "#8dff9c", sub * 0.2);
    if (c.bonus > 0) {
        ctx.font = `700 ${Math.max(12, size * 0.2)}px ${FONT}`;
        outlinedText(ctx, `incl. ${formatMoneyShort(c.bonus)} solve bonus`, 0, size * 1.38, "#ffffff", 4);
    }
    ctx.restore();
}

function drawConfetti(ctx: CanvasRenderingContext2D, left: number, top: number, w: number, h: number): void {
    const c = state.celebrate;
    // Round id, not totalRounds: the server confirms the round mid-celebration, and a
    // changing seed would make every confetti piece jump.
    const seed = state.round ? state.round.id : 0;
    const lastStart = (state.n - 1) * c.stagger;
    const fade = Math.max(0, Math.min(1, (lastStart + c.hold - c.t) / 0.4));
    if (fade <= 0) return;
    ctx.save();
    ctx.globalAlpha = fade;
    for (let i = 0; i < CONFETTI; i++) {
        const r1 = hash(i, seed);
        const r2 = hash(i + 101, seed);
        const t = c.t - r2 * 0.25;
        if (t <= 0) continue;
        const x = left + r1 * w + Math.sin(t * 5 + i) * 14;
        const y = top - 10 + t * (120 + r2 * 160) + t * t * 120;
        if (y > top + h) continue;
        const flip = Math.abs(Math.cos(t * (6 + r1 * 6)));
        ctx.fillStyle = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
        ctx.fillRect(x - 5 * flip, y, 10 * flip + 1, 6);
    }
    ctx.restore();
}

/** Shown on the empty board until the first server snapshot arrives. */
function drawConnecting(ctx: CanvasRenderingContext2D, cx: number, cy: number, time: number): void {
    const dots = ".".repeat(1 + (Math.floor(time * 2.5) % 3));
    ctx.save();
    ctx.translate(cx, cy + Math.sin(time * 3) * 6);
    ctx.rotate(Math.sin(time * 2) * 0.03);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.font = `700 34px ${FONT}`;
    outlinedText(ctx, "Connecting" + dots, 0, 0, "#ffd23f", 6);
    ctx.font = `700 15px ${FONT}`;
    outlinedText(ctx, "loading your bars from the server", 0, 34, "#ffffff", 4);
    ctx.restore();
}

export function renderBars(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    _dt: number,
    time: number,
): void {
    if (!state.ready) return;
    const area = barArea(width, height);
    drawBackdrop(ctx, width, height, area);
    if (!state.synced) {
        drawConnecting(ctx, area.left + area.width / 2, area.top + area.height * 0.45, time);
        return;
    }

    const n = state.n;
    if (n <= 0 || state.bars.length !== n) return;
    ensurePalette(n);

    const { left, top, baseline } = area;
    const slot = area.width / n;
    const gap = Math.max(1, Math.min(8, slot * 0.2));
    const barW = Math.max(1, slot - gap);
    const maxBarH = area.height * 0.9;
    const minBarH = 6;
    const lw = slot >= 14 ? 2.5 : slot >= 8 ? 1.5 : 0;
    const radius = Math.min(10, barW * 0.4);
    const celebrating = state.phase === "celebrate";
    const c = state.celebrate;
    const showLabels = slot >= 24;
    const highlightOn = state.highlightTtl > 0;
    // The round's own algorithm sets its payout (an algorithm switch only applies from its new round).
    const perBar = formatMoneyShort(celebrating ? c.perBar : roundPerBar());
    const numberFont = `700 ${Math.round(Math.min(14, Math.max(10, barW * 0.42)))}px ${FONT}`;

    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.lineJoin = "round";

    for (let i = 0; i < n; i++) {
        const value = state.bars[i];
        const barH = minBarH + (value / n) * (maxBarH - minBarH);
        const cx = left + i * slot + slot / 2;
        const locked = celebrating || state.paidBars[i] === true;
        const active = highlightOn && state.highlight.includes(i);
        const flashing = celebrating && isFlashing(i);

        // Pop on lock (sorting) or on the celebration wave (celebrate).
        let e = -1;
        if (celebrating) {
            const start = c.flashStarts[i];
            if (start >= 0) e = (c.t - start) / POP_T;
        } else if (state.lockFx[i] >= 0) {
            e = (state.time - state.lockFx[i]) / POP_T;
        }
        const popping = e >= 0 && e < 1;
        const sy = popping ? squash(e) : 1;
        const sx = popping ? Math.min(slot / barW, 1 + (1 - sy) * 0.6) : 1;
        const w = barW * sx;
        const h = barH * sy;
        const x = cx - w / 2;
        const y = baseline - h;

        const fill = flashing || active ? "#ffffff" : locked ? palette.candy[value - 1] : palette.dull[value - 1];
        drawBar(ctx, x, y, w, h, radius, fill ?? "#ffffff", lw, locked && !flashing);

        if (popping && e < 0.35 && !flashing) {
            ctx.globalAlpha = 1 - e / 0.35;
            ctx.fillStyle = "#ffffff";
            roundTop(ctx, x, y, w, h, radius);
            ctx.fill();
            ctx.globalAlpha = 1;
        }

        if (barW >= 22) {
            ctx.font = numberFont;
            outlinedText(ctx, String(value), cx, baseline - 6, "#ffffff", 3);
        }

        // Floating "+$" over bars that just paid.
        if (showLabels && e >= 0) {
            const elapsed = e * POP_T;
            if (elapsed <= LABEL_T) {
                const alpha = Math.max(0, Math.min(1, Math.min(elapsed * 8, (LABEL_T - elapsed) * 4)));
                if (alpha > 0.02) {
                    const pop = 1 + 0.35 * Math.max(0, 1 - elapsed * 6);
                    ctx.globalAlpha = alpha;
                    ctx.font = `700 ${Math.round(13 * pop)}px ${FONT}`;
                    outlinedText(ctx, `+${perBar}`, cx, Math.max(top + 14, y - 8 - elapsed * 26), "#8dff9c", 4);
                    ctx.globalAlpha = 1;
                }
            }
        }
    }

    if (celebrating) {
        drawConfetti(ctx, left, top, area.width, area.height);
        drawBanner(ctx, left + area.width / 2, top + area.height * BANNER_FRACTION, area.width, time);
    }
}
