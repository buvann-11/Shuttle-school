import { act, fireEvent, screen, within } from '@testing-library/react';
import { gameStore } from '@/game/store';
import { settingsStore, updateSettings } from '@/lib/settings';
import { createMockContext } from '@/test/mock-canvas';
import { renderApp } from '@/test/render-app';
import { COUNTDOWN_S } from './patterns';

let mock: ReturnType<typeof createMockContext>;
let resizers: ((entries: { contentRect: { width: number; height: number } }[]) => void)[] = [];
const speak = vi.fn();

vi.mock('@/lib/speech', () => ({
  speak: (text: string) => {
    speak(text);
  },
  stopSpeaking: () => undefined,
  speechSupported: () => true,
}));

beforeEach(() => {
  settingsStore.reload();
  speak.mockClear();
  mock = createMockContext();
  resizers = [];
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => mock.ctx);
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(cb: (typeof resizers)[number]) {
        resizers.push(cb);
      }
      observe() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('court patterns', () => {
  it('draws the selected pattern and switches between them', async () => {
    renderApp('/footwork');
    expect(await screen.findByRole('img', { name: /six corners pattern/i })).toBeInTheDocument();
    act(() => {
      resizers.forEach((r) => {
        r([{ contentRect: { width: 500, height: 500 } }]);
      });
    });
    expect(mock.calls).toContain('arc');
    expect(mock.badArgs).toEqual([]);

    fireEvent.click(screen.getByRole('button', { name: /shuttle run/i }));
    expect(screen.getByRole('button', { name: /shuttle run/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('img', { name: /shuttle run pattern/i })).toBeInTheDocument();
    expect(screen.getByText(/4 corners in/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Fast' }));
    expect(screen.getByRole('button', { name: 'Fast' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('pauses and resumes', async () => {
    renderApp('/footwork');
    fireEvent.click(await screen.findByRole('button', { name: 'Pause pattern' }));
    expect(screen.getByRole('button', { name: 'Play pattern' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Play pattern' }));
    expect(screen.getByRole('button', { name: 'Pause pattern' })).toBeInTheDocument();
  });

  it('mirrors for left-handers', async () => {
    updateSettings({ leftHanded: true });
    renderApp('/footwork');
    expect(await screen.findByRole('img', { name: /six corners/i })).toBeInTheDocument();
    expect(mock.badArgs).toEqual([]);
  });
});

describe('footwork trainer', () => {
  const trainer = () => within(screen.getByRole('region', { name: 'Footwork trainer' }));

  it('adjusts settings within limits', async () => {
    renderApp('/footwork');
    await screen.findByRole('heading', { name: 'Footwork trainer' });
    const t = trainer();
    const more = t.getByRole('button', { name: 'More rounds' });
    for (let i = 0; i < 12; i++) fireEvent.click(more);
    expect(within(t.getByRole('group', { name: 'Rounds' })).getByText('10')).toBeInTheDocument();
    expect(more).toBeDisabled();
    fireEvent.click(t.getByRole('button', { name: 'Less work' }));
    expect(within(t.getByRole('group', { name: 'Work' })).getByText('25 s')).toBeInTheDocument();

    // At least two corners must stay selected.
    const boxes = t.getAllByRole('checkbox');
    boxes.forEach((b) => {
      fireEvent.click(b);
    });
    expect(t.getAllByRole('checkbox').filter((b) => (b as HTMLInputElement).checked)).toHaveLength(
      2,
    );
  });

  it('counts down, calls corners, rests, and pays XP when finished', async () => {
    vi.useFakeTimers({
      toFake: ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout', 'performance', 'Date'],
    });
    renderApp('/footwork');
    await act(async () => {
      await vi.advanceTimersByTimeAsync(50);
    });
    const t = trainer();
    // Shortest session: 1 round of 15 s.
    for (let i = 0; i < 3; i++) fireEvent.click(t.getByRole('button', { name: 'Less rounds' }));
    for (let i = 0; i < 4; i++) fireEvent.click(t.getByRole('button', { name: 'Less work' }));
    fireEvent.click(t.getByRole('button', { name: /^start · 0:18/i }));

    expect(t.getByText('Get ready at base')).toBeInTheDocument();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(COUNTDOWN_S * 1000 + 300);
    });
    expect(t.getByText(/round 1 of 1/i)).toBeInTheDocument();
    expect(speak).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('img', { name: /go to /i })).toBeInTheDocument();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(16_000);
    });
    expect(t.getByText('Done!')).toBeInTheDocument();
    expect(speak).toHaveBeenLastCalledWith('Session complete. Well done!');
    expect(gameStore.get().counts.trainer).toBe(1);
    expect(gameStore.get().xp).toBe(25);
    expect(t.getByRole('button', { name: /^start/i })).toBeInTheDocument();
  });

  it('can be stopped, and stays quiet with the voice off', async () => {
    vi.useFakeTimers({
      toFake: ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout', 'performance', 'Date'],
    });
    renderApp('/footwork');
    await act(async () => {
      await vi.advanceTimersByTimeAsync(50);
    });
    const t = trainer();
    fireEvent.click(t.getByRole('switch', { name: /call corners out loud/i }));
    fireEvent.click(t.getByRole('button', { name: /^start/i }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync((COUNTDOWN_S + 31) * 1000);
    });
    expect(t.getByText('Rest')).toBeInTheDocument();
    expect(speak).not.toHaveBeenCalled();
    fireEvent.click(t.getByRole('button', { name: 'Stop' }));
    expect(t.getByRole('button', { name: /^start/i })).toBeInTheDocument();
    expect(gameStore.get().counts.trainer).toBe(0);
  });
});
