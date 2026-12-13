// Fills the datasource provider in the schema template and runs `prisma generate`.
// Provider = --provider=<name>, else derived from DATABASE_URL (.env), else sqlite.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function databaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const envFile = join(root, '.env');
  if (!existsSync(envFile)) return '';
  const line = readFileSync(envFile, 'utf8').split(/\r?\n/).find((l) => l.startsWith('DATABASE_URL='));
  return line ? line.slice('DATABASE_URL='.length).trim().replace(/^["']|["']$/g, '') : '';
}

const flag = process.argv.find((a) => a.startsWith('--provider='));
const provider = flag
  ? flag.split('=')[1]
  : /^postgres(ql)?:\/\//.test(databaseUrl())
    ? 'postgresql'
    : 'sqlite';

const template = readFileSync(join(root, 'prisma/schema.template.prisma'), 'utf8');
writeFileSync(join(root, 'prisma/schema.prisma'), template.replace('__PROVIDER__', provider));
console.log(`[prisma] provider = ${provider}`);

const result = spawnSync('npx', ['prisma', 'generate', '--schema', 'prisma/schema.prisma'], {
  cwd: root,
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, DATABASE_URL: process.env.DATABASE_URL || 'file:./dev.db' },
});
process.exit(result.status ?? 1);
