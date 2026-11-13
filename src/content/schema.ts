import { z } from 'zod';
import { POSE_KEYS, type PoseKey } from '@/engine/pose';
import { EQUIPMENT_PARTS, LEVELS } from './types';

const nonEmpty = z.string().trim().min(1);
const vec2 = z.tuple([z.number(), z.number()]);

const poseOverrides = z
  .object(
    Object.fromEntries(POSE_KEYS.map((k) => [k, z.number().optional()])) as Record<
      PoseKey,
      z.ZodOptional<z.ZodNumber>
    >,
  )
  .strict();

const keyBase = {
  label: nonEmpty,
  cue: nonEmpty,
  /** Milliseconds to move from the previous keyframe into this one (0 for the first). */
  duration: z.number().int().nonnegative(),
};

const figureKey = z
  .object({ ...keyBase, linear: z.boolean().optional(), pose: poseOverrides })
  .strict();
const gripKey = z
  .object({
    ...keyBase,
    grip: z.enum(['forehand', 'backhand']),
    pressure: z.number().min(0).max(1).optional(),
    hand: z.enum(['open', 'closed']).optional(),
  })
  .strict();
const equipmentKey = z.object({ ...keyBase, focus: z.enum(EQUIPMENT_PARTS) }).strict();
const rotationKey = z.object({ ...keyBase, turn: z.number().min(-90).max(90) }).strict();

/** x across the court (−3.05…3.05 m), y from the net (0…6.7 m), heading in degrees. */
const foot = z.tuple([z.number().min(-3.3).max(3.3), z.number().min(0).max(7), z.number()]);
const courtPoint = z.tuple([z.number().min(-3.3).max(3.3), z.number().min(0).max(7)]);
const footworkKey = z
  .object({ ...keyBase, left: foot, right: foot, holding: z.boolean().optional() })
  .strict();

const shuttleFlight = z
  .object({
    contactKey: z.number().int().nonnegative(),
    hitWith: z.enum(['racket', 'hand']).optional(),
    from: vec2.optional(),
    arcIn: z.number().optional(),
    inDuration: z.number().positive().optional(),
    carry: z
      .object({ hand: z.enum(['racket', 'other']), releaseKey: z.number().int().nonnegative() })
      .strict()
      .optional(),
    to: vec2,
    arcOut: z.number(),
    outDuration: z.number().positive(),
    gravity: z.boolean().optional(),
    landOnRacket: z.boolean().optional(),
  })
  .strict();

const lessonBase = {
  id: z.string().regex(/^[a-z][a-z0-9-]*$/, 'ids are lowercase kebab-case'),
  level: z.enum(LEVELS),
  title: nonEmpty,
  summary: nonEmpty,
  points: z.array(nonEmpty).min(2),
  mistakes: z.array(nonEmpty).min(2),
  drill: nonEmpty,
  videos: z
    .array(
      z
        .object({
          src: z.string().regex(/^videos\/[a-z0-9-]+\.(mp4|webm)$/, 'videos live in public/videos'),
          poster: z
            .string()
            .regex(/^videos\/[a-z0-9-]+\.(jpg|webp)$/)
            .optional(),
          caption: nonEmpty,
        })
        .strict(),
    )
    .optional(),
};

const timingRules = (keys: readonly { duration: number }[], ctx: z.RefinementCtx) => {
  keys.forEach((k, i) => {
    if (i === 0 && k.duration !== 0)
      ctx.addIssue({
        code: 'custom',
        path: ['keys', 0, 'duration'],
        message: 'first keyframe must have duration 0',
      });
    if (i > 0 && k.duration <= 0)
      ctx.addIssue({
        code: 'custom',
        path: ['keys', i, 'duration'],
        message: 'keyframe duration must be > 0',
      });
  });
};

const figureLesson = z
  .object({
    ...lessonBase,
    kind: z.literal('figure'),
    keys: z.array(figureKey).min(2),
    racket: z.boolean().optional(),
    flights: z.array(shuttleFlight).optional(),
    netX: z.number().positive().optional(),
  })
  .strict()
  .superRefine((l, ctx) => {
    timingRules(l.keys, ctx);
    let lastContact = -1;
    (l.flights ?? []).forEach((f, i) => {
      const path = ['flights', i];
      if (f.contactKey >= l.keys.length)
        ctx.addIssue({ code: 'custom', path: [...path, 'contactKey'], message: 'out of range' });
      if (f.contactKey <= lastContact)
        ctx.addIssue({
          code: 'custom',
          path: [...path, 'contactKey'],
          message: 'flights must be in time order',
        });
      lastContact = f.contactKey;
      const hasIncoming = f.from !== undefined && f.inDuration !== undefined;
      if (hasIncoming === Boolean(f.carry))
        ctx.addIssue({
          code: 'custom',
          path,
          message: 'a flight needs either an incoming path (from + inDuration) or a carry',
        });
      if (f.carry && f.carry.releaseKey > f.contactKey)
        ctx.addIssue({
          code: 'custom',
          path: [...path, 'carry', 'releaseKey'],
          message: 'release must not come after contact',
        });
      if (f.hitWith === 'hand' && l.racket !== false)
        ctx.addIssue({
          code: 'custom',
          path: [...path, 'hitWith'],
          message: 'hand hits are only for lessons without a racket',
        });
    });
  });

const simpleLesson = <K extends string, T extends z.ZodType>(kind: K, key: T) =>
  z
    .object({ ...lessonBase, kind: z.literal(kind), keys: z.array(key).min(2) })
    .strict()
    .superRefine((l, ctx) => {
      timingRules(l.keys as readonly { duration: number }[], ctx);
    });

const footworkLesson = z
  .object({
    ...lessonBase,
    kind: z.literal('footwork'),
    keys: z.array(footworkKey).min(2),
    markers: z.array(courtPoint).optional(),
    target: courtPoint.optional(),
  })
  .strict()
  .superRefine((l, ctx) => {
    timingRules(l.keys, ctx);
  });

export const lessonSchema = z.discriminatedUnion('kind', [
  figureLesson,
  simpleLesson('grip', gripKey),
  simpleLesson('equipment', equipmentKey),
  simpleLesson('rotation', rotationKey),
  footworkLesson,
]);

export const librarySchema = z
  .object({ version: z.literal(1), lessons: z.array(lessonSchema).min(1) })
  .strict()
  .superRefine((lib, ctx) => {
    const seen = new Set<string>();
    let lastLevel = 0;
    lib.lessons.forEach((l, i) => {
      if (seen.has(l.id))
        ctx.addIssue({
          code: 'custom',
          path: ['lessons', i, 'id'],
          message: `duplicate id "${l.id}"`,
        });
      seen.add(l.id);
      const level = LEVELS.indexOf(l.level);
      if (level < lastLevel)
        ctx.addIssue({
          code: 'custom',
          path: ['lessons', i, 'level'],
          message: 'lessons must be grouped in level order',
        });
      lastLevel = level;
    });
  });

export type LessonSource = z.infer<typeof lessonSchema>;
export type LibrarySource = z.infer<typeof librarySchema>;
