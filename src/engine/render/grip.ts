import type { GripLesson } from '@/content/types';
import { easeInOut, lerp, type Vec2 } from '../pose';
import { sampleTimeline, type Timeline } from '../timeline';
import {
  callout,
  capsule,
  FONT_UI,
  fontPx,
  hudBottom,
  INK,
  isNarrow,
  roundRect,
  tag,
  fillBackground,
  type Palette,
  type Viewport,
} from './common';

const SKIN = '#e0a978';
const SKIN_SHADE = '#c98c5c';
const GRIP_TAPE = '#2b3a35';

/** Interpolates a per-keyframe number across the timeline with easing. */
function valueAt(tl: Timeline, t: number, at: (i: number) => number): number {
  const s = sampleTimeline(tl, t);
  if (!s.segment) return at(s.phase);
  return lerp(at(s.segment.from), at(s.segment.to), easeInOut(s.segment.u));
}

/** How far the hand has turned from forehand (0) to backhand (1) at time t. */
export function gripTurnAt(lesson: GripLesson, tl: Timeline, t: number): number {
  return valueAt(tl, t, (i) => (lesson.keys[i]?.grip === 'backhand' ? 1 : 0));
}

/** 0 = open hand next to the handle, 1 = wrapped around it. */
export function handClosedAt(lesson: GripLesson, tl: Timeline, t: number): number {
  return valueAt(tl, t, (i) => (lesson.keys[i]?.hand === 'open' ? 0 : 1));
}

export function pressureAt(lesson: GripLesson, tl: Timeline, t: number): number {
  return valueAt(tl, t, (i) => lesson.keys[i]?.pressure ?? 0.3);
}

function pressureColor(p: number): string {
  if (p < 0.45) return '#7fdca4';
  if (p < 0.75) return '#ffd36b';
  return '#ff8a5c';
}

/**
 * A hand shaking hands with the racket handle. The racket stands upright with
 * its edge toward you; the fingers wrap the handle and the thumb either closes
 * the "V" (forehand) or lies flat up the back of the handle (backhand).
 */
export function drawGripScene(
  ctx: CanvasRenderingContext2D,
  v: Viewport,
  pal: Palette,
  lesson: GripLesson,
  tl: Timeline,
  t: number,
  mirror: boolean,
): void {
  fillBackground(ctx, v, pal);
  const narrow = isNarrow(v);
  const turn = gripTurnAt(lesson, tl, t);
  const closed = handClosedAt(lesson, tl, t);
  const pressure = pressureAt(lesson, tl, t);

  // Mirror by flipping x coordinates so labels stay readable.
  const X = (x: number) => (mirror ? v.width - x : x);
  const P = (x: number, y: number): Vec2 => [X(x), y];

  const hx = v.width * (narrow ? 0.42 : 0.4);
  const hw = 58;
  // The racket head sits just below the step caption, the handle below it.
  const headRy = narrow ? 62 : 98;
  const shaft = 50;
  const headCy = hudBottom(v) + 10 + headRy;
  const handleTop = headCy + headRy + shaft;
  const butt = v.height - 40;

  // Racket: head (edge-on, opening a little in the backhand), shaft, handle.
  ctx.save();
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.ellipse(X(hx), headCy, lerp(10, 26, turn), headRy, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = pal.accent;
  roundRect(ctx, X(hx) - 5, headCy + headRy - 2, 10, shaft + 2, 4);
  ctx.fill();
  ctx.restore();

  // Handle with grip tape and butt cap.
  ctx.fillStyle = GRIP_TAPE;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  roundRect(ctx, X(hx) - hw / 2, handleTop, hw, butt - handleTop, 12);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.12)';
  ctx.lineWidth = 2;
  for (let y = handleTop + 14; y < butt - 10; y += 22) {
    ctx.beginPath();
    ctx.moveTo(X(hx - hw / 2 + 3), y + 8);
    ctx.lineTo(X(hx + hw / 2 - 3), y - 6);
    ctx.stroke();
  }
  ctx.fillStyle = '#e9ecea';
  roundRect(ctx, X(hx) - hw / 2 - 5, butt - 6, hw + 10, 16, 6);
  ctx.fill();

  // Hand geometry. The knuckle line sits just right of the handle when closed.
  const open = 1 - closed;
  const slide = open * (narrow ? 120 : 150);
  const kx = hx + hw / 2 + 22 + slide;
  const fingerGap = 33;
  const fy0 = butt - 4 * fingerGap - 70 - turn * 6; // index finger row; leaves a gap above the butt
  const fw = 27 + pressure * 4;

  // Forearm and back of the hand (behind the handle).
  capsule(ctx, P(kx + 70, fy0 + 150), P(kx + 170, v.height + 60), 104, SKIN_SHADE, INK, 3);
  ctx.fillStyle = SKIN;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  roundRect(ctx, Math.min(X(kx - 14), X(kx + 104)), fy0 - 26, 118, 4 * fingerGap + 70, 34);
  ctx.fill();
  ctx.stroke();

  // Fingers: straight out when open, wrapped across the handle when closed.
  const tipClosed = hx - hw / 2 - 4;
  for (let i = 3; i >= 0; i--) {
    const y = fy0 + i * fingerGap + (i === 0 ? 0 : 4);
    const len = [118, 126, 118, 98][i] ?? 110;
    const tipOpen = kx - len;
    const tipX = lerp(tipOpen, tipClosed + i * 3, closed);
    capsule(ctx, P(kx + 6, y), P(tipX, y + closed * 2), fw - i * 1.5, SKIN, INK, 3);
    // Knuckle crease and a curled fingertip once wrapped.
    if (closed > 0.6) {
      ctx.strokeStyle = 'rgba(13,42,32,.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(X(hx + hw / 2 + 4), y - fw / 2 + 4);
      ctx.lineTo(X(hx + hw / 2 + 4), y + fw / 2 - 4);
      ctx.stroke();
    }
  }
  // Squeeze lines at high pressure.
  if (pressure > 0.7) {
    ctx.strokeStyle = 'rgba(255,255,255,.75)';
    ctx.lineWidth = 3;
    const k = (pressure - 0.7) / 0.3;
    for (const [dx, dy] of [
      [-1, -1],
      [-1, 0],
      [-1, 1],
    ] as const) {
      const sx = hx - hw / 2 - 26;
      const sy = fy0 + 1.5 * fingerGap + dy * 52;
      ctx.beginPath();
      ctx.moveTo(X(sx), sy);
      ctx.lineTo(X(sx + dx * 22 * k), sy + dy * 10 * k);
      ctx.stroke();
    }
  }

  // Thumb: up when offering the handshake, across the handle (V) for the
  // forehand, flat up the back of the handle for the backhand.
  const thumbBase = P(lerp(kx - 6, lerp(hx + hw / 2 + 10, hx + 6, turn), closed), fy0 - 14);
  const fhTip: Vec2 = [hx - hw / 2 + 6, fy0 - 42];
  const bhTip: Vec2 = [hx + 2, fy0 - 112];
  const closedTip: Vec2 = [lerp(fhTip[0], bhTip[0], turn), lerp(fhTip[1], bhTip[1], turn)];
  const openTip: Vec2 = [kx - 18, fy0 - 92];
  const thumbTip = P(
    lerp(openTip[0], closedTip[0], closed),
    lerp(openTip[1], closedTip[1], closed),
  );
  capsule(ctx, thumbBase, thumbTip, lerp(30, 34, turn) + pressure * 3, SKIN, INK, 3);
  // Thumbnail.
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  ctx.beginPath();
  ctx.arc(
    lerp(thumbBase[0], thumbTip[0], 0.82),
    lerp(thumbBase[1], thumbTip[1], 0.82),
    7,
    0,
    Math.PI * 2,
  );
  ctx.fill();

  // Pressure meter.
  const mw = 28;
  const mh = narrow ? 210 : 250;
  const mxp = mirror ? 70 : v.width - (narrow ? 70 : 120);
  const my = v.height - mh - 110;
  ctx.fillStyle = 'rgba(0,0,0,.28)';
  roundRect(ctx, mxp - mw / 2, my, mw, mh, mw / 2);
  ctx.fill();
  ctx.fillStyle = pressureColor(pressure);
  const fill = Math.max(mw, mh * pressure);
  roundRect(ctx, mxp - mw / 2, my + mh - fill, mw, fill, mw / 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = `600 ${String(fontPx(v, 17))}px ${FONT_UI}`;
  ctx.textAlign = 'center';
  ctx.fillText('Firm', mxp, my - 12);
  ctx.fillText('Loose', mxp, my + mh + 26);
  tag(ctx, `Grip ${String(Math.round(pressure * 10))}/10`, [mxp, my + mh + 56], {
    size: fontPx(v, 17),
  });

  // Callouts.
  const size = fontPx(v, 20);
  const labelX = mirror ? Math.min(v.width - 24, X(hx) + 150) : Math.max(24, X(hx) - 150);
  if (closed > 0.85) {
    if (turn < 0.5) {
      const vPoint = P(hx - hw / 2 + 2, fy0 - 18);
      callout(ctx, 'V of thumb + finger on the edge', vPoint, [labelX, fy0 - 120], { size });
    } else {
      callout(ctx, 'Thumb pad flat on the back', P(hx + 2, fy0 - 80), [labelX, fy0 - 150], {
        size,
      });
    }
    callout(ctx, 'Hold near the end', P(hx, butt - 20), [labelX, butt - 30], { size });
  } else if (closed < 0.15) {
    callout(ctx, 'Like offering a handshake', P(kx + 30, fy0 + 40), [X(kx + 60), fy0 - 120], {
      size,
    });
  }
  ctx.textAlign = mirror ? 'right' : 'left';
  ctx.font = `500 ${String(fontPx(v, 17))}px ${FONT_UI}`;
  ctx.fillStyle = 'rgba(255,255,255,.8)';
  ctx.fillText(
    `${mirror ? 'Left' : 'Right'} hand · racket edge toward you`,
    mirror ? v.width - 20 : 20,
    v.height - 14,
  );
}
