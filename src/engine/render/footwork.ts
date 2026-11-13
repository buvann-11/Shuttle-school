import type { FootPlacement, FootworkLesson } from '@/content/types';
import { easeInOut, lerp, type Vec2 } from '../pose';
import { sampleTimeline, type Timeline } from '../timeline';
import {
  fillBackground,
  FONT_UI,
  fontPx,
  isNarrow,
  tag,
  type Palette,
  type Viewport,
} from './common';
import {
  courtLayout,
  drawFootprint,
  drawHalfCourt,
  drawPlayerTop,
  drawShuttleTop,
  drawTarget,
  toCanvas,
} from './court';

export interface FeetState {
  left: FootPlacement;
  right: FootPlacement;
  /** 0…1 how high each foot is off the floor (it is moving). */
  leftLift: number;
  rightLift: number;
  holding: boolean;
}

const lerpFoot = (a: FootPlacement, b: FootPlacement, u: number): FootPlacement => [
  lerp(a[0], b[0], u),
  lerp(a[1], b[1], u),
  lerp(a[2], b[2], u),
];

const moved = (a: FootPlacement, b: FootPlacement) =>
  Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.02 || Math.abs(a[2] - b[2]) > 3;

export function feetAt(lesson: FootworkLesson, tl: Timeline, t: number): FeetState {
  const s = sampleTimeline(tl, t);
  const first = lesson.keys[0];
  if (!first) throw new Error('feetAt: lesson has no keyframes');
  if (!s.segment) {
    const k = lesson.keys[s.phase] ?? first;
    return { left: k.left, right: k.right, leftLift: 0, rightLift: 0, holding: k.holding };
  }
  const a = lesson.keys[s.segment.from] ?? first;
  const b = lesson.keys[s.segment.to] ?? first;
  const u = easeInOut(s.segment.u);
  const lift = Math.sin(Math.PI * s.segment.u);
  return {
    left: lerpFoot(a.left, b.left, u),
    right: lerpFoot(a.right, b.right, u),
    leftLift: moved(a.left, b.left) ? lift : 0,
    rightLift: moved(a.right, b.right) ? lift : 0,
    holding: s.segment.u < 0.5 ? a.holding : b.holding,
  };
}

/** Bird's-eye view of a footwork pattern on a half court. */
export function drawFootworkScene(
  ctx: CanvasRenderingContext2D,
  v: Viewport,
  pal: Palette,
  lesson: FootworkLesson,
  tl: Timeline,
  t: number,
  { mirror, ghosts }: { mirror: boolean; ghosts: boolean },
): void {
  fillBackground(ctx, v, pal);
  const narrow = isNarrow(v);
  const L = courtLayout(v, mirror, { centerX: narrow ? v.width * 0.5 : v.width * 0.46 });
  drawHalfCourt(ctx, L, pal);

  for (const m of lesson.markers) drawShuttleTop(ctx, toCanvas(L, m), pal, L.scale * 1.3);
  if (lesson.target) drawTarget(ctx, L, lesson.target, t, '#ffd36b');

  // Footprints left behind so far (or all of them with "ghosts" on).
  const phase = sampleTimeline(tl, t).phase;
  const upto = ghosts ? lesson.keys.length - 1 : phase;
  lesson.keys.forEach((k, i) => {
    if (i > upto) return;
    const a = ghosts ? 0.22 : 0.12 + 0.18 * (i / Math.max(1, phase));
    drawFootprint(ctx, L, k.left, pal.figureFar, { alpha: a, isRight: false });
    drawFootprint(ctx, L, k.right, pal.racketSide, { alpha: a });
  });

  // Path of the body between keyframes.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,.35)';
  ctx.setLineDash([4, 8]);
  ctx.lineWidth = 3;
  ctx.beginPath();
  lesson.keys.forEach((k, i) => {
    const mid = toCanvas(L, [(k.left[0] + k.right[0]) / 2, (k.left[1] + k.right[1]) / 2]);
    if (i === 0) ctx.moveTo(mid[0], mid[1]);
    else ctx.lineTo(mid[0], mid[1]);
  });
  ctx.stroke();
  ctx.restore();

  const f = feetAt(lesson, tl, t);
  drawFootprint(ctx, L, f.left, pal.figureFar.replace(/[\d.]+\)$/, '.95)'), {
    lifted: f.leftLift,
    isRight: false,
  });
  drawFootprint(ctx, L, f.right, pal.racketSide, { lifted: f.rightLift });

  const body: Vec2 = [(f.left[0] + f.right[0]) / 2, (f.left[1] + f.right[1]) / 2];
  drawPlayerTop(ctx, L, body, (f.left[2] + f.right[2]) / 2, pal, { holding: f.holding });

  // Legend.
  const size = fontPx(v, 17);
  const lx = narrow ? 24 : 32;
  const ly = v.height - 22;
  ctx.font = `600 ${String(size)}px ${FONT_UI}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = pal.racketSide;
  ctx.fillRect(lx, ly - 5, 18, 10);
  ctx.fillStyle = '#fff';
  ctx.fillText(`Racket foot (${mirror ? 'left' : 'right'})`, lx + 26, ly);
  const off = narrow ? 270 : 210;
  ctx.fillStyle = 'rgba(244,247,245,.8)';
  ctx.fillRect(lx + off, ly - 5, 18, 10);
  ctx.fillStyle = '#fff';
  ctx.fillText('Other foot', lx + off + 26, ly);
  ctx.textBaseline = 'alphabetic';
  if (!narrow) tag(ctx, "Bird's-eye view", [v.width - 110, v.height - 22], { size: 16 });
}
