import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { HomePage } from './HomePage';
import { api, ApiError } from '../api/client';
import { BEFORE_EVENT, makeEvent } from '../test/fixtures';
import { demoUser, renderWithProviders } from '../test/render';

vi.mock('../api/client', async () => (await import('../test/api-mock')).clientModule());
const mocked = vi.mocked(api);

const events = [
  makeEvent(),
  makeEvent({ id: 2, eventCode: 'PPC-01', name: 'Punjab Premier Cup Final', category: 'SPORTS', price: 499, seatsAvailable: 0, totalSeats: 500 }),
];

const tree = (
  <Routes>
    <Route path="/" element={<HomePage />} />
    <Route path="/login" element={<p>Login page</p>} />
  </Routes>
);

describe('HomePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(BEFORE_EVENT);
    mocked.searchEvents.mockResolvedValue(events);
  });
  afterEach(() => vi.useRealTimers());

  it('shows skeleton tickets while loading, then the events', async () => {
    renderWithProviders(tree);
    expect(screen.getByRole('heading', { level: 1, name: /your next night out, sorted/i })).toBeInTheDocument();
    expect(screen.getAllByTestId('skeleton-card').length).toBeGreaterThan(0);
    expect(await screen.findByRole('heading', { level: 3, name: 'Midnight Raga Live' })).toBeInTheDocument();
    expect(screen.queryByTestId('skeleton-card')).not.toBeInTheDocument();
    expect(mocked.searchEvents).toHaveBeenCalledWith({});
  });

  it('filters by category with pressable chips', async () => {
    renderWithProviders(tree);
    await screen.findByText('Midnight Raga Live');
    const all = screen.getByRole('button', { name: 'All' });
    expect(all).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(screen.getByRole('button', { name: 'Concert' }));
    expect(screen.getByRole('button', { name: 'Concert' })).toHaveAttribute('aria-pressed', 'true');
    await waitFor(() => expect(mocked.searchEvents).toHaveBeenLastCalledWith({ category: 'CONCERT' }));
  });

  it('searches by text when the form is submitted', async () => {
    renderWithProviders(tree);
    await screen.findByText('Midnight Raga Live');
    await userEvent.type(screen.getByLabelText('Search events'), '  raga ');
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() => expect(mocked.searchEvents).toHaveBeenLastCalledWith({ q: 'raga' }));
  });

  it('applies price and date filters', async () => {
    renderWithProviders(tree);
    await screen.findByText('Midnight Raga Live');
    await userEvent.selectOptions(screen.getByLabelText('Price'), 'Under ₹500');
    await waitFor(() => expect(mocked.searchEvents).toHaveBeenLastCalledWith({ maxPrice: 499 }));
    await userEvent.selectOptions(screen.getByLabelText('Price'), '₹500 to ₹1,000');
    await waitFor(() => expect(mocked.searchEvents).toHaveBeenLastCalledWith({ minPrice: 500, maxPrice: 1000 }));
    await userEvent.selectOptions(screen.getByLabelText('Price'), '₹1,000 and above');
    await waitFor(() => expect(mocked.searchEvents).toHaveBeenLastCalledWith({ minPrice: 1000 }));
    await userEvent.selectOptions(screen.getByLabelText('Price'), 'Any price');
    await userEvent.selectOptions(screen.getByLabelText('Date'), 'This week');
    await waitFor(() =>
      expect(mocked.searchEvents).toHaveBeenLastCalledWith({ from: expect.any(String), to: expect.any(String) }),
    );
  });

  it('shows a friendly empty state and lets people clear filters', async () => {
    mocked.searchEvents.mockResolvedValue([]);
    renderWithProviders(tree);
    await userEvent.click(screen.getByRole('button', { name: 'Sports' }));
    expect(await screen.findByRole('heading', { name: 'Nothing matches those filters' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    await waitFor(() => expect(mocked.searchEvents).toHaveBeenLastCalledWith({}));
    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('has a different empty state when there are no events at all', async () => {
    mocked.searchEvents.mockResolvedValue([]);
    renderWithProviders(tree);
    expect(await screen.findByRole('heading', { name: 'No upcoming events yet' })).toBeInTheDocument();
  });

  it('offers a retry when events cannot be loaded', async () => {
    mocked.searchEvents.mockRejectedValueOnce(new ApiError('Could not reach the server.', 0, 'NETWORK'));
    renderWithProviders(tree);
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not reach the server.');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Midnight Raga Live')).toBeInTheDocument();
  });

  it('asks signed-out visitors to log in before booking', async () => {
    renderWithProviders(tree);
    await userEvent.click(await screen.findByRole('button', { name: /book midnight raga live/i }));
    expect(screen.getByText('Login page')).toBeInTheDocument();
  });

  it('books tickets: toast, confetti, and the list refreshes', async () => {
    mocked.book.mockResolvedValue({} as never);
    renderWithProviders(tree, { user: demoUser });
    await userEvent.click(await screen.findByRole('button', { name: /book midnight raga live/i }));
    const dialog = screen.getByRole('dialog', { name: 'Midnight Raga Live' });
    await userEvent.click(within(dialog).getByRole('button', { name: /increase tickets/i }));
    await userEvent.click(within(dialog).getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByRole('status')).toHaveTextContent('Booked 2 tickets for Midnight Raga Live');
    expect(mocked.book).toHaveBeenCalledWith(1, 2);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.querySelectorAll('.confetti-piece').length).toBeGreaterThan(0);
    await waitFor(() => expect(mocked.searchEvents).toHaveBeenCalledTimes(2));
  });

  it('keeps the modal open and explains when the booking fails', async () => {
    mocked.book.mockRejectedValue(new ApiError('Only 1 seat left', 409, 'INSUFFICIENT_SEATS'));
    renderWithProviders(tree, { user: demoUser });
    await userEvent.click(await screen.findByRole('button', { name: /book midnight raga live/i }));
    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Only 1 seat left');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(document.querySelectorAll('.confetti-piece').length).toBe(0);
  });

  it('disables Book for sold-out events', async () => {
    renderWithProviders(tree, { user: demoUser });
    await screen.findByText('Punjab Premier Cup Final');
    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();
  });
});
