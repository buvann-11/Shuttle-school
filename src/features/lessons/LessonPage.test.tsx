import { screen, within } from '@testing-library/react';
import { LESSONS } from '@/content/library';
import { dayKey } from '@/game/model';
import { buildQuiz } from '@/game/quiz';
import { gameStore } from '@/game/store';
import { progressStore } from '@/lib/progress';
import { settingsStore } from '@/lib/settings';
import { renderApp } from '@/test/render-app';

beforeEach(() => {
  progressStore.reload();
  settingsStore.reload();
  gameStore.reload();
});

describe('lesson page', () => {
  it('sends a new learner from the Lessons tab to the first lesson', async () => {
    const { router } = renderApp('/lessons');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Know your racket & shuttle' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/lessons/equipment');
  });

  it('resumes at the first lesson not yet learned', async () => {
    progressStore.set({ learned: ['equipment', 'grip'] });
    renderApp('/lessons');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Backhand grip' }),
    ).toBeInTheDocument();
  });

  it('shows the lesson, its coaching notes and every step', async () => {
    renderApp('/lessons/clear');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Forehand clear' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Lesson 20 of 27 · Strokes')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Do this' })).toBeInTheDocument();
    expect(
      screen.getByText('Turn side-on early; the other hand points at the shuttle.'),
    ).toBeInTheDocument();
    const steps = screen.getByRole('list', { name: /tap a step/i });
    expect(within(steps).getAllByRole('button')).toHaveLength(6);
    expect(
      screen.getByRole('img', { name: /forehand clear: side-view demonstration/i }),
    ).toBeInTheDocument();
    expect(document.title).toBe('Forehand clear · Shuttle School');
  });

  it('marks the current lesson in the lesson list', async () => {
    renderApp('/lessons/smash');
    const nav = await screen.findByRole('navigation', { name: 'Lessons' });
    expect(within(nav).getByRole('link', { name: /smash/i })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('pauses on a step when it is tapped', async () => {
    const { user } = renderApp('/lessons/clear');
    await user.click(await screen.findByRole('button', { name: /racket drop/i }));
    expect(screen.getByRole('button', { name: /racket drop/i })).toHaveAttribute(
      'aria-current',
      'step',
    );
    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument();
    expect(screen.getByText('Step 3 of 6')).toBeInTheDocument();
  });

  it('steps with the arrow keys and toggles playback with Space', async () => {
    const { user } = renderApp('/lessons/clear');
    await screen.findByRole('heading', { level: 1 });
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('button', { name: /turn side-on/i })).toHaveAttribute(
      'aria-current',
      'step',
    );
    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(screen.getByRole('button', { name: /recover/i })).toHaveAttribute(
      'aria-current',
      'step',
    );
    await user.keyboard(' ');
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();
  });

  it('marks a lesson learned, updates progress and remembers it', async () => {
    const { user } = renderApp('/lessons/grip');
    await user.click(await screen.findByRole('button', { name: 'Mark as learned' }));
    expect(screen.getByRole('button', { name: 'Learned' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('1 of 27 lessons learned')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /forehand grip, learned/i })).toBeInTheDocument();
    expect(progressStore.get().learned).toEqual(['grip']);
    // Learning a lesson earns XP and the first badge.
    expect(gameStore.get().xp).toBe(50);
    expect(gameStore.get().badges).toContain('first-steps');
    expect(await screen.findByText(/\+50 XP/)).toBeInTheDocument();
  });

  it('goes to the next unlearned lesson', async () => {
    progressStore.set({ learned: ['backhand-grip'] });
    const { user, router } = renderApp('/lessons/grip');
    await user.click(await screen.findByRole('button', { name: /next: grip pressure/i }));
    expect(router.state.location.pathname).toBe('/lessons/grip-pressure');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Grip pressure' }),
    ).toBeInTheDocument();
  });

  it('saves playback speed and view options', async () => {
    const { user } = renderApp('/lessons/clear');
    await user.click(await screen.findByRole('button', { name: '1× speed' }));
    expect(screen.getByRole('button', { name: '1× speed' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await user.click(screen.getByText('View options'));
    await user.click(screen.getByRole('switch', { name: "I'm left-handed" }));
    expect(settingsStore.get()).toMatchObject({ speed: 1, leftHanded: true });
    expect(screen.getByRole('img', { name: /left-handed/i })).toBeInTheDocument();
  });

  it('hides figure-only options on the grip lesson', async () => {
    const { user } = renderApp('/lessons/grip');
    await user.click(await screen.findByText('View options'));
    expect(screen.queryByRole('switch', { name: 'Racket path' })).not.toBeInTheDocument();
    expect(screen.queryByRole('switch', { name: /all steps/i })).not.toBeInTheDocument();
    expect(screen.getByRole('switch', { name: "I'm left-handed" })).toBeInTheDocument();
  });

  it('offers footwork lessons all steps at once but no racket path', async () => {
    const { user } = renderApp('/lessons/chasse');
    await user.click(await screen.findByText('View options'));
    expect(screen.queryByRole('switch', { name: 'Racket path' })).not.toBeInTheDocument();
    expect(screen.getByRole('switch', { name: /all steps/i })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /bird.s-eye view/i })).toBeInTheDocument();
  });

  it('awards the southpaw badge for trying the left-handed view', async () => {
    const { user } = renderApp('/lessons/clear');
    await user.click(await screen.findByText('View options'));
    await user.click(screen.getByRole('switch', { name: "I'm left-handed" }));
    expect(gameStore.get().badges).toContain('southpaw');
  });

  it('ticks off a drill once a day', async () => {
    const { user } = renderApp('/lessons/clear');
    await user.click(await screen.findByRole('button', { name: /i did this drill/i }));
    expect(screen.getByRole('button', { name: /drill done today/i })).toBeDisabled();
    expect(gameStore.get().xp).toBe(20);
  });

  it('awards XP for stepping through every step by hand', async () => {
    const { user } = renderApp('/lessons/ready');
    await screen.findByRole('heading', { level: 1 });
    for (const name of [/stand tall/i, /feet wider/i, /bend the knees/i, /racket up in front/i]) {
      await user.click(screen.getByRole('button', { name }));
    }
    expect(gameStore.get().xp).toBe(10);
  });

  it('runs the quiz and stars a perfect score', async () => {
    const { user } = renderApp('/lessons/clear');
    await user.click(await screen.findByRole('button', { name: 'Start quiz' }));
    const quiz = buildQuiz(
      LESSONS.find((l) => l.id === 'clear')!,
      `${dayKey(new Date())}#0`,
    );
    const region = within(screen.getByRole('region', { name: 'Check yourself' }));
    for (const [i, q] of quiz.entries()) {
      expect(region.getByText(q.prompt)).toBeInTheDocument();
      await user.click(region.getByRole('button', { name: q.options[q.answer] ?? '' }));
      expect(region.getByRole('status')).toHaveTextContent('Correct.');
      await user.click(
        region.getByRole('button', { name: i < quiz.length - 1 ? 'Next question' : 'See result' }),
      );
    }
    expect(screen.getByText(/perfect! you got 4 of 4 right/i)).toBeInTheDocument();
    expect(gameStore.get().stars).toEqual(['clear']);
    expect(gameStore.get().xp).toBe(4 * 10 + 20);
  });

  it('shows no footage section until a lesson has videos', async () => {
    renderApp('/lessons/clear');
    await screen.findByRole('heading', { level: 1 });
    expect(screen.queryByRole('heading', { name: /real footage/i })).not.toBeInTheDocument();
  });

  it('shows a not-found page for an unknown lesson', async () => {
    renderApp('/lessons/backflip');
    expect(
      await screen.findByRole('heading', { name: /couldn.t find that page/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to lessons' })).toHaveAttribute('href', '/');
  });
});

describe('app shell', () => {
  it('cycles the theme and applies it to the document', async () => {
    const { user } = renderApp('/lessons/grip');
    const button = await screen.findByRole('button', { name: /theme: match device/i });
    await user.click(button);
    expect(document.documentElement.dataset.theme).toBe('light');
    await user.click(screen.getByRole('button', { name: /theme: light/i }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    await user.click(screen.getByRole('button', { name: /theme: dark/i }));
    expect(document.documentElement.dataset.theme).toBeUndefined();
  });

  it('offers a skip link that moves focus to the main content', async () => {
    const { user } = renderApp('/lessons/grip');
    await user.click(await screen.findByRole('link', { name: 'Skip to content' }));
    expect(screen.getByRole('main')).toHaveFocus();
  });
});

describe('sections', () => {
  it('switches between lessons, footwork and progress from the header', async () => {
    const { user, router } = renderApp('/lessons/clear');
    const nav = await screen.findByRole('navigation', { name: 'Main' });
    expect(within(nav).getByRole('link', { name: 'Lessons' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await user.click(within(nav).getByRole('link', { name: 'Footwork' }));
    expect(router.state.location.pathname).toBe('/footwork');
    expect(
      await screen.findByRole('heading', { level: 1, name: /move like a player/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /six corners/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await user.click(within(nav).getByRole('link', { name: 'Progress' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Rookie' })).toBeInTheDocument();
    expect(screen.getByText('Badges · 0 of 14')).toBeInTheDocument();
  });

  it('resets all progress after confirming', async () => {
    progressStore.set({ learned: ['clear'] });
    gameStore.set({ ...gameStore.get(), xp: 300 });
    const { user } = renderApp('/progress');
    expect(await screen.findByRole('heading', { level: 1, name: 'Rallier' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Reset all progress' }));
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    expect(progressStore.get().learned).toEqual([]);
    expect(gameStore.get().xp).toBe(0);
    expect(await screen.findByRole('heading', { level: 1, name: 'Rookie' })).toBeInTheDocument();
  });
});
