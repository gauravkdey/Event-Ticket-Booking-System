import { PrismaClient } from '@prisma/client';

export const isPostgresUrl = (url: string): boolean => /^postgres(ql)?:\/\//.test(url);

/**
 * Builds a Prisma client for the given URL using a driver adapter:
 * PostgreSQL for postgres:// URLs, otherwise a SQLite file (used for local dev and tests).
 * Adapters are required lazily so the unused native driver is never loaded.
 */
export function createPrismaClient(databaseUrl: string): PrismaClient {
  if (isPostgresUrl(databaseUrl)) {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { PrismaPg } = require('@prisma/adapter-pg');
    return new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
  }
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { PrismaBetterSQLite3 } = require('@prisma/adapter-better-sqlite3');
  return new PrismaClient({ adapter: new PrismaBetterSQLite3({ url: databaseUrl }) });
}
