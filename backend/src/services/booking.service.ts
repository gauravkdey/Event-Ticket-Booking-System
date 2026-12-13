import {
  BookingAlreadyCancelledError,
  EventStartedError,
  ForbiddenError,
  InsufficientSeatsError,
  NotFoundError,
  ValidationError,
} from '../errors';
import { BookingRepository, BookingWithEvent, toEventSummary } from '../repositories/booking.repository';
import { Clock } from './event.service';

export class BookingService {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly clock: Clock,
  ) {}

  /**
   * Books tickets for a user. Every check and write happens in one transaction, and the seat
   * decrement is conditional, so concurrent requests cannot oversell an event.
   */
  async book(userId: number, eventId: number, tickets: number): Promise<BookingWithEvent> {
    // Defence in depth: the HTTP layer validates too, but this rule must hold for any caller.
    if (!Number.isInteger(tickets) || tickets < 1) {
      throw new ValidationError('Tickets must be a whole number of at least 1', [
        { path: 'tickets', message: 'Tickets must be a whole number of at least 1' },
      ]);
    }

    return this.bookings.runInTransaction(async (tx) => {
      const event = await tx.findEvent(eventId);
      if (!event) throw new NotFoundError('Event');
      if (event.dateTime.getTime() <= this.clock().getTime()) throw new EventStartedError('book');

      const reserved = await tx.reserveSeats(eventId, tickets);
      if (!reserved) {
        const current = await tx.findEvent(eventId);
        throw new InsufficientSeatsError(current?.seatsAvailable ?? 0);
      }

      // The price comes from the same row we just updated, so it is the price at booking time.
      const booking = await tx.createBooking({
        userId,
        eventId,
        tickets,
        totalPrice: reserved.price * tickets,
        bookedAt: this.clock(),
      });
      return { ...booking, event: toEventSummary(reserved) };
    });
  }

  listForUser(userId: number): Promise<BookingWithEvent[]> {
    return this.bookings.findByUser(userId);
  }

  /** Only the owner may cancel, only before the event starts, and only once. */
  async cancel(userId: number, bookingId: number): Promise<BookingWithEvent> {
    return this.bookings.runInTransaction(async (tx) => {
      const booking = await tx.findBooking(bookingId);
      if (!booking) throw new NotFoundError('Booking');
      if (booking.userId !== userId) throw new ForbiddenError('You can only cancel your own bookings');
      if (booking.status === 'CANCELLED') throw new BookingAlreadyCancelledError();
      if (booking.event.dateTime.getTime() <= this.clock().getTime()) throw new EventStartedError('cancel');

      const cancelled = await tx.markCancelled(bookingId, this.clock());
      // null means another request cancelled it between our read and our write.
      if (!cancelled) throw new BookingAlreadyCancelledError();

      await tx.releaseSeats(booking.eventId, booking.tickets);
      return { ...cancelled, event: booking.event };
    });
  }
}
