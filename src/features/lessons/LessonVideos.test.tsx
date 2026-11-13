import { render, screen } from '@testing-library/react';
import { LESSONS } from '@/content/library';
import { LessonVideos } from './LessonVideos';

const clear = LESSONS.find((l) => l.id === 'clear')!;

describe('LessonVideos', () => {
  it('renders nothing without clips', () => {
    const { container } = render(<LessonVideos lesson={clear} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('lists clips that load only when played', () => {
    const { container } = render(
      <LessonVideos
        lesson={{
          ...clear,
          videos: [
            { src: 'videos/clear-side.mp4', poster: 'videos/clear-side.jpg', caption: 'Side view' },
            { src: 'videos/clear-back.webm', poster: null, caption: 'From behind' },
          ],
        }}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Watch real footage' })).toBeInTheDocument();
    expect(screen.getByText('Side view')).toBeInTheDocument();
    const videos = container.querySelectorAll('video');
    expect(videos).toHaveLength(2);
    expect(videos[0]).toHaveAttribute('preload', 'none');
    expect(videos[0]?.getAttribute('poster')).toMatch(/videos\/clear-side\.jpg$/);
    expect(videos[1]).not.toHaveAttribute('poster');
    const sources = container.querySelectorAll('source');
    expect(sources[0]).toHaveAttribute('type', 'video/mp4');
    expect(sources[1]).toHaveAttribute('type', 'video/webm');
  });
});
