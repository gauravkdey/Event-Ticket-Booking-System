import request from 'supertest';
import { createTestApp } from '../helpers/test-app';
import { bearer, createAdmin, registerUser } from '../helpers/auth-helpers';

describe('Auth API', () => {
  let ctx: Awaited<ReturnType<typeof createTestApp>>;
  beforeAll(async () => { ctx = await createTestApp(); });
  afterAll(async () => { await ctx.close(); });

  it('GET /api/health responds ok', async () => {
    const res = await request(ctx.app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  describe('POST /api/auth/register', () => {
    it('creates a USER and returns a token without the password hash', async () => {
      const res = await request(ctx.app).post('/api/auth/register').send({ name: 'Asha', email: 'asha@example.com', password: 'Passw0rd!x' });
      expect(res.status).toBe(201);
      expect(res.body.user).toMatchObject({ name: 'Asha', email: 'asha@example.com', role: 'USER' });
      expect(res.body.user.passwordHash).toBeUndefined();
      expect(typeof res.body.token).toBe('string');
    });

    it('rejects a short password and a bad email with field details', async () => {
      const res = await request(ctx.app).post('/api/auth/register').send({ name: 'X', email: 'not-an-email', password: 'short' });
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      const fields = res.body.error.details.map((d: { path: string }) => d.path);
      expect(fields).toEqual(expect.arrayContaining(['email', 'password']));
    });

    it('returns 409 for a duplicate email', async () => {
      await registerUser(ctx.app, { email: 'dupe@example.com' });
      const res = await request(ctx.app).post('/api/auth/register').send({ name: 'Again', email: 'DUPE@example.com', password: 'Passw0rd!x' });
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EMAIL_TAKEN');
    });

    it('does not let a caller choose the ADMIN role', async () => {
      const res = await request(ctx.app).post('/api/auth/register').send({ name: 'Sneaky', email: 'sneaky@example.com', password: 'Passw0rd!x', role: 'ADMIN' });
      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('USER');
    });

    it('lets exactly one of two simultaneous sign-ups with the same email win', async () => {
      const body = { name: 'Race', email: 'race@example.com', password: 'Passw0rd!x' };
      const results = await Promise.all([request(ctx.app).post('/api/auth/register').send(body), request(ctx.app).post('/api/auth/register').send(body)]);
      expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    });
  });

  describe('POST /api/auth/login', () => {
    it('returns a token for valid credentials', async () => {
      const { credentials } = await registerUser(ctx.app);
      const res = await request(ctx.app).post('/api/auth/login').send({ email: credentials.email, password: credentials.password });
      expect(res.status).toBe(200);
      expect(typeof res.body.token).toBe('string');
      expect(res.body.user.email).toBe(credentials.email);
    });

    it('returns 401 for a wrong password', async () => {
      const { credentials } = await registerUser(ctx.app);
      const res = await request(ctx.app).post('/api/auth/login').send({ email: credentials.email, password: 'wrong-password' });
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    });

    it('returns 400 when the body is empty', async () => {
      const res = await request(ctx.app).post('/api/auth/login').send({});
      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/auth/me and the auth middleware', () => {
    it('returns the profile for a valid token', async () => {
      const { token, user } = await registerUser(ctx.app);
      const res = await request(ctx.app).get('/api/auth/me').set(bearer(token));
      expect(res.status).toBe(200);
      expect(res.body.user.id).toBe(user.id);
    });

    it('returns 401 without a token', async () => {
      expect((await request(ctx.app).get('/api/auth/me')).status).toBe(401);
    });

    it('returns 401 for a malformed token', async () => {
      expect((await request(ctx.app).get('/api/auth/me').set(bearer('garbage'))).status).toBe(401);
    });

    it('treats a token for a deleted user as unauthorised', async () => {
      const { token, user } = await registerUser(ctx.app);
      await ctx.prisma.user.delete({ where: { id: user.id } });
      expect((await request(ctx.app).get('/api/auth/me').set(bearer(token))).status).toBe(401);
    });

    it('reports admin role from a seeded admin', async () => {
      const admin = await createAdmin(ctx.app, ctx.prisma);
      const res = await request(ctx.app).get('/api/auth/me').set(bearer(admin.token));
      expect(res.body.user.role).toBe('ADMIN');
    });
  });

  it('returns a JSON 404 for unknown API routes', async () => {
    const res = await request(ctx.app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
