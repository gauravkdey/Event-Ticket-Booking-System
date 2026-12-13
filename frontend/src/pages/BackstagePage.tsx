import { FormEvent, useCallback, useEffect, useId, useState } from 'react';
import { api, ApiError } from '../api/client';
import { Button } from '../components/Button';
import { CATEGORY_LABEL } from '../components/CategoryTag';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState, ErrorState } from '../components/EmptyState';
import { SelectField, TextField } from '../components/Field';
import { Modal } from '../components/Modal';
import { RowSkeleton } from '../components/Skeleton';
import { useToast } from '../context/ToastContext';
import { formatShortDate, fromDateTimeLocal, pluralize, toDateTimeLocal } from '../lib/format';
import { CATEGORIES, Category, EventInput, EventItem } from '../types';

// ---- the add / edit form (side panel) -------------------------------------

interface FormValues { name: string; eventCode: string; venue: string; category: Category; dateTime: string; price: string; seats: string }
type FormErrors = Partial<Record<'name' | 'eventCode' | 'venue' | 'dateTime' | 'price' | 'seatsAvailable' | 'category', string>>;

const blankForm: FormValues = { name: '', eventCode: '', venue: '', category: 'CONCERT', dateTime: '', price: '', seats: '' };
const wholeNumber = (text: string) => text.trim() !== '' && /^\d+$/.test(text.trim());

function validate(values: FormValues, creating: boolean): FormErrors {
  const errors: FormErrors = {};
  if (!values.name.trim()) errors.name = 'Name is required';
  if (!values.eventCode.trim()) errors.eventCode = 'Event code is required';
  else if (!/^[A-Za-z0-9-]{2,20}$/.test(values.eventCode.trim())) errors.eventCode = 'Use letters, numbers and hyphens only';
  if (!values.venue.trim()) errors.venue = 'Venue is required';
  if (!values.dateTime) errors.dateTime = 'Pick a date and time';
  if (!wholeNumber(values.price)) errors.price = 'Enter a price in whole rupees';
  if (creating && (!wholeNumber(values.seats) || Number(values.seats) < 1)) errors.seatsAvailable = 'Offer at least 1 seat';
  return errors;
}

interface PanelProps {
  event: EventItem | null; // null = creating
  onSaved: (event: EventItem, created: boolean) => void;
  onDiscard: () => void;
}

function EventPanel({ event, onSaved, onDiscard }: PanelProps) {
  const creating = event === null;
  const headingId = useId();
  const toast = useToast();
  const [values, setValues] = useState<FormValues>(
    event ? { name: event.name, eventCode: event.eventCode, venue: event.venue, category: event.category, dateTime: toDateTimeLocal(event.dateTime), price: String(event.price), seats: '' } : blankForm,
  );
  const [errors, setErrors] = useState<FormErrors>({});
  const [busy, setBusy] = useState(false);

  const set = (field: keyof FormValues) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setValues((v) => ({ ...v, [field]: e.target.value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    const found = validate(values, creating);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const input: EventInput = {
      name: values.name.trim(),
      eventCode: values.eventCode.trim().toUpperCase(),
      venue: values.venue.trim(),
      category: values.category,
      dateTime: fromDateTimeLocal(values.dateTime),
      price: Number(values.price),
    };
    setBusy(true);
    try {
      const saved = creating ? await api.createEvent({ ...input, seatsAvailable: Number(values.seats) }) : await api.updateEvent(event.id, input);
      onSaved(saved, creating);
    } catch (error) {
      const fields = error instanceof ApiError ? error.fieldErrors : {};
      if (Object.keys(fields).length > 0) setErrors(fields as FormErrors);
      else toast.error(error instanceof Error ? error.message : 'We could not save that event.');
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate aria-labelledby={headingId} className="rounded-2xl border border-edge bg-paper p-6 shadow-[0_6px_0_0_var(--color-edge)] xl:sticky xl:top-6">
      <h2 id={headingId} className="font-display text-2xl font-bold">{creating ? 'Add event' : 'Edit event'}</h2>
      {!creating && <p className="text-ink-soft">{event.name}</p>}
      <div className="mt-4 space-y-4">
        <TextField label="Name" autoFocus value={values.name} onChange={set('name')} error={errors.name} />
        <TextField label="Event code" value={values.eventCode} onChange={set('eventCode')} error={errors.eventCode} autoCapitalize="characters" />
        <TextField label="Venue" value={values.venue} onChange={set('venue')} error={errors.venue} />
        <SelectField label="Category" value={values.category} onChange={set('category')} error={errors.category}>
          {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
        </SelectField>
        <TextField label="Date and time" type="datetime-local" value={values.dateTime} onChange={set('dateTime')} error={errors.dateTime} />
        <TextField label="Ticket price (₹)" type="number" min={0} step={1} inputMode="numeric" value={values.price} onChange={set('price')} error={errors.price} />
        {creating && <TextField label="Seats on offer" type="number" min={1} step={1} inputMode="numeric" value={values.seats} onChange={set('seats')} error={errors.seatsAvailable} />}
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <Button variant="outline" onClick={onDiscard} disabled={busy}>Discard</Button>
        <Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save'}</Button>
      </div>
    </form>
  );
}

// ---- add-seats dialog -----------------------------------------------------

function AddSeatsDialog({ event, onAdded, onClose }: { event: EventItem; onAdded: (event: EventItem, seats: number) => void; onClose: () => void }) {
  const titleId = useId();
  const toast = useToast();
  const [value, setValue] = useState('10');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!wholeNumber(value) || Number(value) < 1) return setError('Add at least 1 seat');
    setError(undefined);
    setBusy(true);
    try {
      onAdded(await api.addSeats(event.id, Number(value)), Number(value));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'We could not add seats.');
      setBusy(false);
    }
  }

  return (
    <Modal labelledBy={titleId} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <h2 id={titleId} className="font-display text-2xl font-bold">Add seats</h2>
        <p className="mt-1 text-ink-soft">{`${event.name} has ${event.seatsAvailable} of ${event.totalSeats} seats left.`}</p>
        <div className="mt-5">
          <TextField label="Seats to add" type="number" min={1} step={1} inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value)} error={error} />
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" disabled={busy}>Add seats</Button>
        </div>
      </form>
    </Modal>
  );
}

// ---- the page ---------------------------------------------------------------

type Panel = { mode: 'create' } | { mode: 'edit'; event: EventItem } | null;
const byDate = (a: EventItem, b: EventItem) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime();

export function BackstagePage() {
  const toast = useToast();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [loadError, setLoadError] = useState('');
  const [panel, setPanel] = useState<Panel>(null);
  const [deleting, setDeleting] = useState<EventItem | null>(null);
  const [addingSeatsTo, setAddingSeatsTo] = useState<EventItem | null>(null);

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      setEvents(await api.adminEvents());
      setStatus('ready');
    } catch (error) {
      setLoadError(error instanceof ApiError ? error.message : 'We could not load events.');
      setStatus('error');
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const replace = (updated: EventItem) => setEvents((all) => all.map((e) => (e.id === updated.id ? updated : e)));

  function saved(event: EventItem, created: boolean) {
    setEvents((all) => (created ? [...all, event] : all.map((e) => (e.id === event.id ? event : e))).sort(byDate));
    setPanel(null);
    toast.success(created ? 'Event added' : 'Event updated');
  }

  async function confirmDelete() {
    if (!deleting) return;
    const target = deleting;
    try {
      await api.deleteEvent(target.id);
      setEvents((all) => all.filter((e) => e.id !== target.id));
      if (panel?.mode === 'edit' && panel.event.id === target.id) setPanel(null);
      toast.success('Event deleted');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'We could not delete that event.');
    } finally {
      setDeleting(null);
    }
  }

  const th = 'whitespace-nowrap px-3 py-3 text-sm font-bold';
  const td = 'whitespace-nowrap px-3 py-4 align-middle';

  return (
    <section className="pt-6 sm:pt-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-5xl font-black sm:text-6xl">Backstage</h1>
        <Button onClick={() => setPanel({ mode: 'create' })}>+ Add event</Button>
      </div>

      <div className={`mt-8 grid items-start gap-8 ${panel ? 'xl:grid-cols-[minmax(0,1fr)_20rem]' : ''}`}>
        <div>
          {status === 'loading' && <RowSkeleton />}
          {status === 'error' && <ErrorState message={loadError} onRetry={() => void load()} />}
          {status === 'ready' && events.length === 0 && <EmptyState title="No events yet">Use “+ Add event” to put the first show on sale.</EmptyState>}
          {status === 'ready' && events.length > 0 && (
            <div className="overflow-x-auto rounded-2xl border border-edge bg-paper">
              <table className="w-full min-w-[42rem] text-left">
                <caption className="sr-only">All events</caption>
                <thead className="bg-[#f2ead9]">
                  <tr>
                    <th scope="col" className={th}>Code</th>
                    <th scope="col" className={th}>Event</th>
                    <th scope="col" className={th}>Category</th>
                    <th scope="col" className={th}>Date</th>
                    <th scope="col" className={th}>Seats</th>
                    <th scope="col" className={th}>Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-edge">
                  {events.map((event) => (
                    <tr key={event.id}>
                      <td className={`${td} text-ink-soft`}>{event.eventCode}</td>
                      <td className={`${td} min-w-[9rem] whitespace-normal font-bold`}>{event.name}</td>
                      <td className={td}>{CATEGORY_LABEL[event.category]}</td>
                      <td className={td}>{formatShortDate(event.dateTime)}</td>
                      <td className={td}>{`${event.seatsAvailable} / ${event.totalSeats}`}</td>
                      <td className={td}>
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline" aria-label={`Edit ${event.name}`} onClick={() => setPanel({ mode: 'edit', event })}>Edit</Button>
                          <Button size="sm" variant="outline" aria-label={`Add seats to ${event.name}`} onClick={() => setAddingSeatsTo(event)}>+ Seats</Button>
                          <Button size="sm" variant="danger" aria-label={`Delete ${event.name}`} onClick={() => setDeleting(event)}>Delete</Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {panel && (
          <aside aria-label="Event form">
            <EventPanel key={panel.mode === 'edit' ? panel.event.id : 'new'} event={panel.mode === 'edit' ? panel.event : null} onSaved={saved} onDiscard={() => setPanel(null)} />
          </aside>
        )}
      </div>

      {deleting && (
        <ConfirmDialog
          title="Delete this event?"
          body={`“${deleting.name}” will be removed for good. Events with confirmed bookings cannot be deleted.`}
          confirmLabel="Yes, delete"
          cancelLabel="Keep event"
          danger
          onConfirm={confirmDelete}
          onCancel={() => setDeleting(null)}
        />
      )}
      {addingSeatsTo && (
        <AddSeatsDialog
          event={addingSeatsTo}
          onClose={() => setAddingSeatsTo(null)}
          onAdded={(updated, seats) => {
            replace(updated);
            setAddingSeatsTo(null);
            toast.success(`Added ${pluralize(seats, 'seat')}`);
          }}
        />
      )}
    </section>
  );
}
