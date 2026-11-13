import { act, fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { Celebrations } from './Celebrations';
import { celebrations, gameStore, record } from './store';

function renderCelebrations() {
  const router = createMemoryRouter(
    [
      { path: '/', element: <Celebrations /> },
      { path: '/progress', element: <p>Progress page</p> },
    ],
    { initialEntries: ['/'] },
  );
  return { router, ...render(<RouterProvider router={router} />) };
}

afterEach(() => {
  vi.useRealTimers();
});

describe('celebrations', () => {
  it('shows XP, star and badge toasts for a perfect quiz', () => {
    renderCelebrations();
    act(() => {
      record({ type: 'quiz', lessonId: 'clear', correct: 4, total: 4 });
    });
    expect(screen.getByText('+60 XP')).toBeInTheDocument();
    expect(screen.getByText(/star earned for forehand clear/i)).toBeInTheDocument();
    expect(screen.getByText(/badge: sharp eye/i)).toBeInTheDocument();
  });

  it('dismisses toasts by hand and after a few seconds', () => {
    vi.useFakeTimers();
    renderCelebrations();
    act(() => {
      celebrations.push({ kind: 'xp', amount: 5, reason: 'Watched the whole move' });
      celebrations.push({ kind: 'xp', amount: 10, reason: 'Studied every step' });
    });
    fireEvent.click(screen.getAllByRole('button', { name: 'Dismiss' })[0]!);
    expect(screen.queryByText('Watched the whole move')).not.toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.queryByText('Studied every step')).not.toBeInTheDocument();
  });

  it('opens a dialog for a new rank', () => {
    gameStore.set({ ...gameStore.get(), xp: 95 });
    const { router } = renderCelebrations();
    act(() => {
      record({ type: 'drill', lessonId: 'clear' });
    });
    expect(screen.getByRole('dialog', { name: 'Shadow Swinger' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Keep going' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    act(() => {
      celebrations.push({ kind: 'rank', name: 'Rallier' });
    });
    fireEvent.click(screen.getByRole('link', { name: 'See your progress' }));
    expect(router.state.location.pathname).toBe('/progress');
  });

  it('closes the rank dialog with Escape', () => {
    renderCelebrations();
    act(() => {
      celebrations.push({ kind: 'rank', name: 'Legend' });
    });
    fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
