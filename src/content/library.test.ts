import rawLibrary from './lessons.json';
import { buildLibrary, findLesson, LESSONS, lessonsByLevel } from './library';
import { librarySchema, type LibrarySource } from './schema';
import { POSE_KEYS } from '@/engine/pose';

const clone = (): LibrarySource => structuredClone(rawLibrary) as LibrarySource;
const firstFigure = (lib: LibrarySource) => {
  const l = lib.lessons.find((x) => x.kind === 'figure');
  if (l?.kind !== 'figure') throw new Error('fixture has no figure lesson');
  return l;
};

describe('lesson content', () => {
  it('passes schema validation', () => {
    const result = librarySchema.safeParse(rawLibrary);
    expect(result.success, JSON.stringify(result.error?.issues, null, 2)).toBe(true);
  });

  it('has 27 lessons with unique ids, numbered in order', () => {
    expect(LESSONS).toHaveLength(27);
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length);
    expect(LESSONS.map((l) => l.number)).toEqual(LESSONS.map((_, i) => i + 1));
  });

  it('resolves every figure keyframe into a complete pose', () => {
    for (const lesson of LESSONS) {
      if (lesson.kind !== 'figure') continue;
      for (const key of lesson.keys) {
        for (const k of POSE_KEYS)
          expect(Number.isFinite(key.pose[k]), `${lesson.id}.${k}`).toBe(true);
      }
    }
  });

  it('gives every lesson coaching content', () => {
    for (const l of LESSONS) {
      expect(l.points.length).toBeGreaterThanOrEqual(2);
      expect(l.mistakes.length).toBeGreaterThanOrEqual(2);
      expect(l.drill.length).toBeGreaterThan(10);
    }
  });

  it('groups lessons into Foundations, Footwork and Strokes, in that order', () => {
    const groups = lessonsByLevel();
    expect(groups.map((g) => g.level)).toEqual(['Foundations', 'Footwork', 'Strokes']);
    expect(groups.map((g) => g.lessons.length)).toEqual([12, 7, 8]);
    expect(groups.flatMap((g) => g.lessons)).toEqual(LESSONS);
  });

  it('starts with the basics: equipment, then the grip', () => {
    expect(LESSONS.slice(0, 2).map((l) => l.id)).toEqual(['equipment', 'grip']);
    expect(new Set(LESSONS.map((l) => l.kind))).toEqual(
      new Set(['equipment', 'grip', 'figure', 'rotation', 'footwork']),
    );
  });

  it('has no real-player videos until clips are added', () => {
    for (const l of LESSONS) expect(l.videos).toEqual([]);
  });

  it('finds lessons by id', () => {
    expect(findLesson('clear')?.title).toBe('Forehand clear');
    expect(findLesson('nope')).toBeUndefined();
    expect(findLesson(undefined)).toBeUndefined();
  });

  it('builds the same library from a fresh copy of the source', () => {
    expect(buildLibrary(clone())).toEqual(LESSONS);
  });
});

describe('lesson schema rejects bad content', () => {
  it('rejects duplicate ids', () => {
    const lib = clone();
    const [a, b] = lib.lessons;
    if (a && b) b.id = a.id;
    expect(librarySchema.safeParse(lib).success).toBe(false);
  });

  it('rejects a first keyframe with a non-zero duration', () => {
    const lib = clone();
    const key = firstFigure(lib).keys[0];
    if (key) key.duration = 100;
    expect(librarySchema.safeParse(lib).success).toBe(false);
  });

  it('rejects a later keyframe with zero duration', () => {
    const lib = clone();
    const key = firstFigure(lib).keys[1];
    if (key) key.duration = 0;
    expect(librarySchema.safeParse(lib).success).toBe(false);
  });

  it('rejects unknown joint names', () => {
    const lib = clone();
    const key = firstFigure(lib).keys[0];
    if (key) (key.pose as Record<string, number>).elbw = 10;
    expect(librarySchema.safeParse(lib).success).toBe(false);
  });

  const flightOf = (lib: LibrarySource, id: string) => {
    const lesson = lib.lessons.find((l) => l.id === id);
    const f = lesson?.kind === 'figure' ? lesson.flights?.[0] : undefined;
    if (!f) throw new Error(`fixture ${id} has no flight`);
    return f;
  };

  it('rejects a shuttle contact keyframe that does not exist', () => {
    const lib = clone();
    flightOf(lib, 'clear').contactKey = 99;
    expect(librarySchema.safeParse(lib).success).toBe(false);
  });

  it('rejects a flight with neither an incoming path nor a carry', () => {
    const lib = clone();
    const f = flightOf(lib, 'clear');
    delete f.from;
    delete f.inDuration;
    expect(librarySchema.safeParse(lib).success).toBe(false);
  });

  it('rejects releasing a carried shuttle after contact', () => {
    const lib = clone();
    const f = flightOf(lib, 'high-serve');
    if (f.carry) f.carry.releaseKey = f.contactKey + 1;
    expect(librarySchema.safeParse(lib).success).toBe(false);
  });

  it('rejects a hand hit while holding a racket', () => {
    const lib = clone();
    flightOf(lib, 'clear').hitWith = 'hand';
    expect(librarySchema.safeParse(lib).success).toBe(false);
  });

  it('rejects flights out of time order', () => {
    const lib = clone();
    const lesson = lib.lessons.find((l) => l.id === 'racket-feel');
    if (lesson?.kind !== 'figure' || !lesson.flights) throw new Error('fixture');
    lesson.flights.reverse();
    expect(librarySchema.safeParse(lib).success).toBe(false);
  });

  it('rejects footwork off the court', () => {
    const lib = clone();
    const lesson = lib.lessons.find((l) => l.kind === 'footwork');
    if (lesson?.kind !== 'footwork') throw new Error('fixture');
    const key = lesson.keys[0];
    if (key) key.right = [9, 3, 0];
    expect(librarySchema.safeParse(lib).success).toBe(false);
  });

  it('rejects lessons out of level order', () => {
    const lib = clone();
    lib.lessons.reverse();
    expect(librarySchema.safeParse(lib).success).toBe(false);
  });

  it('rejects video paths outside public/videos', () => {
    const lib = clone();
    const l = lib.lessons[0];
    if (l) l.videos = [{ src: 'https://example.com/x.mp4', caption: 'Clip' }];
    expect(librarySchema.safeParse(lib).success).toBe(false);
    if (l) l.videos = [{ src: 'videos/clear-side.mp4', caption: 'Clear from the side' }];
    expect(librarySchema.safeParse(lib).success).toBe(true);
  });

  it('rejects non-kebab-case ids', () => {
    const lib = clone();
    const l = lib.lessons[0];
    if (l) l.id = 'Forehand Clear';
    expect(librarySchema.safeParse(lib).success).toBe(false);
  });
});
