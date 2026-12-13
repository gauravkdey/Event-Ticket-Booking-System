import type { EventItem } from '../types';
import { seatsStatus } from '../lib/eventState';

const FILL: Record<string, string> = { plenty: 'bg-forest', low: 'bg-mustard', none: 'bg-transparent' };

/** Bar showing how much of the venue is still free. The text label means colour is never the only signal. */
export function SeatsMeter({ event }: { event: Pick<EventItem, 'seatsAvailable' | 'totalSeats'> }) {
  const { level, percent, label } = seatsStatus(event);
  return (
    <div>
      <div
        role="meter"
        aria-label="Seats left"
        aria-valuemin={0}
        aria-valuemax={event.totalSeats}
        aria-valuenow={event.seatsAvailable}
        data-level={level}
        className="h-1.5 w-full overflow-hidden rounded-full bg-edge"
      >
        <div className={`h-full rounded-full ${FILL[level]}`} style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-2 text-sm text-ink-soft">{label}</p>
    </div>
  );
}
