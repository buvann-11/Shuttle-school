# Shuttle School

[![CI](https://github.com/buvann-11/Shuttle-school/actions/workflows/ci.yml/badge.svg)](https://github.com/buvann-11/Shuttle-school/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

Learn badminton strokes visually, step by step, without a coach.

**Try it:** https://buvann-11.github.io/Shuttle-school/

<p>
  <img src="docs/screenshots/laptop.png" alt="Smash lesson on a laptop, paused at the contact step" width="68%">
  <img src="docs/screenshots/phone.png" alt="Forehand net shot lesson on a phone in dark mode" width="28%">
</p>

## What it does

Each lesson is an animation broken into named steps with a coaching cue for each one: a side-on figure for strokes and movements, a hand on the handle for grips, a labelled diagram for the equipment, and a bird's-eye court with footprints for footwork.

- **27 lessons in three levels.** Foundations (know your racket and shuttle, forehand and backhand grips, grip pressure, racket feel, shuttle pickup and throw, forearm rotation, underarm hit, ready stance, split step, recover to base), Footwork (chassé, cross-step, lunge and recover, side shuffle, rear-court retreat, scissor kick, shuttle run) and Strokes (clear, smash, drop, high and low serves, net shot, lift, drive).
- **Footwork section**: court patterns played from above (six corners, front and back, side to side, diagonals, shuttle run) and a timed trainer that calls out random corners, with rounds, rest and pace you choose.
- **Home page** with a live animation, a one-tap "Continue" and a course map showing every level, what you've learned and what's next.
- **Gamified**: XP, ten ranks from Rookie to Legend, a daily streak and goal, a "Check yourself" quiz on every lesson with a star for a perfect score, and 14 badges. A Progress page shows it all.
- **Study the motion**: drag the seek bar frame by frame, jump step to step, slow it to ¼ speed, show the racket path or every step at once, or go full screen.
- **Left-handed mode** mirrors every lesson.
- **Read steps aloud** for practising without looking at the screen.
- **Progress** is saved on the device, and returning learners resume at their next unlearned lesson.
- **Installable and offline**: install it like an app and use it on court with no signal. It tells you when an update is ready.
- **Light and dark themes**, following the device or set manually.
- **Private by design**: no accounts, no tracking, nothing leaves the device.

### Keyboard

| Key     | Action                |
| ------- | --------------------- |
| `Space` | Play or pause         |
| `←` `→` | Previous or next step |
| `F`     | Full screen           |

## Quality bar

| Area          | How it is enforced                                                                                                  |
| ------------- | ------------------------------------------------------------------------------------------------------------------- |
| Types         | TypeScript `strict` plus `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`                                |
| Lint          | ESLint `strictTypeChecked`, React Hooks and `jsx-a11y`; zero warnings allowed                                       |
| Unit tests    | 120+ Vitest and Testing Library tests; coverage gate of 90% lines (currently ~97%)                                  |
| Content       | Every lesson is validated against a Zod schema (timing, joint names, shuttle contact frame, unique ids)             |
| End-to-end    | 45 Playwright tests across laptop, Android and iPhone viewports: learning flow, seek bar, persistence, offline mode |
| Accessibility | axe-core (WCAG 2.2 AA) in light and dark themes, no sideways scroll, minimum tap sizes, full keyboard control       |
| Security      | Strict Content Security Policy (no `unsafe-inline`), production dependencies audited in CI                          |
| Lighthouse    | Desktop: 100 in all four categories. Mobile: Performance 90+, Accessibility, Best Practices and SEO 100             |

## Tech stack

React 19 · TypeScript · Vite · React Router · Canvas 2D · Vitest + Testing Library · Playwright + axe-core · GitHub Actions · GitHub Pages

## Getting started

Requires Node.js 20.19 or newer (see `.nvmrc`).

```bash
npm install
npm run dev          # http://localhost:5173
```

| Script                  | Purpose                                           |
| ----------------------- | ------------------------------------------------- |
| `npm run dev`           | Development server with hot reload                |
| `npm run build`         | Type-check and build to `dist/`                   |
| `npm run preview`       | Serve the production build                        |
| `npm test`              | Unit and component tests                          |
| `npm run test:coverage` | Tests with the coverage gate                      |
| `npm run test:e2e`      | Playwright end-to-end and accessibility tests     |
| `npm run lint`          | ESLint                                            |
| `npm run check`         | Everything CI runs before a build, in one command |

First time running end-to-end tests: `npx playwright install chromium`.

## Project structure

```
src/
  app/               App shell: layout, header, footer, routes, error and not-found pages, update notice
  components/        Reusable UI: Button, Segmented, Switch, ProgressBar, icons
  content/           lessons.json, its Zod schema, and the typed lesson library
  engine/            Framework-free animation core
    pose.ts            Forward kinematics for the stick figure
    timeline.ts        Keyframe timing, easing and step sampling
    shuttle.ts         Shuttle flight in and out of the contact point
    render/            Canvas drawing: one module per lesson kind (figure, grip,
                       equipment, rotation, footwork) plus the shared top-down court
  features/lessons/  Lesson page: player, stage, seek bar, controls, steps, notes, quiz, footage
  features/home/     Home page: hero animation, today's stats, course map
  features/footwork/ Court patterns and the footwork trainer
  features/progress/ Rank, streak, daily goal, badges and course progress
  game/              XP, ranks, streak and badge rules, quiz generator, celebrations
  lib/               Persistent stores, install/update handling, full screen, media queries, speech
e2e/                 Playwright tests
scripts/             Build plugins (offline service worker, CSP, font preloads, 404 page)
  lessons/           Lesson authoring source with forward-kinematics checks
```

### How a lesson becomes an animation

1. Lessons are written in `scripts/lessons/gen.py`, which checks every pose (feet on the floor, overhead contact at the highest point and in front of the head) and writes `src/content/lessons.json`. A lesson is a list of keyframes. Each keyframe names a step, a coaching cue, how long the move into it takes, and the joint angles that differ from the ready stance.
2. `timeline.ts` turns durations into a looping timeline and finds the current step at any moment.
3. `pose.ts` blends neighbouring keyframes and runs forward kinematics to get joint positions.
4. `render/` draws the scene for the lesson's kind on a canvas sized to the element and the screen's pixel density.

The animation only runs while it is on screen and the tab is visible, and it starts after the page has settled, so it never slows down loading.

Adding a lesson is a content change only; see [CONTRIBUTING.md](CONTRIBUTING.md).

## Deployment

Every push and pull request runs CI. When a commit on `main` passes every check (format, lint, types, unit tests, build and end-to-end tests), the same workflow builds the site and deploys it to GitHub Pages.

**First-time setup** (once per repository): **Settings → Pages → Build and deployment → Source: GitHub Actions**.

The build uses hash routing and a configurable base path, so it runs on any static host:

```bash
BASE_PATH=/ VITE_SITE_URL=https://example.com/ npm run build   # then upload dist/
```

`VITE_SITE_URL` sets the canonical URL and the link-preview image address.

### Adding real footage

Put a short, compressed clip in `public/videos/` (for example `clear-side.mp4`, H.264, 720p, a few MB) and add it to the lesson:

```json
"videos": [{ "src": "videos/clear-side.mp4", "poster": "videos/clear-side.jpg", "caption": "Clear, side view" }]
```

A "Watch real footage" section then appears under the lesson. Clips load only when played and are left out of the offline cache.

## Roadmap

- Real-player reference footage on lessons
- Check my technique: record or upload a clip and compare it with the lesson, on the device
- Backhand strokes, jump smash, defensive block, doubles formations
- Shot paths with shuttle drag, serving rules

## Contributing

Bug reports, technique corrections and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) and [CHANGELOG.md](CHANGELOG.md).

## License

[MIT](LICENSE) © B. Sai Buvann
