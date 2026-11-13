import { easeInOut, lerp, type Vec2 } from '@/engine/pose';
import { COURT } from '@/engine/render/court';

/** The six places footwork drills send you, for a right-hander (x > 0 = forehand side). */
export const CORNERS = {
  'front-forehand': { label: 'Front forehand', short: 'FF', at: [1.95, 1.0] },
  'front-backhand': { label: 'Front backhand', short: 'FB', at: [-1.95, 1.0] },
  'side-forehand': { label: 'Side forehand', short: 'SF', at: [2.3, 3.4] },
  'side-backhand': { label: 'Side backhand', short: 'SB', at: [-2.3, 3.4] },
  'rear-forehand': { label: 'Rear forehand', short: 'RF', at: [1.95, 5.95] },
  'rear-backhand': { label: 'Rear backhand', short: 'RB', at: [-1.95, 5.95] },
} as const satisfies Record<string, { label: string; short: string; at: Vec2 }>;

export type CornerId = keyof typeof CORNERS;
export const CORNER_IDS = Object.keys(CORNERS) as CornerId[];

export interface Pattern {
  id: string;
  name: string;
  description: string;
  route: readonly CornerId[];
  /** Carry a shuttle back from each corner (shuttle run). */
  carry: boolean;
}

export const PATTERNS: readonly Pattern[] = [
  {
    id: 'six-corners',
    name: 'Six corners',
    description: 'Visit every corner and come back to base each time.',
    route: [
      'front-forehand',
      'side-forehand',
      'rear-forehand',
      'rear-backhand',
      'side-backhand',
      'front-backhand',
    ],
    carry: false,
  },
  {
    id: 'front-back',
    name: 'Front & back',
    description: 'Net then rear court on the same side: lunge, then retreat.',
    route: ['front-forehand', 'rear-forehand', 'front-backhand', 'rear-backhand'],
    carry: false,
  },
  {
    id: 'side-to-side',
    name: 'Side to side',
    description: 'Defend wide: chassé or cross-step to each side line.',
    route: ['side-forehand', 'side-backhand'],
    carry: false,
  },
  {
    id: 'diagonals',
    name: 'Diagonals',
    description: 'Front corner to the opposite rear corner, the longest moves on court.',
    route: ['front-forehand', 'rear-backhand', 'front-backhand', 'rear-forehand'],
    carry: false,
  },
  {
    id: 'shuttle-run',
    name: 'Shuttle run',
    description: 'Fetch one shuttle at a time from each corner and bring it back to base.',
    route: ['front-forehand', 'front-backhand', 'rear-forehand', 'rear-backhand'],
    carry: true,
  },
];

export interface PatternFrame {
  /** Player position in court metres. */
  at: Vec2;
  /** Facing, in degrees (0 = the net). */
  heading: number;
  /** Index into the route of the corner being visited. */
  leg: number;
  /** 'out' to the corner, 'hit' at it, 'back' to base, 'base' resting. */
  stage: 'out' | 'hit' | 'back' | 'base';
  carrying: boolean;
}

export interface PatternTiming {
  moveMs: number;
  hitMs: number;
  baseMs: number;
}

export const PACES = {
  slow: { moveMs: 1100, hitMs: 450, baseMs: 450 },
  medium: { moveMs: 800, hitMs: 320, baseMs: 320 },
  fast: { moveMs: 580, hitMs: 220, baseMs: 220 },
} as const satisfies Record<string, PatternTiming>;
export type Pace = keyof typeof PACES;

export const legMs = (p: PatternTiming): number => p.moveMs * 2 + p.hitMs + p.baseMs;
export const loopMs = (pattern: Pattern, p: PatternTiming): number =>
  pattern.route.length * legMs(p);

/** Where to stop for a corner: a lunge's reach short of the shuttle. */
function reachPoint(corner: Vec2): Vec2 {
  const [bx, by] = COURT.base;
  const dx = corner[0] - bx;
  const dy = corner[1] - by;
  const d = Math.hypot(dx, dy) || 1;
  const k = Math.max(0, (d - 0.55) / d);
  return [bx + dx * k, by + dy * k];
}

function facing(corner: Vec2): number {
  const [bx, by] = COURT.base;
  // Toward the front: face the corner. Toward the back: stay side-on.
  const deg = (Math.atan2(corner[0] - bx, -(corner[1] - by)) * 180) / Math.PI;
  return Math.max(-90, Math.min(90, deg));
}

export function patternFrame(pattern: Pattern, timing: PatternTiming, t: number): PatternFrame {
  const leg = legMs(timing);
  const total = loopMs(pattern, timing);
  const tt = ((t % total) + total) % total;
  const i = Math.min(pattern.route.length - 1, Math.floor(tt / leg));
  const u = tt - i * leg;
  const id = pattern.route[i] ?? 'front-forehand';
  const corner: Vec2 = CORNERS[id].at;
  const reach = reachPoint(corner);
  const base = COURT.base;
  const heading = facing(corner);

  if (u < timing.moveMs) {
    const k = easeInOut(u / timing.moveMs);
    return {
      at: [lerp(base[0], reach[0], k), lerp(base[1], reach[1], k)],
      heading: heading * k,
      leg: i,
      stage: 'out',
      carrying: false,
    };
  }
  if (u < timing.moveMs + timing.hitMs) {
    return { at: reach, heading, leg: i, stage: 'hit', carrying: pattern.carry };
  }
  if (u < timing.moveMs * 2 + timing.hitMs) {
    const k = easeInOut((u - timing.moveMs - timing.hitMs) / timing.moveMs);
    return {
      at: [lerp(reach[0], base[0], k), lerp(reach[1], base[1], k)],
      heading: heading * (1 - k),
      leg: i,
      stage: 'back',
      carrying: pattern.carry,
    };
  }
  return { at: base, heading: 0, leg: i, stage: 'base', carrying: false };
}

// ---------------------------------------------------------------- trainer

export interface TrainerConfig {
  rounds: number;
  workS: number;
  restS: number;
  /** Seconds between corner calls. */
  everyS: number;
  corners: readonly CornerId[];
}

export const DEFAULT_TRAINER: TrainerConfig = {
  rounds: 3,
  workS: 30,
  restS: 20,
  everyS: 3,
  corners: CORNER_IDS,
};

export type TrainerPhase =
  | { kind: 'countdown'; left: number }
  | { kind: 'work'; round: number; left: number; call: CornerId | null; callIndex: number }
  | { kind: 'rest'; round: number; left: number }
  | { kind: 'done' };

export const COUNTDOWN_S = 3;

export function trainerTotalS(c: TrainerConfig): number {
  return COUNTDOWN_S + c.rounds * c.workS + Math.max(0, c.rounds - 1) * c.restS;
}

/**
 * The corner called at each beat. Deterministic per seed so a session can be
 * replayed and tested; never the same corner twice in a row.
 */
export function callSequence(
  corners: readonly CornerId[],
  count: number,
  seed: number,
): CornerId[] {
  const out: CornerId[] = [];
  let s = seed >>> 0 || 1;
  const rand = () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
  for (let i = 0; i < count; i++) {
    const options = corners.length > 1 ? corners.filter((c) => c !== out[i - 1]) : corners;
    const pick = options[Math.floor(rand() * options.length)];
    if (pick) out.push(pick);
  }
  return out;
}

/** What the trainer shows `elapsedS` seconds after pressing start. */
export function trainerAt(
  c: TrainerConfig,
  calls: readonly CornerId[],
  elapsedS: number,
): TrainerPhase {
  let t = elapsedS;
  if (t < COUNTDOWN_S) return { kind: 'countdown', left: Math.ceil(COUNTDOWN_S - t) };
  t -= COUNTDOWN_S;
  const perRound = Math.max(1, Math.floor(c.workS / c.everyS));
  for (let r = 0; r < c.rounds; r++) {
    if (t < c.workS) {
      const beat = Math.min(perRound - 1, Math.floor(t / c.everyS));
      const callIndex = r * perRound + beat;
      return {
        kind: 'work',
        round: r + 1,
        left: Math.ceil(c.workS - t),
        call: calls[callIndex] ?? null,
        callIndex,
      };
    }
    t -= c.workS;
    if (r < c.rounds - 1) {
      if (t < c.restS) return { kind: 'rest', round: r + 1, left: Math.ceil(c.restS - t) };
      t -= c.restS;
    }
  }
  return { kind: 'done' };
}

export function callsNeeded(c: TrainerConfig): number {
  return c.rounds * Math.max(1, Math.floor(c.workS / c.everyS));
}
