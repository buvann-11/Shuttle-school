import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/Button';
import { celebrations, useCelebrations, type Celebration } from './store';
import { BadgeIcon, StarIcon } from './icons';
import styles from './Celebrations.module.css';

const TOAST_MS = 3800;

function Toast({ c }: { c: Exclude<Celebration, { kind: 'rank' }> }) {
  useEffect(() => {
    const t = window.setTimeout(() => {
      celebrations.dismiss(c.id);
    }, TOAST_MS);
    return () => {
      window.clearTimeout(t);
    };
  }, [c.id]);

  return (
    <li className={styles.toast} data-kind={c.kind}>
      {c.kind === 'xp' && (
        <>
          <span className={styles.xp}>+{c.amount} XP</span>
          <span>{c.reason}</span>
        </>
      )}
      {c.kind === 'star' && (
        <>
          <StarIcon className={styles.icon} />
          <span>
            <strong>Perfect!</strong> Star earned for {c.lesson}
          </span>
        </>
      )}
      {c.kind === 'badge' && (
        <>
          <BadgeIcon className={styles.icon} />
          <span>
            <strong>Badge: {c.name}</strong> · {c.description}
          </span>
        </>
      )}
      <button
        type="button"
        className={styles.close}
        aria-label="Dismiss"
        onClick={() => {
          celebrations.dismiss(c.id);
        }}
      >
        ×
      </button>
    </li>
  );
}

function RankUp({ c }: { c: Extract<Celebration, { kind: 'rank' }> }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open && typeof d.showModal === 'function') d.showModal();
  }, []);
  const close = () => {
    ref.current?.close();
    celebrations.dismiss(c.id);
  };
  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-labelledby="rank-up-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className={styles.burst} aria-hidden="true" />
      <p className="eyebrow">New rank</p>
      <h2 id="rank-up-title" className={styles.rankName}>
        {c.name}
      </h2>
      <p>Keep practising to climb further.</p>
      <div className={styles.actions}>
        <Link to="/progress" className={styles.link} onClick={close}>
          See your progress
        </Link>
        <Button variant="primary" onClick={close}>
          Keep going
        </Button>
      </div>
    </dialog>
  );
}

/** Toasts for XP, stars and badges, and a dialog for reaching a new rank. */
export function Celebrations() {
  const items = useCelebrations();
  const toasts = items.filter(
    (c): c is Exclude<Celebration, { kind: 'rank' }> => c.kind !== 'rank',
  );
  const rank = items.find((c): c is Extract<Celebration, { kind: 'rank' }> => c.kind === 'rank');
  return (
    <>
      <ol className={styles.toasts} aria-live="polite" aria-label="Rewards">
        {toasts.slice(-3).map((c) => (
          <Toast key={c.id} c={c} />
        ))}
      </ol>
      {rank && <RankUp key={rank.id} c={rank} />}
    </>
  );
}
