import { LESSONS } from '@/content/library';
import { buildQuiz } from './quiz';

describe('buildQuiz', () => {
  it.each(LESSONS.map((l) => [l.id, l] as const))('builds a sound quiz for %s', (_id, lesson) => {
    const quiz = buildQuiz(lesson, 'seed');
    expect(quiz.length).toBeGreaterThanOrEqual(3);
    for (const q of quiz) {
      expect(q.options).toHaveLength(3);
      expect(new Set(q.options).size).toBe(3);
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(q.options[q.answer]).toBeDefined();
      expect(q.explain.length).toBeGreaterThan(5);
    }
  });

  it('asks about the right things', () => {
    const clear = LESSONS.find((l) => l.id === 'clear')!;
    const [good, bad, order, cue] = buildQuiz(clear, 'x');
    expect(clear.points).toContain(good!.options[good!.answer]);
    expect(clear.mistakes).toContain(bad!.options[bad!.answer]);
    expect(order!.prompt).toMatch(/comes straight after/);
    expect(cue!.prompt).toMatch(/key cue/);
  });

  it('is stable for a seed and varies across seeds', () => {
    const smash = LESSONS.find((l) => l.id === 'smash')!;
    expect(buildQuiz(smash, 'a')).toEqual(buildQuiz(smash, 'a'));
    const variants = new Set(
      ['a', 'b', 'c', 'd', 'e'].map((s) => JSON.stringify(buildQuiz(smash, s))),
    );
    expect(variants.size).toBeGreaterThan(1);
  });
});
