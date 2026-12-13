import { FormEvent, useState } from 'react';
import type { EventItem } from '../types';
import { formatEventDate, formatPrice, pluralize } from '../lib/format';
import { hasStarted, isSoldOut } from '../lib/eventState';
import { Button } from './Button';
import { CategoryTag } from './CategoryTag';
import { Modal } from './Modal';

interface Props {
  event: EventItem;
  onClose: () => void;
  /** Should reject with an Error (message is shown to the person) if booking fails. */
  onConfirm: (tickets: number) => Promise<void>;
  now?: Date;
}

const STEP = 'grid h-11 w-11 place-items-center rounded-xl border border-ink text-xl font-bold hover:bg-ink/5 disabled:cursor-not-allowed disabled:border-line disabled:text-line disabled:hover:bg-transparent';

export function BookModal({ event, onClose, onConfirm, now = new Date() }: Props) {
  const [chosen, setChosen] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // If seats were taken while this dialog was open, never show more tickets than remain.
  const tickets = Math.min(chosen, Math.max(1, event.seatsAvailable));
  const soldOut = isSoldOut(event);
  const started = hasStarted(event, now);
  const blocked = soldOut || started;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (submitting || blocked) return;
    setError(null);
    setSubmitting(true);
    try {
      await onConfirm(tickets);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'We could not complete that booking. Please try again.');
      setSubmitting(false);
    }
  }

  return (
    <Modal labelledBy="book-title" onClose={onClose}>
      <form onSubmit={submit}>
        <CategoryTag category={event.category} />
        <h2 id="book-title" className="mt-3 font-display text-3xl font-bold leading-tight">{event.name}</h2>
        <p className="mt-1 text-ink-soft">{`${event.venue} · ${formatEventDate(event.dateTime)}`}</p>

        <div className="my-5 flex items-center justify-between gap-4 border-y border-dashed border-line py-4">
          <p className="font-bold" id="tickets-label">How many tickets?</p>
          <div className="flex items-center gap-3" role="group" aria-labelledby="tickets-label">
            <button type="button" className={STEP} aria-label="Decrease tickets" disabled={tickets <= 1 || blocked} onClick={() => setChosen(tickets - 1)}>−</button>
            <output data-testid="ticket-count" aria-live="polite" className="w-8 text-center font-display text-3xl font-bold">{tickets}</output>
            <button type="button" className={STEP} aria-label="Increase tickets" disabled={tickets >= event.seatsAvailable || blocked} onClick={() => setChosen(tickets + 1)}>+</button>
          </div>
        </div>

        <div className="flex items-baseline justify-between text-ink-soft">
          <p>{`${formatPrice(event.price)} × ${tickets}`}</p>
          <p>{`${pluralize(event.seatsAvailable, 'seat')} left`}</p>
        </div>
        <div className="mt-2 flex items-baseline justify-between">
          <p className="font-bold">Total</p>
          <p data-testid="total" className="font-display text-4xl font-bold">{formatPrice(event.price * tickets)}</p>
        </div>

        {soldOut && <p className="mt-4 font-bold text-vermilion-700">This event is sold out.</p>}
        {!soldOut && started && <p className="mt-4 font-bold text-vermilion-700">This event has already started.</p>}
        {error && <p role="alert" className="mt-4 rounded-lg bg-vermilion-600/10 px-3 py-2 font-medium text-vermilion-700">{error}</p>}

        <div className="mt-6 grid grid-cols-[1fr_1.4fr] gap-3">
          <Button variant="outline" onClick={onClose}>Not now</Button>
          <Button type="submit" disabled={blocked || submitting}>{submitting ? 'Booking…' : 'Confirm booking'}</Button>
        </div>
      </form>
    </Modal>
  );
}
