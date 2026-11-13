import type { Lesson } from '@/content/types';
import styles from './LessonVideos.module.css';

const asset = (path: string) => `${import.meta.env.BASE_URL}${path}`;

/**
 * Real footage for the lesson, shown under the animation. Lessons without
 * clips render nothing. Videos load only when the learner presses play.
 */
export function LessonVideos({ lesson }: { lesson: Lesson }) {
  if (lesson.videos.length === 0) return null;
  return (
    <section className={styles.videos} aria-labelledby="videos-heading">
      <h2 id="videos-heading" className="eyebrow">
        Watch real footage
      </h2>
      <div className={styles.grid}>
        {lesson.videos.map((v) => (
          <figure key={v.src} className={styles.clip}>
            <video
              className={styles.video}
              controls
              playsInline
              muted
              preload="none"
              poster={v.poster ? asset(v.poster) : undefined}
            >
              <source
                src={asset(v.src)}
                type={v.src.endsWith('.webm') ? 'video/webm' : 'video/mp4'}
              />
            </video>
            <figcaption className={styles.caption}>{v.caption}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
