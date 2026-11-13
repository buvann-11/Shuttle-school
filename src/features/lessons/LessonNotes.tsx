import { Button } from '@/components/Button';
import { CheckIcon } from '@/components/Icons';
import type { Lesson } from '@/content/types';
import { dayKey, XP } from '@/game/model';
import { record, useGame } from '@/game/store';
import styles from './LessonNotes.module.css';

export function LessonNotes({ lesson }: { lesson: Lesson }) {
  const game = useGame();
  const doneToday = game.claimed.includes(`drill:${lesson.id}@${dayKey(new Date())}`);
  return (
    <div className={styles.notes}>
      <section className={styles.card} aria-labelledby="do-heading">
        <h2 id="do-heading" className={styles.title}>
          <span className={styles.dot} data-tone="good" aria-hidden="true" />
          Do this
        </h2>
        <ul className={styles.list}>
          {lesson.points.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </section>
      <section className={styles.card} aria-labelledby="avoid-heading">
        <h2 id="avoid-heading" className={styles.title}>
          <span className={styles.dot} data-tone="bad" aria-hidden="true" />
          Avoid this
        </h2>
        <ul className={styles.list}>
          {lesson.mistakes.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </section>
      <section className={styles.card} aria-labelledby="drill-heading">
        <h2 id="drill-heading" className={styles.title}>
          <span className={styles.dot} data-tone="accent" aria-hidden="true" />
          Drill
        </h2>
        <p>{lesson.drill}</p>
        <Button
          className={styles.drillButton}
          disabled={doneToday}
          icon={doneToday ? <CheckIcon width={14} height={14} strokeWidth={3} /> : undefined}
          onClick={() => {
            record({ type: 'drill', lessonId: lesson.id });
          }}
        >
          {doneToday ? 'Drill done today' : `I did this drill · +${String(XP.drill)} XP`}
        </Button>
      </section>
    </div>
  );
}
