import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { Button } from '../components/Button';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState, ErrorState } from '../components/EmptyState';
import { RowSkeleton } from '../components/Skeleton';
import { useToast } from '../context/ToastContext';
import { canCancel } from '../lib/eventState';
import { formatEventDate, formatPrice, formatShortDate, pluralize } from '../lib/format';
import type { Booking } from '../types';

export function MyBookingsPage() {
  const toast = useToast();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [loadError, setLoadError] = useState('');
  const [cancelling, setCancelling] = useState<Booking | null>(null);

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      setBookings(await api.myBookings());
      setStatus('ready');
    } catch (error) {
      setLoadError(error instanceof ApiError ? error.message : 'We could not load your bookings.');
      setStatus('error');
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function confirmCancel() {
    if (!cancelling) return;
    const target = cancelling;
    try {
      const updated = await api.cancelBooking(target.id);
      setBookings((all) => all.map((b) => (b.id === target.id ? { ...b, ...updated, event: b.event } : b)));
      toast.success('Booking cancelled');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'We could not cancel that booking.');
    } finally {
      setCancelling(null);
    }
  }

  const now = new Date();

  return (
    <section className="pt-6 sm:pt-10">
      <h1 className="font-display text-5xl font-black sm:text-6xl">My bookings</h1>
      <p className="mt-2 text-lg text-ink-soft">Cancel anytime before the event starts.</p>

      <div className="mt-8 max-w-4xl">
        {status === 'loading' && <RowSkeleton />}
        {status === 'error' && <ErrorState message={loadError} onRetry={() => void load()} />}
        {status === 'ready' && bookings.length === 0 && (
          <EmptyState title="No bookings yet" action={<Link to="/" className="inline-flex min-h-11 items-center rounded-xl bg-vermilion-600 px-5 font-bold text-white hover:bg-vermilion-700">Browse events</Link>}>
            When you book a show, your tickets will appear here.
          </EmptyState>
        )}
        {status === 'ready' && bookings.length > 0 && (
          <ul className="space-y-5">
            {bookings.map((booking) => {
              const isCancelled = booking.status === 'CANCELLED';
              const titleId = `booking-${booking.id}`;
              return (
                <li key={booking.id}>
                  <article aria-labelledby={titleId} className={`grid grid-cols-1 overflow-hidden rounded-2xl border border-edge bg-paper shadow-[0_6px_0_0_var(--color-edge)] sm:grid-cols-[1fr_15rem] ${isCancelled ? 'opacity-75' : ''}`}>
                    <div className="p-5 sm:p-6">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${isCancelled ? 'bg-edge text-ink-soft' : 'bg-[#dcebe4] text-forest'}`}>
                          {isCancelled ? 'Cancelled' : 'Confirmed'}
                        </span>
                        <span className="text-sm text-ink-soft">{`Booked ${formatShortDate(booking.bookedAt)}`}</span>
                      </div>
                      <h2 id={titleId} className="mt-3 font-display text-2xl font-bold">{booking.event.name}</h2>
                      <p className="mt-1 text-ink-soft">{`${booking.event.venue} · ${formatEventDate(booking.event.dateTime)}`}</p>
                    </div>
                    <div className="flex flex-col justify-center gap-1 border-t-2 border-dashed border-line p-5 sm:border-l-2 sm:border-t-0">
                      <p className="text-sm text-ink-soft">{pluralize(booking.tickets, 'ticket')}</p>
                      <p className="font-display text-3xl font-bold">{formatPrice(booking.totalPrice)}</p>
                      {canCancel(booking, now) && (
                        <Button variant="outline" className="mt-2" aria-label={`Cancel booking for ${booking.event.name}`} onClick={() => setCancelling(booking)}>
                          Cancel booking
                        </Button>
                      )}
                      {isCancelled && (
                        <span aria-hidden="true" className="mt-2 inline-block w-fit -rotate-[6deg] rounded border-2 border-vermilion-600 px-2 py-0.5 text-sm font-black uppercase tracking-widest text-vermilion-600">
                          Cancelled
                        </span>
                      )}
                      {!isCancelled && !canCancel(booking, now) && <p className="mt-2 text-sm font-medium text-ink-soft">Event started</p>}
                    </div>
                  </article>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {cancelling && (
        <ConfirmDialog
          title="Cancel this booking?"
          body={`${pluralize(cancelling.tickets, 'ticket')} for ${cancelling.event.name} will be released so others can book them.`}
          confirmLabel="Yes, cancel"
          cancelLabel="Keep booking"
          danger
          onConfirm={confirmCancel}
          onCancel={() => setCancelling(null)}
        />
      )}
    </section>
  );
}
