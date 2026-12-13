import request from 'supertest';
import { createTestApp } from '../helpers/test-app';
import { bearer, createAdmin, registerUser } from '../helpers/auth-helpers';
import { daysFromNow, makeEvent } from '../helpers/event-helpers';

describe('Bookings API', () => {
  let ctx: Awaited<ReturnType<typeof createTestApp>>;
  let admin: { token: string };
  let alice: Awaited<ReturnType<typeof registerUser>>;
  let bob: Awaited<ReturnType<typeof registerUser>>;

  beforeAll(async () => {
    ctx = await createTestApp();
    admin = await createAdmin(ctx.app, ctx.prisma);
    alice = await registerUser(ctx.app);
    bob = await registerUser(ctx.app);
  });
  afterAll(async () => { await ctx.close(); });
  beforeEach(async () => {
    await ctx.prisma.booking.deleteMany();
    await ctx.prisma.event.deleteMany();
  });

  const book = (eventId: number, token: string, body: unknown) =>
    request(ctx.app).post(`/api/events/${eventId}/book`).set(bearer(token)).send(body as object);
  const seatsLeft = async (id: number) => (await ctx.prisma.event.findUniqueOrThrow({ where: { id } })).seatsAvailable;

  describe('POST /api/events/:id/book', () => {
    it('books tickets, stores the total at the current price and takes the seats', async () => {
      const ev = await makeEvent(ctx.prisma, { price: 1499, seatsAvailable: 46, totalSeats: 300 });
      const res = await book(ev.id, alice.token, { tickets: 2 });
      expect(res.status).toBe(201);
      expect(res.body.booking).toMatchObject({ eventId: ev.id, tickets: 2, totalPrice: 2998, status: 'CONFIRMED' });
      expect(res.body.booking.bookedAt).toBeDefined();
      expect(res.body.booking.event).toMatchObject({ id: ev.id, name: ev.name });
      expect(await seatsLeft(ev.id)).toBe(44);
    });

    it('keeps the booked price even if the admin changes the ticket price later', async () => {
      const ev = await makeEvent(ctx.prisma, { price: 500 });
      await book(ev.id, alice.token, { tickets: 2 });
      await request(ctx.app).put(`/api/events/${ev.id}`).set(bearer(admin.token)).send({ price: 900 });
      const mine = await request(ctx.app).get('/api/bookings/me').set(bearer(alice.token));
      expect(mine.body.bookings[0].totalPrice).toBe(1000);
    });

    it('lets someone take every remaining seat', async () => {
      const ev = await makeEvent(ctx.prisma, { seatsAvailable: 3 });
      expect((await book(ev.id, alice.token, { tickets: 3 })).status).toBe(201);
      expect(await seatsLeft(ev.id)).toBe(0);
    });

    it('requires login and an existing event', async () => {
      const ev = await makeEvent(ctx.prisma);
      expect((await request(ctx.app).post(`/api/events/${ev.id}/book`).send({ tickets: 1 })).status).toBe(401);
      expect((await book(999999, alice.token, { tickets: 1 })).status).toBe(404);
    });

    it.each([
      ['zero', { tickets: 0 }],
      ['negative', { tickets: -2 }],
      ['fractional', { tickets: 1.5 }],
      ['a string', { tickets: '2' }],
      ['null', { tickets: null }],
      ['missing', {}],
    ])('rejects tickets that are %s and leaves the seats alone', async (_label, body) => {
      const ev = await makeEvent(ctx.prisma, { seatsAvailable: 10 });
      const res = await book(ev.id, alice.token, body);
      expect(res.status).toBe(400);
      expect(res.body.error.details.map((d: { path: string }) => d.path)).toContain('tickets');
      expect(await seatsLeft(ev.id)).toBe(10);
      expect(await ctx.prisma.booking.count()).toBe(0);
    });

    it('rejects more tickets than seats left, saying how many remain, and changes nothing', async () => {
      const ev = await makeEvent(ctx.prisma, { seatsAvailable: 3 });
      const res = await book(ev.id, alice.token, { tickets: 4 });
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('INSUFFICIENT_SEATS');
      expect(res.body.error.message).toBe('Only 3 seats left');
      expect(await seatsLeft(ev.id)).toBe(3);
      expect(await ctx.prisma.booking.count()).toBe(0);
    });

    it('says sold out when no seats remain', async () => {
      const ev = await makeEvent(ctx.prisma, { seatsAvailable: 0, totalSeats: 50 });
      const res = await book(ev.id, alice.token, { tickets: 1 });
      expect(res.status).toBe(409);
      expect(res.body.error.message).toBe('This event is sold out');
    });

    it('refuses to book an event that has already started', async () => {
      const ev = await makeEvent(ctx.prisma, { dateTime: daysFromNow(-1), seatsAvailable: 10 });
      const res = await book(ev.id, alice.token, { tickets: 1 });
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EVENT_STARTED');
      expect(await seatsLeft(ev.id)).toBe(10);
    });
  });

  describe('concurrency: no overselling', () => {
    it('lets exactly 5 of 20 simultaneous single-ticket bookings through when 5 seats are left', async () => {
      const ev = await makeEvent(ctx.prisma, { seatsAvailable: 5, totalSeats: 5 });
      const results = await Promise.all(
        Array.from({ length: 20 }, (_, i) => book(ev.id, i % 2 ? alice.token : bob.token, { tickets: 1 })),
      );
      const ok = results.filter((r) => r.status === 201).length;
      const rejected = results.filter((r) => r.status === 409).length;
      expect(ok).toBe(5);
      expect(rejected).toBe(15);
      expect(await seatsLeft(ev.id)).toBe(0);
      const confirmed = await ctx.prisma.booking.aggregate({ where: { eventId: ev.id, status: 'CONFIRMED' }, _sum: { tickets: true } });
      expect(confirmed._sum.tickets).toBe(5);
    });

    it('never lets seats go negative when larger bookings compete', async () => {
      const ev = await makeEvent(ctx.prisma, { seatsAvailable: 10, totalSeats: 10 });
      const results = await Promise.all(Array.from({ length: 8 }, () => book(ev.id, alice.token, { tickets: 3 })));
      const ok = results.filter((r) => r.status === 201).length;
      expect(ok).toBe(3); // 3 x 3 = 9 tickets, the 10th seat can never fit another group of 3
      const left = await seatsLeft(ev.id);
      expect(left).toBe(1);
      const confirmed = await ctx.prisma.booking.aggregate({ where: { eventId: ev.id, status: 'CONFIRMED' }, _sum: { tickets: true } });
      expect(left + (confirmed._sum.tickets ?? 0)).toBe(10);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('lets an admin add seats to sale and to capacity', async () => {
      const ev = await makeEvent(ctx.prisma, { seatsAvailable: 0, totalSeats: 100 });
      const res = await request(ctx.app).post(`/api/events/${ev.id}/add-seats`).set(bearer(admin.token)).send({ seats: 50 });
      expect(res.status).toBe(200);
      expect(res.body.event).toMatchObject({ seatsAvailable: 50, totalSeats: 150 });
    });

    it('does not lose updates when admins add seats at the same time', async () => {
      const ev = await makeEvent(ctx.prisma, { seatsAvailable: 0, totalSeats: 0 });
      await Promise.all(Array.from({ length: 10 }, () => request(ctx.app).post(`/api/events/${ev.id}/add-seats`).set(bearer(admin.token)).send({ seats: 5 })));
      expect(await seatsLeft(ev.id)).toBe(50);
    });

    it('is admin only', async () => {
      const ev = await makeEvent(ctx.prisma);
      expect((await request(ctx.app).post(`/api/events/${ev.id}/add-seats`).set(bearer(alice.token)).send({ seats: 5 })).status).toBe(403);
      expect((await request(ctx.app).post(`/api/events/${ev.id}/add-seats`).send({ seats: 5 })).status).toBe(401);
    });

    it.each([[0], [-5], [2.5], ['7'], [null]])('rejects seats = %p', async (seats) => {
      const ev = await makeEvent(ctx.prisma, { seatsAvailable: 10 });
      const res = await request(ctx.app).post(`/api/events/${ev.id}/add-seats`).set(bearer(admin.token)).send({ seats });
      expect(res.status).toBe(400);
      expect(await seatsLeft(ev.id)).toBe(10);
    });

    it('returns 404 for an unknown event', async () => {
      expect((await request(ctx.app).post('/api/events/999999/add-seats').set(bearer(admin.token)).send({ seats: 5 })).status).toBe(404);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('lists only my bookings, newest first, with event details', async () => {
      const ev = await makeEvent(ctx.prisma);
      const first = await book(ev.id, alice.token, { tickets: 1 });
      const second = await book(ev.id, alice.token, { tickets: 2 });
      await book(ev.id, bob.token, { tickets: 1 });
      const res = await request(ctx.app).get('/api/bookings/me').set(bearer(alice.token));
      expect(res.status).toBe(200);
      expect(res.body.bookings.map((b: { id: number }) => b.id)).toEqual([second.body.booking.id, first.body.booking.id]);
      expect(res.body.bookings[0].event).toMatchObject({ name: ev.name, venue: ev.venue, category: 'CONCERT' });
    });

    it('is empty for a new user and requires login', async () => {
      const carol = await registerUser(ctx.app);
      expect((await request(ctx.app).get('/api/bookings/me').set(bearer(carol.token))).body.bookings).toEqual([]);
      expect((await request(ctx.app).get('/api/bookings/me')).status).toBe(401);
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    const cancel = (id: number, token: string) => request(ctx.app).post(`/api/bookings/${id}/cancel`).set(bearer(token));

    it('lets the owner cancel, returning the seats', async () => {
      const ev = await makeEvent(ctx.prisma, { seatsAvailable: 10 });
      const { body } = await book(ev.id, alice.token, { tickets: 4 });
      expect(await seatsLeft(ev.id)).toBe(6);
      const res = await cancel(body.booking.id, alice.token);
      expect(res.status).toBe(200);
      expect(res.body.booking).toMatchObject({ status: 'CANCELLED' });
      expect(res.body.booking.cancelledAt).toBeDefined();
      expect(await seatsLeft(ev.id)).toBe(10);
    });

    it('frees the seats so somebody else can book them', async () => {
      const ev = await makeEvent(ctx.prisma, { seatsAvailable: 2 });
      const { body } = await book(ev.id, alice.token, { tickets: 2 });
      expect((await book(ev.id, bob.token, { tickets: 1 })).status).toBe(409);
      await cancel(body.booking.id, alice.token);
      expect((await book(ev.id, bob.token, { tickets: 2 })).status).toBe(201);
    });

    it('forbids cancelling someone else\'s booking, even for an admin', async () => {
      const ev = await makeEvent(ctx.prisma, { seatsAvailable: 10 });
      const { body } = await book(ev.id, alice.token, { tickets: 2 });
      expect((await cancel(body.booking.id, bob.token)).status).toBe(403);
      expect((await cancel(body.booking.id, admin.token)).status).toBe(403);
      expect((await ctx.prisma.booking.findUniqueOrThrow({ where: { id: body.booking.id } })).status).toBe('CONFIRMED');
      expect(await seatsLeft(ev.id)).toBe(8);
    });

    it('rejects a second cancel and returns the seats only once', async () => {
      const ev = await makeEvent(ctx.prisma, { seatsAvailable: 10 });
      const { body } = await book(ev.id, alice.token, { tickets: 3 });
      await cancel(body.booking.id, alice.token);
      const again = await cancel(body.booking.id, alice.token);
      expect(again.status).toBe(409);
      expect(again.body.error.code).toBe('ALREADY_CANCELLED');
      expect(await seatsLeft(ev.id)).toBe(10);
    });

    it('returns the seats once even when two cancels arrive together', async () => {
      const ev = await makeEvent(ctx.prisma, { seatsAvailable: 10 });
      const { body } = await book(ev.id, alice.token, { tickets: 3 });
      const results = await Promise.all([cancel(body.booking.id, alice.token), cancel(body.booking.id, alice.token), cancel(body.booking.id, alice.token)]);
      expect(results.map((r) => r.status).sort()).toEqual([200, 409, 409]);
      expect(await seatsLeft(ev.id)).toBe(10);
    });

    it('refuses to cancel once the event has started', async () => {
      const ev = await makeEvent(ctx.prisma, { seatsAvailable: 10 });
      const { body } = await book(ev.id, alice.token, { tickets: 2 });
      await ctx.prisma.event.update({ where: { id: ev.id }, data: { dateTime: daysFromNow(-0.01) } });
      const res = await cancel(body.booking.id, alice.token);
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EVENT_STARTED');
      expect(await seatsLeft(ev.id)).toBe(8);
    });

    it('handles unknown bookings, bad ids and missing login', async () => {
      expect((await cancel(999999, alice.token)).status).toBe(404);
      expect((await cancel('abc' as unknown as number, alice.token)).status).toBe(400);
      expect((await request(ctx.app).post('/api/bookings/1/cancel')).status).toBe(401);
    });
  });
});
