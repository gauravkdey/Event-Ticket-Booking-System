import { Event as EventRow, Prisma, PrismaClient } from '@prisma/client';
import { EventCodeTakenError, NotFoundError } from '../errors';
import { EventCategory } from '../schemas/event.schemas';
import { DeleteResult, EventChanges, EventFilters, EventRecord, EventRepository, NewEvent } from './event.repository';
import { isRecordNotFound, isUniqueViolation } from './prisma-errors';

export const toEventRecord = (row: EventRow): EventRecord => ({
  id: row.id,
  eventCode: row.eventCode,
  name: row.name,
  venue: row.venue,
  category: row.category as EventCategory,
  dateTime: row.dateTime,
  price: row.price,
  seatsAvailable: row.seatsAvailable,
  totalSeats: row.totalSeats,
});

export class PrismaEventRepository implements EventRepository {
  /** @param caseInsensitive true for PostgreSQL, whose `contains` is case-sensitive unless told otherwise (SQLite's already is not). */
  constructor(
    private readonly prisma: PrismaClient,
    private readonly caseInsensitive: boolean,
  ) {}

  async findAll(): Promise<EventRecord[]> {
    const rows = await this.prisma.event.findMany({ orderBy: { dateTime: 'asc' } });
    return rows.map(toEventRecord);
  }

  async search(filters: EventFilters): Promise<EventRecord[]> {
    const contains = (value: string): Prisma.StringFilter => ({
      contains: value,
      ...(this.caseInsensitive ? { mode: 'insensitive' as const } : {}),
    });

    const where: Prisma.EventWhereInput = {};
    if (filters.name) where.name = contains(filters.name);
    if (filters.venue) where.venue = contains(filters.venue);
    if (filters.category) where.category = filters.category;
    if (filters.q) {
      where.OR = [{ name: contains(filters.q) }, { venue: contains(filters.q) }, { category: contains(filters.q) }];
    }
    if (filters.startsAfter || filters.from || filters.to) {
      where.dateTime = {
        ...(filters.startsAfter ? { gt: filters.startsAfter } : {}),
        ...(filters.from ? { gte: filters.from } : {}),
        ...(filters.to ? { lte: filters.to } : {}),
      };
    }
    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
      where.price = {
        ...(filters.minPrice !== undefined ? { gte: filters.minPrice } : {}),
        ...(filters.maxPrice !== undefined ? { lte: filters.maxPrice } : {}),
      };
    }

    const rows = await this.prisma.event.findMany({ where, orderBy: { dateTime: 'asc' } });
    return rows.map(toEventRecord);
  }

  async findById(id: number): Promise<EventRecord | null> {
    const row = await this.prisma.event.findUnique({ where: { id } });
    return row ? toEventRecord(row) : null;
  }

  async create(data: NewEvent): Promise<EventRecord> {
    try {
      return toEventRecord(await this.prisma.event.create({ data }));
    } catch (error) {
      if (isUniqueViolation(error)) throw new EventCodeTakenError(data.eventCode);
      throw error;
    }
  }

  async update(id: number, changes: EventChanges): Promise<EventRecord> {
    try {
      return toEventRecord(await this.prisma.event.update({ where: { id }, data: changes }));
    } catch (error) {
      if (isUniqueViolation(error)) throw new EventCodeTakenError(changes.eventCode ?? '');
      if (isRecordNotFound(error)) throw new NotFoundError('Event');
      throw error;
    }
  }

  async addSeats(id: number, seats: number): Promise<EventRecord> {
    try {
      // One UPDATE with increments, so concurrent calls never overwrite each other.
      const row = await this.prisma.event.update({
        where: { id },
        data: { seatsAvailable: { increment: seats }, totalSeats: { increment: seats } },
      });
      return toEventRecord(row);
    } catch (error) {
      if (isRecordNotFound(error)) throw new NotFoundError('Event');
      throw error;
    }
  }

  async deleteIfNoConfirmedBookings(id: number): Promise<DeleteResult> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const confirmedBookings = await tx.booking.count({ where: { eventId: id, status: 'CONFIRMED' } });
        if (confirmedBookings > 0) return { deleted: false as const, confirmedBookings };
        await tx.booking.deleteMany({ where: { eventId: id } });
        await tx.event.delete({ where: { id } });
        return { deleted: true as const };
      });
    } catch (error) {
      if (isRecordNotFound(error)) throw new NotFoundError('Event');
      throw error;
    }
  }
}
