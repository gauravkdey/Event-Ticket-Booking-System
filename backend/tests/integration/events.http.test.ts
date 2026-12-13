import request from 'supertest';
import { createTestApp } from '../helpers/test-app';
import { bearer, createAdmin, registerUser } from '../helpers/auth-helpers';
import { daysFromNow, eventBody, makeEvent } from '../helpers/event-helpers';

describe('Events API', () => {
  let ctx: Awaited<ReturnType<typeof createTestApp>>;
  let admin: { token: string };
  let user: { token: string };

  beforeAll(async () => {
    ctx = await createTestApp();
    admin = await createAdmin(ctx.app, ctx.prisma);
    user = await registerUser(ctx.app);
  });
  afterAll(async () => { await ctx.close(); });
  beforeEach(async () => {
    await ctx.prisma.booking.deleteMany();
    await ctx.prisma.event.deleteMany();
  });

  describe('POST /api/events', () => {
    it('lets an admin create an event; capacity equals the seats on offer', async () => {
      const res = await request(ctx.app).post('/api/events').set(bearer(admin.token)).send(eventBody({ eventCode: 'sfn-01' }));
      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({ eventCode: 'SFN-01', name: 'Sufi Nights', price: 799, seatsAvailable: 120, totalSeats: 120 });
      expect(typeof res.body.event.id).toBe('number');
    });

    it('rejects anonymous callers (401) and normal users (403)', async () => {
      expect((await request(ctx.app).post('/api/events').send(eventBody())).status).toBe(401);
      expect((await request(ctx.app).post('/api/events').set(bearer(user.token)).send(eventBody())).status).toBe(403);
    });

    it('returns a clear 409 when the event code is already used', async () => {
      await request(ctx.app).post('/api/events').set(bearer(admin.token)).send(eventBody({ eventCode: 'DUP-1' }));
      const res = await request(ctx.app).post('/api/events').set(bearer(admin.token)).send(eventBody({ eventCode: 'dup-1' }));
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EVENT_CODE_TAKEN');
      expect(res.body.error.message).toContain('DUP-1');
    });

    it.each([
      ['missing name', { name: '' }, 'name'],
      ['negative price', { price: -5 }, 'price'],
      ['fractional price', { price: 10.5 }, 'price'],
      ['zero seats', { seatsAvailable: 0 }, 'seatsAvailable'],
      ['unknown category', { category: 'CIRCUS' }, 'category'],
      ['date in the past', { dateTime: daysFromNow(-1).toISOString() }, 'dateTime'],
      ['unparseable date', { dateTime: 'next friday' }, 'dateTime'],
    ])('rejects %s with a 400 naming the field', async (_label, patch, field) => {
      const res = await request(ctx.app).post('/api/events').set(bearer(admin.token)).send(eventBody(patch));
      expect(res.status).toBe(400);
      expect(res.body.error.details.map((d: { path: string }) => d.path)).toContain(field);
    });
  });

  describe('GET /api/events', () => {
    it('lists only upcoming events, soonest first, and is public', async () => {
      await makeEvent(ctx.prisma, { name: 'Later', dateTime: daysFromNow(20) });
      await makeEvent(ctx.prisma, { name: 'Sooner', dateTime: daysFromNow(2) });
      await makeEvent(ctx.prisma, { name: 'Already over', dateTime: daysFromNow(-3) });
      const res = await request(ctx.app).get('/api/events');
      expect(res.status).toBe(200);
      expect(res.body.events.map((e: { name: string }) => e.name)).toEqual(['Sooner', 'Later']);
    });

    it('returns an empty list when nothing is on', async () => {
      const res = await request(ctx.app).get('/api/events');
      expect(res.body.events).toEqual([]);
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      await makeEvent(ctx.prisma, { name: 'Midnight Raga Live', venue: 'Sunset Arena', category: 'CONCERT', price: 1499, dateTime: daysFromNow(5) });
      await makeEvent(ctx.prisma, { name: 'DevSummit Chandigarh', venue: 'Convention Centre', category: 'CONFERENCE', price: 899, dateTime: daysFromNow(30) });
      await makeEvent(ctx.prisma, { name: 'Premier Cup Final', venue: 'Sector 16 Stadium', category: 'SPORTS', price: 499, dateTime: daysFromNow(15) });
      await makeEvent(ctx.prisma, { name: 'Old Final', venue: 'Sector 16 Stadium', category: 'SPORTS', price: 300, dateTime: daysFromNow(-10) });
    });
    const names = (res: request.Response) => res.body.events.map((e: { name: string }) => e.name);

    it('filters by name, case-insensitively and partially', async () => {
      expect(names(await request(ctx.app).get('/api/events/search?name=RAGA'))).toEqual(['Midnight Raga Live']);
    });
    it('filters by venue', async () => {
      expect(names(await request(ctx.app).get('/api/events/search?venue=stadium'))).toEqual(['Premier Cup Final']);
    });
    it('filters by category', async () => {
      expect(names(await request(ctx.app).get('/api/events/search?category=CONFERENCE'))).toEqual(['DevSummit Chandigarh']);
    });
    it('free-text q matches name, venue or category', async () => {
      expect(names(await request(ctx.app).get('/api/events/search?q=sunset'))).toEqual(['Midnight Raga Live']);
      expect(names(await request(ctx.app).get('/api/events/search?q=sports'))).toEqual(['Premier Cup Final']);
    });
    it('filters by price range (inclusive)', async () => {
      expect(names(await request(ctx.app).get('/api/events/search?minPrice=500&maxPrice=900'))).toEqual(['DevSummit Chandigarh']);
      expect(names(await request(ctx.app).get('/api/events/search?maxPrice=499'))).toEqual(['Premier Cup Final']);
    });
    it('filters by date range', async () => {
      const from = daysFromNow(10).toISOString();
      const to = daysFromNow(20).toISOString();
      expect(names(await request(ctx.app).get(`/api/events/search?from=${from}&to=${to}`))).toEqual(['Premier Cup Final']);
    });
    it('combines filters', async () => {
      expect(names(await request(ctx.app).get('/api/events/search?category=SPORTS&maxPrice=1000&venue=sector'))).toEqual(['Premier Cup Final']);
    });
    it('hides past events unless includePast=true', async () => {
      expect(names(await request(ctx.app).get('/api/events/search?name=final'))).toEqual(['Premier Cup Final']);
      expect((names(await request(ctx.app).get('/api/events/search?name=final&includePast=true'))).sort()).toEqual(['Old Final', 'Premier Cup Final']);
    });
    it('treats blank filters as absent', async () => {
      expect((await request(ctx.app).get('/api/events/search?name=&category=&minPrice=')).body.events).toHaveLength(3);
    });
    it('returns an empty list when nothing matches', async () => {
      expect((await request(ctx.app).get('/api/events/search?name=zzzz')).body.events).toEqual([]);
    });
    it('rejects inverted ranges and bad values with 400', async () => {
      expect((await request(ctx.app).get('/api/events/search?minPrice=900&maxPrice=100')).status).toBe(400);
      expect((await request(ctx.app).get(`/api/events/search?from=${daysFromNow(5).toISOString()}&to=${daysFromNow(1).toISOString()}`)).status).toBe(400);
      expect((await request(ctx.app).get('/api/events/search?minPrice=abc')).status).toBe(400);
      expect((await request(ctx.app).get('/api/events/search?category=CIRCUS')).status).toBe(400);
    });
  });

  describe('PUT /api/events/:id', () => {
    it('lets an admin update details', async () => {
      const ev = await makeEvent(ctx.prisma);
      const res = await request(ctx.app).put(`/api/events/${ev.id}`).set(bearer(admin.token)).send({ name: 'Renamed', price: 999 });
      expect(res.status).toBe(200);
      expect(res.body.event).toMatchObject({ id: ev.id, name: 'Renamed', price: 999 });
    });

    it('allows re-saving the same code but returns 409 when another event owns it', async () => {
      const a = await makeEvent(ctx.prisma, { eventCode: 'AAA-1' });
      await makeEvent(ctx.prisma, { eventCode: 'BBB-1' });
      expect((await request(ctx.app).put(`/api/events/${a.id}`).set(bearer(admin.token)).send({ eventCode: 'aaa-1' })).status).toBe(200);
      const clash = await request(ctx.app).put(`/api/events/${a.id}`).set(bearer(admin.token)).send({ eventCode: 'BBB-1' });
      expect(clash.status).toBe(409);
      expect(clash.body.error.code).toBe('EVENT_CODE_TAKEN');
    });

    it('cannot change seat counts (use add-seats) even if sent', async () => {
      const ev = await makeEvent(ctx.prisma, { seatsAvailable: 10 });
      await request(ctx.app).put(`/api/events/${ev.id}`).set(bearer(admin.token)).send({ name: 'Same seats', seatsAvailable: 9999 });
      expect((await ctx.prisma.event.findUnique({ where: { id: ev.id } }))!.seatsAvailable).toBe(10);
    });

    it('returns 404 for a missing event, 400 for an empty body, 403 for a user', async () => {
      const ev = await makeEvent(ctx.prisma);
      expect((await request(ctx.app).put('/api/events/999999').set(bearer(admin.token)).send({ name: 'x' })).status).toBe(404);
      expect((await request(ctx.app).put(`/api/events/${ev.id}`).set(bearer(admin.token)).send({})).status).toBe(400);
      expect((await request(ctx.app).put(`/api/events/${ev.id}`).set(bearer(user.token)).send({ name: 'x' })).status).toBe(403);
      expect((await request(ctx.app).put('/api/events/abc').set(bearer(admin.token)).send({ name: 'x' })).status).toBe(400);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('lets an admin delete an event', async () => {
      const ev = await makeEvent(ctx.prisma);
      expect((await request(ctx.app).delete(`/api/events/${ev.id}`).set(bearer(admin.token))).status).toBe(204);
      expect(await ctx.prisma.event.findUnique({ where: { id: ev.id } })).toBeNull();
    });

    it('returns 404 for a missing event and 403 for a user', async () => {
      const ev = await makeEvent(ctx.prisma);
      expect((await request(ctx.app).delete('/api/events/999999').set(bearer(admin.token))).status).toBe(404);
      expect((await request(ctx.app).delete(`/api/events/${ev.id}`).set(bearer(user.token))).status).toBe(403);
    });

    it('refuses to delete an event that still has confirmed bookings', async () => {
      const ev = await makeEvent(ctx.prisma);
      await ctx.prisma.booking.create({ data: { userId: (await ctx.prisma.user.findFirstOrThrow()).id, eventId: ev.id, tickets: 2, totalPrice: 1000 } });
      const res = await request(ctx.app).delete(`/api/events/${ev.id}`).set(bearer(admin.token));
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EVENT_HAS_BOOKINGS');
    });

    it('deletes an event whose bookings are all cancelled, along with them', async () => {
      const ev = await makeEvent(ctx.prisma);
      await ctx.prisma.booking.create({ data: { userId: (await ctx.prisma.user.findFirstOrThrow()).id, eventId: ev.id, tickets: 1, totalPrice: 500, status: 'CANCELLED' } });
      expect((await request(ctx.app).delete(`/api/events/${ev.id}`).set(bearer(admin.token))).status).toBe(204);
      expect(await ctx.prisma.booking.count({ where: { eventId: ev.id } })).toBe(0);
    });
  });

  describe('GET /api/admin/events', () => {
    it('shows admins every event, including past ones', async () => {
      await makeEvent(ctx.prisma, { name: 'Future' });
      await makeEvent(ctx.prisma, { name: 'Past', dateTime: daysFromNow(-2) });
      const res = await request(ctx.app).get('/api/admin/events').set(bearer(admin.token));
      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(2);
    });

    it('is closed to normal users', async () => {
      expect((await request(ctx.app).get('/api/admin/events').set(bearer(user.token))).status).toBe(403);
    });
  });
});
