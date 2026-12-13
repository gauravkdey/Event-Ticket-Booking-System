import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BookModal } from './BookModal';
import { ApiError } from '../api/client';
import { AFTER_EVENT, BEFORE_EVENT, makeEvent } from '../test/fixtures';

const setup = (event = makeEvent(), onConfirm = vi.fn().mockResolvedValue(undefined), now = BEFORE_EVENT) => {
  const onClose = vi.fn();
  render(<BookModal event={event} now={now} onClose={onClose} onConfirm={onConfirm} />);
  return { onClose, onConfirm };
};
const count = () => screen.getByTestId('ticket-count');

describe('BookModal', () => {
  it('starts at one ticket and shows the total', () => {
    setup();
    expect(screen.getByRole('dialog', { name: 'Midnight Raga Live' })).toBeInTheDocument();
    expect(count()).toHaveTextContent('1');
    expect(screen.getByText('₹1,499 × 1')).toBeInTheDocument();
    expect(screen.getByTestId('total')).toHaveTextContent('₹1,499');
    expect(screen.getByText('46 seats left')).toBeInTheDocument();
  });

  it('steps tickets up and down and updates the total', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: /increase tickets/i }));
    expect(count()).toHaveTextContent('2');
    expect(screen.getByTestId('total')).toHaveTextContent('₹2,998');
    await userEvent.click(screen.getByRole('button', { name: /decrease tickets/i }));
    expect(count()).toHaveTextContent('1');
  });

  it('cannot go below 1', async () => {
    setup();
    expect(screen.getByRole('button', { name: /decrease tickets/i })).toBeDisabled();
  });

  it('cannot go above the seats left', async () => {
    setup(makeEvent({ seatsAvailable: 2 }));
    const plus = screen.getByRole('button', { name: /increase tickets/i });
    await userEvent.click(plus);
    expect(count()).toHaveTextContent('2');
    expect(plus).toBeDisabled();
  });

  it('confirms with the chosen number of tickets', async () => {
    const { onConfirm } = setup();
    await userEvent.click(screen.getByRole('button', { name: /increase tickets/i }));
    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));
    expect(onConfirm).toHaveBeenCalledWith(2);
  });

  it('closes with "Not now"', async () => {
    const { onClose } = setup();
    await userEvent.click(screen.getByRole('button', { name: /not now/i }));
    expect(onClose).toHaveBeenCalled();
  });

  it('shows the server error and lets the person try again', async () => {
    const onConfirm = vi.fn().mockRejectedValue(new ApiError('Only 1 seat left', 409, 'INSUFFICIENT_SEATS'));
    setup(makeEvent(), onConfirm);
    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Only 1 seat left');
    expect(screen.getByRole('button', { name: /confirm booking/i })).toBeEnabled();
  });

  it('prevents double submits while the booking is in flight', async () => {
    let finish!: () => void;
    const onConfirm = vi.fn().mockImplementation(() => new Promise<void>((resolve) => { finish = resolve; }));
    setup(makeEvent(), onConfirm);
    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));
    expect(screen.getByRole('button', { name: /booking/i })).toBeDisabled();
    await userEvent.keyboard('{Enter}');
    expect(onConfirm).toHaveBeenCalledTimes(1);
    finish();
  });

  it('disables confirming for a sold-out event', () => {
    setup(makeEvent({ seatsAvailable: 0 }));
    expect(screen.getByRole('button', { name: /confirm booking/i })).toBeDisabled();
    expect(screen.getByText(/sold out/i)).toBeInTheDocument();
  });

  it('disables confirming for an event that has started', () => {
    setup(makeEvent(), undefined, AFTER_EVENT);
    expect(screen.getByRole('button', { name: /confirm booking/i })).toBeDisabled();
    expect(screen.getByText(/already started/i)).toBeInTheDocument();
  });
});
