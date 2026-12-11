import { useEffect } from 'react';
import { Link } from 'react-router';
import { CheckIcon, PlayIcon } from '@/components/Icons';
import { ProgressBar } from '@/components/ProgressBar';
import { LESSONS, lessonsByLevel } from '@/content/library';
import type { LessonLevel } from '@/content/types';
import { DAILY_GOAL, dayKey, liveStreak, rankFor, xpToday } from '@/game/model';
import { BadgeIcon, FlameIcon, StarIcon, TargetIcon } from '@/game/icons';
import { useGame } from '@/game/store';
import { firstOpenLesson, useProgress } from '@/lib/progress';
import { HeroAnimation } from './HeroAnimation';
import { LevelIcon } from './LevelIcon';
import styles from './HomePage.module.css';

const LEVEL_TEXT: Record<LessonLevel, string> = {
  Foundations: 'Racket, shuttle, grips and the body basics every shot is built on.',
  Footwork: 'Get to every corner early and back to base in time, seen from above.',
  Strokes: 'Clears, smashes, drops, serves, net shots, lifts and drives.',
};

export function HomePage() {
  const progress = useProgress();
  const game = useGame();
  const learned = new Set(progress.learned);
  const next = firstOpenLesson(LESSONS, progress);
  const started = learned.size > 0 || game.xp > 0;
  const today = dayKey(new Date());
  const streak = liveStreak(game, today);
  const rank = rankFor(game.xp);
  const todayXp = xpToday(game, today);

  useEffect(() => {
    document.title = 'Shuttle School · Learn badminton step by step';
  }, []);

  return (
    <div className={styles.page}>
      <section className={styles.hero} aria-labelledby="home-title">
        <div className={styles.heroText}>
          <p className="eyebrow">Learn badminton without a coach</p>
          <h1 id="home-title" className={styles.title}>
            Every shot, <span className={styles.titleAccent}>step by step.</span>
          </h1>
          <p className={styles.lead}>
            Watch each move slowed down and broken into steps, practise the footwork on a court seen
            from above, and check yourself as you go.
          </p>
          <div className={styles.ctas}>
            <Link to={`/lessons/${next.id}`} className={styles.primary}>
              <PlayIcon width={18} height={18} />
              {started ? `Continue: ${next.title}` : 'Start the first lesson'}
            </Link>
            <Link to="/footwork" className={styles.secondary}>
              Train footwork
            </Link>
          </div>
          <ul className={styles.facts} aria-label="At a glance">
            <li>
              <strong>{LESSONS.length}</strong> lessons
            </li>
            <li>
              <strong>3</strong> levels
            </li>
            <li>
              <strong>Free</strong>, works offline
            </li>
          </ul>
        </div>
        <HeroAnimation />
      </section>

      {started && (
        <section className={styles.today} aria-label="Your day">
          <Link to="/progress" className={styles.todayCard}>
            <span className={styles.todayLabel}>Rank</span>
            <span className={styles.todayValue}>{rank.rank.name}</span>
            <ProgressBar
              value={rank.next ? game.xp - rank.rank.xp : 1}
              max={rank.next ? rank.next.xp - rank.rank.xp : 1}
              label={rank.next ? `Progress to ${rank.next.name}` : 'Top rank reached'}
            />
            <span className={styles.todayHint}>
              {rank.next ? `${String(rank.toNext)} XP to ${rank.next.name}` : 'Top rank!'}
            </span>
          </Link>
          <div className={styles.todayCard}>
            <span className={styles.todayLabel}>
              <FlameIcon width={16} height={16} /> Streak
            </span>
            <span className={styles.todayValue}>
              {streak} {streak === 1 ? 'day' : 'days'}
            </span>
            <span className={styles.todayHint}>
              {streak > 0 ? 'Practise today to keep it going' : 'Earn XP today to start one'}
            </span>
          </div>
          <div className={styles.todayCard}>
            <span className={styles.todayLabel}>
              <TargetIcon width={16} height={16} /> Today
            </span>
            <span className={styles.todayValue}>
              {Math.min(todayXp, DAILY_GOAL)}/{DAILY_GOAL} XP
            </span>
            <ProgressBar
              value={Math.min(todayXp, DAILY_GOAL)}
              max={DAILY_GOAL}
              label="Daily goal"
            />
          </div>
        </section>
      )}

      <section aria-labelledby="map-heading" className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 id="map-heading" className={styles.h2}>
            The course
          </h2>
          <p className={styles.muted}>
            {learned.size} of {LESSONS.length} learned · {game.stars.length}{' '}
            <StarIcon width={14} height={14} className={styles.star} />
            <span className="visually-hidden">stars</span>
          </p>
        </div>
        <ol className={styles.levels}>
          {lessonsByLevel().map(({ level, lessons }, li) => {
            const done = lessons.filter((l) => learned.has(l.id)).length;
            return (
              <li key={level} className={styles.level} data-level={level}>
                <div className={styles.levelHead}>
                  <span className={styles.levelIcon}>
                    <LevelIcon level={level} />
                  </span>
                  <div>
                    <p className={styles.levelNo}>Level {li + 1}</p>
                    <h3 className={styles.h3}>{level}</h3>
                  </div>
                  <span className={styles.levelCount}>
                    {done}/{lessons.length}
                  </span>
                </div>
                <p className={styles.levelText}>{LEVEL_TEXT[level]}</p>
                <ProgressBar value={done} max={lessons.length} label={`${level} lessons learned`} />
                <ol className={styles.path}>
                  {lessons.map((l) => {
                    const isDone = learned.has(l.id);
                    const isNext = l.id === next.id && !isDone;
                    return (
                      <li key={l.id}>
                        <Link
                          to={`/lessons/${l.id}`}
                          className={styles.stop}
                          data-state={isDone ? 'done' : isNext ? 'next' : 'open'}
                          aria-current={isNext ? 'step' : undefined}
                        >
                          <span className={styles.dot} aria-hidden="true">
                            {isDone ? (
                              <CheckIcon width={12} height={12} strokeWidth={3.5} />
                            ) : (
                              l.number
                            )}
                          </span>
                          <span className={styles.stopTitle}>{l.title}</span>
                          {game.stars.includes(l.id) && (
                            <StarIcon width={14} height={14} className={styles.star} />
                          )}
                          {isNext && <span className={styles.nextTag}>Up next</span>}
                          <span className="visually-hidden">
                            {isDone ? ', learned' : ''}
                            {game.stars.includes(l.id) ? ', star earned' : ''}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ol>
              </li>
            );
          })}
        </ol>
      </section>

      <section aria-labelledby="more-heading" className={styles.section}>
        <h2 id="more-heading" className={styles.h2}>
          More ways to practise
        </h2>
        <div className={styles.features}>
          <Link to="/footwork" className={styles.feature}>
            <LevelIcon level="Footwork" size={30} />
            <span className={styles.featureTitle}>Footwork trainer</span>
            <span className={styles.muted}>
              Random corner calls, out loud, with rounds and rest. Shadow them on court.
            </span>
          </Link>
          <Link to={`/lessons/${next.id}`} className={styles.feature}>
            <StarIcon width={30} height={30} />
            <span className={styles.featureTitle}>Check yourself</span>
            <span className={styles.muted}>
              Every lesson ends with a quick quiz. Get it all right for a star.
            </span>
          </Link>
          <Link to="/progress" className={styles.feature}>
            <BadgeIcon width={30} height={30} />
            <span className={styles.featureTitle}>Ranks and badges</span>
            <span className={styles.muted}>
              Earn XP, keep a daily streak and climb from Rookie to Legend.
            </span>
          </Link>
        </div>
      </section>
    </div>
  );
}
