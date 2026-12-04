import type { BarArea } from "./layout";

/**
 * Playful static backdrop for the bar canvas: candy-purple gradient, polka dots, a soft
 * board and a chunky yellow shelf. Rendered once into an offscreen canvas per size change,
 * then blitted with a single drawImage each frame.
 */
const INK = "#1b1036";

interface Cache {
    w: number;
    h: number;
    scale: number;
    left: number;
    top: number;
    width: number;
    baseline: number;
    canvas: HTMLCanvasElement | null;
}

let cache: Cache | null = null;

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
    const radius = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
}

function paint(ctx: CanvasRenderingContext2D, w: number, h: number, area: BarArea): void {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#4a2fc4");
    bg.addColorStop(0.55, "#6c45e0");
    bg.addColorStop(1, "#a35de0");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const glow = ctx.createRadialGradient(w * 0.5, h * 0.95, 0, w * 0.5, h * 0.95, Math.max(w, h) * 0.7);
    glow.addColorStop(0, "rgba(255, 140, 220, 0.28)");
    glow.addColorStop(1, "rgba(255, 140, 220, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Staggered polka dots.
    ctx.fillStyle = "rgba(255, 255, 255, 0.07)";
    const step = 46;
    ctx.beginPath();
    for (let row = 0, y = 12; y < h + step; row++, y += step) {
        for (let x = row % 2 ? step / 2 : 0; x < w + step; x += step) {
            ctx.moveTo(x + 6, y);
            ctx.arc(x, y, 6, 0, Math.PI * 2);
        }
    }
    ctx.fill();

    // Soft board behind the bars.
    const boardX = area.left - 14;
    const boardY = area.top - 10;
    const boardW = area.width + 28;
    const boardH = area.baseline - boardY + 2;
    roundRect(ctx, boardX, boardY, boardW, boardH, 26);
    ctx.fillStyle = "rgba(27, 16, 54, 0.2)";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(27, 16, 54, 0.4)";
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.07)";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 10]);
    ctx.beginPath();
    for (const f of [0.25, 0.5, 0.75]) {
        const y = Math.round(area.top + (area.baseline - area.top) * f) + 0.5;
        ctx.moveTo(area.left, y);
        ctx.lineTo(area.left + area.width, y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Chunky shelf the bars stand on.
    const shelfH = area.compact ? 12 : 16;
    const shelfX = area.left - 16;
    const shelfW = area.width + 32;
    roundRect(ctx, shelfX, area.baseline + 5, shelfW, shelfH, shelfH / 2);
    ctx.fillStyle = INK;
    ctx.fill();
    const shelf = ctx.createLinearGradient(0, area.baseline, 0, area.baseline + shelfH);
    shelf.addColorStop(0, "#ffe36e");
    shelf.addColorStop(1, "#f0a000");
    roundRect(ctx, shelfX, area.baseline, shelfW, shelfH, shelfH / 2);
    ctx.fillStyle = shelf;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
    ctx.fillRect(shelfX + 12, area.baseline + 3, shelfW - 24, 2);
}

export function drawBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number, area: BarArea): void {
    // `window` is undefined in Jamango scripts; the engine pre-scales ctx by the DPR, so read it from the transform.
    const scale = Math.min(2, Math.max(1, ctx.getTransform?.().a || 1));
    const c = cache;
    const stale =
        !c ||
        c.w !== w ||
        c.h !== h ||
        c.scale !== scale ||
        c.left !== area.left ||
        c.top !== area.top ||
        c.width !== area.width ||
        c.baseline !== area.baseline;

    if (stale) {
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(w * scale));
        canvas.height = Math.max(1, Math.round(h * scale));
        const off = canvas.getContext("2d");
        if (off) {
            off.scale(scale, scale);
            paint(off, w, h, area);
        }
        cache = {
            w,
            h,
            scale,
            left: area.left,
            top: area.top,
            width: area.width,
            baseline: area.baseline,
            canvas: off ? canvas : null,
        };
    }

    if (cache?.canvas) ctx.drawImage(cache.canvas, 0, 0, w, h);
    else paint(ctx, w, h, area);
}
