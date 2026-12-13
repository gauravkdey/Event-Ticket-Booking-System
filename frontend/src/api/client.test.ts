import { api, ApiError, tokenStore } from './client';

const respond = (status: number, body: unknown) => vi.fn().mockResolvedValue({ status, ok: status < 400, json: async () => body });

describe('api client', () => {
  afterEach(() => { vi.unstubAllGlobals(); tokenStore.clear(); });

  it('sends the bearer token and JSON body', async () => {
    const fetchMock = respond(201, { booking: { id: 1 } });
    vi.stubGlobal('fetch', fetchMock);
    tokenStore.set('abc');
    await api.book(5, 2);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/events/5/book');
    expect(init.method).toBe('POST');
    expect(init.headers.Authorization).toBe('Bearer abc');
    expect(JSON.parse(init.body)).toEqual({ tickets: 2 });
  });

  it('builds the search query and skips blank filters', async () => {
    const fetchMock = respond(200, { events: [] });
    vi.stubGlobal('fetch', fetchMock);
    await api.searchEvents({ q: 'raga', category: 'CONCERT', minPrice: 500, maxPrice: undefined, from: '' });
    expect(fetchMock.mock.calls[0][0]).toBe('/api/events/search?q=raga&category=CONCERT&minPrice=500');
  });

  it('turns an error response into an ApiError with field messages', async () => {
    vi.stubGlobal('fetch', respond(409, { error: { code: 'EVENT_CODE_TAKEN', message: 'Event code "MRL-01" is already in use.', details: undefined } }));
    const error = await api.createEvent({ eventCode: 'MRL-01', name: 'x', venue: 'y', category: 'CONCERT', dateTime: '2030-01-01T00:00:00.000Z', price: 1, seatsAvailable: 1 }).catch((e) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(409);
    expect(error.fieldErrors.eventCode).toContain('already in use');
  });

  it('maps validation details to fields', async () => {
    vi.stubGlobal('fetch', respond(400, { error: { code: 'VALIDATION_ERROR', message: 'Name is required', details: [{ path: 'name', message: 'Name is required' }] } }));
    const error = await api.updateEvent(1, { name: '' }).catch((e) => e);
    expect(error.fieldErrors).toEqual({ name: 'Name is required' });
  });

  it('gives a friendly message when the network fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    const error = await api.myBookings().catch((e) => e);
    expect(error.code).toBe('NETWORK');
    expect(error.message).toMatch(/could not reach the server/i);
  });

  it('announces an expired session so the app can log out', async () => {
    vi.stubGlobal('fetch', respond(401, { error: { code: 'UNAUTHORIZED', message: 'Your session has expired.' } }));
    const listener = vi.fn();
    window.addEventListener('stub:unauthorized', listener);
    tokenStore.set('old');
    await api.myBookings().catch(() => {});
    expect(listener).toHaveBeenCalled();
    window.removeEventListener('stub:unauthorized', listener);
  });

  it('handles 204 responses', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ status: 204, ok: true, json: async () => { throw new Error('no body'); } }));
    await expect(api.deleteEvent(3)).resolves.toBeUndefined();
  });
});
