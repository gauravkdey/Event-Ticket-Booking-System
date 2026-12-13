import request from 'supertest';
import { createTestApp } from '../helpers/test-app';
import { DEMO_ADMIN, DEMO_USER, seedIfEmpty } from '../../src/db/seed';

describe('seedIfEmpty', () => {
  let ctx: Awaited<ReturnType<typeof createTestApp>>;
  beforeAll(async () => { ctx = await createTestApp(); });
  afterAll(async () => { await ctx.close(); });

  it('creates demo accounts, upcoming events and sample bookings on an empty database', async () => {
    expect(await seedIfEmpty(ctx.prisma, { bcryptRounds: 4 })).toBe(true);
    expect(await ctx.prisma.user.count()).toBe(2);
    expect(await ctx.prisma.event.count()).toBeGreaterThanOrEqual(5);
    const past = await ctx.prisma.event.count({ where: { dateTime: { lt: new Date() } } });
    expect(past).toBe(0);
    expect(await ctx.prisma.booking.count()).toBeGreaterThan(0);
  });

  it('lets the seeded admin and user log in with their documented roles', async () => {
    const admin = await request(ctx.app).post('/api/auth/login').send(DEMO_ADMIN);
    const user = await request(ctx.app).post('/api/auth/login').send(DEMO_USER);
    expect(admin.body.user.role).toBe('ADMIN');
    expect(user.body.user.role).toBe('USER');
  });

  it('does nothing when data already exists', async () => {
    expect(await seedIfEmpty(ctx.prisma, { bcryptRounds: 4 })).toBe(false);
    expect(await ctx.prisma.user.count()).toBe(2);
  });
});
