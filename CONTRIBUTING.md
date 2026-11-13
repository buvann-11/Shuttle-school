# Contributing

Thanks for helping people learn badminton. Bug reports, technique corrections and code are all welcome.

## Setup

Node.js 20.19+ is required (`.nvmrc` pins the version CI uses).

```bash
npm install
npm run dev
```

Before opening a pull request:

```bash
npm run check        # format, lint, types, unit tests with coverage gate, build
npm run test:e2e     # browser tests (first time: npx playwright install chromium)
```

CI runs the same commands, and the site only deploys when all of them pass on `main`.

## Adding or editing a lesson

Lessons are data, not code. They are written in [`scripts/lessons/gen.py`](scripts/lessons/gen.py), which writes [`src/content/lessons.json`](src/content/lessons.json):

```bash
python3 scripts/lessons/gen.py
```

The script checks every side-view pose with the same forward kinematics the app uses: both feet must stay on the floor unless the keyframe is a jump, and in overhead lessons the contact must be the highest point of the swing and in front of the head. It refuses to write the file until the poses pass.

Each lesson has:

| Field                               | Meaning                                                                                           |
| ----------------------------------- | ------------------------------------------------------------------------------------------------- |
| `id`                                | URL slug, lowercase kebab-case (`backhand-clear`)                                                 |
| `level`                             | `Foundations`, `Footwork` or `Strokes`; lessons are grouped in that order                         |
| `kind`                              | `figure` (side view), `grip` (hand on handle), `equipment`, `rotation` or `footwork` (from above) |
| `keys`                              | Keyframes. Each has a `label`, a coaching `cue` and a `duration` in ms                            |
| `keys[].pose`                       | `figure`: joint angles in degrees that differ from the ready stance (see `pose.ts`)               |
| `keys[].grip` / `hand` / `pressure` | `grip`: forehand or backhand, open or closed hand, grip pressure 0–1                              |
| `keys[].left` / `right`             | `footwork`: each foot as `[x, y, heading]` in court metres (net at y = 0)                         |
| `flights`                           | `figure`: shuttle flights, in time order. Each comes in from somewhere or is carried in a hand    |
| `racket`                            | `figure`: `false` for moves without a racket (the throw)                                          |
| `videos`                            | Optional real-player clips in `public/videos/`                                                    |
| `points`, `mistakes`, `drill`       | The coaching notes under the player; the quiz is built from these and the steps                   |

Rules the schema enforces (`npm test` will tell you exactly what's wrong):

- The first keyframe has `duration: 0`; every later one is longer than 0.
- Joint names must be one of those in `POSE_KEYS`.
- Flights point at real keyframes, run in time order, and a carried shuttle is never released after contact.
- Feet stay on the court; ids are unique.

Tip: run `npm run dev`, open the lesson, pause and use the ← → keys or the seek bar to check each keyframe.

## Code style

- TypeScript strict mode, no `any`. Prettier formats; ESLint (with jsx-a11y) must report zero warnings.
- Keep the animation engine (`src/engine`) free of React so it stays easy to test.
- Every interactive element needs an accessible name and must work from the keyboard.
- Add a test with every behaviour change. Coverage must stay above 90% of lines.

## Commit messages

Short imperative summary (`Add backhand clear lesson`), then a blank line and the why, if it isn't obvious.
