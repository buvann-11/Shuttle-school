import { COURT } from '@/engine/render/court';
import {
  callSequence,
  callsNeeded,
  CORNER_IDS,
  CORNERS,
  COUNTDOWN_S,
  DEFAULT_TRAINER,
  legMs,
  loopMs,
  PACES,
  PATTERNS,
  patternFrame,
  trainerAt,
  trainerTotalS,
} from './patterns';

describe('court patterns', () => {
  const t = PACES.medium;

  it('places every corner inside the court', () => {
    for (const id of CORNER_IDS) {
      const [x, y] = CORNERS[id].at;
      expect(Math.abs(x)).toBeLessThanOrEqual(COURT.doublesHalfWidth);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThanOrEqual(COURT.length);
    }
  });

  it.each(PATTERNS.map((p) => [p.id, p] as const))(
    '%s starts and ends each leg at base',
    (_id, p) => {
      for (let i = 0; i < p.route.length; i++) {
        const start = patternFrame(p, t, i * legMs(t));
        const end = patternFrame(p, t, (i + 1) * legMs(t) - 1);
        expect(start.at).toEqual(COURT.base);
        expect(end.at).toEqual(COURT.base);
        expect(start.leg).toBe(i);
      }
    },
  );

  it('reaches toward the corner at the hit', () => {
    const p = PATTERNS[0]!;
    const hit = patternFrame(p, t, t.moveMs + 1);
    expect(hit.stage).toBe('hit');
    const corner = CORNERS[p.route[0]!].at;
    const dist = Math.hypot(hit.at[0] - corner[0], hit.at[1] - corner[1]);
    expect(dist).toBeCloseTo(0.55, 2);
  });

  it('carries a shuttle home only on the shuttle run', () => {
    const run = PATTERNS.find((p) => p.carry)!;
    expect(run.id).toBe('shuttle-run');
    expect(patternFrame(run, t, t.moveMs * 1.5 + t.hitMs).carrying).toBe(true);
    expect(patternFrame(run, t, t.moveMs / 2).carrying).toBe(false);
  });

  it('loops', () => {
    const p = PATTERNS[1]!;
    expect(patternFrame(p, t, 123)).toEqual(patternFrame(p, t, 123 + loopMs(p, t)));
  });
});

describe('footwork trainer', () => {
  const c = { ...DEFAULT_TRAINER, rounds: 2, workS: 12, restS: 10, everyS: 3 };
  const calls = callSequence(c.corners, callsNeeded(c), 42);

  it('never calls the same corner twice in a row', () => {
    const long = callSequence(CORNER_IDS, 200, 7);
    expect(long).toHaveLength(200);
    long.forEach((id, i) => {
      if (i > 0) expect(id).not.toBe(long[i - 1]);
    });
  });

  it('only calls enabled corners', () => {
    const two = callSequence(['front-forehand', 'rear-backhand'], 20, 3);
    expect(new Set(two)).toEqual(new Set(['front-forehand', 'rear-backhand']));
  });

  it('counts down, works, rests, works and finishes', () => {
    expect(trainerAt(c, calls, 0)).toEqual({ kind: 'countdown', left: 3 });
    const w = trainerAt(c, calls, COUNTDOWN_S + 0.1);
    expect(w).toMatchObject({ kind: 'work', round: 1, left: 12, callIndex: 0, call: calls[0] });
    expect(trainerAt(c, calls, COUNTDOWN_S + 3.5)).toMatchObject({ callIndex: 1 });
    expect(trainerAt(c, calls, COUNTDOWN_S + 12.5)).toMatchObject({ kind: 'rest', round: 1 });
    expect(trainerAt(c, calls, COUNTDOWN_S + 22.5)).toMatchObject({
      kind: 'work',
      round: 2,
      callIndex: 4,
    });
    expect(trainerAt(c, calls, trainerTotalS(c) + 0.1)).toEqual({ kind: 'done' });
  });

  it('works out the session length', () => {
    expect(trainerTotalS(c)).toBe(COUNTDOWN_S + 12 * 2 + 10);
    expect(callsNeeded(c)).toBe(8);
  });
});
