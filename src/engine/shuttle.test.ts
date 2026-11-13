import { findLesson } from '@/content/library';
import type { FigureLesson } from '@/content/types';
import { forwardKinematics } from './pose';
import { shuttleAt } from './shuttle';
import { buildTimeline } from './timeline';

const figure = (id: string): FigureLesson => {
  const l = findLesson(id);
  if (l?.kind !== 'figure') throw new Error(`fixture ${id}`);
  return l;
};
const timelineOf = (l: FigureLesson) => buildTimeline(l.keys.map((k) => k.duration));

describe('shuttleAt: an incoming shot (clear)', () => {
  const clear = figure('clear');
  const tl = timelineOf(clear);
  const f = clear.flights[0]!;
  const incoming = f.incoming!;
  const contactTime = tl.ends[f.contactKey]!;
  const contactPoint = forwardKinematics(clear.keys[f.contactKey]!.pose).racketHead;

  it('is hidden before it comes in and after it leaves', () => {
    expect(shuttleAt(clear, tl, contactTime - incoming.duration - 1)).toBeNull();
    expect(shuttleAt(clear, tl, contactTime + f.outDuration + 1)).toBeNull();
  });

  it('starts at the offset given in the content', () => {
    const st = shuttleAt(clear, tl, contactTime - incoming.duration)!;
    expect(st.position[0]).toBeCloseTo(contactPoint[0] + incoming.from[0]);
    expect(st.position[1]).toBeCloseTo(contactPoint[1] + incoming.from[1]);
    expect(st.impact).toBe(0);
  });

  it('meets the racket head at contact, with a full impact flash', () => {
    const st = shuttleAt(clear, tl, contactTime)!;
    expect(st.position[0]).toBeCloseTo(contactPoint[0]);
    expect(st.position[1]).toBeCloseTo(contactPoint[1]);
    expect(st.impact).toBe(1);
  });

  it('fades the impact flash after contact', () => {
    expect(shuttleAt(clear, tl, contactTime + f.outDuration * 0.5)!.impact).toBe(0);
  });

  it('flies away from contact toward its target', () => {
    const st = shuttleAt(clear, tl, contactTime + f.outDuration - 1)!;
    expect(st.position[0]).toBeGreaterThan(contactPoint[0] + f.to[0] * 0.9);
  });
});

describe('shuttleAt: overhead contact is at the top of the swing', () => {
  it.each(['clear', 'smash', 'drop', 'scissor-kick'])('%s', (id) => {
    const l = figure(id);
    const c = l.flights[0]!.contactKey;
    const heights = l.keys.map((k) => -forwardKinematics(k.pose).racketHead[1]);
    expect(Math.max(...heights)).toBeCloseTo(heights[c]!, 5);
    const j = forwardKinematics(l.keys[c]!.pose);
    expect(j.racketHead[0]).toBeGreaterThan(j.head[0]); // in front of the head
  });

  it('smash travels downward, clear travels upward', () => {
    expect(figure('smash').flights[0]!.to[1]).toBeGreaterThan(0);
    expect(figure('clear').flights[0]!.to[1]).toBeLessThan(0);
  });
});

describe('shuttleAt: a carried shuttle (high serve)', () => {
  const serve = figure('high-serve');
  const tl = timelineOf(serve);
  const f = serve.flights[0]!;
  const carry = f.carry!;
  const release = tl.ends[carry.releaseKey]!;
  const contact = tl.ends[f.contactKey]!;

  it('sits in the other hand, cork down, until it is let go', () => {
    const st = shuttleAt(serve, tl, release / 2)!;
    const j = forwardKinematics(serve.keys[0]!.pose);
    expect(st.angle).toBeCloseTo(Math.PI / 2);
    expect(Math.abs(st.position[0] - j.otherWrist[0])).toBeLessThan(40);
  });

  it('falls after release and meets the racket at contact', () => {
    const mid = shuttleAt(serve, tl, (release + contact) / 2)!;
    const at = shuttleAt(serve, tl, contact)!;
    const released = shuttleAt(serve, tl, release - 1)!;
    expect(mid.position[1]).toBeGreaterThan(released.position[1]);
    const head = forwardKinematics(serve.keys[f.contactKey]!.pose).racketHead;
    expect(at.position[0]).toBeCloseTo(head[0]);
    expect(at.position[1]).toBeCloseTo(head[1]);
  });
});

describe('shuttleAt: special cases', () => {
  it('a throw is hit from the hand, not a racket', () => {
    const t = figure('throw');
    const tl = timelineOf(t);
    const f = t.flights[0]!;
    const st = shuttleAt(t, tl, tl.ends[f.contactKey]!)!;
    const wrist = forwardKinematics(t.keys[f.contactKey]!.pose).racketWrist;
    expect(t.racket).toBe(false);
    expect(st.position[0]).toBeCloseTo(wrist[0]);
  });

  it('racket feel bounces several times and the shuttle ends resting on the strings', () => {
    const feel = figure('racket-feel');
    const tl = timelineOf(feel);
    expect(feel.flights.length).toBeGreaterThanOrEqual(3);
    const end = shuttleAt(feel, tl, tl.total - 1)!;
    const head = forwardKinematics(feel.keys[feel.keys.length - 1]!.pose).racketHead;
    expect(end.position[0]).toBeCloseTo(head[0]);
    expect(end.angle).toBeCloseTo(Math.PI / 2); // cork down
  });

  it('a picked-up shuttle lies on the floor before it is scooped', () => {
    const pick = figure('pickup');
    const tl = timelineOf(pick);
    const st = shuttleAt(pick, tl, 10)!;
    expect(st.position[1]).toBeGreaterThan(-30); // near the ground (y = 0)
    expect(st.angle).toBe(0); // lying on its side
  });

  it('returns null for lessons without a shuttle', () => {
    const ready = figure('ready');
    expect(shuttleAt(ready, timelineOf(ready), 100)).toBeNull();
  });
});
