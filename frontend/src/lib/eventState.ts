import type { Booking, EventItem } from '../types';
import { pluralize } from './format';

type HasDate = { dateTime: string };

/** An event counts as started from its exact start time onward. */
export const hasStarted = (event: HasDate, now: Date = new Date()): boolean => new Date(event.dateTime).getTime() <= now.getTime();

export const isSoldOut = (event: Pick<EventItem, 'seatsAvailable'>): boolean => event.seatsAvailable <= 0;

export const canBook = (event: EventItem, now: Date = new Date()): boolean => !isSoldOut(event) && !hasStarted(event, now);

/** Cancel is offered only for confirmed bookings whose event has not started. */
export const canCancel = (booking: Booking, now: Date = new Date()): boolean => booking.status === 'CONFIRMED' && !hasStarted(booking.event, now);

export type SeatsLevel = 'plenty' | 'low' | 'none';

export interface SeatsStatus {
  level: SeatsLevel;
  /** share of capacity still available, 0-100 */
  percent: number;
  label: string;
}

const LOW_SHARE = 25;

export function seatsStatus(event: Pick<EventItem, 'seatsAvailable' | 'totalSeats'>): SeatsStatus {
  const { seatsAvailable: left, totalSeats: total } = event;
  if (left <= 0) return { level: 'none', percent: 0, label: 'No seats left' };
  const percent = total > 0 ? Math.min(100, Math.round((left / total) * 100)) : 0;
  const seats = pluralize(left, 'seat');
  return percent <= LOW_SHARE
    ? { level: 'low', percent, label: `${seats} left, going fast` }
    : { level: 'plenty', percent, label: `${seats} left` };
}
