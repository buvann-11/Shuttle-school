# Changelog

All notable changes are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [1.2.0] - 2026-12-11

### Design

- New home page: a live smash animation, a "Continue" button that picks up where you left off, today's rank, streak and daily goal, and a course map of all three levels with your progress and the next lesson marked.
- More lifelike player: shoes, shorts, a hair line showing which way the player faces, a shadow on the floor that shrinks during jumps, and motion blur on fast racket swings.
- The Lessons tab still resumes at the next unlearned lesson.

## [1.1.0] - 2026-11-13

### Lessons

- 27 lessons in three levels (was 11). New Foundations: know your racket and shuttle, backhand grip, grip pressure, racket feel, shuttle pickup, shuttle throw, forearm rotation, underarm hit and recover to base. New Footwork level: chassé, cross-step, lunge and recover, side shuffle, rear-court retreat, scissor kick and shuttle run.
- The grip is now shown as a hand shaking hands with the racket, with a grip-pressure meter, instead of a numbered handle diagram.
- Clear, smash and drop rebuilt: the racket drops behind the back, contact is at full stretch just in front of the head, both feet stay grounded, and the smash travels steeply down. Every pose is checked automatically.
- Serves and the underarm hit now drop the shuttle from the other hand; footwork lessons are shown from above with footprints.

### Footwork section

- Court patterns from above: six corners, front and back, side to side, diagonals and shuttle run, at three paces.
- Footwork trainer: random corner calls (spoken and beeped) with rounds, work, rest, call interval and corner choice; keeps the screen awake.

### Gamification

- XP, ten ranks, daily streak and daily goal, 14 badges, celebrations for rewards and rank-ups.
- "Check yourself" quiz on every lesson, with a star for a perfect score; "I did this drill" button.
- Progress page with rank, streak, goal, course progress, badges and a reset option.

### App

- Header tabs for Lessons, Footwork and Progress, with an XP and streak chip.
- Lessons can show real-player footage when clips are added.

## [1.0.0] - 2026-11-07

First public release.

### Lessons

- 11 animated lessons: grips, ready stance, split step, forehand clear, smash, drop shot, high serve, low backhand serve, forehand net shot, underarm lift and forehand drive.
- Each step has a name and a coaching cue, plus "Do this", "Avoid this" and a drill for every lesson.

### Player

- Seek bar with a mark at every step; drag it to study the motion frame by frame.
- Previous and next step buttons, tappable step list, and keyboard control (Space, ← →, F).
- ¼, ½ and 1× speed, racket path, all-steps-at-once view, left-handed mode, steps read aloud.
- Full-screen mode where the browser supports it.

### App

- Progress saved on the device; returning learners resume at their next unlearned lesson.
- Light and dark themes, following the device or chosen manually.
- Installable app that works offline, with an "Install app" button where the browser offers one and a notice when an update is ready.
- Friendly error and not-found pages.

### Quality and deployment

- Strict TypeScript, zero-warning ESLint with accessibility rules, 120+ unit and component tests (90% coverage gate).
- Playwright tests on laptop, Android and iPhone sizes, including WCAG 2.2 AA checks in both themes, offline use, and a no-console-errors check.
- Content Security Policy, link-preview image and tags, GitHub Pages 404 redirect.
- CI on every push and pull request; the site deploys only when every check passes on `main`.

[1.2.0]: https://github.com/buvann-11/Shuttle-school/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/buvann-11/Shuttle-school/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/buvann-11/Shuttle-school/releases/tag/v1.0.0
