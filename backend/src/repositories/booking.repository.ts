import { EventRecord } from './event.repository';

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface BookingRecord {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  bookedAt: Date;
  status: BookingStatus;
  cancelledAt: Date | null;
}

export type NewBooking = Pick<BookingRecord, 'userId' | 'eventId' | 'tickets' | 'totalPrice' | 'bookedAt'>;

export type EventSummary = Pick<EventRecord, 'id' | 'eventCode' | 'name' | 'venue' | 'category' | 'dateTime'>;
export type BookingWithEvent = BookingRecord & { event: EventSummary };

/** The few event fields a booking needs to show (name, venue, date...). */
export const toEventSummary = ({ id, eventCode, name, venue, category, dateTime }: EventRecord): EventSummary => ({
  id,
  eventCode,
  name,
  venue,
  category,
  dateTime,
});

/**
 * The operations a service may perform inside ONE database transaction.
 * The seat-changing methods are single atomic statements, which is what prevents overselling.
 */
export interface BookingTx {
  findEvent(id: number): Promise<EventRecord | null>;
  /** Takes seats only if enough remain. Returns the event after the change, or null when there were not enough. */
  reserveSeats(eventId: number, tickets: number): Promise<EventRecord | null>;
  releaseSeats(eventId: number, tickets: number): Promise<void>;
  createBooking(data: NewBooking): Promise<BookingRecord>;
  findBooking(id: number): Promise<BookingWithEvent | null>;
  /** Marks a CONFIRMED booking as CANCELLED. Returns null if it was not CONFIRMED any more (already cancelled). */
  markCancelled(id: number, at: Date): Promise<BookingRecord | null>;
}

export interface BookingRepository {
  /** Runs the work atomically: if it throws, nothing is saved. */
  runInTransaction<T>(work: (tx: BookingTx) => Promise<T>): Promise<T>;
  findByUser(userId: number): Promise<BookingWithEvent[]>;
}
