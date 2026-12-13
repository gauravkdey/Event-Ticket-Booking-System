import { Booking as BookingRow, Event as EventRow, Prisma, PrismaClient } from '@prisma/client';
import {
  BookingRecord,
  BookingRepository,
  BookingStatus,
  BookingTx,
  BookingWithEvent,
  NewBooking,
  toEventSummary,
} from './booking.repository';
import { EventRecord } from './event.repository';
import { toEventRecord } from './prisma-event.repository';

const toBooking = (row: BookingRow): BookingRecord => ({
  id: row.id,
  userId: row.userId,
  eventId: row.eventId,
  tickets: row.tickets,
  totalPrice: row.totalPrice,
  bookedAt: row.bookedAt,
  status: row.status as BookingStatus,
  cancelledAt: row.cancelledAt,
});

const toBookingWithEvent = (row: BookingRow & { event: EventRow }): BookingWithEvent => ({
  ...toBooking(row),
  event: toEventSummary(toEventRecord(row.event)),
});

class PrismaBookingTx implements BookingTx {
  constructor(private readonly tx: Prisma.TransactionClient) {}

  async findEvent(id: number): Promise<EventRecord | null> {
    const row = await this.tx.event.findUnique({ where: { id } });
    return row ? toEventRecord(row) : null;
  }

  async reserveSeats(eventId: number, tickets: number): Promise<EventRecord | null> {
    // One UPDATE ... WHERE seatsAvailable >= tickets. The database checks and decrements in the same
    // statement, so two requests can never both take the last seats.
    const { count } = await this.tx.event.updateMany({
      where: { id: eventId, seatsAvailable: { gte: tickets } },
      data: { seatsAvailable: { decrement: tickets } },
    });
    return count === 0 ? null : this.findEvent(eventId);
  }

  async releaseSeats(eventId: number, tickets: number): Promise<void> {
    await this.tx.event.update({ where: { id: eventId }, data: { seatsAvailable: { increment: tickets } } });
  }

  async createBooking(data: NewBooking): Promise<BookingRecord> {
    return toBooking(await this.tx.booking.create({ data: { ...data, status: 'CONFIRMED' } }));
  }

  async findBooking(id: number): Promise<BookingWithEvent | null> {
    const row = await this.tx.booking.findUnique({ where: { id }, include: { event: true } });
    return row ? toBookingWithEvent(row) : null;
  }

  async markCancelled(id: number, at: Date): Promise<BookingRecord | null> {
    // Conditional on status, so of several simultaneous cancels only one can succeed.
    const { count } = await this.tx.booking.updateMany({
      where: { id, status: 'CONFIRMED' },
      data: { status: 'CANCELLED', cancelledAt: at },
    });
    if (count === 0) return null;
    return toBooking(await this.tx.booking.findUniqueOrThrow({ where: { id } }));
  }
}

export class PrismaBookingRepository implements BookingRepository {
  constructor(private readonly prisma: PrismaClient) {}

  runInTransaction<T>(work: (tx: BookingTx) => Promise<T>): Promise<T> {
    return this.prisma.$transaction((tx) => work(new PrismaBookingTx(tx)), { maxWait: 20_000, timeout: 20_000 });
  }

  async findByUser(userId: number): Promise<BookingWithEvent[]> {
    const rows = await this.prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: [{ bookedAt: 'desc' }, { id: 'desc' }],
    });
    return rows.map(toBookingWithEvent);
  }
}
