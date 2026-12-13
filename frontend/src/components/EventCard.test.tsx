import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EventCard } from './EventCard';
import { AFTER_EVENT, BEFORE_EVENT, makeEvent } from '../test/fixtures';

describe('EventCard', () => {
  it('shows the event details on a ticket stub with the price', () => {
    render(<EventCard event={makeEvent()} now={BEFORE_EVENT} onBook={() => {}} />);
    expect(screen.getByRole('heading', { level: 3, name: 'Midnight Raga Live' })).toBeInTheDocument();
    expect(screen.getByText('Sunset Arena, Chandigarh')).toBeInTheDocument();
    expect(screen.getByText('Sun 20 Dec · 7:30 PM')).toBeInTheDocument();
    expect(screen.getByText('Concert')).toBeInTheDocument();
    expect(screen.getByText('₹1,499')).toBeInTheDocument();
    expect(screen.getByText('per ticket')).toBeInTheDocument();
    expect(screen.getByText('46 seats left, going fast')).toBeInTheDocument();
  });

  it('calls onBook with the event when Book is pressed', async () => {
    const onBook = vi.fn();
    const event = makeEvent();
    render(<EventCard event={event} now={BEFORE_EVENT} onBook={onBook} />);
    await userEvent.click(screen.getByRole('button', { name: /book midnight raga live/i }));
    expect(onBook).toHaveBeenCalledWith(event);
  });

  it('disables booking and strikes the price when sold out', async () => {
    const onBook = vi.fn();
    render(<EventCard event={makeEvent({ seatsAvailable: 0, price: 499 })} now={BEFORE_EVENT} onBook={onBook} />);
    const button = screen.getByRole('button', { name: /sold out/i });
    expect(button).toBeDisabled();
    expect(screen.getByText('₹499')).toHaveClass('line-through');
    await userEvent.click(button);
    expect(onBook).not.toHaveBeenCalled();
  });

  it('disables booking once the event has started', () => {
    render(<EventCard event={makeEvent()} now={AFTER_EVENT} onBook={() => {}} />);
    expect(screen.getByRole('button', { name: /started/i })).toBeDisabled();
  });
});
