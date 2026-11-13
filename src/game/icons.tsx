import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

const base = (props: IconProps): IconProps => ({
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  focusable: false,
  ...props,
});

export const StarIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path
      d="M12 3.5l2.6 5.3 5.9.9-4.25 4.1 1 5.8L12 16.9l-5.25 2.7 1-5.8L3.5 9.7l5.9-.9z"
      fill="currentColor"
    />
  </svg>
);

export const FlameIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path
      d="M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.3 2.3-5.4 3.6-7.7.4 1.7 1.3 2.8 2.4 3.3.1-2.8 1.3-5.3 3.4-7.4.3 3.2 1.6 4.9 2.8 6.6 1 1.4 1.8 3 1.8 5.1C19.5 18.3 16.4 21 12 21z"
      fill="currentColor"
      stroke="none"
    />
  </svg>
);

export const BadgeIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <circle cx="12" cy="9" r="5.5" />
    <path d="M8.5 13.5L7 21l5-2.5 5 2.5-1.5-7.5" />
    <path
      d="M12 6.5l.9 1.8 2 .3-1.45 1.4.35 2-1.8-.95-1.8.95.35-2L9.1 8.6l2-.3z"
      fill="currentColor"
      stroke="none"
    />
  </svg>
);

export const LockIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </svg>
);

export const TargetIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="8.5" />
    <circle cx="12" cy="12" r="4.5" />
    <circle cx="12" cy="12" r="1" fill="currentColor" />
  </svg>
);

/** Shuttlecock mark used for XP. */
export const ShuttleIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M7 3l2.5 11h5L17 3" />
    <path d="M10.2 3l.8 11M13.8 3l-.8 11" />
    <path d="M9.5 14h5v1.5a2.5 2.5 0 0 1-5 0z" fill="currentColor" />
  </svg>
);
