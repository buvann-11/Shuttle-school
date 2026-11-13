import type { RotationLesson } from '@/content/types';
import { easeInOut, lerp } from '../pose';
import { sampleTimeline, type Timeline } from '../timeline';
import {
  capsule,
  DEG,
  fillBackground,
  FONT_UI,
  fontPx,
  hudBottom,
  INK,
  isNarrow,
  roundRect,
  tag,
  TAU,
  type Palette,
  type Viewport,
} from './common';

const SKIN = '#e0a978';

export function turnAt(lesson: RotationLesson, tl: Timeline, t: number): number {
  const s = sampleTimeline(tl, t);
  const at = (i: number) => lesson.keys[i]?.turn ?? 0;
  if (!s.segment) return at(s.phase);
  return lerp(at(s.segment.from), at(s.segment.to), easeInOut(s.segment.u));
}

/**
 * Forearm rotation seen from behind the player: the arm points up, the racket
 * stands on top. Turning the forearm opens the racket face toward the net.
 */
export function drawRotationScene(
  ctx: CanvasRenderingContext2D,
  v: Viewport,
  pal: Palette,
  lesson: RotationLesson,
  tl: Timeline,
  t: number,
  mirror: boolean,
): void {
  fillBackground(ctx, v, pal);
  const narrow = isNarrow(v);
  const turn = turnAt(lesson, tl, t);
  const prev = turnAt(lesson, tl, Math.max(0, t - 40));
  const s = Math.sin(turn * DEG);
  const side = mirror ? -1 : 1;
  const X = (x: number) => (mirror ? v.width - x : x);

  const cx = v.width * (narrow ? 0.36 : 0.38);
  const top = hudBottom(v) + 10;
  const wristY = top + (v.height - top) * 0.58;

  // Forearm from the bottom edge up to the wrist.
  capsule(ctx, [X(cx), v.height + 40], [X(cx), wristY + 24], 76, SKIN, INK, 3);
  // A wristband stripe shows the forearm turning.
  ctx.save();
  ctx.beginPath();
  roundRect(ctx, X(cx) - 38, wristY + 50, 76, 26, 6);
  ctx.clip();
  ctx.fillStyle = pal.accent;
  ctx.fillRect(X(cx) - 38, wristY + 50, 76, 26);
  ctx.fillStyle = '#fff';
  const stripe = X(cx) + s * 30 * side;
  ctx.fillRect(stripe - 6, wristY + 50, 12, 26);
  ctx.restore();

  // Fist around the handle; the knuckle row slides with the turn.
  ctx.fillStyle = SKIN;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  roundRect(ctx, X(cx) - 46, wristY - 46, 92, 82, 28);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(13,42,32,.45)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 4; i++) {
    const y = wristY - 32 + i * 17;
    const kx = X(cx) + s * 22 * side;
    ctx.beginPath();
    ctx.moveTo(kx - 18, y);
    ctx.lineTo(kx + 18, y);
    ctx.stroke();
  }

  // Racket: the face opens as the forearm turns.
  const shaftTop = top + (wristY - top) * 0.42;
  ctx.fillStyle = '#d7dedb';
  roundRect(ctx, X(cx) - 4, shaftTop, 8, wristY - 46 - shaftTop, 3);
  ctx.fill();
  const ry = Math.max(60, (shaftTop - top) * 0.5 + 4);
  const headCy = shaftTop - ry + 6;
  const rx = Math.max(8, Math.abs(s) * ry * 0.78);
  const forehandSide = s * side > 0;
  ctx.fillStyle =
    Math.abs(s) < 0.15
      ? 'rgba(255,255,255,.12)'
      : forehandSide
        ? 'rgba(255,255,255,.42)'
        : 'rgba(255,211,107,.42)';
  ctx.beginPath();
  ctx.ellipse(X(cx), headCy, rx, ry, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = 8;
  ctx.stroke();
  if (Math.abs(s) > 0.3) {
    tag(ctx, forehandSide ? 'Forehand face' : 'Backhand face', [X(cx), headCy], {
      size: fontPx(v, 18),
    });
  }

  // Dial: −90 (palm up) … +90 (palm down).
  const dx = mirror ? (narrow ? 0.22 : 0.26) * v.width : v.width * (narrow ? 0.76 : 0.74);
  const dy = v.height - (narrow ? 150 : 170);
  const R = narrow ? 110 : 140;
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(0,0,0,.28)';
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.arc(dx, dy, R, Math.PI, TAU);
  ctx.stroke();
  // Needle: −90 points left (supinate), +90 right (pronate); mirrored for lefties.
  const ang = (turn * side - 90) * DEG; // −180 … 0 in canvas angles
  ctx.strokeStyle = pal.accent;
  ctx.beginPath();
  ctx.arc(dx, dy, R, -Math.PI / 2, ang, ang < -Math.PI / 2);
  ctx.stroke();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(dx, dy);
  ctx.lineTo(dx + Math.cos(ang) * (R - 6), dy + Math.sin(ang) * (R - 6));
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(dx, dy, 9, 0, TAU);
  ctx.fill();

  const size = fontPx(v, 17);
  ctx.font = `600 ${String(size)}px ${FONT_UI}`;
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  const leftLabel = mirror ? 'Palm down' : 'Palm up';
  const rightLabel = mirror ? 'Palm up' : 'Palm down';
  ctx.fillText(leftLabel, dx - R, dy + 34);
  ctx.fillText(rightLabel, dx + R, dy + 34);
  ctx.fillText('Handshake', dx, dy - R - 22);
  tag(
    ctx,
    `${String(Math.abs(Math.round(turn)))}° ${turn < -3 ? 'supination' : turn > 3 ? 'pronation' : 'neutral'}`,
    [dx, dy + 62],
    { size },
  );

  // Direction arrow while turning.
  const vel = turn - prev;
  if (Math.abs(vel) > 0.4) {
    const dir = Math.sign(vel) * side;
    const ay = wristY + 110;
    ctx.strokeStyle = 'rgba(255,255,255,.85)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(X(cx), ay, 70, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    const endA = dir > 0 ? Math.PI * 0.15 : Math.PI * 0.85;
    const ex = X(cx) + Math.cos(endA) * 70;
    const ey = ay + Math.sin(endA) * 70;
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.beginPath();
    ctx.moveTo(ex + dir * 6, ey - 10);
    ctx.lineTo(ex + dir * 14, ey + 10);
    ctx.lineTo(ex - dir * 10, ey + 6);
    ctx.closePath();
    ctx.fill();
  }

  ctx.textAlign = mirror ? 'right' : 'left';
  ctx.font = `500 ${String(fontPx(v, 16))}px ${FONT_UI}`;
  ctx.fillStyle = 'rgba(255,255,255,.8)';
  ctx.fillText(
    `Seen from behind · ${mirror ? 'left' : 'right'} arm`,
    mirror ? v.width - 20 : 20,
    v.height - 14,
  );
}
