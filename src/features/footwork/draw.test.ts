import type { Palette } from '@/engine/render';
import { createMockContext } from '@/test/mock-canvas';
import { drawPatternScene, drawTrainerScene } from './draw';
import { CORNER_IDS, loopMs, PACES, PATTERNS, patternFrame } from './patterns';

const pal: Palette = {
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

describe('footwork drawing', () => {
  it.each(PATTERNS.map((p) => [p.id, p] as const))('draws %s through a whole loop', (_id, p) => {
    for (const mirror of [false, true]) {
      const { ctx, badArgs, calls } = createMockContext();
      const total = loopMs(p, PACES.fast);
      for (let t = 0; t < total; t += 50) {
        drawPatternScene(
          ctx,
          { width: 720, height: 720 },
          pal,
          p,
          patternFrame(p, PACES.fast, t),
          t,
          mirror,
        );
      }
      expect(badArgs).toEqual([]);
      expect(calls.filter((c) => c === 'save').length).toBe(
        calls.filter((c) => c === 'restore').length,
      );
    }
  });

  it('draws the trainer court with and without a call', () => {
    const { ctx, badArgs, calls } = createMockContext();
    drawTrainerScene(ctx, { width: 720, height: 720 }, pal, CORNER_IDS, null, 0, false);
    const idle = calls.length;
    drawTrainerScene(ctx, { width: 720, height: 720 }, pal, CORNER_IDS, 'rear-backhand', 300, true);
    expect(calls.length - idle).toBeGreaterThan(idle); // the call adds a target ring
    expect(badArgs).toEqual([]);
  });
});
