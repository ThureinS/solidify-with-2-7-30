import { defineConfig } from 'vitest/config';

// Tests that need a real Postgres: `npm run test:db`. They have their own file
// ending, so `npm test` does not run them. They write rows, so they only ever
// use a database on this computer.
const url = process.env.TEST_DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/solidify_test';
if (!['localhost', '127.0.0.1'].includes(new URL(url).hostname)) {
  throw new Error('TEST_DATABASE_URL must be a database on this computer');
}

export default defineConfig({
  test: {
    include: ['tests/**/*.dbtest.js'],
    globalSetup: './tests/db/migrate.mjs',
    // An empty REDIS_URL means: no Redis.
    env: { DATABASE_URL: url, DATABASE_URL_UNPOOLED: url, JWT_SECRET: 'only-for-tests', REDIS_URL: '' },
  },
});
