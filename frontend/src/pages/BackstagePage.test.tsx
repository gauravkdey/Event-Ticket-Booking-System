import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BackstagePage } from './BackstagePage';
import { api, ApiError } from '../api/client';
import { BEFORE_EVENT, makeEvent } from '../test/fixtures';
import { adminUser, renderWithProviders } from '../test/render';

vi.mock('../api/client', async () => (await import('../test/api-mock')).clientModule());
const mocked = vi.mocked(api);

const mrl = makeEvent();
const dsc = makeEvent({ id: 3, eventCode: 'DSC-01', name: 'DevSummit Chandigarh', category: 'CONFERENCE', price: 899, seatsAvailable: 186, totalSeats: 300, dateTime: '2027-01-12T03:30:00.000Z' });

const row = (name: string) => within(screen.getByRole('row', { name: new RegExp(name) }));
const render = () => renderWithProviders(<BackstagePage />, { user: adminUser });
const fill = async (label: string, value: string) => {
  const input = screen.getByLabelText(label);
  await userEvent.clear(input);
  if (value) await userEvent.type(input, value);
};

describe('BackstagePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(BEFORE_EVENT);
    mocked.adminEvents.mockResolvedValue([mrl, dsc]);
  });
  afterEach(() => vi.useRealTimers());

  it('lists every event with code, category, date and seats', async () => {
    render();
    expect(screen.getByRole('heading', { level: 1, name: 'Backstage' })).toBeInTheDocument();
    await screen.findByText('Midnight Raga Live');
    const r = row('Midnight Raga Live');
    expect(r.getByText('MRL-01')).toBeInTheDocument();
    expect(r.getByText('Concert')).toBeInTheDocument();
    expect(r.getByText('20 Dec')).toBeInTheDocument();
    expect(r.getByText('46 / 300')).toBeInTheDocument();
  });

  it('edits an event in the side panel', async () => {
    mocked.updateEvent.mockResolvedValue({ ...mrl, price: 999 });
    render();
    await screen.findByText('Midnight Raga Live');
    await userEvent.click(screen.getByRole('button', { name: 'Edit Midnight Raga Live' }));

    expect(screen.getByRole('heading', { name: 'Edit event' })).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toHaveValue('Midnight Raga Live');
    expect(screen.getByLabelText('Event code')).toHaveValue('MRL-01');
    expect(screen.getByLabelText('Ticket price (₹)')).toHaveValue(1499);
    expect(screen.getByLabelText('Date and time')).toHaveValue('2026-12-20T19:30');
    expect(screen.queryByLabelText('Seats on offer')).not.toBeInTheDocument();

    await fill('Ticket price (₹)', '999');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Event updated');
    expect(mocked.updateEvent).toHaveBeenCalledWith(1, expect.objectContaining({ name: 'Midnight Raga Live', eventCode: 'MRL-01', price: 999, dateTime: '2026-12-20T14:00:00.000Z' }));
    expect(row('Midnight Raga Live').getByText('MRL-01')).toBeInTheDocument();
  });

  it('adds an event', async () => {
    mocked.createEvent.mockResolvedValue(makeEvent({ id: 9, eventCode: 'NEW-01', name: 'Jazz Night', seatsAvailable: 100, totalSeats: 100 }));
    render();
    await screen.findByText('Midnight Raga Live');
    await userEvent.click(screen.getByRole('button', { name: '+ Add event' }));
    expect(screen.getByRole('heading', { name: 'Add event' })).toBeInTheDocument();

    await fill('Name', 'Jazz Night');
    await fill('Event code', 'new-01');
    await fill('Venue', 'Rock Garden');
    await userEvent.selectOptions(screen.getByLabelText('Category'), 'Concert');
    fireEvent.change(screen.getByLabelText('Date and time'), { target: { value: '2027-03-01T19:30' } });
    await fill('Ticket price (₹)', '500');
    await fill('Seats on offer', '100');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Event added');
    expect(mocked.createEvent).toHaveBeenCalledWith({
      name: 'Jazz Night', eventCode: 'NEW-01', venue: 'Rock Garden', category: 'CONCERT',
      dateTime: '2027-03-01T14:00:00.000Z', price: 500, seatsAvailable: 100,
    });
    expect(await screen.findByText('Jazz Night')).toBeInTheDocument();
  });

  it('checks the form before calling the server', async () => {
    render();
    await screen.findByText('Midnight Raga Live');
    await userEvent.click(screen.getByRole('button', { name: '+ Add event' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByText('Name is required')).toBeInTheDocument();
    expect(screen.getByText('Event code is required')).toBeInTheDocument();
    expect(screen.getByText('Venue is required')).toBeInTheDocument();
    expect(screen.getByText('Pick a date and time')).toBeInTheDocument();
    expect(screen.getByText('Offer at least 1 seat')).toBeInTheDocument();
    expect(mocked.createEvent).not.toHaveBeenCalled();
  });

  it('shows a clear message beside the code when it is already used', async () => {
    mocked.updateEvent.mockRejectedValue(new ApiError('Event code "DSC-01" is already in use. Choose a different code.', 409, 'EVENT_CODE_TAKEN'));
    render();
    await screen.findByText('Midnight Raga Live');
    await userEvent.click(screen.getByRole('button', { name: 'Edit Midnight Raga Live' }));
    await fill('Event code', 'DSC-01');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText(/already in use/i)).toBeInTheDocument();
    expect(screen.getByLabelText('Event code')).toHaveAttribute('aria-invalid', 'true');
  });

  it('closes the panel on Discard without saving', async () => {
    render();
    await screen.findByText('Midnight Raga Live');
    await userEvent.click(screen.getByRole('button', { name: 'Edit Midnight Raga Live' }));
    await userEvent.click(screen.getByRole('button', { name: 'Discard' }));
    expect(screen.queryByRole('heading', { name: 'Edit event' })).not.toBeInTheDocument();
    expect(mocked.updateEvent).not.toHaveBeenCalled();
  });

  it('deletes an event after confirmation', async () => {
    mocked.deleteEvent.mockResolvedValue(undefined);
    render();
    await screen.findByText('Midnight Raga Live');
    await userEvent.click(screen.getByRole('button', { name: 'Delete Midnight Raga Live' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete this event?' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Yes, delete' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Event deleted');
    expect(mocked.deleteEvent).toHaveBeenCalledWith(1);
    await waitFor(() => expect(screen.queryByText('Midnight Raga Live')).not.toBeInTheDocument());
  });

  it('explains why an event could not be deleted', async () => {
    mocked.deleteEvent.mockRejectedValue(new ApiError('This event has 2 confirmed bookings. Cancel them before deleting the event.', 409, 'EVENT_HAS_BOOKINGS'));
    render();
    await screen.findByText('Midnight Raga Live');
    await userEvent.click(screen.getByRole('button', { name: 'Delete Midnight Raga Live' }));
    await userEvent.click(screen.getByRole('button', { name: 'Yes, delete' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/2 confirmed bookings/);
    expect(screen.getByText('Midnight Raga Live')).toBeInTheDocument();
  });

  it('adds seats and updates the count', async () => {
    mocked.addSeats.mockResolvedValue({ ...mrl, seatsAvailable: 96, totalSeats: 350 });
    render();
    await screen.findByText('Midnight Raga Live');
    await userEvent.click(screen.getByRole('button', { name: 'Add seats to Midnight Raga Live' }));
    const dialog = screen.getByRole('dialog', { name: 'Add seats' });
    await userEvent.clear(within(dialog).getByLabelText('Seats to add'));
    await userEvent.type(within(dialog).getByLabelText('Seats to add'), '50');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add seats' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Added 50 seats');
    expect(mocked.addSeats).toHaveBeenCalledWith(1, 50);
    expect(row('Midnight Raga Live').getByText('96 / 350')).toBeInTheDocument();
  });

  it('rejects zero seats', async () => {
    render();
    await screen.findByText('Midnight Raga Live');
    await userEvent.click(screen.getByRole('button', { name: 'Add seats to Midnight Raga Live' }));
    await userEvent.clear(screen.getByLabelText('Seats to add'));
    await userEvent.type(screen.getByLabelText('Seats to add'), '0');
    await userEvent.click(screen.getByRole('button', { name: 'Add seats' }));
    expect(screen.getByText('Add at least 1 seat')).toBeInTheDocument();
    expect(mocked.addSeats).not.toHaveBeenCalled();
  });
});
