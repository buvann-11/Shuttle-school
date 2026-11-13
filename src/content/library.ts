import { resolvePose } from '@/engine/pose';
import rawLibrary from './lessons.json';
import type { LibrarySource } from './schema';
import type { Lesson, LessonLevel, ShuttleFlight } from './types';
import { LEVELS } from './types';

type FigureSource = Extract<LibrarySource['lessons'][number], { kind: 'figure' }>;

function buildFlight(f: NonNullable<FigureSource['flights']>[number]): ShuttleFlight {
  return {
    contactKey: f.contactKey,
    hitWith: f.hitWith ?? 'racket',
    incoming:
      f.from && f.inDuration !== undefined
        ? { from: f.from, arc: f.arcIn ?? 0, duration: f.inDuration }
        : null,
    carry: f.carry ?? null,
    to: f.to,
    arcOut: f.arcOut,
    outDuration: f.outDuration,
    gravity: f.gravity ?? false,
    landOnRacket: f.landOnRacket ?? false,
  };
}

/**
 * Resolves defaults and pose overrides into complete lessons. The JSON is
 * validated against `librarySchema` in the test suite (and so in CI before
 * every build), which keeps the validator out of the shipped bundle.
 */
export function buildLibrary(source: LibrarySource): Lesson[] {
  return source.lessons.map((l, i): Lesson => {
    const base = {
      id: l.id,
      number: i + 1,
      level: l.level,
      title: l.title,
      summary: l.summary,
      points: l.points,
      mistakes: l.mistakes,
      drill: l.drill,
      videos: (l.videos ?? []).map((v) => ({
        src: v.src,
        poster: v.poster ?? null,
        caption: v.caption,
      })),
    };
    switch (l.kind) {
      case 'grip':
        return {
          ...base,
          kind: 'grip',
          keys: l.keys.map((k) => ({
            label: k.label,
            cue: k.cue,
            duration: k.duration,
            grip: k.grip,
            pressure: k.pressure ?? 0.3,
            hand: k.hand ?? 'closed',
          })),
        };
      case 'equipment':
        return { ...base, kind: 'equipment', keys: l.keys };
      case 'rotation':
        return { ...base, kind: 'rotation', keys: l.keys };
      case 'footwork':
        return {
          ...base,
          kind: 'footwork',
          keys: l.keys.map((k) => ({
            label: k.label,
            cue: k.cue,
            duration: k.duration,
            left: k.left,
            right: k.right,
            holding: k.holding ?? false,
          })),
          markers: l.markers ?? [],
          target: l.target ?? null,
        };
      case 'figure':
        return {
          ...base,
          kind: 'figure',
          keys: l.keys.map((k) => ({
            label: k.label,
            cue: k.cue,
            duration: k.duration,
            linear: k.linear ?? false,
            pose: resolvePose(k.pose),
          })),
          racket: l.racket ?? true,
          flights: (l.flights ?? []).map(buildFlight),
          netX: l.netX ?? null,
        };
    }
  });
}

export const LESSONS: readonly Lesson[] = buildLibrary(rawLibrary as LibrarySource);

export function findLesson(id: string | undefined): Lesson | undefined {
  return id === undefined ? undefined : LESSONS.find((l) => l.id === id);
}

export function lessonsByLevel(
  lessons: readonly Lesson[] = LESSONS,
): { level: LessonLevel; lessons: Lesson[] }[] {
  return LEVELS.map((level) => ({
    level,
    lessons: lessons.filter((l) => l.level === level),
  })).filter((g) => g.lessons.length > 0);
}
