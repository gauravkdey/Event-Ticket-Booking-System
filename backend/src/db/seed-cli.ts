import 'dotenv/config';
import { loadConfig } from '../config/env';
import { createPrismaClient } from '../config/prisma';
import { ensureSchema } from './schema';
import { DEMO_ADMIN, DEMO_USER, seedIfEmpty } from './seed';

async function main() {
  const config = loadConfig();
  const prisma = createPrismaClient(config.databaseUrl);
  await ensureSchema(prisma, config.databaseUrl);
  const seeded = await seedIfEmpty(prisma, { bcryptRounds: config.bcryptRounds });
  console.log(seeded ? `Seeded demo data.\n  admin: ${DEMO_ADMIN.email} / ${DEMO_ADMIN.password}\n  user:  ${DEMO_USER.email} / ${DEMO_USER.password}` : 'Database already has data. Nothing to do.');
  await prisma.$disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
