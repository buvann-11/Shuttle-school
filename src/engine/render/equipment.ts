import type { EquipmentLesson, EquipmentPart } from '@/content/types';
import { easeInOut, lerp, type Vec2 } from '../pose';
import { sampleTimeline, type Timeline } from '../timeline';
import {
  callout,
  fontPx,
  drawShuttle,
  fillBackground,
  hudBottom,
  INK,
  isNarrow,
  roundRect,
  TAU,
  type Palette,
  type Viewport,
} from './common';

const RACKET_PARTS: readonly EquipmentPart[] = ['head', 'strings', 'shaft', 'handle'];
const SHUTTLE_PARTS: readonly EquipmentPart[] = ['cork', 'feathers', 'flight'];

function covers(focus: EquipmentPart | undefined, part: EquipmentPart): boolean {
  if (!focus) return false;
  if (focus === part) return true;
  if (focus === 'racket') return RACKET_PARTS.includes(part);
  if (focus === 'shuttle') return part === 'cork' || part === 'feathers';
  return false;
}

/** 1 when `part` is in focus, easing in and out between steps. */
export function focusWeight(
  lesson: EquipmentLesson,
  tl: Timeline,
  t: number,
  part: EquipmentPart,
): number {
  const at = (i: number) => (covers(lesson.keys[i]?.focus, part) ? 1 : 0);
  const s = sampleTimeline(tl, t);
  if (!s.segment) return at(s.phase);
  return lerp(at(s.segment.from), at(s.segment.to), easeInOut(s.segment.u));
}

const dim = (w: number) => 0.3 + 0.7 * w;

export function drawEquipmentScene(
  ctx: CanvasRenderingContext2D,
  v: Viewport,
  pal: Palette,
  lesson: EquipmentLesson,
  tl: Timeline,
  t: number,
): void {
  fillBackground(ctx, v, pal);
  const narrow = isNarrow(v);
  const w = (p: EquipmentPart) => focusWeight(lesson, tl, t, p);
  const top = hudBottom(v) + 20;
  const bottom = v.height - 30;
  const span = bottom - top;
  const size = fontPx(v, 20);

  // ---- Racket, standing upright on the left.
  const rx = v.width * (narrow ? 0.27 : 0.3);
  const headRy = span * 0.2;
  const headRx = headRy * 0.78;
  const headCy = top + headRy + 6;
  const throatY = headCy + headRy;
  const handleTop = top + span * 0.68;
  const butt = bottom - 6;

  // Strings.
  ctx.save();
  ctx.globalAlpha = dim(w('strings'));
  ctx.beginPath();
  ctx.ellipse(rx, headCy, headRx - 4, headRy - 4, 0, 0, TAU);
  ctx.clip();
  ctx.strokeStyle = w('strings') > 0.5 ? '#ffffff' : 'rgba(255,255,255,.7)';
  ctx.lineWidth = 1.6;
  for (let x = rx - headRx; x <= rx + headRx; x += 11) {
    ctx.beginPath();
    ctx.moveTo(x, headCy - headRy);
    ctx.lineTo(x, headCy + headRy);
    ctx.stroke();
  }
  for (let y = headCy - headRy; y <= headCy + headRy; y += 11) {
    ctx.beginPath();
    ctx.moveTo(rx - headRx, y);
    ctx.lineTo(rx + headRx, y);
    ctx.stroke();
  }
  ctx.restore();

  // Frame.
  ctx.save();
  ctx.globalAlpha = dim(w('head'));
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = 9 + 3 * w('head');
  ctx.beginPath();
  ctx.ellipse(rx, headCy, headRx, headRy, 0, 0, TAU);
  ctx.stroke();
  // T-joint (throat).
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(rx - 16, throatY + 22);
  ctx.lineTo(rx, throatY);
  ctx.lineTo(rx + 16, throatY + 22);
  ctx.stroke();
  ctx.restore();

  // Shaft.
  ctx.save();
  ctx.globalAlpha = dim(w('shaft'));
  ctx.fillStyle = w('shaft') > 0.5 ? '#ffffff' : '#d7dedb';
  roundRect(ctx, rx - 4, throatY + 18, 8, handleTop - throatY - 18, 3);
  ctx.fill();
  ctx.restore();

  // Handle.
  ctx.save();
  ctx.globalAlpha = dim(w('handle'));
  ctx.fillStyle = '#2b3a35';
  ctx.strokeStyle = w('handle') > 0.5 ? '#ffffff' : INK;
  ctx.lineWidth = 3;
  roundRect(ctx, rx - 17, handleTop, 34, butt - handleTop, 9);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e9ecea';
  roundRect(ctx, rx - 20, butt - 6, 40, 12, 5);
  ctx.fill();
  ctx.restore();

  // ---- Shuttle, standing cork-down on the right.
  const sx = v.width * (narrow ? 0.72 : 0.68);
  const corkR = narrow ? 28 : 34;
  const corkY = bottom - corkR - 8;
  const skirtH = span * 0.42;
  const skirtTop = corkY - corkR * 0.4 - skirtH;
  const half = skirtH * 0.52;

  ctx.save();
  ctx.globalAlpha = dim(w('feathers'));
  ctx.fillStyle = 'rgba(242,239,230,.92)';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(sx - corkR * 0.8, corkY - corkR * 0.5);
  ctx.lineTo(sx - half, skirtTop);
  ctx.quadraticCurveTo(sx, skirtTop - 18, sx + half, skirtTop);
  ctx.lineTo(sx + corkR * 0.8, corkY - corkR * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(13,42,32,.35)';
  ctx.lineWidth = 1.5;
  for (let i = -6; i <= 6; i++) {
    const u = i / 6;
    ctx.beginPath();
    ctx.moveTo(sx + u * corkR * 0.7, corkY - corkR * 0.5);
    ctx.lineTo(sx + u * half * 0.97, skirtTop - (1 - u * u) * 14);
    ctx.stroke();
  }
  // Two threads binding the feathers.
  ctx.strokeStyle = 'rgba(13,42,32,.55)';
  ctx.lineWidth = 2;
  for (const k of [0.3, 0.55]) {
    const y = lerp(corkY - corkR * 0.5, skirtTop, k);
    const hw = lerp(corkR * 0.8, half, k);
    ctx.beginPath();
    ctx.moveTo(sx - hw, y);
    ctx.lineTo(sx + hw, y);
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = dim(w('cork'));
  ctx.fillStyle = w('cork') > 0.5 ? '#ffffff' : '#f4f1ea';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(sx, corkY, corkR, 0, Math.PI);
  ctx.lineTo(sx - corkR, corkY - corkR * 0.55);
  ctx.lineTo(sx + corkR, corkY - corkR * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // ---- Flight: a shuttle always turns to fly cork first.
  const flight = w('flight');
  if (flight > 0.02) {
    ctx.save();
    ctx.globalAlpha = flight;
    const a: Vec2 = [lerp(rx, sx, 0.15), top + span * 0.42];
    const b: Vec2 = [lerp(rx, sx, 0.85), top + span * 0.48];
    const arc = -span * 0.32;
    const at = (u: number): Vec2 => [
      lerp(a[0], b[0], u),
      lerp(a[1], b[1], u) + arc * 4 * u * (1 - u),
    ];
    ctx.strokeStyle = 'rgba(255,255,255,.55)';
    ctx.setLineDash([8, 10]);
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const p = at(i / 40);
      if (i === 0) ctx.moveTo(p[0], p[1]);
      else ctx.lineTo(p[0], p[1]);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    const heading = (u: number) => {
      const p = at(u);
      const q = at(Math.min(1, u + 0.01));
      const travel = Math.atan2(q[1] - p[1], q[0] - p[0]);
      // Just after the hit it flies feathers first, then flips over.
      const flip = Math.min(1, u / 0.18);
      return travel + Math.PI * (1 - easeInOut(flip));
    };
    for (const u of [0, 0.25, 0.5, 0.75]) drawShuttle(ctx, at(u), heading(u), pal, 1.8);
    const u = ((t % 1800) / 1800) * 0.98;
    ctx.globalAlpha = 1;
    drawShuttle(ctx, at(u), heading(u), pal, 2.4);
    ctx.restore();
  }

  // ---- Callouts for whatever is in focus.
  const key = lesson.keys[sampleTimeline(tl, t).phase];
  const left = (y: number): Vec2 => [Math.max(24, rx - headRx - (narrow ? 30 : 90)), y];
  // Shuttle labels sit between the racket and the shuttle so they never run off the edge.
  const right = (y: number): Vec2 => [sx - half - (narrow ? 16 : 40), y];
  switch (key?.focus) {
    case 'racket':
      callout(
        ctx,
        'About 67 cm, under 100 g',
        [rx + headRx, headCy],
        [rx + headRx + 60, headCy - headRy * 0.6],
        { size },
      );
      break;
    case 'head':
      callout(ctx, 'Head (frame)', [rx - headRx, headCy], left(headCy - headRy * 0.4), { size });
      break;
    case 'strings':
      callout(
        ctx,
        'Strings: the sweet spot is the centre',
        [rx, headCy],
        [rx + headRx + 40, headCy + headRy * 0.9],
        { size },
      );
      break;
    case 'shaft':
      callout(
        ctx,
        'Shaft: flexes as you swing',
        [rx, lerp(throatY, handleTop, 0.5)],
        [rx + 70, lerp(throatY, handleTop, 0.5)],
        { size },
      );
      break;
    case 'handle':
      callout(
        ctx,
        'Handle: your hand goes here',
        [rx + 17, lerp(handleTop, butt, 0.5)],
        [rx + 80, lerp(handleTop, butt, 0.5)],
        { size },
      );
      break;
    case 'shuttle':
      callout(
        ctx,
        '16 feathers in a cork base',
        [sx + half * 0.7, skirtTop + 20],
        right(skirtTop - 10),
        { size },
      );
      break;
    case 'cork':
      callout(ctx, 'Cork: hit here, it always leads', [sx + corkR, corkY], right(corkY - 40), {
        size,
      });
      break;
    case 'feathers':
      callout(
        ctx,
        'Feathers: they slow it down',
        [sx + half * 0.6, lerp(skirtTop, corkY, 0.35)],
        right(lerp(skirtTop, corkY, 0.2)),
        { size },
      );
      break;
    default:
      break;
  }
}

export const EQUIPMENT_GROUPS = { racket: RACKET_PARTS, shuttle: SHUTTLE_PARTS };
