import type { Booking, EventItem } from '../types';

export const makeEvent = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 1,
  eventCode: 'MRL-01',
  name: 'Midnight Raga Live',
  venue: 'Sunset Arena, Chandigarh',
  category: 'CONCERT',
  dateTime: '2026-12-20T14:00:00.000Z', // Sun 20 Dec, 7:30 PM IST
  price: 1499,
  seatsAvailable: 46,
  totalSeats: 300,
  ...overrides,
});

export const makeBooking = (overrides: Partial<Booking> = {}): Booking => {
  const event = makeEvent();
  return {
    id: 10,
    eventId: event.id,
    tickets: 2,
    totalPrice: 2998,
    bookedAt: '2026-12-08T10:00:00.000Z',
    status: 'CONFIRMED',
    cancelledAt: null,
    event: { id: event.id, eventCode: event.eventCode, name: event.name, venue: event.venue, category: event.category, dateTime: event.dateTime },
    ...overrides,
  };
};

export const BEFORE_EVENT = new Date('2026-12-12T00:00:00.000Z');
export const AFTER_EVENT = new Date('2026-12-21T00:00:00.000Z');
