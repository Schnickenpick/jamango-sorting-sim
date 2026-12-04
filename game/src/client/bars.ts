import { formatMoneyShort } from "../shared/format";
import { isFlashing, perBarReward, state } from "./game";
import { sidePanelInset } from "./layout";

interface BackgroundCache {
    w: number;
    h: number;
    bg: CanvasGradient;
    glowA: CanvasGradient;
    glowB: CanvasGradient;
}

let cache: BackgroundCache | null = null;

const GRADIENT_STOPS: Array<[number, number, number, number]> = [
    [0, 34, 211, 238],
    [0.25, 59, 130, 246],
    [0.5, 139, 92, 246],
    [0.75, 217, 70, 239],
    [1, 251, 113, 133],
];

function gradientColor(t: number): string {
    const clamped = Math.max(0, Math.min(1, t));
    let left = GRADIENT_STOPS[0];
    let right = GRADIENT_STOPS[GRADIENT_STOPS.length - 1];
    for (let i = 0; i < GRADIENT_STOPS.length - 1; i++) {
        if (clamped >= GRADIENT_STOPS[i][0] && clamped <= GRADIENT_STOPS[i + 1][0]) {
            left = GRADIENT_STOPS[i];
            right = GRADIENT_STOPS[i + 1];
            break;
        }
    }
    const span = Math.max(0.0001, right[0] - left[0]);
    const f = (clamped - left[0]) / span;
    const r = Math.round(left[1] + (right[1] - left[1]) * f);
    const g = Math.round(left[2] + (right[2] - left[2]) * f);
    const b = Math.round(left[3] + (right[3] - left[3]) * f);
    return `rgb(${r}, ${g}, ${b})`;
}

function ensureBackground(ctx: CanvasRenderingContext2D, w: number, h: number): BackgroundCache {
    if (cache && cache.w === w && cache.h === h) return cache;

    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#060a16");
    bg.addColorStop(0.55, "#0a1224");
    bg.addColorStop(1, "#0e1730");

    const glowA = ctx.createRadialGradient(w * 0.15, h * 0.12, 0, w * 0.15, h * 0.12, w * 0.7);
    glowA.addColorStop(0, "rgba(56, 189, 248, 0.16)");
    glowA.addColorStop(0.5, "rgba(99, 102, 241, 0.05)");
    glowA.addColorStop(1, "rgba(0, 0, 0, 0)");

    const glowB = ctx.createRadialGradient(w * 0.9, h * 0.85, 0, w * 0.9, h * 0.85, w * 0.65);
    glowB.addColorStop(0, "rgba(236, 72, 153, 0.12)");
    glowB.addColorStop(0.55, "rgba(168, 85, 247, 0.04)");
    glowB.addColorStop(1, "rgba(0, 0, 0, 0)");

    cache = { w, h, bg, glowA, glowB };
    return cache;
}

function barPath(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number,
    radius: number,
): void {
    const r = Math.max(0, Math.min(radius, width / 2, height / 2));
    ctx.beginPath();
    ctx.moveTo(x, y + height);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.lineTo(x + width - r, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + r);
    ctx.lineTo(x + width, y + height);
    ctx.closePath();
}

export function renderBars(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    _dt: number,
    _time: number,
): void {
    if (!state.ready) return;

    const compact = width < 720;
    const left = compact ? 10 : 18;
    const rightInset = sidePanelInset(width);
    const top = compact ? 70 : 78;
    const bottom = compact ? 16 : 22;
    const areaRight = Math.max(left + 40, width - rightInset - left);
    const areaW = Math.max(40, areaRight - left);
    const areaH = Math.max(60, height - top - bottom);
    const baseline = top + areaH;

    const bg = ensureBackground(ctx, width, height);
    ctx.fillStyle = bg.bg;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = bg.glowA;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = bg.glowB;
    ctx.fillRect(0, 0, width, height);

    const n = state.n;
    if (n <= 0 || state.bars.length !== n) return;

    const slot = areaW / n;
    const gap = Math.max(1, Math.min(6, slot * 0.16));
    const barW = Math.max(1, slot - gap);
    const maxBarH = areaH * 0.9;
    const minBarH = 3;
    const radius = Math.min(6, barW * 0.36);

    // Faint vertical lanes behind the bars.
    ctx.strokeStyle = "rgba(148, 163, 184, 0.065)";
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 7]);
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
        const x = Math.round(left + i * slot) + 0.5;
        ctx.moveTo(x, top);
        ctx.lineTo(x, baseline);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = "rgba(148, 163, 184, 0.3)";
    ctx.beginPath();
    ctx.moveTo(left, baseline + 0.5);
    ctx.lineTo(left + areaW, baseline + 0.5);
    ctx.stroke();

    const celebration = state.celebrate;
    const showPayoutLabels = slot >= 30;

    for (let i = 0; i < n; i++) {
        const value = state.bars[i];
        const t = n <= 1 ? 0 : (value - 1) / (n - 1);
        const barH = minBarH + (value / n) * (maxBarH - minBarH);
        const x = left + i * slot + gap / 2;
        const y = baseline - barH;
        const flashing = isFlashing(i);
        const active = state.highlightTtl > 0 && state.highlight.includes(i);

        if (flashing || active) {
            ctx.save();
            ctx.shadowColor = flashing ? "rgba(255, 255, 255, 0.9)" : "rgba(186, 230, 253, 0.75)";
            ctx.shadowBlur = flashing ? 18 : 11;
            ctx.fillStyle = flashing ? "#ffffff" : "#f8fbff";
            barPath(ctx, x, y, barW, barH, radius);
            ctx.fill();
            ctx.restore();
        } else {
            ctx.fillStyle = gradientColor(t);

            if (state.phase === "celebrate") {
                ctx.save();
                ctx.shadowColor = "rgba(99, 102, 241, 0.45)";
                ctx.shadowBlur = 8;
                barPath(ctx, x, y, barW, barH, radius);
                ctx.fill();
                ctx.restore();
            } else {
                barPath(ctx, x, y, barW, barH, radius);
                ctx.fill();
            }

            if (barW > 5) {
                ctx.fillStyle = "rgba(255, 255, 255, 0.18)";
                ctx.fillRect(x + barW * 0.16, y + 2, barW * 0.68, Math.min(2, barH * 0.1));
            }
        }

        if (barW >= 19) {
            ctx.fillStyle = "rgba(5, 10, 22, 0.72)";
            ctx.textAlign = "center";
            ctx.textBaseline = "alphabetic";
            ctx.font = `800 ${Math.min(11, Math.max(9, barW * 0.5))}px Quicksand, 'Segoe UI', sans-serif`;
            ctx.fillText(String(value), x + barW / 2, baseline - 5);
        }

        // Floating +$ labels above bars during the celebration, like a payout readout.
        const flashStart = celebration.flashStarts[i];
        if (state.phase === "celebrate" && showPayoutLabels && flashStart >= 0) {
            const elapsed = celebration.t - flashStart;
            const alpha = Math.max(0, Math.min(1, elapsed * 5));
            if (alpha > 0.02) {
                ctx.save();
                ctx.globalAlpha = alpha;
                ctx.fillStyle = "rgba(134, 239, 172, 0.95)";
                ctx.textAlign = "center";
                ctx.textBaseline = "alphabetic";
                ctx.font = "800 10px Quicksand, 'Segoe UI', sans-serif";
                ctx.fillText(`+${formatMoneyShort(celebration.perBar)}`, x + barW / 2, Math.max(top + 12, y - 6));
                ctx.restore();
            }
        }

        // Bars pay out the moment they lock into place, so pop the same label during sorting.
        const lockTime = state.lockFx[i];
        if (state.phase === "sorting" && showPayoutLabels && lockTime >= 0) {
            const elapsed = state.time - lockTime;
            if (elapsed >= 0 && elapsed <= 0.9) {
                const alpha = Math.max(0, Math.min(1, Math.min(elapsed * 6, (0.9 - elapsed) * 4)));
                if (alpha > 0.02) {
                    ctx.save();
                    ctx.globalAlpha = alpha;
                    ctx.fillStyle = "rgba(134, 239, 172, 0.95)";
                    ctx.textAlign = "center";
                    ctx.textBaseline = "alphabetic";
                    ctx.font = "800 10px Quicksand, 'Segoe UI', sans-serif";
                    ctx.fillText(
                        `+${formatMoneyShort(perBarReward())}`,
                        x + barW / 2,
                        Math.max(top + 12, y - 6 - elapsed * 16),
                    );
                    ctx.restore();
                }
            }
        }
    }

    if (state.phase === "celebrate") {
        const lastStart = (n - 1) * celebration.stagger;
        const fadeStart = lastStart + celebration.hold - 0.4;
        const fadeOut = fadeStart > 0 ? Math.max(0, 1 - (celebration.t - fadeStart) / 0.4) : 1;
        const fadeIn = Math.min(1, celebration.t * 4);
        const alpha = Math.max(0, Math.min(1, fadeIn * fadeOut));
        if (alpha > 0.01) {
            const cx = left + areaW / 2;
            const cy = top + areaH * 0.22;
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.shadowColor = "rgba(125, 211, 252, 0.9)";
            ctx.shadowBlur = 26;
            ctx.fillStyle = "#ffffff";
            ctx.font = `900 ${Math.min(72, Math.max(34, areaW * 0.075))}px Quicksand, 'Segoe UI', sans-serif`;
            ctx.fillText("SORTED!", cx, cy);
            ctx.shadowColor = "rgba(251, 191, 36, 0.8)";
            ctx.shadowBlur = 18;
            ctx.fillStyle = "#fde68a";
            ctx.font = `800 ${Math.min(28, Math.max(17, areaW * 0.026))}px Quicksand, 'Segoe UI', sans-serif`;
            ctx.fillText(`+${formatMoneyShort(celebration.total)}`, cx, cy + Math.min(58, height * 0.07));
            if (celebration.bonus > 0) {
                ctx.fillStyle = "rgba(253, 224, 71, 0.75)";
                ctx.font = "800 11px Quicksand, 'Segoe UI', sans-serif";
                ctx.fillText(
                    `${formatMoneyShort(celebration.bonus)} solve bonus`,
                    cx,
                    cy + Math.min(78, height * 0.094),
                );
            }
            ctx.restore();
        }
    }
}
