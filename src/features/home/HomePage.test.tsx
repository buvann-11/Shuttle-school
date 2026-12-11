import { screen, within } from '@testing-library/react';
import { gameStore } from '@/game/store';
import { progressStore } from '@/lib/progress';
import { renderApp } from '@/test/render-app';

beforeEach(() => {
  progressStore.reload();
});

describe('home page', () => {
  it('welcomes a new learner with the first lesson and the whole course', async () => {
    const { user, router } = renderApp('/');
    expect(
      await screen.findByRole('heading', { level: 1, name: /every shot, step by step/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /a player smashing/i })).toBeInTheDocument();
    // No stats until the learner has done something.
    expect(screen.queryByRole('region', { name: 'Your day' })).not.toBeInTheDocument();

    const map = screen.getByRole('region', { name: 'The course' });
    expect(
      within(map)
        .getAllByRole('heading', { level: 3 })
        .map((h) => h.textContent),
    ).toEqual(['Foundations', 'Footwork', 'Strokes']);
    expect(within(map).getAllByRole('link')).toHaveLength(27);
    expect(within(map).getByRole('link', { current: 'step' })).toHaveTextContent(
      'Know your racket & shuttle',
    );

    await user.click(screen.getByRole('link', { name: /start the first lesson/i }));
    expect(router.state.location.pathname).toBe('/lessons/equipment');
  });

  it('shows a returning learner where they are', async () => {
    progressStore.set({ learned: ['equipment', 'grip'] });
    gameStore.set({ ...gameStore.get(), xp: 120, stars: ['grip'] });
    renderApp('/');
    expect(
      await screen.findByRole('link', { name: /continue: backhand grip/i }),
    ).toBeInTheDocument();
    const day = screen.getByRole('region', { name: 'Your day' });
    expect(within(day).getByText('Shadow Swinger')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /forehand grip, learned, star earned/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/2 of 27 learned/)).toBeInTheDocument();
  });
});
