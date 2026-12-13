import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { MyBookingsPage } from './MyBookingsPage';
import { api, ApiError } from '../api/client';
import { BEFORE_EVENT, makeBooking, makeEvent } from '../test/fixtures';
import { demoUser, renderWithProviders } from '../test/render';

vi.mock('../api/client', async () => (await import('../test/api-mock')).clientModule());
const mocked = vi.mocked(api);

const upcoming = makeBooking();
const cancelled = makeBooking({
  id: 11, tickets: 1, totalPrice: 899, status: 'CANCELLED', cancelledAt: '2026-12-09T10:00:00.000Z',
  event: { ...makeBooking().event, id: 3, eventCode: 'DSC-01', name: 'DevSummit Chandigarh', dateTime: '2027-01-12T03:30:00.000Z' },
});
const started = makeBooking({
  id: 12, event: { ...makeBooking().event, id: 4, name: 'Yesterday Gig', dateTime: '2026-12-10T14:00:00.000Z' },
});

const tree = (
  <Routes>
    <Route path="/bookings" element={<MyBookingsPage />} />
    <Route path="/" element={<p>Home page</p>} />
  </Routes>
);
const card = (name: string) => within(screen.getByRole('heading', { name }).closest('article') as HTMLElement);
const render = () => renderWithProviders(tree, { route: '/bookings', user: demoUser });

describe('MyBookingsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(BEFORE_EVENT);
    mocked.myBookings.mockResolvedValue([upcoming, cancelled, started]);
  });
  afterEach(() => vi.useRealTimers());

  it('lists bookings with status, tickets, total and booking date', async () => {
    render();
    expect(screen.getByRole('heading', { level: 1, name: 'My bookings' })).toBeInTheDocument();
    await screen.findByRole('heading', { name: 'Midnight Raga Live' });
    const c = card('Midnight Raga Live');
    expect(c.getByText('Confirmed')).toBeInTheDocument();
    expect(c.getByText('Booked 8 Dec')).toBeInTheDocument();
    expect(c.getByText('2 tickets')).toBeInTheDocument();
    expect(c.getByText('₹2,998')).toBeInTheDocument();
    expect(c.getByText(/Sunset Arena, Chandigarh/)).toBeInTheDocument();
  });

  it('offers Cancel only for confirmed bookings of events that have not started', async () => {
    render();
    await screen.findByRole('heading', { name: 'Midnight Raga Live' });
    expect(card('Midnight Raga Live').getByRole('button', { name: /cancel booking/i })).toBeInTheDocument();
    expect(card('DevSummit Chandigarh').queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
    expect(card('DevSummit Chandigarh').getAllByText('Cancelled').length).toBeGreaterThan(0);
    expect(card('Yesterday Gig').queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
    expect(card('Yesterday Gig').getByText('Event started')).toBeInTheDocument();
  });

  it('asks before cancelling and cancels when confirmed', async () => {
    mocked.cancelBooking.mockResolvedValue({ ...upcoming, status: 'CANCELLED', cancelledAt: '2026-12-12T00:00:00.000Z' });
    render();
    await screen.findByRole('heading', { name: 'Midnight Raga Live' });
    await userEvent.click(card('Midnight Raga Live').getByRole('button', { name: /cancel booking/i }));
    const dialog = screen.getByRole('dialog', { name: 'Cancel this booking?' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Yes, cancel' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Booking cancelled');
    expect(mocked.cancelBooking).toHaveBeenCalledWith(10);
    await waitFor(() => expect(card('Midnight Raga Live').queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument());
  });

  it('keeps the booking when the person changes their mind', async () => {
    render();
    await screen.findByRole('heading', { name: 'Midnight Raga Live' });
    await userEvent.click(card('Midnight Raga Live').getByRole('button', { name: /cancel booking/i }));
    await userEvent.click(screen.getByRole('button', { name: 'Keep booking' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(mocked.cancelBooking).not.toHaveBeenCalled();
  });

  it('shows why a cancellation failed', async () => {
    mocked.cancelBooking.mockRejectedValue(new ApiError('This event has already started, so the booking can no longer be cancelled', 409, 'EVENT_STARTED'));
    render();
    await screen.findByRole('heading', { name: 'Midnight Raga Live' });
    await userEvent.click(card('Midnight Raga Live').getByRole('button', { name: /cancel booking/i }));
    await userEvent.click(screen.getByRole('button', { name: 'Yes, cancel' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/already started/i);
  });

  it('has a friendly empty state that points to events', async () => {
    mocked.myBookings.mockResolvedValue([]);
    render();
    expect(await screen.findByRole('heading', { name: 'No bookings yet' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Browse events' })).toHaveAttribute('href', '/');
  });

  it('offers a retry on load errors', async () => {
    mocked.myBookings.mockRejectedValueOnce(new ApiError('Could not reach the server.', 0, 'NETWORK'));
    render();
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not reach the server.');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('heading', { name: 'Midnight Raga Live' })).toBeInTheDocument();
  });
});

void makeEvent;
