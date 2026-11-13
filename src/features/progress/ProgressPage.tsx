import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/Button';
import { CheckIcon } from '@/components/Icons';
import { ProgressBar } from '@/components/ProgressBar';
import { lessonsByLevel, LESSONS } from '@/content/library';
import { BADGES, DAILY_GOAL, dayKey, liveStreak, rankFor, RANKS, XP, xpToday } from '@/game/model';
import { BadgeIcon, FlameIcon, LockIcon, StarIcon, TargetIcon } from '@/game/icons';
import { resetAll, useGame } from '@/game/store';
import { useProgress } from '@/lib/progress';
import styles from './ProgressPage.module.css';

function GoalRing({ value, max }: { value: number; max: number }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const f = Math.min(1, value / max);
  return (
    <svg width="84" height="84" viewBox="0 0 84 84" aria-hidden="true" className={styles.ring}>
      <circle cx="42" cy="42" r={r} className={styles.ringTrack} />
      {f > 0 && (
        <circle
          cx="42"
          cy="42"
          r={r}
          className={styles.ringFill}
          strokeDasharray={`${String(c * f)} ${String(c)}`}
          transform="rotate(-90 42 42)"
        />
      )}
    </svg>
  );
}

export function ProgressPage() {
  const game = useGame();
  const progress = useProgress();
  const today = dayKey(new Date());
  const rank = rankFor(game.xp);
  const streak = liveStreak(game, today);
  const todayXp = xpToday(game, today);
  const learned = new Set(progress.learned);
  const learnedCount = LESSONS.filter((l) => learned.has(l.id)).length;
  const [confirming, setConfirming] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    document.title = 'Your progress · Shuttle School';
  }, []);
  useEffect(() => {
    const d = dialogRef.current;
    if (!d || typeof d.showModal !== 'function') return;
    if (confirming && !d.open) d.showModal();
    if (!confirming && d.open) d.close();
  }, [confirming]);

  return (
    <article className={styles.page} aria-labelledby="progress-title">
      <header>
        <p className="eyebrow">Your progress</p>
        <h1 id="progress-title" className={styles.title}>
          {rank.rank.name}
        </h1>
      </header>

      <section className={styles.hero} aria-label="Rank and XP">
        <div className={styles.rankCard}>
          <div className={styles.rankTop}>
            <span className={styles.level}>Level {rank.index + 1}</span>
            <span className={styles.xpTotal}>{game.xp} XP</span>
          </div>
          <ProgressBar
            value={rank.next ? game.xp - rank.rank.xp : 1}
            max={rank.next ? rank.next.xp - rank.rank.xp : 1}
            label={rank.next ? `Progress to ${rank.next.name}` : 'Top rank reached'}
          />
          <p className={styles.muted}>
            {rank.next
              ? `${String(rank.toNext)} XP to ${rank.next.name}`
              : 'You reached the top rank. Legendary!'}
          </p>
        </div>

        <div className={styles.stat}>
          <FlameIcon className={styles.flame} data-on={streak > 0} width={30} height={30} />
          <div>
            <p className={styles.big}>{streak}</p>
            <p className={styles.muted}>day streak · best {Math.max(game.streak.best, streak)}</p>
          </div>
        </div>

        <div className={styles.stat}>
          <div className={styles.goal}>
            <GoalRing value={todayXp} max={DAILY_GOAL} />
            <TargetIcon className={styles.goalIcon} width={22} height={22} />
          </div>
          <div>
            <p className={styles.big}>
              {Math.min(todayXp, DAILY_GOAL)}/{DAILY_GOAL}
            </p>
            <p className={styles.muted}>
              {todayXp >= DAILY_GOAL ? 'Daily goal done!' : 'XP today'}
            </p>
          </div>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="course-heading">
        <h2 id="course-heading" className={styles.h2}>
          Course · {learnedCount} of {LESSONS.length} learned · {game.stars.length}{' '}
          <StarIcon width={16} height={16} className={styles.inlineStar} />
          <span className="visually-hidden">stars</span>
        </h2>
        <div className={styles.levels}>
          {lessonsByLevel().map(({ level, lessons }) => {
            const done = lessons.filter((l) => learned.has(l.id)).length;
            return (
              <div key={level} className={styles.levelCard}>
                <div className={styles.levelHead}>
                  <h3 className={styles.h3}>{level}</h3>
                  <span className={styles.muted}>
                    {done}/{lessons.length}
                  </span>
                </div>
                <ProgressBar value={done} max={lessons.length} label={`${level} lessons learned`} />
                <ul className={styles.chips}>
                  {lessons.map((l) => (
                    <li key={l.id}>
                      <Link
                        to={`/lessons/${l.id}`}
                        className={styles.lessonChip}
                        data-done={learned.has(l.id)}
                      >
                        {learned.has(l.id) && <CheckIcon width={12} height={12} strokeWidth={3} />}
                        {l.title}
                        {game.stars.includes(l.id) && (
                          <StarIcon width={13} height={13} className={styles.inlineStar} />
                        )}
                        <span className="visually-hidden">
                          {learned.has(l.id) ? ', learned' : ''}
                          {game.stars.includes(l.id) ? ', star earned' : ''}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      <section className={styles.section} aria-labelledby="badges-heading">
        <h2 id="badges-heading" className={styles.h2}>
          Badges · {game.badges.length} of {BADGES.length}
        </h2>
        <ul className={styles.badges}>
          {BADGES.map((b) => {
            const has = game.badges.includes(b.id);
            return (
              <li key={b.id} className={styles.badge} data-earned={has}>
                <span className={styles.badgeIcon}>
                  {has ? <BadgeIcon width={26} height={26} /> : <LockIcon width={22} height={22} />}
                </span>
                <span>
                  <span className={styles.badgeName}>{b.name}</span>
                  <span className={styles.badgeDesc}>{b.description}</span>
                  <span className="visually-hidden">{has ? 'Earned' : 'Not earned yet'}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <section className={styles.section} aria-labelledby="earn-heading">
        <h2 id="earn-heading" className={styles.h2}>
          How to earn XP
        </h2>
        <ul className={styles.earn}>
          <li>
            <strong>+{XP.learned}</strong> mark a lesson as learned
          </li>
          <li>
            <strong>+{XP.quizPerQuestion}</strong> each right answer in “Check yourself” (once a day
            per lesson), <strong>+{XP.quizPerfectBonus}</strong> and a star for the first perfect
            score
          </li>
          <li>
            <strong>+{XP.drill}</strong> tick off a lesson’s drill (once a day per lesson)
          </li>
          <li>
            <strong>+{XP.trainer}</strong> finish a footwork trainer session
          </li>
          <li>
            <strong>+{XP.stepped}</strong> tap through every step of a lesson,{' '}
            <strong>+{XP.watched}</strong> watch a whole move play
          </li>
        </ul>
        <details className={styles.ranks}>
          <summary>All ranks</summary>
          <ol>
            {RANKS.map((r, i) => (
              <li key={r.name} data-current={i === rank.index}>
                <span>{r.name}</span>
                <span className={styles.muted}>{r.xp} XP</span>
              </li>
            ))}
          </ol>
        </details>
      </section>

      <section className={styles.section} aria-labelledby="data-heading">
        <h2 id="data-heading" className={styles.h2}>
          Your data
        </h2>
        <p className={styles.muted}>
          Progress is saved only in this browser on this device. Nothing is sent anywhere.
        </p>
        <Button
          className={styles.reset}
          onClick={() => {
            setConfirming(true);
          }}
        >
          Reset all progress
        </Button>
      </section>

      <dialog
        ref={dialogRef}
        className={styles.dialog}
        aria-labelledby="reset-title"
        onClose={() => {
          setConfirming(false);
        }}
      >
        <h2 id="reset-title" className={styles.h2}>
          Reset all progress?
        </h2>
        <p>This clears your XP, streak, stars, badges and learned lessons. It can’t be undone.</p>
        <div className={styles.dialogActions}>
          <Button
            onClick={() => {
              setConfirming(false);
            }}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              resetAll();
              setConfirming(false);
            }}
          >
            Reset
          </Button>
        </div>
      </dialog>
    </article>
  );
}
