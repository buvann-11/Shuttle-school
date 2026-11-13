import { Link, useLocation } from 'react-router';
import { dayKey, liveStreak, rankFor } from '@/game/model';
import { FlameIcon } from '@/game/icons';
import { useGame } from '@/game/store';
import { AutoThemeIcon, DownloadIcon, LogoMark, MoonIcon, SunIcon } from '@/components/Icons';
import { promptInstall, usePwa } from '@/lib/pwa';
import { updateSettings, useSettings, type Theme } from '@/lib/settings';
import styles from './AppHeader.module.css';

const NEXT_THEME: Record<Theme, Theme> = { system: 'light', light: 'dark', dark: 'system' };
const THEME_LABEL: Record<Theme, string> = {
  system: 'Theme: match device',
  light: 'Theme: light',
  dark: 'Theme: dark',
};

const NAV = [
  { to: '/lessons', label: 'Lessons' },
  { to: '/footwork', label: 'Footwork' },
  { to: '/progress', label: 'Progress' },
] as const;

function GameChip() {
  const game = useGame();
  const streak = liveStreak(game, dayKey(new Date()));
  const { rank } = rankFor(game.xp);
  return (
    <Link
      to="/progress"
      className={styles.chip}
      aria-label={`${rank.name}, ${String(game.xp)} XP, ${String(streak)}-day streak. View progress`}
      title={`${rank.name} · ${String(game.xp)} XP`}
    >
      <span className={styles.streak} data-on={streak > 0}>
        <FlameIcon width={16} height={16} />
        {streak}
      </span>
      <span className={styles.xp}>{game.xp} XP</span>
    </Link>
  );
}

export function AppHeader() {
  const { theme } = useSettings();
  const { pathname } = useLocation();
  const { installPrompt } = usePwa();
  const Icon = theme === 'light' ? SunIcon : theme === 'dark' ? MoonIcon : AutoThemeIcon;

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link to="/" className={styles.brand}>
          <LogoMark />
          <span className={styles.wordmark}>Shuttle School</span>
        </Link>
        <nav className={styles.nav} aria-label="Main">
          {NAV.map((n) => {
            const active = pathname === n.to || pathname.startsWith(`${n.to}/`);
            return (
              <Link
                key={n.to}
                to={n.to}
                className={styles.navLink ?? ''}
                aria-current={active ? 'page' : undefined}
              >
                {n.label}
              </Link>
            );
          })}
        </nav>
        <div className={styles.actions}>
          <GameChip />
          {installPrompt && (
            <button
              type="button"
              className={styles.install}
              title="Install app"
              onClick={() => {
                void promptInstall();
              }}
            >
              <DownloadIcon />
              <span className={styles.installLabel}>Install app</span>
            </button>
          )}
          <button
            type="button"
            className={styles.iconButton}
            onClick={() => {
              updateSettings({ theme: NEXT_THEME[theme] });
            }}
            aria-label={`${THEME_LABEL[theme]}. Change theme`}
            title={THEME_LABEL[theme]}
          >
            <Icon width={20} height={20} />
          </button>
        </div>
      </div>
    </header>
  );
}
