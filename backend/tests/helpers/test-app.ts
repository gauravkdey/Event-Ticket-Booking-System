import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PrismaClient } from '@prisma/client';
import { Client } from 'pg';
import { createPrismaClient } from '../../src/config/prisma';
import { ensureSchema } from '../../src/db/schema';
import { loadConfig } from '../../src/config/env';
import { createApp } from '../../src/app';

/**
 * Builds the real Express app on a throw-away database so every test file is isolated.
 * Default: a temporary SQLite file. If TEST_DATABASE_URL points at a PostgreSQL server
 * (see `npm run test:pg`), each test file gets its own temporary Postgres database instead.
 */
async function provisionDatabase(): Promise<{ url: string; drop: () => Promise<void> }> {
  const adminUrl = process.env.TEST_DATABASE_URL;
  if (adminUrl) {
    const name = `stub_test_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const withAdmin = async (sql: string) => {
      const admin = new Client({ connectionString: adminUrl });
      await admin.connect();
      try { await admin.query(sql); } finally { await admin.end(); }
    };
    await withAdmin(`CREATE DATABASE ${name}`);
    const url = new URL(adminUrl);
    url.pathname = `/${name}`;
    return { url: url.toString(), drop: () => withAdmin(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`) };
  }
  const dir = mkdtempSync(join(tmpdir(), 'stub-test-'));
  return { url: `file:${join(dir, 'test.db')}`, drop: async () => rmSync(dir, { recursive: true, force: true }) };
}

export async function createTestApp(clock: () => Date = () => new Date(), extraEnv: Record<string, string> = {}) {
  const database = await provisionDatabase();
  const config = loadConfig({ NODE_ENV: 'test', DATABASE_URL: database.url, JWT_SECRET: 'test-secret', BCRYPT_ROUNDS: '4', ...extraEnv });
  const prisma: PrismaClient = createPrismaClient(database.url);
  await ensureSchema(prisma, database.url);
  const app = createApp({ prisma, config, clock });
  return {
    app,
    prisma,
    config,
    async close() {
      await prisma.$disconnect();
      await database.drop();
    },
  };
}
