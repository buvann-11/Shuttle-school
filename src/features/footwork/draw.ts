import type { Vec2 } from '@/engine/pose';
import {
  COURT,
  courtLayout,
  drawHalfCourt,
  drawPlayerTop,
  drawShuttleTop,
  drawTarget,
  fillBackground,
  FONT_UI,
  toCanvas,
  TAU,
  type CourtLayout,
  type Palette,
  type Viewport,
} from '@/engine/render';
import { CORNERS, type CornerId, type Pattern, type PatternFrame } from './patterns';

const COMPACT = { top: 24, bottom: 24 };

function cornerBadge(
  ctx: CanvasRenderingContext2D,
  L: CourtLayout,
  at: Vec2,
  text: string,
  { active = false, done = false }: { active?: boolean; done?: boolean } = {},
) {
  const [x, y] = toCanvas(L, at);
  const r = 0.27 * L.scale;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = active ? '#ffd36b' : done ? 'rgba(255,255,255,.25)' : 'rgba(8,30,22,.55)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = active ? '#fff' : 'rgba(255,255,255,.55)';
  ctx.stroke();
  ctx.fillStyle = active ? '#3a2a00' : '#fff';
  ctx.font = `700 ${String(Math.round(r * 0.95))}px ${FONT_UI}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 1);
  ctx.restore();
}

/** One frame of a looping court pattern, seen from above. */
export function drawPatternScene(
  ctx: CanvasRenderingContext2D,
  v: Viewport,
  pal: Palette,
  pattern: Pattern,
  frame: PatternFrame,
  t: number,
  mirror: boolean,
): void {
  fillBackground(ctx, v, pal);
  const L = courtLayout(v, mirror, COMPACT);
  drawHalfCourt(ctx, L, pal);

  // Route lines from base to each corner.
  const base = toCanvas(L, COURT.base);
  ctx.save();
  ctx.setLineDash([6, 8]);
  ctx.lineWidth = 3;
  pattern.route.forEach((id, i) => {
    const c = toCanvas(L, CORNERS[id].at);
    ctx.strokeStyle = i === frame.leg ? 'rgba(255,211,107,.9)' : 'rgba(255,255,255,.25)';
    ctx.beginPath();
    ctx.moveTo(base[0], base[1]);
    ctx.lineTo(c[0], c[1]);
    ctx.stroke();
  });
  ctx.restore();

  pattern.route.forEach((id, i) => {
    const at = CORNERS[id].at;
    if (pattern.carry && (i > frame.leg || (i === frame.leg && frame.stage === 'out'))) {
      drawShuttleTop(ctx, toCanvas(L, at), pal, L.scale * 1.4);
      return;
    }
    cornerBadge(ctx, L, at, String(i + 1), { active: i === frame.leg, done: i < frame.leg });
  });
  if (frame.stage === 'hit')
    drawTarget(ctx, L, CORNERS[pattern.route[frame.leg] ?? 'front-forehand'].at, t, '#ffd36b');

  drawPlayerTop(ctx, L, frame.at, frame.heading, pal, { holding: frame.carrying });
}

/** The trainer's court: all six corners, the called one lit up. */
export function drawTrainerScene(
  ctx: CanvasRenderingContext2D,
  v: Viewport,
  pal: Palette,
  enabled: readonly CornerId[],
  call: CornerId | null,
  t: number,
  mirror: boolean,
): void {
  fillBackground(ctx, v, pal);
  const L = courtLayout(v, mirror, COMPACT);
  drawHalfCourt(ctx, L, pal);
  for (const id of enabled) {
    cornerBadge(ctx, L, CORNERS[id].at, CORNERS[id].short, { active: id === call });
  }
  if (call) drawTarget(ctx, L, CORNERS[call].at, t, '#ffd36b');
  drawPlayerTop(ctx, L, COURT.base, 0, pal);
}
