import { useCallback, useMemo, useRef } from 'react';
import { findLesson } from '@/content/library';
import type { Vec2 } from '@/engine/pose';
import { drawFigureScene, type Viewport } from '@/engine/render';
import { buildTimeline } from '@/engine/timeline';
import { usePalette } from '@/features/lessons/usePalette';
import { CourtCanvas } from '@/features/footwork/CourtCanvas';
import { usePrefersReducedMotion } from '@/lib/media';
import { useSettings } from '@/lib/settings';
import styles from './HomePage.module.css';

const HERO_LESSON = 'smash';

/** The home page's live smash, looping quietly (a still frame with reduced motion). */
export function HeroAnimation() {
  const palette = usePalette();
  const reducedMotion = usePrefersReducedMotion();
  const { leftHanded } = useSettings();
  const lesson = findLesson(HERO_LESSON);
  const figure = lesson?.kind === 'figure' ? lesson : null;
  const timeline = useMemo(
    () => (figure ? buildTimeline(figure.keys.map((k) => k.duration)) : null),
    [figure],
  );

  const trail = useRef<Vec2[]>([]);
  const lastT = useRef(0);
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, v: Viewport, now: number) => {
      if (!figure || !timeline) return;
      // Still frame: the contact, the moment that matters.
      const contact = timeline.ends[figure.flights[0]?.contactKey ?? 0] ?? 0;
      const t = reducedMotion ? contact : (now * 0.8) % timeline.total;
      // Start a fresh racket trail each loop.
      if (t < lastT.current) trail.current = [];
      lastT.current = t;
      drawFigureScene(ctx, v, palette, figure, timeline, t, {
        mirror: leftHanded,
        ghosts: false,
        trail: reducedMotion ? null : trail.current,
        hud: false,
      });
    },
    [figure, timeline, palette, reducedMotion, leftHanded],
  );

  if (!figure) return null;
  return (
    <div className={styles.heroArt}>
      <CourtCanvas
        draw={draw}
        animate={!reducedMotion}
        frameKey={`${String(reducedMotion)}-${String(leftHanded)}`}
        label="A player smashing: the racket drops behind the back, then meets the shuttle high and in front"
        style={{ aspectRatio: '5 / 4' }}
      />
    </div>
  );
}
