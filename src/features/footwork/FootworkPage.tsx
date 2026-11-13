import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/Button';
import { PauseIcon, PlayIcon } from '@/components/Icons';
import { Segmented } from '@/components/Segmented';
import { Switch } from '@/components/Switch';
import { LESSONS } from '@/content/library';
import type { Viewport } from '@/engine/render';
import { record } from '@/game/store';
import { usePrefersReducedMotion } from '@/lib/media';
import { useSettings } from '@/lib/settings';
import { speak, stopSpeaking } from '@/lib/speech';
import { usePalette } from '@/features/lessons/usePalette';
import { CourtCanvas } from './CourtCanvas';
import { drawPatternScene, drawTrainerScene } from './draw';
import {
  callSequence,
  callsNeeded,
  CORNER_IDS,
  CORNERS,
  DEFAULT_TRAINER,
  loopMs,
  PACES,
  PATTERNS,
  patternFrame,
  trainerAt,
  trainerTotalS,
  type CornerId,
  type Pace,
  type TrainerConfig,
  type TrainerPhase,
} from './patterns';
import styles from './FootworkPage.module.css';

const PACE_OPTIONS = [
  { value: 'slow', label: 'Slow' },
  { value: 'medium', label: 'Medium' },
  { value: 'fast', label: 'Fast' },
] as const satisfies readonly { value: Pace; label: string }[];

function PatternPlayer() {
  const palette = usePalette();
  const { leftHanded } = useSettings();
  const reducedMotion = usePrefersReducedMotion();
  const [patternId, setPatternId] = useState(PATTERNS[0]?.id ?? '');
  const [pace, setPace] = useState<Pace>('medium');
  const [playing, setPlaying] = useState(!reducedMotion);
  const pattern = PATTERNS.find((p) => p.id === patternId) ?? PATTERNS[0];
  const timing = PACES[pace];

  // Pattern time = offset while paused; offset + elapsed while playing.
  const clock = useRef({ offset: 0, since: 0 });
  const now = () => performance.now();
  const patternTime = useCallback(
    (t: number) =>
      playing ? clock.current.offset + (t - clock.current.since) : clock.current.offset,
    [playing],
  );
  const restart = () => {
    clock.current = { offset: 0, since: now() };
  };
  const togglePlay = () => {
    const t = now();
    clock.current = { offset: patternTime(t), since: t };
    setPlaying((p) => !p);
  };

  const [legLabel, setLegLabel] = useState('');
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, v: Viewport, t: number) => {
      if (!pattern) return;
      const pt = patternTime(t);
      const frame = patternFrame(pattern, timing, pt);
      drawPatternScene(ctx, v, palette, pattern, frame, pt, leftHanded);
      const id = pattern.route[frame.leg];
      const label = id ? `${String(frame.leg + 1)}. ${CORNERS[id].label}` : '';
      setLegLabel((prev) => (prev === label ? prev : label));
    },
    [pattern, timing, patternTime, palette, leftHanded],
  );

  if (!pattern) return null;
  const seconds = (loopMs(pattern, timing) / 1000).toFixed(1);

  return (
    <section className={styles.panel} aria-labelledby="patterns-heading">
      <div className={styles.panelText}>
        <h2 id="patterns-heading" className={styles.h2}>
          Court patterns
        </h2>
        <p className={styles.muted}>
          Watch the route from above, then shadow it on court. Always come back to base between
          corners.
        </p>
        <div className={styles.patternList} role="group" aria-label="Pattern">
          {PATTERNS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={styles.patternButton}
              aria-pressed={p.id === pattern.id}
              onClick={() => {
                setPatternId(p.id);
                restart();
              }}
            >
              <span className={styles.patternName}>{p.name}</span>
              <span className={styles.patternDesc}>{p.description}</span>
            </button>
          ))}
        </div>
        <div className={styles.controls}>
          <Button
            variant="primary"
            onClick={togglePlay}
            icon={playing ? <PauseIcon /> : <PlayIcon />}
            aria-label={playing ? 'Pause pattern' : 'Play pattern'}
          >
            {playing ? 'Pause' : 'Play'}
          </Button>
          <Segmented
            label="Pace"
            options={PACE_OPTIONS}
            value={pace}
            onChange={(p) => {
              const t = now();
              clock.current = { offset: 0, since: t };
              setPace(p);
            }}
          />
        </div>
        <p className={styles.muted}>
          One loop: {pattern.route.length} corners in {seconds} s.
        </p>
      </div>
      <figure className={styles.figure}>
        <CourtCanvas
          draw={draw}
          animate={playing}
          frameKey={`${pattern.id}-${pace}-${String(playing)}-${String(leftHanded)}`}
          label={`${pattern.name} pattern on a half court seen from above. ${pattern.description}`}
        />
        <figcaption className={styles.caption} aria-live="off">
          {legLabel}
        </figcaption>
      </figure>
    </section>
  );
}

// ------------------------------------------------------------------ trainer

function beep(freq: number, ms: number) {
  try {
    const w = window as unknown as {
      AudioContext?: typeof AudioContext;
      webkitAudioContext?: typeof AudioContext;
    };
    const AC = w.AudioContext ?? w.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = freq;
    g.gain.value = 0.08;
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + ms / 1000);
    o.onended = () => {
      void ctx.close();
    };
  } catch {
    // Sound is optional.
  }
}

function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    let lock: { release: () => Promise<void> } | null = null;
    const nav = navigator as {
      wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> };
    };
    nav.wakeLock
      ?.request('screen')
      .then((l) => {
        lock = l;
      })
      .catch(() => undefined);
    return () => {
      void lock?.release().catch(() => undefined);
    };
  }, [active]);
}

const fmt = (s: number) => `${String(Math.floor(s / 60))}:${String(s % 60).padStart(2, '0')}`;

function NumberField({
  label,
  value,
  min,
  max,
  step,
  unit,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (v: number) => void;
}) {
  return (
    <div className={styles.stepper} role="group" aria-label={label}>
      <span className={styles.stepperLabel}>{label}</span>
      <button
        type="button"
        aria-label={`Less ${label.toLowerCase()}`}
        disabled={value <= min}
        onClick={() => {
          onChange(Math.max(min, value - step));
        }}
      >
        −
      </button>
      <output aria-live="polite">
        {value}
        {unit}
      </output>
      <button
        type="button"
        aria-label={`More ${label.toLowerCase()}`}
        disabled={value >= max}
        onClick={() => {
          onChange(Math.min(max, value + step));
        }}
      >
        +
      </button>
    </div>
  );
}

function Trainer() {
  const palette = usePalette();
  const { leftHanded } = useSettings();
  const [config, setConfig] = useState<TrainerConfig>(DEFAULT_TRAINER);
  const [voice, setVoice] = useState(true);
  const [running, setRunning] = useState(false);
  const [phase, setPhase] = useState<TrainerPhase | null>(null);
  const startRef = useRef(0);
  const [calls, setCalls] = useState<CornerId[]>([]);
  const lastAnnounced = useRef('');
  useWakeLock(running);

  const set = (patch: Partial<TrainerConfig>) => {
    setConfig((c) => ({ ...c, ...patch }));
  };

  const stop = useCallback(() => {
    setRunning(false);
    stopSpeaking();
  }, []);

  useEffect(() => {
    if (!running) return;
    const tick = () => {
      const p = trainerAt(config, calls, (performance.now() - startRef.current) / 1000);
      setPhase(p);
      const key =
        p.kind === 'work'
          ? `w${String(p.callIndex)}`
          : p.kind === 'rest'
            ? `r${String(p.round)}`
            : p.kind === 'countdown'
              ? `c${String(p.left)}`
              : 'done';
      if (key !== lastAnnounced.current) {
        lastAnnounced.current = key;
        if (p.kind === 'work' && p.call) {
          beep(880, 90);
          if (voice) speak(CORNERS[p.call].label);
        } else if (p.kind === 'rest') {
          beep(440, 250);
          if (voice) speak('Rest');
        } else if (p.kind === 'countdown') {
          beep(660, 70);
        } else if (p.kind === 'done') {
          beep(990, 400);
          if (voice) speak('Session complete. Well done!');
          record({ type: 'trainer' });
          setRunning(false);
        }
      }
    };
    tick();
    const id = window.setInterval(tick, 200);
    return () => {
      window.clearInterval(id);
    };
  }, [running, config, calls, voice]);

  useEffect(() => stopSpeaking, []);

  const call = phase?.kind === 'work' ? phase.call : null;
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, v: Viewport, t: number) => {
      drawTrainerScene(ctx, v, palette, config.corners, call, t, leftHanded);
    },
    [palette, config.corners, call, leftHanded],
  );

  const status = (() => {
    if (!phase) return null;
    switch (phase.kind) {
      case 'countdown':
        return { big: String(phase.left), small: 'Get ready at base' };
      case 'work':
        return {
          big: phase.call ? CORNERS[phase.call].label : 'Go',
          small: `Round ${String(phase.round)} of ${String(config.rounds)} · ${fmt(phase.left)} left`,
        };
      case 'rest':
        return { big: 'Rest', small: `Next round in ${fmt(phase.left)}` };
      case 'done':
        return { big: 'Done!', small: 'Great session. Stretch your legs.' };
    }
  })();

  const toggleCorner = (id: CornerId) => {
    const has = config.corners.includes(id);
    if (has && config.corners.length <= 2) return; // need at least two to move between
    set({ corners: has ? config.corners.filter((c) => c !== id) : [...config.corners, id] });
  };

  return (
    <section className={styles.panel} aria-labelledby="trainer-heading">
      <div className={styles.panelText}>
        <h2 id="trainer-heading" className={styles.h2}>
          Footwork trainer
        </h2>
        <p className={styles.muted}>
          A random corner is called out every few seconds. Move there, shadow the shot, and get back
          to base before the next call.
        </p>

        {!running && (
          <>
            <div className={styles.fields}>
              <NumberField
                label="Rounds"
                value={config.rounds}
                min={1}
                max={10}
                step={1}
                unit=""
                onChange={(rounds) => {
                  set({ rounds });
                }}
              />
              <NumberField
                label="Work"
                value={config.workS}
                min={15}
                max={90}
                step={5}
                unit=" s"
                onChange={(workS) => {
                  set({ workS });
                }}
              />
              <NumberField
                label="Rest"
                value={config.restS}
                min={10}
                max={90}
                step={5}
                unit=" s"
                onChange={(restS) => {
                  set({ restS });
                }}
              />
              <NumberField
                label="Call every"
                value={config.everyS}
                min={2}
                max={6}
                step={1}
                unit=" s"
                onChange={(everyS) => {
                  set({ everyS });
                }}
              />
            </div>
            <fieldset className={styles.corners}>
              <legend>Corners</legend>
              {CORNER_IDS.map((id) => (
                <label key={id} className={styles.cornerChip}>
                  <input
                    type="checkbox"
                    checked={config.corners.includes(id)}
                    onChange={() => {
                      toggleCorner(id);
                    }}
                  />
                  {CORNERS[id].label}
                </label>
              ))}
            </fieldset>
            <Switch label="Call corners out loud" checked={voice} onChange={setVoice} />
          </>
        )}

        {status && (
          <div className={styles.status} aria-live="assertive" aria-atomic="true">
            <p className={styles.callout}>{status.big}</p>
            <p className={styles.muted}>{status.small}</p>
          </div>
        )}

        <div className={styles.controls}>
          {running ? (
            <Button onClick={stop}>Stop</Button>
          ) : (
            <Button
              variant="primary"
              icon={<PlayIcon />}
              onClick={() => {
                // A fresh random order every session.
                setCalls(
                  callSequence(
                    config.corners,
                    callsNeeded(config),
                    Math.floor(Math.random() * 1e9),
                  ),
                );
                startRef.current = performance.now();
                lastAnnounced.current = '';
                setPhase(null);
                setRunning(true);
              }}
            >
              Start · {fmt(trainerTotalS(config))}
            </Button>
          )}
        </div>
      </div>
      <figure className={styles.figure}>
        <CourtCanvas
          draw={draw}
          animate={running}
          frameKey={`${String(call)}-${config.corners.join()}-${String(leftHanded)}`}
          label={
            call
              ? `Half court from above. Go to ${CORNERS[call].label}.`
              : 'Half court from above showing the corners the trainer can call.'
          }
        />
      </figure>
    </section>
  );
}

export function FootworkPage() {
  useEffect(() => {
    document.title = 'Footwork · Shuttle School';
  }, []);
  const lessons = LESSONS.filter((l) => l.level === 'Footwork');
  return (
    <article className={styles.page} aria-labelledby="footwork-title">
      <header className={styles.header}>
        <p className="eyebrow">Footwork</p>
        <h1 id="footwork-title" className={styles.title}>
          Move like a player
        </h1>
        <p className={styles.lead}>
          Good footwork gets you to the shuttle early and back to base in time for the next one.
          Learn the steps, watch the court patterns, then train them.
        </p>
        <ul className={styles.lessonLinks} aria-label="Footwork lessons">
          {lessons.map((l) => (
            <li key={l.id}>
              <Link to={`/lessons/${l.id}`}>{l.title}</Link>
            </li>
          ))}
        </ul>
      </header>
      <PatternPlayer />
      <Trainer />
    </article>
  );
}
