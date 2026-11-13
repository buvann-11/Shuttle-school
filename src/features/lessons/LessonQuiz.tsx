import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import type { Lesson } from '@/content/types';
import { dayKey } from '@/game/model';
import { buildQuiz } from '@/game/quiz';
import { StarIcon } from '@/game/icons';
import { record, useGame } from '@/game/store';
import styles from './LessonQuiz.module.css';

type Phase =
  { at: 'intro' } | { at: 'question'; index: number; picked: number | null } | { at: 'done' };

/** "Check yourself": a short quiz built from the lesson's own steps and tips. */
export function LessonQuiz({ lesson }: { lesson: Lesson }) {
  const game = useGame();
  const [round, setRound] = useState(0);
  const questions = useMemo(
    () => buildQuiz(lesson, `${dayKey(new Date())}#${String(round)}`),
    [lesson, round],
  );
  const [phase, setPhase] = useState<Phase>({ at: 'intro' });
  const [score, setScore] = useState(0);
  const [gained, setGained] = useState(0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const picked = phase.at === 'question' ? phase.picked : null;
  // The chosen option becomes disabled, so move focus on to "Next".
  useEffect(() => {
    if (picked !== null) nextRef.current?.focus();
  }, [picked]);
  const starred = game.stars.includes(lesson.id);

  if (questions.length === 0) return null;

  const focusHeading = () => {
    requestAnimationFrame(() => headingRef.current?.focus());
  };
  const start = () => {
    setScore(0);
    setGained(0);
    setPhase({ at: 'question', index: 0, picked: null });
    focusHeading();
  };

  const q = phase.at === 'question' ? questions[phase.index] : undefined;

  return (
    <section className={styles.quiz} aria-labelledby="quiz-heading">
      <div className={styles.head}>
        <h2 id="quiz-heading" ref={headingRef} tabIndex={-1} className={styles.title}>
          Check yourself
        </h2>
        {starred && (
          <span className={styles.star}>
            <StarIcon width={16} height={16} /> Star earned
          </span>
        )}
      </div>

      {phase.at === 'intro' && (
        <div className={styles.body}>
          <p>{questions.length} quick questions on this lesson. Get them all right for a star.</p>
          <Button variant="primary" onClick={start}>
            Start quiz
          </Button>
        </div>
      )}

      {phase.at === 'question' && q && (
        <div className={styles.body}>
          <p className={styles.count}>
            Question {phase.index + 1} of {questions.length}
          </p>
          <p className={styles.prompt} id="quiz-prompt">
            {q.prompt}
          </p>
          <ul className={styles.options} aria-labelledby="quiz-prompt">
            {q.options.map((o, i) => {
              const state =
                phase.picked === null
                  ? undefined
                  : i === q.answer
                    ? 'right'
                    : i === phase.picked
                      ? 'wrong'
                      : 'idle';
              return (
                <li key={o}>
                  <button
                    type="button"
                    className={styles.option}
                    data-state={state}
                    disabled={phase.picked !== null}
                    aria-describedby={phase.picked !== null ? 'quiz-feedback' : undefined}
                    onClick={() => {
                      if (i === q.answer) setScore((s) => s + 1);
                      setPhase({ ...phase, picked: i });
                    }}
                  >
                    {o}
                  </button>
                </li>
              );
            })}
          </ul>
          {phase.picked !== null && (
            <div className={styles.feedback}>
              <p id="quiz-feedback" role="status">
                <strong>{phase.picked === q.answer ? 'Correct.' : 'Not quite.'}</strong> {q.explain}
              </p>
              <Button
                variant="primary"
                ref={nextRef}
                onClick={() => {
                  if (phase.index + 1 < questions.length) {
                    setPhase({ at: 'question', index: phase.index + 1, picked: null });
                  } else {
                    const result = record({
                      type: 'quiz',
                      lessonId: lesson.id,
                      correct: score,
                      total: questions.length,
                    });
                    setGained(result.gained);
                    setPhase({ at: 'done' });
                  }
                  focusHeading();
                }}
              >
                {phase.index + 1 < questions.length ? 'Next question' : 'See result'}
              </Button>
            </div>
          )}
        </div>
      )}

      {phase.at === 'done' && (
        <div className={styles.body}>
          <p className={styles.result} role="status">
            {score === questions.length ? 'Perfect! ' : ''}You got {score} of {questions.length}{' '}
            right
            {gained > 0 ? ` · +${String(gained)} XP` : ''}.
          </p>
          {score < questions.length && (
            <p className={styles.tip}>Watch the steps again, then have another go.</p>
          )}
          <Button
            onClick={() => {
              setRound((r) => r + 1);
              start();
            }}
          >
            Try again
          </Button>
        </div>
      )}
    </section>
  );
}
