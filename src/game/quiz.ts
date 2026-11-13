import type { Lesson } from '@/content/types';

export interface QuizQuestion {
  prompt: string;
  options: string[];
  answer: number;
  /** Shown after answering. */
  explain: string;
}

/** Small deterministic PRNG so a quiz is stable for a lesson on a given day. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function shuffle<T>(items: readonly T[], rand: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = a[i] as T;
    a[i] = a[j] as T;
    a[j] = tmp;
  }
  return a;
}

const pick = <T>(items: readonly T[], rand: () => number): T | undefined =>
  items[Math.floor(rand() * items.length)];

function question(
  prompt: string,
  correct: string,
  wrong: readonly string[],
  explain: string,
  rand: () => number,
): QuizQuestion | null {
  const distractors = shuffle(
    [...new Set(wrong)].filter((w) => w !== correct),
    rand,
  ).slice(0, 2);
  if (distractors.length < 2) return null;
  const options = shuffle([correct, ...distractors], rand);
  return { prompt, options, answer: options.indexOf(correct), explain };
}

/**
 * Four questions built from the lesson itself: a good habit, a mistake, the
 * order of the steps and what a step's cue is.
 */
export function buildQuiz(lesson: Lesson, seed = ''): QuizQuestion[] {
  const rand = mulberry32(hash(lesson.id + seed));
  const out: QuizQuestion[] = [];
  const add = (q: QuizQuestion | null) => {
    if (q) out.push(q);
  };

  const point = pick(lesson.points, rand);
  if (point)
    add(
      question(
        'Which of these is the right way to do it?',
        point,
        lesson.mistakes,
        'The others are common mistakes from the “Avoid this” list.',
        rand,
      ),
    );

  const mistake = pick(lesson.mistakes, rand);
  if (mistake)
    add(
      question(
        'Which of these is a mistake to avoid?',
        mistake,
        lesson.points.filter((p) => p !== point),
        'The others are all good technique from the “Do this” list.',
        rand,
      ),
    );

  // Step order, using steps whose labels are unique.
  const labels = lesson.keys.map((k) => k.label);
  const unique = labels.filter((l) => labels.indexOf(l) === labels.lastIndexOf(l));
  const orderable = lesson.keys
    .map((k, i) => ({ k, i }))
    .filter(
      ({ k, i }) =>
        i < lesson.keys.length - 1 &&
        unique.includes(k.label) &&
        unique.includes(lesson.keys[i + 1]?.label ?? ''),
    );
  const o = pick(orderable, rand);
  const after = o ? lesson.keys[o.i + 1] : undefined;
  if (o && after)
    add(
      question(
        `What comes straight after “${o.k.label}”?`,
        after.label,
        unique.filter((l) => l !== o.k.label),
        `Step ${String(o.i + 2)} is “${after.label}”: ${after.cue.toLowerCase()}.`,
        rand,
      ),
    );

  // A step's cue.
  const cues = lesson.keys.filter((k) => unique.includes(k.label));
  const c = pick(
    cues.filter((k) => k !== o?.k),
    rand,
  );
  if (c)
    add(
      question(
        `What is the key cue for “${c.label}”?`,
        c.cue,
        lesson.keys.filter((k) => k.cue !== c.cue).map((k) => k.cue),
        `“${c.label}”: ${c.cue.toLowerCase()}.`,
        rand,
      ),
    );

  return out;
}
