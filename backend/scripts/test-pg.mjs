// Runs the backend test suite against a real PostgreSQL server.
// Usage: npm run test:pg            (uses postgresql://stub:stub@localhost:5432/postgres)
//        TEST_DATABASE_URL=postgresql://user:pass@host:5432/postgres npm run test:pg
// The role needs permission to CREATE DATABASE; each test file gets and then drops its own database.
import { spawnSync } from 'node:child_process';

const url = process.env.TEST_DATABASE_URL ?? 'postgresql://stub:stub@localhost:5432/postgres';
const run = (cmd, args, env = {}) => spawnSync(cmd, args, { stdio: 'inherit', shell: true, env: { ...process.env, ...env } }).status ?? 1;

if (run('node', ['scripts/prisma-generate.mjs', '--provider=postgresql'])) process.exit(1);
const status = run('npx', ['jest', ...process.argv.slice(2)], { TEST_DATABASE_URL: url });
// leave the generated client in SQLite mode again so plain `npm test` / `npm run dev` work
run('node', ['scripts/prisma-generate.mjs']);
process.exit(status);
