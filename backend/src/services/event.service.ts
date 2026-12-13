import { EventHasBookingsError, NotFoundError, ValidationError } from '../errors';
import { EventRecord, EventRepository } from '../repositories/event.repository';
import { CreateEventInput, SearchEventsInput, UpdateEventInput } from '../schemas/event.schemas';

export type Clock = () => Date;

export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly clock: Clock,
  ) {}

  /** What visitors see on the home page: events that have not started yet, soonest first. */
  listUpcoming(): Promise<EventRecord[]> {
    return this.events.search({ startsAfter: this.clock() });
  }

  /** Admin view: everything, including events that already happened. */
  listAll(): Promise<EventRecord[]> {
    return this.events.findAll();
  }

  search(filters: SearchEventsInput): Promise<EventRecord[]> {
    const { includePast, ...rest } = filters;
    return this.events.search({ ...rest, startsAfter: includePast ? undefined : this.clock() });
  }

  async create(input: CreateEventInput): Promise<EventRecord> {
    if (input.dateTime.getTime() <= this.clock().getTime()) {
      throw new ValidationError('Event date must be in the future', [
        { path: 'dateTime', message: 'Event date must be in the future' },
      ]);
    }
    const { seatsAvailable, ...rest } = input;
    // The first batch of seats is also the capacity shown on the seats-left meter.
    return this.events.create({ ...rest, seatsAvailable, totalSeats: seatsAvailable });
  }

  async update(id: number, changes: UpdateEventInput): Promise<EventRecord> {
    await this.getOrThrow(id);
    return this.events.update(id, changes);
  }

  async remove(id: number): Promise<void> {
    await this.getOrThrow(id);
    const result = await this.events.deleteIfNoConfirmedBookings(id);
    if (!result.deleted) throw new EventHasBookingsError(result.confirmedBookings);
  }

  async addSeats(id: number, seats: number): Promise<EventRecord> {
    await this.getOrThrow(id);
    return this.events.addSeats(id, seats);
  }

  private async getOrThrow(id: number): Promise<EventRecord> {
    const event = await this.events.findById(id);
    if (!event) throw new NotFoundError('Event');
    return event;
  }
}
