import { LESSONS } from '@/content/library';
import type { Lesson } from '@/content/types';
import { createMockContext } from '@/test/mock-canvas';
import type { Vec2 } from '../pose';
import { buildTimeline } from '../timeline';
import {
  courtLayout,
  drawLessonScene,
  feetAt,
  figureOrigin,
  figureScale,
  focusWeight,
  gripTurnAt,
  handClosedAt,
  isNarrow,
  lessonFeatures,
  pressureAt,
  toCanvas,
  turnAt,
  type Palette,
} from './index';

const palette: Palette = {
  court: '#1f6a53',
  courtShade: '#1a5c48',
  accent: '#d14a22',
  figureNear: '#fff',
  figureFar: 'rgba(255,255,255,.45)',
  racketSide: '#fcb',
  cork: '#fff',
  skirt: '#eee',
  skirtEdge: '#222',
};
const wide = { width: 1280, height: 720 };
const narrow = { width: 900, height: 720 };
const portrait = { width: 576, height: 720 };
const tlOf = (l: Lesson) => buildTimeline(l.keys.map((k) => k.duration));
const find = <K extends Lesson['kind']>(id: string, kind: K) => {
  const l = LESSONS.find((x) => x.id === id);
  if (l?.kind !== kind) throw new Error(`fixture ${id}`);
  return l as Extract<Lesson, { kind: K }>;
};

describe('scene rendering', () => {
  // Render every lesson across its whole loop with every option combination.
  it.each(LESSONS.map((l) => [l.id, l] as const))(
    'draws %s at every frame without bad values',
    (_id, lesson) => {
      const tl = tlOf(lesson);
      for (const viewport of [wide, narrow, portrait]) {
        for (const mirror of [false, true]) {
          const { ctx, calls, badArgs } = createMockContext();
          const trail: Vec2[] = [];
          for (let t = 0; t <= tl.total; t += 24) {
            drawLessonScene(ctx, viewport, palette, lesson, tl, t, {
              mirror,
              ghosts: mirror,
              trail,
            });
          }
          expect(badArgs).toEqual([]);
          expect(calls.length).toBeGreaterThan(0);
          expect(calls.filter((c) => c === 'save').length).toBe(
            calls.filter((c) => c === 'restore').length,
          );
          expect(trail.length).toBeLessThanOrEqual(34);
        }
      }
    },
  );
});

describe('figure layout', () => {
  it('detects the narrow layout', () => {
    expect(isNarrow(narrow)).toBe(true);
    expect(isNarrow(wide)).toBe(false);
  });

  it('places net lessons further left to leave room for the net', () => {
    const net = find('net-shot', 'figure');
    const clear = find('clear', 'figure');
    expect(figureOrigin(net, wide)[0]).toBeLessThan(figureOrigin(clear, wide)[0]);
    expect(figureOrigin(clear, narrow)[0]).toBeLessThan(figureOrigin(clear, wide)[0]);
  });

  it('shrinks overhead lessons so the contact stays on screen', () => {
    expect(figureScale(find('clear', 'figure'), wide)).toBeLessThan(
      figureScale(find('ready', 'figure'), wide),
    );
    expect(figureScale(find('clear', 'figure'), narrow)).toBeLessThan(
      figureScale(find('clear', 'figure'), wide),
    );
  });

  it('only offers the racket path for figure lessons', () => {
    expect(lessonFeatures(find('clear', 'figure'))).toEqual({ ghosts: true, racketPath: true });
    expect(lessonFeatures(find('chasse', 'footwork'))).toEqual({ ghosts: true, racketPath: false });
    expect(lessonFeatures(find('grip', 'grip'))).toEqual({ ghosts: false, racketPath: false });
  });
});

describe('grip, equipment and rotation timing', () => {
  it('turns the grip from forehand to backhand and back', () => {
    const grip = find('backhand-grip', 'grip');
    const tl = tlOf(grip);
    expect(gripTurnAt(grip, tl, 0)).toBe(0);
    expect(gripTurnAt(grip, tl, tl.ends[1]!)).toBe(1);
    expect(gripTurnAt(grip, tl, (tl.starts[1]! + tl.ends[1]!) / 2)).toBeCloseTo(0.5);
    expect(gripTurnAt(grip, tl, tl.total)).toBe(0);
  });

  it('opens the hand first, then shakes hands', () => {
    const grip = find('grip', 'grip');
    const tl = tlOf(grip);
    expect(handClosedAt(grip, tl, 0)).toBe(0);
    expect(handClosedAt(grip, tl, tl.ends[1]!)).toBe(1);
  });

  it('squeezes only at contact in the pressure lesson', () => {
    const p = find('grip-pressure', 'grip');
    const tl = tlOf(p);
    expect(pressureAt(p, tl, 0)).toBeLessThan(0.4);
    expect(pressureAt(p, tl, tl.ends[1]!)).toBeGreaterThan(0.8);
  });

  it('focuses one part of the equipment at a time', () => {
    const e = find('equipment', 'equipment');
    const tl = tlOf(e);
    const strings = tl.ends[2]!;
    expect(focusWeight(e, tl, strings, 'strings')).toBe(1);
    expect(focusWeight(e, tl, strings, 'cork')).toBe(0);
    // "The racket" covers all its parts.
    expect(focusWeight(e, tl, 0, 'handle')).toBe(1);
  });

  it('rotates the forearm both ways', () => {
    const r = find('forearm-rotation', 'rotation');
    const tl = tlOf(r);
    const turns = r.keys.map((_, i) => turnAt(r, tl, tl.ends[i]!));
    expect(Math.min(...turns)).toBeLessThan(-60);
    expect(Math.max(...turns)).toBeGreaterThan(60);
  });
});

describe('footwork', () => {
  it('lifts only the foot that moves', () => {
    const c = find('chasse', 'footwork');
    const tl = tlOf(c);
    // Key 2: the racket foot steps out; the other foot stays put.
    const mid = (tl.starts[2]! + tl.ends[2]!) / 2;
    const f = feetAt(c, tl, mid);
    expect(f.rightLift).toBeGreaterThan(0.9);
    expect(f.leftLift).toBe(0);
  });

  it('starts and ends every footwork lesson at base', () => {
    for (const l of LESSONS) {
      if (l.kind !== 'footwork') continue;
      const first = l.keys[0]!;
      const last = l.keys[l.keys.length - 1]!;
      const mid = (k: typeof first): [number, number] => [
        (k.left[0] + k.right[0]) / 2,
        (k.left[1] + k.right[1]) / 2,
      ];
      expect(mid(first)[1], l.id).toBeCloseTo(mid(last)[1], 1);
      expect(Math.abs(mid(last)[0]), l.id).toBeLessThan(0.1);
    }
  });

  it('mirrors the court for left-handers', () => {
    const right = courtLayout(wide, false);
    const left = courtLayout(wide, true);
    const p = toCanvas(right, [2, 3]);
    const q = toCanvas(left, [2, 3]);
    expect(p[0] - right.origin[0]).toBeCloseTo(-(q[0] - left.origin[0]));
    expect(p[1]).toBeCloseTo(q[1]);
  });
});
