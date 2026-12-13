import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { BookModal } from '../components/BookModal';
import { Button } from '../components/Button';
import { CATEGORY_LABEL } from '../components/CategoryTag';
import { Confetti } from '../components/Confetti';
import { EmptyState, ErrorState } from '../components/EmptyState';
import { EventCard } from '../components/EventCard';
import { SelectField } from '../components/Field';
import { EventCardSkeleton } from '../components/Skeleton';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { pluralize } from '../lib/format';
import { CATEGORIES, Category, EventItem, SearchParams } from '../types';

type DatePreset = 'any' | 'today' | 'week' | 'month';
type PricePreset = 'any' | 'under500' | 'mid' | 'high';

const DATE_OPTIONS: [DatePreset, string][] = [['any', 'Any date'], ['today', 'Today'], ['week', 'This week'], ['month', 'This month']];
const PRICE_OPTIONS: [PricePreset, string][] = [['any', 'Any price'], ['under500', 'Under ₹500'], ['mid', '₹500 to ₹1,000'], ['high', '₹1,000 and above']];

function dateRange(preset: DatePreset): Pick<SearchParams, 'from' | 'to'> {
  const now = new Date();
  if (preset === 'today') {
    const start = new Date(now); start.setHours(0, 0, 0, 0);
    const end = new Date(now); end.setHours(23, 59, 59, 999);
    return { from: start.toISOString(), to: end.toISOString() };
  }
  if (preset === 'week') return { from: now.toISOString(), to: new Date(now.getTime() + 7 * 86_400_000).toISOString() };
  if (preset === 'month') return { from: now.toISOString(), to: new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999).toISOString() };
  return {};
}

const PRICE_RANGE: Record<PricePreset, Pick<SearchParams, 'minPrice' | 'maxPrice'>> = {
  any: {},
  under500: { maxPrice: 499 },
  mid: { minPrice: 500, maxPrice: 1000 },
  high: { minPrice: 1000 },
};

export function HomePage() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [category, setCategory] = useState<Category | null>(null);
  const [date, setDate] = useState<DatePreset>('any');
  const [price, setPrice] = useState<PricePreset>('any');
  const [searchText, setSearchText] = useState('');
  const [query, setQuery] = useState('');

  const [events, setEvents] = useState<EventItem[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [loadError, setLoadError] = useState('');
  const [bookingId, setBookingId] = useState<number | null>(null);
  const [confetti, setConfetti] = useState(false);

  const params = useMemo<SearchParams>(
    () => ({ ...(query ? { q: query } : {}), ...(category ? { category } : {}), ...dateRange(date), ...PRICE_RANGE[price] }),
    [query, category, date, price],
  );
  const filtered = Object.keys(params).length > 0;

  // Ignore responses from older requests if filters change quickly.
  const latest = useRef(0);
  const load = useCallback(
    async (silent = false) => {
      const id = ++latest.current;
      if (!silent) setStatus('loading');
      try {
        const result = await api.searchEvents(params);
        if (id !== latest.current) return;
        setEvents(result);
        setStatus('ready');
      } catch (error) {
        if (id !== latest.current) return;
        setLoadError(error instanceof ApiError ? error.message : 'We could not load events.');
        setStatus('error');
      }
    },
    [params],
  );
  useEffect(() => {
    void load();
  }, [load]);

  const booking = events.find((e) => e.id === bookingId) ?? null;

  function openBooking(event: EventItem) {
    if (!user) return navigate('/login', { state: { from: '/' } });
    setBookingId(event.id);
  }

  async function confirmBooking(tickets: number) {
    if (!booking) return;
    try {
      await api.book(booking.id, tickets);
    } catch (error) {
      // Seats may have changed under us: refresh so the stepper reflects reality.
      if (error instanceof ApiError && error.code === 'INSUFFICIENT_SEATS') void load(true);
      throw error;
    }
    setBookingId(null);
    toast.success(`Booked ${pluralize(tickets, 'ticket')} for ${booking.name}`);
    setConfetti(true);
    void load(true);
  }

  const stopConfetti = useCallback(() => setConfetti(false), []);

  function clearFilters() {
    setCategory(null); setDate('any'); setPrice('any'); setSearchText(''); setQuery('');
  }
  function submitSearch(e: FormEvent) {
    e.preventDefault();
    setQuery(searchText.trim());
  }

  const chip = (active: boolean) =>
    `min-h-11 rounded-full border px-5 font-medium ${active ? 'border-ink bg-ink text-cream' : 'border-ink bg-transparent hover:bg-ink/5'}`;

  return (
    <>
      <section className="pt-6 sm:pt-10">
        <h1 className="font-display text-5xl font-black leading-[1.05] sm:text-7xl">
          Your next night out, <span className="italic text-vermilion-600">sorted.</span>
        </h1>
        <p className="mt-5 max-w-xl text-lg text-ink-soft">Concerts, conferences, matches and plays. Pick the show, pick your seats, done.</p>

        <form onSubmit={submitSearch} role="search" className="mt-8 flex max-w-3xl flex-col gap-3 sm:flex-row">
          <label htmlFor="search" className="sr-only">Search events</label>
          <input
            id="search"
            type="search"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search by event, venue or category"
            className="min-h-12 flex-1 rounded-xl border-2 border-ink bg-paper px-4 text-base placeholder:text-ink-soft/80"
          />
          <Button type="submit" variant="dark" size="lg">Search</Button>
        </form>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div role="group" aria-label="Category" className="flex flex-wrap gap-2">
            <button type="button" aria-pressed={category === null} className={chip(category === null)} onClick={() => setCategory(null)}>All</button>
            {CATEGORIES.map((c) => (
              <button key={c} type="button" aria-pressed={category === c} className={chip(category === c)} onClick={() => setCategory(c)}>
                {CATEGORY_LABEL[c]}
              </button>
            ))}
          </div>
          <div className="flex gap-3">
            <div className="w-40"><SelectField label="Date" hideLabel value={date} onChange={(e) => setDate(e.target.value as DatePreset)}>{DATE_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</SelectField></div>
            <div className="w-44"><SelectField label="Price" hideLabel value={price} onChange={(e) => setPrice(e.target.value as PricePreset)}>{PRICE_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</SelectField></div>
          </div>
        </div>
      </section>

      <section className="mt-10" aria-labelledby="upcoming">
        <h2 id="upcoming" className="font-display text-3xl font-bold">Upcoming events</h2>
        <div className="mt-5" aria-busy={status === 'loading'}>
          {status === 'loading' && (
            <div aria-label="Loading events" className="grid gap-6 lg:grid-cols-2">
              {Array.from({ length: 6 }, (_, i) => <EventCardSkeleton key={i} />)}
            </div>
          )}
          {status === 'error' && <ErrorState message={loadError} onRetry={() => void load()} />}
          {status === 'ready' && events.length === 0 && (
            filtered ? (
              <EmptyState title="Nothing matches those filters" action={<Button variant="outline" onClick={clearFilters}>Clear filters</Button>}>
                Try a different category, date or price, or search for something else.
              </EmptyState>
            ) : (
              <EmptyState title="No upcoming events yet">Check back soon. New shows are added all the time.</EmptyState>
            )
          )}
          {status === 'ready' && events.length > 0 && (
            <div className="grid gap-6 pb-2 lg:grid-cols-2">
              {events.map((event) => <EventCard key={event.id} event={event} onBook={openBooking} />)}
            </div>
          )}
        </div>
      </section>

      {booking && <BookModal event={booking} onClose={() => setBookingId(null)} onConfirm={confirmBooking} />}
      {confetti && <Confetti onDone={stopConfetti} />}
    </>
  );
}
