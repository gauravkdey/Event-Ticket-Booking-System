import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ToastProvider, useToast } from './ToastContext';

function Trigger() {
  const toast = useToast();
  return (
    <>
      <button onClick={() => toast.success('Booked 2 tickets')}>ok</button>
      <button onClick={() => toast.error('Could not book')}>bad</button>
    </>
  );
}

describe('Toasts', () => {
  it('announces success politely and errors assertively', async () => {
    render(<ToastProvider><Trigger /></ToastProvider>);
    await userEvent.click(screen.getByText('ok'));
    await userEvent.click(screen.getByText('bad'));
    expect(screen.getByRole('status')).toHaveTextContent('Booked 2 tickets');
    expect(screen.getByRole('alert')).toHaveTextContent('Could not book');
  });

  it('dismisses on request', async () => {
    render(<ToastProvider><Trigger /></ToastProvider>);
    await userEvent.click(screen.getByText('ok'));
    await userEvent.click(screen.getByRole('button', { name: /dismiss/i }));
    expect(screen.queryByText('Booked 2 tickets')).not.toBeInTheDocument();
  });

  it('disappears by itself after a few seconds', () => {
    vi.useFakeTimers();
    render(<ToastProvider><Trigger /></ToastProvider>);
    act(() => { screen.getByText('ok').click(); });
    expect(screen.getByText('Booked 2 tickets')).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(6000); });
    expect(screen.queryByText('Booked 2 tickets')).not.toBeInTheDocument();
    vi.useRealTimers();
  });
});
