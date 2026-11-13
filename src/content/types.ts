import type { Pose, Vec2 } from '@/engine/pose';

export const LEVELS = ['Foundations', 'Footwork', 'Strokes'] as const;
export type LessonLevel = (typeof LEVELS)[number];
export type GripName = 'forehand' | 'backhand';

interface KeyframeBase {
  label: string;
  cue: string;
  duration: number;
}

export interface FigureKeyframe extends KeyframeBase {
  linear: boolean;
  pose: Pose;
}

export interface GripKeyframe extends KeyframeBase {
  grip: GripName;
  /** 0 = relaxed, 1 = squeezed at contact. */
  pressure: number;
  /** An open hand approaching the handle, or wrapped around it. */
  hand: 'open' | 'closed';
}

export const EQUIPMENT_PARTS = [
  'racket',
  'head',
  'strings',
  'shaft',
  'handle',
  'shuttle',
  'cork',
  'feathers',
  'flight',
] as const;
export type EquipmentPart = (typeof EQUIPMENT_PARTS)[number];

export interface EquipmentKeyframe extends KeyframeBase {
  focus: EquipmentPart;
}

export interface RotationKeyframe extends KeyframeBase {
  /** Forearm rotation in degrees: negative = supinate (palm up), positive = pronate (palm down). */
  turn: number;
}

/** A foot on the half court, seen from above: x across (m, + = right), y from the net (m), heading in degrees (0 = facing the net). */
export type FootPlacement = readonly [x: number, y: number, heading: number];

export interface FootworkKeyframe extends KeyframeBase {
  left: FootPlacement;
  right: FootPlacement;
  /** Carrying a shuttle (shuttle run). */
  holding: boolean;
}

export interface ShuttleFlight {
  /** Keyframe at which the racket (or hand) meets the shuttle. */
  contactKey: number;
  /** Where the hit happens: the racket head, or the racket hand (a throw). */
  hitWith: 'racket' | 'hand';
  /** Incoming flight, relative to the contact point. */
  incoming: { from: Vec2; arc: number; duration: number } | null;
  /** Held in a hand until `releaseKey`, then dropped (or thrown, if released at contact). */
  carry: { hand: 'racket' | 'other'; releaseKey: number } | null;
  to: Vec2;
  arcOut: number;
  outDuration: number;
  /** Speed up/slow down like a real toss instead of moving at a constant pace. */
  gravity: boolean;
  /** After the flight the shuttle rests on the strings and moves with the racket. */
  landOnRacket: boolean;
}

/** A clip of a real player, shown under the animation when present. */
export interface LessonVideo {
  src: string;
  poster: string | null;
  caption: string;
}

interface LessonBase {
  id: string;
  /** 1-based position in the course. */
  number: number;
  level: LessonLevel;
  title: string;
  summary: string;
  points: readonly string[];
  mistakes: readonly string[];
  drill: string;
  videos: readonly LessonVideo[];
}

export interface FigureLesson extends LessonBase {
  kind: 'figure';
  keys: readonly FigureKeyframe[];
  /** False when the move is shown without a racket (e.g. throwing). */
  racket: boolean;
  flights: readonly ShuttleFlight[];
  netX: number | null;
}

export interface GripLesson extends LessonBase {
  kind: 'grip';
  keys: readonly GripKeyframe[];
}

export interface EquipmentLesson extends LessonBase {
  kind: 'equipment';
  keys: readonly EquipmentKeyframe[];
}

export interface RotationLesson extends LessonBase {
  kind: 'rotation';
  keys: readonly RotationKeyframe[];
}

export interface FootworkLesson extends LessonBase {
  kind: 'footwork';
  keys: readonly FootworkKeyframe[];
  /** Shuttles placed on court (shuttle run), in court metres. */
  markers: readonly Vec2[];
  /** Where the move is heading, highlighted on court. */
  target: Vec2 | null;
}

export type Lesson = FigureLesson | GripLesson | EquipmentLesson | RotationLesson | FootworkLesson;
export type LessonKind = Lesson['kind'];
