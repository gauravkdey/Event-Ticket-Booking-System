import { act, render } from '@testing-library/react';
import { Confetti } from './Confetti';

describe('Confetti', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('is decorative: hidden from assistive tech and never blocks clicks', () => {
    const { container } = render(<Confetti onDone={() => {}} />);
    const root = container.firstElementChild as HTMLElement;
    expect(root).toHaveAttribute('aria-hidden', 'true');
    expect(root.className).toContain('pointer-events-none');
    expect(container.querySelectorAll('.confetti-piece').length).toBeGreaterThan(20);
  });

  it('tells its parent when the burst is over', () => {
    const onDone = vi.fn();
    render(<Confetti onDone={onDone} />);
    act(() => { vi.advanceTimersByTime(3500); });
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});
