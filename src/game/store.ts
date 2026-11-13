import { useSyncExternalStore } from 'react';
import { LESSONS } from '@/content/library';
import { createPersistentStore } from '@/lib/persistent-store';
import { progressStore } from '@/lib/progress';
import {
  award,
  EMPTY_GAME,
  parseGame,
  type AwardResult,
  type GameEvent,
  type GameState,
} from './model';

export const gameStore = createPersistentStore('game', parseGame, EMPTY_GAME);

export function useGame(): GameState {
  return useSyncExternalStore(gameStore.subscribe, gameStore.get, gameStore.get);
}

// ---- Celebrations: a small in-memory queue the UI drains.

export type Celebration =
  | { id: number; kind: 'xp'; amount: number; reason: string }
  | { id: number; kind: 'badge'; name: string; description: string }
  | { id: number; kind: 'star'; lesson: string }
  | { id: number; kind: 'rank'; name: string };

type NewCelebration = Celebration extends infer C
  ? C extends Celebration
    ? Omit<C, 'id'>
    : never
  : never;

let queue: Celebration[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => {
  listeners.forEach((l) => {
    l();
  });
};

export const celebrations = {
  get: () => queue,
  subscribe: (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  push: (c: NewCelebration) => {
    queue = [...queue, { ...c, id: nextId++ }];
    emit();
  },
  dismiss: (id: number) => {
    queue = queue.filter((c) => c.id !== id);
    emit();
  },
  clear: () => {
    queue = [];
    emit();
  },
};

export function useCelebrations(): Celebration[] {
  return useSyncExternalStore(celebrations.subscribe, celebrations.get, celebrations.get);
}

const REASON: Record<GameEvent['type'], string> = {
  learned: 'Lesson learned',
  stepped: 'Studied every step',
  watched: 'Watched the whole move',
  drill: 'Drill done',
  quiz: 'Quiz',
  trainer: 'Footwork session',
  'slow-motion': 'Slow motion',
  'left-handed': 'Left-handed view',
};

/** Records a learner action, saves the result and queues any celebrations. */
export function record(event: GameEvent, now: Date = new Date()): AwardResult {
  const course = { lessons: LESSONS, learned: progressStore.get().learned };
  const result = award(gameStore.get(), event, course, now);
  if (result.gained === 0 && result.badges.length === 0) return result;
  gameStore.set(result.state);
  if (result.gained > 0) {
    celebrations.push({ kind: 'xp', amount: result.gained, reason: REASON[event.type] });
  }
  if (result.star && event.type === 'quiz') {
    const title = LESSONS.find((l) => l.id === event.lessonId)?.title ?? 'this lesson';
    celebrations.push({ kind: 'star', lesson: title });
  }
  for (const b of result.badges) {
    celebrations.push({ kind: 'badge', name: b.name, description: b.description });
  }
  if (result.rankUp) celebrations.push({ kind: 'rank', name: result.rankUp.name });
  return result;
}

/** Wipes XP, badges and learned lessons (settings are kept). */
export function resetAll(): void {
  gameStore.set(EMPTY_GAME);
  progressStore.set({ learned: [] });
  celebrations.clear();
}
