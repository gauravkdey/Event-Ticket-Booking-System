/** Jest runs TypeScript through ts-jest. Every integration test file builds its own SQLite database. */
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  testTimeout: 30000,
  transform: { '^.+\\.ts$': ['ts-jest', { isolatedModules: true }] },
  collectCoverageFrom: ['src/**/*.ts', '!src/server.ts', '!src/db/seed-cli.ts', '!src/types/**'],
  coverageReporters: ['text', 'text-summary', 'html', 'lcov'],
};
