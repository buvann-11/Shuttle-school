import type { Vec2 } from '../pose';
import { DEG, FONT_UI, hudBottom, isNarrow, TAU, type Palette, type Viewport } from './common';

/** Half-court dimensions in metres (net at y = 0, back line at y = 6.7). */
export const COURT = {
  doublesHalfWidth: 3.05,
  singlesHalfWidth: 2.59,
  shortService: 1.98,
  doublesLongService: 5.94,
  length: 6.7,
  /** Where you recover to between shots. */
  base: [0, 3.4] as Vec2,
} as const;

/** Players and feet are drawn at this multiple of real size to stay legible. */
const FIGURE_ZOOM = 1.45;

export interface CourtLayout {
  scale: number;
  /** Canvas position of court point (0, 0): the middle of the net. */
  origin: Vec2;
  mirror: boolean;
}

export function courtLayout(
  v: Viewport,
  mirror: boolean,
  { top = hudBottom(v) + 18, bottom = 26, centerX = v.width / 2 } = {},
): CourtLayout {
  const h = v.height - top - bottom;
  const scale = Math.min(
    h / (COURT.length + 0.2),
    (v.width - 40) / (COURT.doublesHalfWidth * 2 + 0.4),
  );
  return { scale, origin: [centerX, top + 0.1 * scale], mirror };
}

/** Court metres → canvas pixels (left-handers see the court mirrored). */
export function toCanvas(L: CourtLayout, p: readonly [number, number, ...unknown[]]): Vec2 {
  const x = L.mirror ? -p[0] : p[0];
  return [L.origin[0] + x * L.scale, L.origin[1] + p[1] * L.scale];
}

export function drawHalfCourt(ctx: CanvasRenderingContext2D, L: CourtLayout, pal: Palette): void {
  const c = (x: number, y: number) => toCanvas(L, [x, y]);
  const [x0, y0] = c(-COURT.doublesHalfWidth, 0);
  const [x1, y1] = c(COURT.doublesHalfWidth, COURT.length);
  const left = Math.min(x0, x1);
  const right = Math.max(x0, x1);

  // Playing surface.
  ctx.fillStyle = pal.courtShade;
  ctx.fillRect(left - 0.12 * L.scale, y0, right - left + 0.24 * L.scale, y1 - y0 + 0.12 * L.scale);

  ctx.strokeStyle = 'rgba(255,255,255,.85)';
  ctx.lineWidth = Math.max(2, 0.04 * L.scale);
  const line = (a: Vec2, b: Vec2) => {
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
  };
  const W = COURT.doublesHalfWidth;
  const S = COURT.singlesHalfWidth;
  line(c(-W, 0), c(-W, COURT.length));
  line(c(W, 0), c(W, COURT.length));
  line(c(-S, 0), c(-S, COURT.length));
  line(c(S, 0), c(S, COURT.length));
  line(c(-W, COURT.length), c(W, COURT.length));
  line(c(-W, COURT.doublesLongService), c(W, COURT.doublesLongService));
  line(c(-W, COURT.shortService), c(W, COURT.shortService));
  line(c(0, COURT.shortService), c(0, COURT.length));

  // Net: a thick band with posts.
  ctx.fillStyle = 'rgba(255,255,255,.95)';
  ctx.fillRect(left - 0.2 * L.scale, y0 - 5, right - left + 0.4 * L.scale, 6);
  ctx.fillStyle = 'rgba(255,255,255,.25)';
  ctx.fillRect(left - 0.2 * L.scale, y0 + 1, right - left + 0.4 * L.scale, 8);
  ctx.fillStyle = '#fff';
  for (const px of [left - 0.2 * L.scale, right + 0.2 * L.scale]) {
    ctx.beginPath();
    ctx.arc(px, y0 - 2, 6, 0, TAU);
    ctx.fill();
  }
  ctx.font = `600 ${String(Math.round(0.2 * L.scale))}px ${FONT_UI}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,.6)';
  ctx.fillText('NET', (left + right) / 2, y0 + 0.32 * L.scale);

  // Base.
  const b = c(COURT.base[0], COURT.base[1]);
  ctx.strokeStyle = 'rgba(255,255,255,.45)';
  ctx.setLineDash([6, 6]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(b[0], b[1], 0.42 * L.scale, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  ctx.font = `600 ${String(Math.round(0.16 * L.scale))}px ${FONT_UI}`;
  ctx.fillText('BASE', b[0], b[1] + 0.62 * L.scale);
}

/** A shoe print. `heading` is in degrees, 0 = toes toward the net. */
export function drawFootprint(
  ctx: CanvasRenderingContext2D,
  L: CourtLayout,
  pos: readonly [number, number, number],
  color: string,
  {
    lifted = 0,
    alpha = 1,
    isRight = true,
  }: { lifted?: number; alpha?: number; isRight?: boolean } = {},
): void {
  const [cx, cy] = toCanvas(L, pos);
  const heading = (L.mirror ? -pos[2] : pos[2]) * DEG;
  // Drawn larger than life so the feet read clearly on a whole half court.
  const len = 0.3 * L.scale * FIGURE_ZOOM;
  const wid = 0.12 * L.scale * FIGURE_ZOOM;
  // Right and left shoes are mirror images; a mirrored court swaps them.
  const flip = (isRight ? 1 : -1) * (L.mirror ? -1 : 1);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  ctx.rotate(heading);
  if (lifted > 0) {
    ctx.fillStyle = 'rgba(0,0,0,.25)';
    ctx.beginPath();
    ctx.ellipse(4 * lifted, 6 * lifted, wid * 0.62, len * 0.55, 0, 0, TAU);
    ctx.fill();
    ctx.translate(-3 * lifted, -5 * lifted);
    ctx.scale(1 + 0.12 * lifted, 1 + 0.12 * lifted);
  }
  ctx.scale(flip, 1);
  ctx.fillStyle = color;
  ctx.strokeStyle = 'rgba(8,30,22,.65)';
  ctx.lineWidth = 2;
  // Forefoot (wider, angled toward the big toe) and heel.
  ctx.beginPath();
  ctx.ellipse(-wid * 0.08, -len * 0.18, wid * 0.55, len * 0.34, -0.12, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(wid * 0.05, len * 0.3, wid * 0.4, len * 0.2, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** A shuttle seen from above: feather ring with the cork in the middle. */
export function drawShuttleTop(
  ctx: CanvasRenderingContext2D,
  at: Vec2,
  pal: Palette,
  scale: number,
): void {
  const r = 0.09 * scale;
  ctx.save();
  ctx.fillStyle = pal.skirt;
  ctx.strokeStyle = pal.skirtEdge;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(at[0], at[1], r, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = pal.cork;
  ctx.beginPath();
  ctx.arc(at[0], at[1], r * 0.42, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** The player seen from above: shoulders, head and racket. */
export function drawPlayerTop(
  ctx: CanvasRenderingContext2D,
  L: CourtLayout,
  at: Vec2,
  headingDeg: number,
  pal: Palette,
  { holding = false, racket = true }: { holding?: boolean; racket?: boolean } = {},
): void {
  const [cx, cy] = toCanvas(L, at);
  const s = L.scale * FIGURE_ZOOM;
  const flip = L.mirror ? -1 : 1;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(headingDeg * DEG * flip);
  ctx.scale(flip, 1);
  // Shoulders.
  ctx.fillStyle = 'rgba(244,247,245,.92)';
  ctx.strokeStyle = 'rgba(8,30,22,.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 0.25 * s, 0.11 * s, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  // Head, slightly forward.
  ctx.fillStyle = pal.figureNear;
  ctx.beginPath();
  ctx.arc(0, -0.03 * s, 0.1 * s, 0, TAU);
  ctx.fill();
  ctx.stroke();
  // Nose: which way the player faces.
  ctx.fillStyle = pal.accent;
  ctx.beginPath();
  ctx.arc(0, -0.13 * s, 0.03 * s, 0, TAU);
  ctx.fill();
  if (racket) {
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = Math.max(3, 0.035 * s);
    ctx.beginPath();
    ctx.moveTo(0.24 * s, -0.04 * s);
    ctx.lineTo(0.33 * s, -0.38 * s);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0.37 * s, -0.55 * s, 0.07 * s, 0.13 * s, 0.25, 0, TAU);
    ctx.stroke();
  }
  // The other hand carries the shuttle.
  if (holding) drawShuttleTop(ctx, [-0.27 * s, -0.14 * s], pal, s * 1.3);
  ctx.restore();
}

/** A pulsing ring around a court point. */
export function drawTarget(
  ctx: CanvasRenderingContext2D,
  L: CourtLayout,
  p: Vec2,
  t: number,
  color: string,
): void {
  const [x, y] = toCanvas(L, p);
  const k = (t % 1200) / 1200;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.globalAlpha = 1 - k;
  ctx.beginPath();
  ctx.arc(x, y, (0.15 + 0.35 * k) * L.scale, 0, TAU);
  ctx.stroke();
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, 0.07 * L.scale, 0, TAU);
  ctx.fill();
  ctx.restore();
}

export const courtIsCompact = isNarrow;
