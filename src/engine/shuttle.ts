import type { FigureLesson, ShuttleFlight } from '@/content/types';
import { forwardKinematics, type Joints, type Vec2 } from './pose';
import { poseAt, type Timeline } from './timeline';

export interface ShuttleState {
  position: Vec2;
  /** Heading in radians, so the cork leads. */
  angle: number;
  /** 1 at the moment of contact, fading to 0 shortly after. */
  impact: number;
  contactPoint: Vec2;
}

const IMPACT_FADE = 0.12;
/** A held shuttle sits just beyond the fingertips, cork down. */
const HAND_OFFSET: Vec2 = [4, 6];
const CORK_DOWN = Math.PI / 2;

/** A straight path with a parabolic bulge `arc` (negative = upward). */
function arcPoint(a: Vec2, b: Vec2, arc: number, u: number): Vec2 {
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + arc * 4 * u * (1 - u)];
}

function heading(a: Vec2, b: Vec2): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  if (Math.abs(dx) < 1e-6 && Math.abs(dy) < 1e-6) return 0; // at rest: lying on its side
  return Math.atan2(dy, dx);
}

/** Falling speeds up; rising slows down, like a real toss. */
const easeFall = (u: number) => u * u;
const easeRise = (u: number) => 1 - (1 - u) * (1 - u);

function contactPointOf(j: Joints, f: ShuttleFlight): Vec2 {
  return f.hitWith === 'hand' ? j.racketWrist : j.racketHead;
}

function handPoint(j: Joints, hand: 'racket' | 'other'): Vec2 {
  const w = hand === 'racket' ? j.racketWrist : j.otherWrist;
  return [w[0] + HAND_OFFSET[0], w[1] + HAND_OFFSET[1]];
}

function travel(
  from: Vec2,
  to: Vec2,
  arc: number,
  u: number,
  ease: (u: number) => number,
): { position: Vec2; angle: number } {
  const a = arcPoint(from, to, arc, ease(u));
  const b = arcPoint(from, to, arc, ease(Math.min(1, u + 0.02)));
  return { position: a, angle: heading(a, b) };
}

/**
 * Where the shuttle is at time `t`, or `null` when it is off-screen. Flights
 * run in time order; each starts where the previous one ended.
 */
export function shuttleAt(lesson: FigureLesson, tl: Timeline, t: number): ShuttleState | null {
  const jointsAt = (time: number) => forwardKinematics(poseAt(lesson.keys, tl, time));
  let windowStart = 0;

  for (let i = 0; i < lesson.flights.length; i++) {
    const f = lesson.flights[i];
    const contactKey = f ? lesson.keys[f.contactKey] : undefined;
    if (!f || !contactKey) continue;
    const contactTime = tl.ends[f.contactKey] ?? 0;
    const contactPoint = contactPointOf(forwardKinematics(contactKey.pose), f);
    const outEnd = contactTime + f.outDuration;
    const next = lesson.flights[i + 1];
    const nextStart = next ? (tl.ends[next.contactKey] ?? tl.total) : tl.total;

    // Before contact.
    if (t >= windowStart && t < contactTime) {
      if (f.carry) {
        const releaseTime = tl.ends[f.carry.releaseKey] ?? contactTime;
        if (t < releaseTime) {
          return {
            position: handPoint(jointsAt(t), f.carry.hand),
            angle: CORK_DOWN,
            impact: 0,
            contactPoint,
          };
        }
        const released = handPoint(jointsAt(releaseTime), f.carry.hand);
        const u = (t - releaseTime) / Math.max(1, contactTime - releaseTime);
        return { ...travel(released, contactPoint, 0, u, easeFall), impact: 0, contactPoint };
      }
      if (f.incoming) {
        const start = contactTime - f.incoming.duration;
        if (t >= start) {
          const from: Vec2 = [
            contactPoint[0] + f.incoming.from[0],
            contactPoint[1] + f.incoming.from[1],
          ];
          const u = (t - start) / f.incoming.duration;
          const ease = f.gravity ? easeFall : (x: number) => x;
          return {
            ...travel(from, contactPoint, f.incoming.arc, u, ease),
            impact: 0,
            contactPoint,
          };
        }
      }
    }

    // After contact.
    if (t >= contactTime && t < outEnd) {
      const end: Vec2 = [contactPoint[0] + f.to[0], contactPoint[1] + f.to[1]];
      const u = (t - contactTime) / f.outDuration;
      const ease = f.gravity ? easeRise : (x: number) => x;
      const impact = u < IMPACT_FADE ? 1 - u / IMPACT_FADE : 0;
      return { ...travel(contactPoint, end, f.arcOut, u, ease), impact, contactPoint };
    }

    if (f.landOnRacket && t >= outEnd && t < nextStart) {
      const j = jointsAt(t);
      return { position: j.racketHead, angle: CORK_DOWN, impact: 0, contactPoint };
    }

    windowStart = Math.max(outEnd, windowStart);
  }
  return null;
}
