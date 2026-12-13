import 'dotenv/config';
import { createApp } from './app';
import { loadConfig } from './config/env';
import { createPrismaClient } from './config/prisma';
import { ensureSchema } from './db/schema';
import { DEMO_ADMIN, DEMO_USER, seedIfEmpty } from './db/seed';

async function main() {
  const config = loadConfig();
  const prisma = createPrismaClient(config.databaseUrl);

  await ensureSchema(prisma, config.databaseUrl); // creates tables on first run, no-op afterwards
  if (config.autoSeed && (await seedIfEmpty(prisma, { bcryptRounds: config.bcryptRounds }))) {
    console.log(`Seeded demo data. Admin: ${DEMO_ADMIN.email} / ${DEMO_ADMIN.password}  User: ${DEMO_USER.email} / ${DEMO_USER.password}`);
  }

  const app = createApp({ prisma, config });
  const server = app.listen(config.port, () => {
    console.log(`Stub API listening on http://localhost:${config.port}${config.staticDir ? ' (also serving the website)' : ''}`);
  });

  const shutdown = async () => {
    server.close();
    await prisma.$disconnect();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((error) => {
  console.error('Failed to start:', error);
  process.exit(1);
});
