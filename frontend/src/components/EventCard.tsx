import type { EventItem } from '../types';
import { formatEventDate, formatPrice } from '../lib/format';
import { hasStarted, isSoldOut } from '../lib/eventState';
import { Button } from './Button';
import { CategoryTag } from './CategoryTag';
import { SeatsMeter } from './SeatsMeter';

interface Props {
  event: EventItem;
  onBook: (event: EventItem) => void;
  /** Injectable for tests; defaults to the current time. */
  now?: Date;
}

const NOTCH = 'absolute h-5 w-5 rounded-full border border-edge bg-cream';

/** An event drawn as a ticket: details on the left, a perforated edge, then the price stub on the right. */
export function EventCard({ event, onBook, now = new Date() }: Props) {
  const soldOut = isSoldOut(event);
  const started = hasStarted(event, now);
  const disabled = soldOut || started;

  return (
    <article className="relative grid grid-cols-[1fr_auto] overflow-hidden rounded-2xl border border-edge bg-paper shadow-[0_6px_0_0_var(--color-edge)]">
      <div className="relative min-w-0 p-5 sm:p-6">
        <CategoryTag category={event.category} />
        <h3 className="mt-3 font-display text-2xl font-bold leading-tight">{event.name}</h3>
        <p className="mt-1 text-ink-soft">{event.venue}</p>
        <p className="text-ink-soft">{formatEventDate(event.dateTime)}</p>
        <div className="mt-4">
          <SeatsMeter event={event} />
        </div>
        {soldOut && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-9 right-3 -rotate-[8deg] rounded border-[3px] border-vermilion-600 bg-paper/80 px-2 py-0.5 font-display text-base font-black uppercase tracking-widest text-vermilion-600 [animation:stamp-in_.35s_ease-out_both] sm:right-4 sm:text-xl"
          >
            Sold out
          </span>
        )}
      </div>

      {/* The stub: dashed perforation on its left edge with a notch at each end */}
      <div className="relative flex w-32 flex-col items-center justify-center gap-1 border-l-2 border-dashed border-line px-3 py-5 text-center sm:w-40">
        <span aria-hidden="true" className={`${NOTCH} -left-[11px] -top-2.5`} />
        <span aria-hidden="true" className={`${NOTCH} -bottom-2.5 -left-[11px]`} />
        <p className={`font-display text-2xl font-bold ${soldOut ? 'text-ink-soft line-through' : ''}`}>{formatPrice(event.price)}</p>
        <p className="text-sm text-ink-soft">per ticket</p>
        <Button
          className="mt-2 w-full"
          disabled={disabled}
          onClick={() => onBook(event)}
          aria-label={disabled ? undefined : `Book ${event.name}`}
        >
          {soldOut ? 'Sold out' : started ? 'Started' : 'Book'}
        </Button>
      </div>
    </article>
  );
}
