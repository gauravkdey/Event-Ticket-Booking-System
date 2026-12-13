import type { Booking, EventInput, EventItem, SearchParams, User } from '../types';

const TOKEN_KEY = 'stub.token';

export const tokenStore = {
  get: (): string | null => {
    try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
  },
  set: (token: string) => {
    try { localStorage.setItem(TOKEN_KEY, token); } catch { /* storage blocked: stay logged in for this tab only */ }
  },
  clear: () => {
    try { localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ }
  },
};

/** An error response from the API, with a friendly message and field-level details when present. */
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: string,
    public readonly details: { path: string; message: string }[] = [],
  ) {
    super(message);
    this.name = 'ApiError';
  }

  /** { eventCode: "Event code ... already in use", price: "..." } for showing messages beside inputs. */
  get fieldErrors(): Record<string, string> {
    const fields: Record<string, string> = {};
    for (const d of this.details) if (d.path && !fields[d.path]) fields[d.path] = d.message;
    if (this.code === 'EVENT_CODE_TAKEN') fields.eventCode = this.message;
    return fields;
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {};
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let response: Response;
  try {
    response = await fetch(`/api${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError('Could not reach the server. Check your connection and try again.', 0, 'NETWORK');
  }

  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = data?.error ?? {};
    if (response.status === 401 && token) window.dispatchEvent(new Event('stub:unauthorized'));
    throw new ApiError(error.message ?? 'Something went wrong. Please try again.', response.status, error.code ?? 'UNKNOWN', error.details);
  }
  return data as T;
}

const toQuery = (params: SearchParams): string => {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') query.set(key, String(value));
  }
  const text = query.toString();
  return text ? `?${text}` : '';
};

export const api = {
  login: (email: string, password: string) => request<{ token: string; user: User }>('POST', '/auth/login', { email, password }),
  register: (name: string, email: string, password: string) => request<{ token: string; user: User }>('POST', '/auth/register', { name, email, password }),
  me: () => request<{ user: User }>('GET', '/auth/me').then((r) => r.user),

  searchEvents: (params: SearchParams = {}) => request<{ events: EventItem[] }>('GET', `/events/search${toQuery(params)}`).then((r) => r.events),
  adminEvents: () => request<{ events: EventItem[] }>('GET', '/admin/events').then((r) => r.events),
  createEvent: (input: EventInput) => request<{ event: EventItem }>('POST', '/events', input).then((r) => r.event),
  updateEvent: (id: number, input: Partial<EventInput>) => request<{ event: EventItem }>('PUT', `/events/${id}`, input).then((r) => r.event),
  deleteEvent: (id: number) => request<void>('DELETE', `/events/${id}`),
  addSeats: (id: number, seats: number) => request<{ event: EventItem }>('POST', `/events/${id}/add-seats`, { seats }).then((r) => r.event),

  book: (eventId: number, tickets: number) => request<{ booking: Booking }>('POST', `/events/${eventId}/book`, { tickets }).then((r) => r.booking),
  myBookings: () => request<{ bookings: Booking[] }>('GET', '/bookings/me').then((r) => r.bookings),
  cancelBooking: (id: number) => request<{ booking: Booking }>('POST', `/bookings/${id}/cancel`).then((r) => r.booking),
};
