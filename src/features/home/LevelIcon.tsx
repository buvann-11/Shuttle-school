import type { LessonLevel } from '@/content/types';

/** A simple pictogram for each level of the course. */
export function LevelIcon({ level, size = 28 }: { level: LessonLevel; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 32 32',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2.2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    focusable: false,
  };
  switch (level) {
    case 'Foundations':
      // A racket held upright.
      return (
        <svg {...common}>
          <ellipse cx="16" cy="10" rx="6.5" ry="8" />
          <path d="M12 10h8M16 3v14" opacity=".5" />
          <path d="M16 18v6" />
          <rect x="13.5" y="23" width="5" height="7" rx="2" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'Footwork':
      // Two footprints, one stepping ahead.
      return (
        <svg {...common}>
          <path
            d="M9 27c-2.4 0-3.5-2.2-3.3-5 .2-3 1.6-6.5 3.8-6.5s3 2.8 2.8 6c-.2 3.3-1 5.5-3.3 5.5z"
            fill="currentColor"
            stroke="none"
          />
          <path
            d="M22 17c-2.4 0-3.5-2.2-3.3-5 .2-3 1.6-6.5 3.8-6.5s3 2.8 2.8 6c-.2 3.3-1 5.5-3.3 5.5z"
            fill="currentColor"
            stroke="none"
          />
          <path d="M11 13l6-5" strokeDasharray="2 3" />
        </svg>
      );
    case 'Strokes':
      // A shuttle flying away with speed lines.
      return (
        <svg {...common}>
          <path d="M14 18l-6-9M14 18l-9-3M14 18l-3-11" />
          <circle cx="16.5" cy="20.5" r="3.5" fill="currentColor" stroke="none" />
          <path d="M22 24l6 3M21 27.5l4.5 2.5" opacity=".6" />
        </svg>
      );
  }
}
