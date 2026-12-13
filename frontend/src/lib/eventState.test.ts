import { canBook, canCancel, hasStarted, isSoldOut, seatsStatus } from './eventState';
import { AFTER_EVENT, BEFORE_EVENT, makeBooking, makeEvent } from '../test/fixtures';

describe('event state rules', () => {
  it('knows when an event has started (exactly at start counts as started)', () => {
    const event = makeEvent();
    expect(hasStarted(event, BEFORE_EVENT)).toBe(false);
    expect(hasStarted(event, new Date(event.dateTime))).toBe(true);
    expect(hasStarted(event, AFTER_EVENT)).toBe(true);
  });

  it('knows when an event is sold out', () => {
    expect(isSoldOut(makeEvent({ seatsAvailable: 0 }))).toBe(true);
    expect(isSoldOut(makeEvent({ seatsAvailable: 1 }))).toBe(false);
  });

  it('allows booking only when seats remain and the event has not started', () => {
    expect(canBook(makeEvent(), BEFORE_EVENT)).toBe(true);
    expect(canBook(makeEvent({ seatsAvailable: 0 }), BEFORE_EVENT)).toBe(false);
    expect(canBook(makeEvent(), AFTER_EVENT)).toBe(false);
  });

  describe('seatsStatus', () => {
    it('is "plenty" above a quarter of capacity', () => {
      expect(seatsStatus(makeEvent({ seatsAvailable: 186, totalSeats: 300 }))).toMatchObject({ level: 'plenty', label: '186 seats left' });
    });
    it('is "low" at or under a quarter, with a nudge', () => {
      expect(seatsStatus(makeEvent({ seatsAvailable: 46, totalSeats: 300 }))).toMatchObject({ level: 'low', label: '46 seats left, going fast' });
      expect(seatsStatus(makeEvent({ seatsAvailable: 1, totalSeats: 300 })).label).toBe('1 seat left, going fast');
    });
    it('is "none" when sold out', () => {
      expect(seatsStatus(makeEvent({ seatsAvailable: 0, totalSeats: 500 }))).toMatchObject({ level: 'none', label: 'No seats left', percent: 0 });
    });
    it('reports the fill percentage and never exceeds 100', () => {
      expect(seatsStatus(makeEvent({ seatsAvailable: 120, totalSeats: 150 })).percent).toBe(80);
      expect(seatsStatus(makeEvent({ seatsAvailable: 10, totalSeats: 5 })).percent).toBe(100);
    });
  });

  describe('canCancel', () => {
    it('allows cancelling a confirmed booking before the event starts', () => {
      expect(canCancel(makeBooking(), BEFORE_EVENT)).toBe(true);
    });
    it('blocks cancelling once the event has started', () => {
      expect(canCancel(makeBooking(), AFTER_EVENT)).toBe(false);
    });
    it('blocks cancelling an already cancelled booking', () => {
      expect(canCancel(makeBooking({ status: 'CANCELLED' }), BEFORE_EVENT)).toBe(false);
    });
  });
});
