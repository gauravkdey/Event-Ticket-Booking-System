import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { createTestApp } from '../helpers/test-app';

describe('serving the built website', () => {
  let ctx: Awaited<ReturnType<typeof createTestApp>>;

  beforeAll(async () => {
    const dir = mkdtempSync(join(tmpdir(), 'stub-static-'));
    mkdirSync(join(dir, 'assets'));
    writeFileSync(join(dir, 'index.html'), '<!doctype html><title>Stub</title><div id="root"></div>');
    writeFileSync(join(dir, 'assets', 'app.js'), 'console.log("hi")');
    ctx = await createTestApp(undefined, { STATIC_DIR: dir });
  });
  afterAll(async () => { await ctx.close(); });

  it('serves index.html at the root', async () => {
    const res = await request(ctx.app).get('/');
    expect(res.status).toBe(200);
    expect(res.text).toContain('<title>Stub</title>');
  });

  it('serves static assets', async () => {
    const res = await request(ctx.app).get('/assets/app.js');
    expect(res.status).toBe(200);
    expect(res.text).toContain('console.log');
  });

  it('falls back to index.html for client-side routes such as /bookings', async () => {
    const res = await request(ctx.app).get('/bookings');
    expect(res.status).toBe(200);
    expect(res.text).toContain('id="root"');
  });

  it('keeps unknown /api routes as JSON 404s', async () => {
    const res = await request(ctx.app).get('/api/missing');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('still serves the API', async () => {
    expect((await request(ctx.app).get('/api/health')).body).toEqual({ status: 'ok' });
  });
});
