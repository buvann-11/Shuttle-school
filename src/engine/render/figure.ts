import type { FigureLesson } from '@/content/types';
import { forwardKinematics, SEGMENTS, type Joints, type Vec2 } from '../pose';
import { shuttleAt } from '../shuttle';
import { poseAt, type Timeline } from '../timeline';
import {
  drawShuttle,
  FONT_MONO,
  hudBottom,
  isNarrow,
  polyline,
  TAU,
  type Palette,
  type Viewport,
} from './common';

export interface FigureSceneOptions {
  mirror: boolean;
  ghosts: boolean;
  trail: Vec2[] | null;
}

const TRAIL_LENGTH = 34;
const FIGURE_SCALE = 1.95;
const GROUND_Y = 630;
const NET_HEIGHT = 172;

const scaleCache = new WeakMap<FigureLesson, number>();

/** Highest point the lesson reaches (racket head, hand or head), in figure units. */
function peakHeight(lesson: FigureLesson): number {
  let peak = 0;
  for (const k of lesson.keys) {
    const j = forwardKinematics(k.pose);
    const tip = lesson.racket ? j.racketHead : j.racketWrist;
    // The racket oval reaches ~15 units past its tip point.
    peak = Math.max(peak, -tip[1] + (lesson.racket ? 16 : 6), -j.head[1] + SEGMENTS.head);
  }
  return peak;
}

/**
 * Pixels per figure unit: as large as possible while the highest point of the
 * move stays clear of the step caption.
 */
export function figureScale(lesson: FigureLesson, v: Viewport): number {
  let peak = scaleCache.get(lesson);
  if (peak === undefined) {
    peak = peakHeight(lesson);
    scaleCache.set(lesson, peak);
  }
  return Math.min(FIGURE_SCALE, (GROUND_Y - hudBottom(v) - 12) / peak);
}

export function figureOrigin(lesson: FigureLesson, v: Viewport): Vec2 {
  const base = lesson.netX !== null ? 380 : 520;
  return [base - (isNarrow(v) ? 170 : 0), GROUND_Y];
}

function drawBackdrop(ctx: CanvasRenderingContext2D, v: Viewport, pal: Palette, scale: number) {
  ctx.fillStyle = pal.court;
  ctx.fillRect(0, 0, v.width, v.height);
  const g = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  g.addColorStop(0, 'rgba(0,0,0,.18)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, v.width, GROUND_Y);
  ctx.fillStyle = pal.courtShade;
  ctx.fillRect(0, GROUND_Y, v.width, v.height - GROUND_Y);
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  ctx.fillRect(0, GROUND_Y - 1, v.width, 3);
  // Height markers: the figure is ~1.8 m tall, so 111 figure units ≈ 1 m.
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  ctx.font = `13px ${FONT_MONO}`;
  for (let m = 1; m <= 2; m++) {
    const y = GROUND_Y - m * 111 * scale;
    if (y < 20) continue;
    ctx.fillRect(0, y, 14, 1.5);
    ctx.fillText(`${m} m`, 18, y + 4);
  }
}

export function drawFigure(
  ctx: CanvasRenderingContext2D,
  j: Joints,
  pal: Palette,
  {
    alpha = 1,
    lineWidth = 8,
    racket = true,
  }: { alpha?: number; lineWidth?: number; racket?: boolean } = {},
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Far limbs first so the near (racket) side overlaps them.
  polyline(ctx, [j.hip, j.otherKnee, j.otherAnkle, j.otherToe], pal.figureFar, lineWidth);
  polyline(ctx, [j.shoulder, j.otherElbow, j.otherWrist], pal.figureFar, lineWidth - 1);
  polyline(ctx, [j.hip, j.shoulder, j.neck], pal.figureNear, lineWidth + 3);
  ctx.fillStyle = pal.figureNear;
  ctx.beginPath();
  ctx.arc(j.head[0], j.head[1], SEGMENTS.head, 0, TAU);
  ctx.fill();
  polyline(ctx, [j.hip, j.racketKnee, j.racketAnkle, j.racketToe], pal.racketSide, lineWidth);

  if (racket) drawRacket(ctx, j, pal, alpha);

  polyline(ctx, [j.shoulder, j.racketElbow, j.racketWrist], pal.racketSide, lineWidth - 1);
  ctx.fillStyle = pal.racketSide;
  ctx.beginPath();
  ctx.arc(j.racketWrist[0], j.racketWrist[1], racket ? 4.5 : 5.5, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** Racket: shaft, oval head, a few strings. */
function drawRacket(ctx: CanvasRenderingContext2D, j: Joints, pal: Palette, alpha: number) {
  polyline(ctx, [j.racketButt, j.racketThroat], pal.accent, 3);
  const ang = Math.atan2(j.racketHead[1] - j.racketThroat[1], j.racketHead[0] - j.racketThroat[0]);
  const cx = (j.racketThroat[0] + j.racketHead[0]) / 2 + Math.cos(ang) * 6;
  const cy = (j.racketThroat[1] + j.racketHead[1]) / 2 + Math.sin(ang) * 6;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(ang);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 0, 15, 10, 0, 0, TAU);
  ctx.stroke();
  ctx.globalAlpha = alpha * 0.35;
  ctx.lineWidth = 1;
  for (let i = -10; i <= 10; i += 5) {
    const h = Math.sqrt(Math.max(0, 1 - (i / 15) ** 2)) * 10;
    ctx.beginPath();
    ctx.moveTo(i, -h);
    ctx.lineTo(i, h);
    ctx.stroke();
  }
  ctx.restore();
}

function drawNet(ctx: CanvasRenderingContext2D, x: number) {
  ctx.fillStyle = 'rgba(255,255,255,.18)';
  ctx.fillRect(x - 3, -NET_HEIGHT, 6, NET_HEIGHT - 76);
  ctx.fillStyle = '#fff';
  ctx.fillRect(x - 4, -NET_HEIGHT - 3, 8, 6);
  ctx.fillStyle = 'rgba(255,255,255,.9)';
  ctx.fillRect(x - 1.5, -NET_HEIGHT, 3, NET_HEIGHT);
}

function drawTrail(ctx: CanvasRenderingContext2D, trail: readonly Vec2[], color: string) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = color;
  for (let i = 1; i < trail.length; i++) {
    const a = trail[i - 1];
    const b = trail[i];
    if (!a || !b) continue;
    const k = i / trail.length;
    ctx.globalAlpha = k * 0.55;
    ctx.lineWidth = 2 + 5 * k;
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawFigureScene(
  ctx: CanvasRenderingContext2D,
  v: Viewport,
  pal: Palette,
  lesson: FigureLesson,
  tl: Timeline,
  t: number,
  opts: FigureSceneOptions,
): void {
  drawBackdrop(ctx, v, pal, figureScale(lesson, v));
  ctx.save();
  if (opts.mirror) {
    ctx.translate(v.width, 0);
    ctx.scale(-1, 1);
  }
  const [ox, oy] = figureOrigin(lesson, v);
  ctx.translate(ox, oy);
  const scale = figureScale(lesson, v);
  ctx.scale(scale, scale);

  if (lesson.netX !== null) drawNet(ctx, lesson.netX);
  if (opts.ghosts) {
    for (const k of lesson.keys)
      drawFigure(ctx, forwardKinematics(k.pose), pal, {
        alpha: 0.16,
        lineWidth: 7,
        racket: lesson.racket,
      });
  }

  const joints = forwardKinematics(poseAt(lesson.keys, tl, t));
  if (opts.trail) {
    opts.trail.push(lesson.racket ? joints.racketHead : joints.racketWrist);
    if (opts.trail.length > TRAIL_LENGTH) opts.trail.shift();
    drawTrail(ctx, opts.trail, pal.accent);
  }
  drawFigure(ctx, joints, pal, { racket: lesson.racket });

  const sh = shuttleAt(lesson, tl, t);
  if (sh) {
    if (sh.impact > 0) {
      ctx.fillStyle = `rgba(255,255,255,${(0.6 * sh.impact).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sh.contactPoint[0], sh.contactPoint[1], 26 * (1.4 - sh.impact), 0, TAU);
      ctx.fill();
    }
    drawShuttle(ctx, sh.position, sh.angle, pal, 1.05);
  }
  ctx.restore();
}
