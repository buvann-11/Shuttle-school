import type { Vec2 } from '../pose';

/** Colours read from CSS custom properties so the canvas follows the theme. */
export interface Palette {
  court: string;
  courtShade: string;
  accent: string;
  figureNear: string;
  figureFar: string;
  racketSide: string;
  cork: string;
  skirt: string;
  skirtEdge: string;
}

export interface Viewport {
  /** Logical drawing size; the caller scales the context to the real pixel size. */
  width: number;
  height: number;
}

export const TAU = Math.PI * 2;
export const DEG = Math.PI / 180;
export const INK = '#0d2a20';
export const LINE = 'rgba(255,255,255,.9)';
export const FONT_UI = 'Barlow, system-ui, sans-serif';
export const FONT_MONO = '"IBM Plex Mono", ui-monospace, monospace';

/** True when the logical viewport is the narrow (phone) layout. */
export const isNarrow = (v: Viewport): boolean => v.width < 1000;

/**
 * The step caption overlays the top of the stage; diagrams start below it.
 * Phones show the caption larger relative to the drawing.
 */
export const hudBottom = (v: Viewport): number => (isNarrow(v) ? 150 : 96);

/** Phones show the stage smaller, so text is drawn larger in logical pixels. */
export const fontPx = (v: Viewport, px: number): number => Math.round(isNarrow(v) ? px * 1.4 : px);

/** Logical width of the canvas being drawn on (undefined in environments without transforms). */
function logicalWidth(ctx: CanvasRenderingContext2D): number | undefined {
  if (typeof ctx.getTransform !== 'function') return undefined;
  const m = ctx.getTransform();
  // Only meaningful for unrotated drawing.
  if (!m.a || m.b || m.c) return undefined;
  return ctx.canvas.width / Math.abs(m.a);
}

export function polyline(
  ctx: CanvasRenderingContext2D,
  pts: readonly Vec2[],
  color: string,
  width: number,
): void {
  const [first, ...rest] = pts;
  if (!first) return;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(first[0], first[1]);
  for (const p of rest) ctx.lineTo(p[0], p[1]);
  ctx.stroke();
}

export function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rr = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.arcTo(x + w, y, x + w, y + rr, rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
  ctx.lineTo(x + rr, y + h);
  ctx.arcTo(x, y + h, x, y + h - rr, rr);
  ctx.lineTo(x, y + rr);
  ctx.arcTo(x, y, x + rr, y, rr);
  ctx.closePath();
}

/** A capsule (rounded line) from a to b: fingers, thumbs, limbs. */
export function capsule(
  ctx: CanvasRenderingContext2D,
  a: Vec2,
  b: Vec2,
  width: number,
  fill: string,
  stroke: string,
  strokeWidth = 3,
): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width + strokeWidth * 2;
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.lineTo(b[0], b[1]);
  ctx.stroke();
  ctx.strokeStyle = fill;
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.restore();
}

export function fillBackground(ctx: CanvasRenderingContext2D, v: Viewport, pal: Palette): void {
  ctx.fillStyle = pal.court;
  ctx.fillRect(0, 0, v.width, v.height);
  const g = ctx.createRadialGradient(
    v.width / 2,
    v.height * 0.55,
    40,
    v.width / 2,
    v.height * 0.55,
    v.width * 0.75,
  );
  g.addColorStop(0, 'rgba(255,255,255,.06)');
  g.addColorStop(1, 'rgba(0,0,0,.22)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, v.width, v.height);
}

/**
 * A text label with a soft dark backing so it stays readable on any colour.
 * `align` is where the anchor sits relative to the text.
 */
export function tag(
  ctx: CanvasRenderingContext2D,
  text: string,
  at: Vec2,
  {
    align = 'center',
    size = 20,
    color = '#fff',
    background = 'rgba(8,30,22,.72)',
    weight = 600,
  }: {
    align?: CanvasTextAlign;
    size?: number;
    color?: string;
    background?: string | null;
    weight?: number;
  } = {},
): void {
  ctx.save();
  ctx.font = `${String(weight)} ${String(size)}px ${FONT_UI}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  const w = ctx.measureText(text).width;
  const padX = size * 0.5;
  let left = align === 'center' ? at[0] - w / 2 : align === 'right' ? at[0] - w : at[0];
  // Keep labels on the canvas.
  const lw = logicalWidth(ctx);
  if (lw !== undefined) {
    const shift = Math.max(0, padX + 4 - left) - Math.max(0, left + w + padX + 4 - lw);
    left += shift;
    at = [at[0] + shift, at[1]];
  }
  if (background) {
    const h = size * 1.55;
    ctx.fillStyle = background;
    roundRect(ctx, left - padX, at[1] - h / 2, w + padX * 2, h, h / 2);
    ctx.fill();
  }
  ctx.fillStyle = color;
  ctx.fillText(text, at[0], at[1] + 1);
  ctx.restore();
}

/** A label joined to the thing it names by a thin leader line and a dot. */
export function callout(
  ctx: CanvasRenderingContext2D,
  text: string,
  target: Vec2,
  labelAt: Vec2,
  { color = '#fff', size = 20 }: { color?: string; size?: number } = {},
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(labelAt[0], labelAt[1]);
  ctx.lineTo(target[0], target[1]);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(target[0], target[1], 5, 0, TAU);
  ctx.fill();
  ctx.restore();
  const align: CanvasTextAlign =
    labelAt[0] < target[0] - 4 ? 'right' : labelAt[0] > target[0] + 4 ? 'left' : 'center';
  const dx = align === 'right' ? -8 : align === 'left' ? 8 : 0;
  tag(ctx, text, [labelAt[0] + dx, labelAt[1]], { align, size, color: '#fff' });
}

/** Shuttle seen from the side, cork leading along `angle`. */
export function drawShuttle(
  ctx: CanvasRenderingContext2D,
  pos: Vec2,
  angle: number,
  pal: Palette,
  scale = 1,
): void {
  ctx.save();
  ctx.translate(pos[0], pos[1]);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.fillStyle = pal.skirt;
  ctx.strokeStyle = pal.skirtEdge;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -3.5);
  ctx.lineTo(-15, -8);
  ctx.lineTo(-15, 8);
  ctx.lineTo(0, 3.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = pal.cork;
  ctx.beginPath();
  ctx.arc(1, 0, 4.5, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** Draws text that must read correctly even when the scene is mirrored. */
export function unmirrored(
  ctx: CanvasRenderingContext2D,
  v: Viewport,
  mirror: boolean,
  draw: () => void,
): void {
  ctx.save();
  if (mirror) {
    ctx.translate(v.width, 0);
    ctx.scale(-1, 1);
  }
  draw();
  ctx.restore();
}

/** Mirrors an x coordinate for left-handed players. */
export const mx = (v: Viewport, mirror: boolean, x: number): number => (mirror ? v.width - x : x);
