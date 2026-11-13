/**
 * Gamification rules: XP, ranks, the daily streak and badges. Everything here
 * is pure so it can be tested without a browser; `store.ts` persists it.
 */

export interface Rank {
  name: string;
  xp: number;
}

export const RANKS: readonly Rank[] = [
  { name: 'Rookie', xp: 0 },
  { name: 'Shadow Swinger', xp: 100 },
  { name: 'Rallier', xp: 250 },
  { name: 'Club Player', xp: 450 },
  { name: 'Net Hawk', xp: 700 },
  { name: 'Smash Artist', xp: 1000 },
  { name: 'Court Captain', xp: 1400 },
  { name: 'Tournament Ready', xp: 1900 },
  { name: 'Champion', xp: 2500 },
  { name: 'Legend', xp: 3200 },
];

export const DAILY_GOAL = 50;

export const XP = {
  learned: 50,
  stepped: 10,
  watched: 5,
  drill: 20,
  quizPerQuestion: 10,
  quizPerfectBonus: 20,
  trainer: 25,
} as const;

/** How many footwork-trainer sessions earn XP per day. */
export const TRAINER_DAILY_LIMIT = 3;

export interface GameState {
  xp: number;
  /** Award keys already paid out: once-ever keys, or `key@day` for daily ones. */
  claimed: readonly string[];
  /** XP earned on `day` (local date, YYYY-MM-DD). */
  today: { day: string; xp: number };
  streak: { current: number; best: number; lastDay: string | null };
  /** Lessons with a perfect quiz. */
  stars: readonly string[];
  badges: readonly string[];
  counts: { drills: number; perfectQuizzes: number; stepped: number; trainer: number };
}

export const EMPTY_GAME: GameState = {
  xp: 0,
  claimed: [],
  today: { day: '', xp: 0 },
  streak: { current: 0, best: 0, lastDay: null },
  stars: [],
  badges: [],
  counts: { drills: 0, perfectQuizzes: 0, stepped: 0, trainer: 0 },
};

export type GameEvent =
  | { type: 'learned'; lessonId: string }
  | { type: 'stepped'; lessonId: string }
  | { type: 'watched'; lessonId: string }
  | { type: 'drill'; lessonId: string }
  | { type: 'quiz'; lessonId: string; correct: number; total: number }
  | { type: 'trainer' }
  | { type: 'slow-motion' }
  | { type: 'left-handed' };

/** What the course looks like, for course-wide badges. */
export interface CourseInfo {
  lessons: readonly { id: string; level: string }[];
  learned: readonly string[];
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  earned: (s: GameState, course: CourseInfo, e: GameEvent) => boolean;
}

const learnedAll = (course: CourseInfo, level?: string) => {
  const set = new Set(course.learned);
  const pool = course.lessons.filter((l) => level === undefined || l.level === level);
  return pool.length > 0 && pool.every((l) => set.has(l.id));
};

export const BADGES: readonly Badge[] = [
  {
    id: 'first-steps',
    name: 'First steps',
    description: 'Learn your first lesson.',
    earned: (_s, c) => c.learned.length > 0,
  },
  {
    id: 'foundations',
    name: 'Solid base',
    description: 'Learn every Foundations lesson.',
    earned: (_s, c) => learnedAll(c, 'Foundations'),
  },
  {
    id: 'light-feet',
    name: 'Light feet',
    description: 'Learn every Footwork lesson.',
    earned: (_s, c) => learnedAll(c, 'Footwork'),
  },
  {
    id: 'stroke-maker',
    name: 'Stroke maker',
    description: 'Learn every Strokes lesson.',
    earned: (_s, c) => learnedAll(c, 'Strokes'),
  },
  {
    id: 'graduate',
    name: 'Graduate',
    description: 'Learn the whole course.',
    earned: (_s, c) => learnedAll(c),
  },
  {
    id: 'sharp-eye',
    name: 'Sharp eye',
    description: 'Get a quiz completely right.',
    earned: (s) => s.counts.perfectQuizzes >= 1,
  },
  {
    id: 'quiz-master',
    name: 'Quiz master',
    description: 'Earn a star on 10 lessons.',
    earned: (s) => s.stars.length >= 10,
  },
  {
    id: 'on-a-roll',
    name: 'On a roll',
    description: 'Practise 3 days in a row.',
    earned: (s) => s.streak.current >= 3,
  },
  {
    id: 'dedicated',
    name: 'Dedicated',
    description: 'Practise 7 days in a row.',
    earned: (s) => s.streak.current >= 7,
  },
  {
    id: 'drill-sergeant',
    name: 'Drill sergeant',
    description: 'Complete 10 drills.',
    earned: (s) => s.counts.drills >= 10,
  },
  {
    id: 'court-runner',
    name: 'Court runner',
    description: 'Finish a footwork trainer session.',
    earned: (s) => s.counts.trainer >= 1,
  },
  {
    id: 'frame-by-frame',
    name: 'Frame by frame',
    description: 'Step through every step of 5 lessons.',
    earned: (s) => s.counts.stepped >= 5,
  },
  {
    id: 'slow-motion',
    name: 'Slow motion',
    description: 'Watch a whole move at ¼ speed.',
    earned: (_s, _c, e) => e.type === 'slow-motion',
  },
  {
    id: 'southpaw',
    name: 'Southpaw',
    description: 'Try the left-handed view.',
    earned: (_s, _c, e) => e.type === 'left-handed',
  },
];

export interface RankProgress {
  rank: Rank;
  index: number;
  next: Rank | null;
  /** 0…1 toward the next rank (1 at the top rank). */
  fraction: number;
  toNext: number;
}

export function rankFor(xp: number): RankProgress {
  let index = 0;
  RANKS.forEach((r, i) => {
    if (xp >= r.xp) index = i;
  });
  const rank = RANKS[index] ?? { name: 'Rookie', xp: 0 };
  const next = RANKS[index + 1] ?? null;
  if (!next) return { rank, index, next: null, fraction: 1, toNext: 0 };
  return {
    rank,
    index,
    next,
    fraction: (xp - rank.xp) / (next.xp - rank.xp),
    toNext: next.xp - xp,
  };
}

/** Local calendar day as YYYY-MM-DD. */
export function dayKey(date: Date): string {
  const y = String(date.getFullYear());
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function previousDay(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  const date = new Date(y ?? 1970, (m ?? 1) - 1, (d ?? 1) - 1);
  return dayKey(date);
}

/** The streak as it stands today: broken if the last active day was before yesterday. */
export function liveStreak(s: GameState, today: string): number {
  const last = s.streak.lastDay;
  if (!last) return 0;
  return last === today || last === previousDay(today) ? s.streak.current : 0;
}

export function xpToday(s: GameState, today: string): number {
  return s.today.day === today ? s.today.xp : 0;
}

export interface AwardResult {
  state: GameState;
  gained: number;
  /** Badges unlocked by this event. */
  badges: Badge[];
  /** Set when the learner reached a new rank. */
  rankUp: Rank | null;
  star: boolean;
}

/** Daily claims older than this many days are dropped to keep storage small. */
const KEEP_DAYS = 3;

function pruneClaims(claimed: readonly string[], today: string): string[] {
  const keep = new Set<string>([today]);
  let d = today;
  for (let i = 1; i < KEEP_DAYS; i++) {
    d = previousDay(d);
    keep.add(d);
  }
  return claimed.filter((k) => {
    const at = k.lastIndexOf('@');
    return at < 0 || keep.has(k.slice(at + 1));
  });
}

/**
 * Applies one learner action. Repeats are idempotent: each kind of reward is
 * paid once (or once per day), so replaying a lesson can't farm XP.
 */
export function award(
  prev: GameState,
  event: GameEvent,
  course: CourseInfo,
  now: Date = new Date(),
): AwardResult {
  const today = dayKey(now);
  const claimed = new Set(pruneClaims(prev.claimed, today));
  const counts = { ...prev.counts };
  let stars = prev.stars;
  let gained = 0;
  let star = false;

  const claim = (key: string, xp: number): boolean => {
    if (claimed.has(key)) return false;
    claimed.add(key);
    gained += xp;
    return true;
  };

  switch (event.type) {
    case 'learned':
      claim(`learned:${event.lessonId}`, XP.learned);
      break;
    case 'stepped':
      if (claim(`stepped:${event.lessonId}`, XP.stepped)) counts.stepped += 1;
      break;
    case 'watched':
      claim(`watched:${event.lessonId}@${today}`, XP.watched);
      break;
    case 'drill':
      if (claim(`drill:${event.lessonId}@${today}`, XP.drill)) counts.drills += 1;
      break;
    case 'quiz': {
      const perfect = event.total > 0 && event.correct === event.total;
      claim(`quiz:${event.lessonId}@${today}`, event.correct * XP.quizPerQuestion);
      if (perfect) {
        if (!stars.includes(event.lessonId)) {
          stars = [...stars, event.lessonId];
          star = true;
          gained += XP.quizPerfectBonus;
        }
        if (claim(`perfect:${event.lessonId}@${today}`, 0)) counts.perfectQuizzes += 1;
      }
      break;
    }
    case 'trainer': {
      counts.trainer += 1;
      for (let i = 1; i <= TRAINER_DAILY_LIMIT; i++) {
        if (claim(`trainer:${String(i)}@${today}`, XP.trainer)) break;
      }
      break;
    }
    case 'slow-motion':
    case 'left-handed':
      break;
  }

  // Any XP today keeps the streak alive.
  let streak = prev.streak;
  if (gained > 0 && streak.lastDay !== today) {
    const current = streak.lastDay === previousDay(today) ? streak.current + 1 : 1;
    streak = { current, best: Math.max(streak.best, current), lastDay: today };
  }

  const state: GameState = {
    xp: prev.xp + gained,
    claimed: [...claimed],
    today: { day: today, xp: (prev.today.day === today ? prev.today.xp : 0) + gained },
    streak,
    stars,
    badges: prev.badges,
    counts,
  };

  const unlocked = BADGES.filter(
    (b) => !prev.badges.includes(b.id) && b.earned(state, course, event),
  );
  const withBadges = unlocked.length
    ? { ...state, badges: [...prev.badges, ...unlocked.map((b) => b.id)] }
    : state;

  const before = rankFor(prev.xp).index;
  const after = rankFor(withBadges.xp);
  return {
    state: withBadges,
    gained,
    badges: unlocked,
    rankUp: after.index > before ? after.rank : null,
    star,
  };
}

const isStrings = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((x) => typeof x === 'string');
const num = (v: unknown, d = 0): number =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : d;
const str = (v: unknown): string | null => (typeof v === 'string' ? v : null);

/** Validates stored state; unusable fields fall back to defaults. */
export function parseGame(raw: unknown): GameState | undefined {
  if (typeof raw !== 'object' || raw === null) return undefined;
  const r = raw as Record<string, unknown>;
  const today = (r.today ?? {}) as Record<string, unknown>;
  const streak = (r.streak ?? {}) as Record<string, unknown>;
  const counts = (r.counts ?? {}) as Record<string, unknown>;
  return {
    xp: num(r.xp),
    claimed: isStrings(r.claimed) ? r.claimed : [],
    today: { day: str(today.day) ?? '', xp: num(today.xp) },
    streak: {
      current: num(streak.current),
      best: num(streak.best),
      lastDay: str(streak.lastDay),
    },
    stars: isStrings(r.stars) ? [...new Set(r.stars)] : [],
    badges: isStrings(r.badges) ? [...new Set(r.badges)] : [],
    counts: {
      drills: num(counts.drills),
      perfectQuizzes: num(counts.perfectQuizzes),
      stepped: num(counts.stepped),
      trainer: num(counts.trainer),
    },
  };
}
