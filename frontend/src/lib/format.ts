/** Intl in newer Node/browsers puts a narrow no-break space before AM/PM; normalise it to a normal space. */
const normaliseSpaces = (text: string) => text.replace(/[\u202f\u00a0]/g, ' ');

export const formatPrice = (rupees: number): string => `₹${new Intl.NumberFormat('en-IN').format(rupees)}`;

function dayParts(iso: string) {
  const parts = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).formatToParts(new Date(iso));
  const pick = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return { weekday: pick('weekday'), day: pick('day'), month: pick('month') };
}

/** "Sun 20 Dec · 7:30 PM", in the viewer's own time zone. */
export function formatEventDate(iso: string): string {
  const { weekday, day, month } = dayParts(iso);
  const time = normaliseSpaces(new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(iso)));
  return `${weekday} ${day} ${month} · ${time}`;
}

/** "20 Dec" */
export function formatShortDate(iso: string): string {
  const { day, month } = dayParts(iso);
  return `${day} ${month}`;
}

export const pluralize = (count: number, noun: string): string => `${count} ${noun}${count === 1 ? '' : 's'}`;

const pad = (n: number) => String(n).padStart(2, '0');

/** ISO string -> value for <input type="datetime-local"> (local time, no zone). */
export function toDateTimeLocal(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Value from <input type="datetime-local"> (read as local time) -> ISO string. */
export const fromDateTimeLocal = (value: string): string => new Date(value).toISOString();
