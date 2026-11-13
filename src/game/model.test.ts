import { LESSONS } from '@/content/library';
import {
  award,
  BADGES,
  dayKey,
  EMPTY_GAME,
  liveStreak,
  parseGame,
  rankFor,
  RANKS,
  TRAINER_DAILY_LIMIT,
  XP,
  xpToday,
  type GameEvent,
  type GameState,
} from './model';

const course = (learned: string[] = []) => ({ lessons: LESSONS, learned });
const day = (d: number) => new Date(2026, 10, d, 12);

function run(events: [GameEvent, Date][], learned: string[] = [], start = EMPTY_GAME): GameState {
  return events.reduce((s, [e, at]) => award(s, e, course(learned), at).state, start);
}

describe('ranks', () => {
  it('starts as a Rookie and climbs with XP', () => {
    expect(rankFor(0).rank.name).toBe('Rookie');
    expect(rankFor(99).rank.name).toBe('Rookie');
    expect(rankFor(100).rank.name).toBe('Shadow Swinger');
    expect(rankFor(175)).toMatchObject({ fraction: 0.5, toNext: 75 });
  });

  it('tops out at Legend', () => {
    const top = rankFor(99999);
    expect(top.rank.name).toBe('Legend');
    expect(top.next).toBeNull();
    expect(top.fraction).toBe(1);
    expect(RANKS).toHaveLength(10);
  });
});

describe('awards', () => {
  it('pays for learning a lesson once, ever', () => {
    const a = award(EMPTY_GAME, { type: 'learned', lessonId: 'clear' }, course(['clear']), day(1));
    expect(a.gained).toBe(XP.learned);
    const b = award(a.state, { type: 'learned', lessonId: 'clear' }, course(['clear']), day(5));
    expect(b.gained).toBe(0);
  });

  it('pays for drills and watching once per lesson per day', () => {
    const drill: GameEvent = { type: 'drill', lessonId: 'clear' };
    const s = run([
      [drill, day(1)],
      [drill, day(1)],
      [drill, day(2)],
    ]);
    expect(s.xp).toBe(XP.drill * 2);
    expect(s.counts.drills).toBe(2);
  });

  it('scores quizzes and stars the first perfect one', () => {
    const quiz = (correct: number): GameEvent => ({
      type: 'quiz',
      lessonId: 'clear',
      correct,
      total: 4,
    });
    const first = award(EMPTY_GAME, quiz(4), course(), day(1));
    expect(first.gained).toBe(4 * XP.quizPerQuestion + XP.quizPerfectBonus);
    expect(first.star).toBe(true);
    expect(first.badges.map((b) => b.id)).toContain('sharp-eye');
    // Same day again: nothing more. Next day: question XP but no second star bonus.
    expect(award(first.state, quiz(4), course(), day(1)).gained).toBe(0);
    const next = award(first.state, quiz(4), course(), day(2));
    expect(next.gained).toBe(4 * XP.quizPerQuestion);
    expect(next.star).toBe(false);
    expect(next.state.stars).toEqual(['clear']);
  });

  it('limits trainer XP per day but counts every session', () => {
    const events = Array.from({ length: TRAINER_DAILY_LIMIT + 2 }, (): [GameEvent, Date] => [
      { type: 'trainer' },
      day(1),
    ]);
    const s = run(events);
    expect(s.xp).toBe(XP.trainer * TRAINER_DAILY_LIMIT);
    expect(s.counts.trainer).toBe(TRAINER_DAILY_LIMIT + 2);
    expect(s.badges).toContain('court-runner');
  });

  it('reports a new rank when crossing a threshold', () => {
    const near: GameState = { ...EMPTY_GAME, xp: 90 };
    const r = award(near, { type: 'learned', lessonId: 'clear' }, course(['clear']), day(1));
    expect(r.rankUp?.name).toBe('Shadow Swinger');
  });

  it('tracks XP earned today separately', () => {
    const s = run([
      [{ type: 'learned', lessonId: 'a' }, day(1)],
      [{ type: 'drill', lessonId: 'a' }, day(2)],
    ]);
    expect(xpToday(s, dayKey(day(2)))).toBe(XP.drill);
    expect(xpToday(s, dayKey(day(3)))).toBe(0);
  });
});

describe('streak', () => {
  const act = (lessonId: string): GameEvent => ({ type: 'drill', lessonId });

  it('grows on consecutive days and resets after a gap', () => {
    const s = run([
      [act('a'), day(1)],
      [act('a'), day(2)],
      [act('a'), day(3)],
    ]);
    expect(s.streak).toMatchObject({ current: 3, best: 3 });
    expect(s.badges).toContain('on-a-roll');
    const later = run([[act('a'), day(6)]], [], s);
    expect(later.streak).toMatchObject({ current: 1, best: 3 });
  });

  it('crosses month ends', () => {
    const s = run([
      [act('a'), new Date(2026, 9, 31, 12)],
      [act('a'), new Date(2026, 10, 1, 12)],
    ]);
    expect(s.streak.current).toBe(2);
  });

  it('shows a broken streak as zero before any activity today', () => {
    const s = run([
      [act('a'), day(1)],
      [act('a'), day(2)],
    ]);
    expect(liveStreak(s, dayKey(day(3)))).toBe(2); // still alive today
    expect(liveStreak(s, dayKey(day(4)))).toBe(0);
  });

  it('does not count actions that earn nothing', () => {
    const s = run([
      [act('a'), day(1)],
      [{ type: 'left-handed' }, day(2)],
    ]);
    expect(s.streak.current).toBe(1);
  });
});

describe('badges', () => {
  it('has 14 distinct badges', () => {
    expect(new Set(BADGES.map((b) => b.id)).size).toBe(14);
  });

  it('unlocks level badges when every lesson in the level is learned', () => {
    const foundations = LESSONS.filter((l) => l.level === 'Foundations').map((l) => l.id);
    const r = award(
      EMPTY_GAME,
      { type: 'learned', lessonId: foundations[foundations.length - 1]! },
      course(foundations),
      day(1),
    );
    expect(r.badges.map((b) => b.id)).toEqual(
      expect.arrayContaining(['first-steps', 'foundations']),
    );
  });

  it('never unlocks the same badge twice', () => {
    const s = run([[{ type: 'left-handed' }, day(1)]]);
    const again = award(s, { type: 'left-handed' }, course(), day(2));
    expect(again.badges).toEqual([]);
    expect(again.state.badges.filter((b) => b === 'southpaw')).toHaveLength(1);
  });
});

describe('storage', () => {
  it('keeps old daily claims from piling up', () => {
    let s = EMPTY_GAME;
    for (let d = 1; d <= 20; d++)
      s = award(s, { type: 'drill', lessonId: 'a' }, course(), day(d)).state;
    expect(s.claimed.length).toBeLessThanOrEqual(3);
  });

  it('parses stored state and repairs bad fields', () => {
    expect(parseGame(null)).toBeUndefined();
    expect(parseGame({ xp: -5, stars: ['a', 'a', 3], streak: { current: 'x' } })).toMatchObject({
      xp: 0,
      stars: [],
      streak: { current: 0, best: 0, lastDay: null },
    });
    const s = run([[{ type: 'learned', lessonId: 'a' }, day(1)]]);
    expect(parseGame(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });
});
