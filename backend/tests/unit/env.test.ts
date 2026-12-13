import { loadConfig } from '../../src/config/env';

describe('loadConfig', () => {
  it('works with no environment at all in development, so `npm run dev` needs no setup', () => {
    const config = loadConfig({});
    expect(config).toMatchObject({ nodeEnv: 'development', port: 4000, databaseUrl: 'file:./dev.db', jwtExpiresIn: '7d' });
    expect(config.jwtSecret.length).toBeGreaterThan(10);
    expect(config.autoSeed).toBe(true); // empty dev database gets demo data
  });

  it('refuses to start in production without a JWT secret', () => {
    expect(() => loadConfig({ NODE_ENV: 'production' })).toThrow(/JWT_SECRET/);
  });

  it('does not seed demo data in production unless asked to', () => {
    expect(loadConfig({ NODE_ENV: 'production', JWT_SECRET: 'x'.repeat(32) }).autoSeed).toBe(false);
    expect(loadConfig({ NODE_ENV: 'production', JWT_SECRET: 'x'.repeat(32), AUTO_SEED: 'true' }).autoSeed).toBe(true);
  });

  it('lets AUTO_SEED=false switch seeding off in development', () => {
    expect(loadConfig({ AUTO_SEED: 'false' }).autoSeed).toBe(false);
  });

  it('reads port, database and static folder from the environment', () => {
    const config = loadConfig({ PORT: '8080', DATABASE_URL: 'postgresql://u:p@db:5432/stub', STATIC_DIR: '../frontend/dist', BCRYPT_ROUNDS: '12' });
    expect(config).toMatchObject({ port: 8080, databaseUrl: 'postgresql://u:p@db:5432/stub', staticDir: '../frontend/dist', bcryptRounds: 12 });
  });
});
