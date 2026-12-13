import { EventCategory } from '../schemas/event.schemas';

export interface EventRecord {
  id: number;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: Date;
  price: number;
  seatsAvailable: number;
  totalSeats: number;
}

export type NewEvent = Omit<EventRecord, 'id'>;
export type EventChanges = Partial<Pick<EventRecord, 'eventCode' | 'name' | 'venue' | 'category' | 'dateTime' | 'price'>>;

export interface EventFilters {
  q?: string;
  name?: string;
  venue?: string;
  category?: EventCategory;
  from?: Date;
  to?: Date;
  minPrice?: number;
  maxPrice?: number;
  /** When set, only events that start after this moment are returned. */
  startsAfter?: Date;
}

export type DeleteResult = { deleted: true } | { deleted: false; confirmedBookings: number };

export interface EventRepository {
  findAll(): Promise<EventRecord[]>;
  search(filters: EventFilters): Promise<EventRecord[]>;
  findById(id: number): Promise<EventRecord | null>;
  create(data: NewEvent): Promise<EventRecord>;
  update(id: number, changes: EventChanges): Promise<EventRecord>;
  /** Atomically increases both the seats on sale and the capacity. */
  addSeats(id: number, seats: number): Promise<EventRecord>;
  /** Deletes the event (and its cancelled bookings) unless confirmed bookings exist. */
  deleteIfNoConfirmedBookings(id: number): Promise<DeleteResult>;
}
