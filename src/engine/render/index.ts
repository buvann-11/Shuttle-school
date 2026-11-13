import type { Lesson } from '@/content/types';
import type { Vec2 } from '../pose';
import type { Timeline } from '../timeline';
import type { Palette, Viewport } from './common';
import { drawEquipmentScene } from './equipment';
import { drawFigureScene } from './figure';
import { drawFootworkScene } from './footwork';
import { drawGripScene } from './grip';
import { drawRotationScene } from './rotation';

export * from './common';
export * from './court';
export { drawEquipmentScene, focusWeight } from './equipment';
export {
  drawFigure,
  drawFigureScene,
  figureOrigin,
  figureScale,
  type FigureSceneOptions,
} from './figure';
export { drawFootworkScene, feetAt, type FeetState } from './footwork';
export { drawGripScene, gripTurnAt, handClosedAt, pressureAt } from './grip';
export { drawRotationScene, turnAt } from './rotation';

export interface SceneOptions {
  mirror: boolean;
  ghosts: boolean;
  /** Racket-head trail buffer while playing, or null to hide it. */
  trail: Vec2[] | null;
}

/** Draws one frame of any lesson. */
export function drawLessonScene(
  ctx: CanvasRenderingContext2D,
  v: Viewport,
  pal: Palette,
  lesson: Lesson,
  tl: Timeline,
  t: number,
  opts: SceneOptions,
): void {
  switch (lesson.kind) {
    case 'figure':
      drawFigureScene(ctx, v, pal, lesson, tl, t, opts);
      return;
    case 'grip':
      drawGripScene(ctx, v, pal, lesson, tl, t, opts.mirror);
      return;
    case 'equipment':
      drawEquipmentScene(ctx, v, pal, lesson, tl, t);
      return;
    case 'rotation':
      drawRotationScene(ctx, v, pal, lesson, tl, t, opts.mirror);
      return;
    case 'footwork':
      drawFootworkScene(ctx, v, pal, lesson, tl, t, opts);
      return;
  }
}

/** Which player options make sense for each kind of lesson. */
export function lessonFeatures(lesson: Lesson): { ghosts: boolean; racketPath: boolean } {
  return {
    ghosts: lesson.kind === 'figure' || lesson.kind === 'footwork',
    racketPath: lesson.kind === 'figure',
  };
}
