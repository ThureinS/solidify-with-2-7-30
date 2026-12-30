import process from 'node:process';
import { defineConfig, devices } from '@playwright/test';

// Browser tests: `npm run test:e2e`. They use the built front end, the real API
// and a real Postgres, so they need a database on this computer. The seed
// script empties the account demo@example.com in it.
const databaseUrl = process.env.E2E_DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/solidify_e2e';
if (!['localhost', '127.0.0.1'].includes(new URL(databaseUrl).hostname)) {
  throw new Error('E2E_DATABASE_URL must be a database on this computer');
}

// The API allows 100 requests a minute and 10 sign-ins in 15 minutes from one
// address. One size stays below both (6 sign-ins, password changes and
// sign-outs), two sizes together do not. So every size gets its own run, with
// an API that starts to count at zero: see test:e2e in package.json and the
// matrix in .github/workflows/ci.yml.

// Not the ports of the dev servers, so both can run at the same time.
// E2E_API_PORT: another port, when a different project already uses 3100.
const API_PORT = process.env.E2E_API_PORT || '3100';
const API = `http://localhost:${API_PORT}/api/v1`;
const SITE = 'http://localhost:4173';

export default defineConfig({
  testDir: './e2e',
  testMatch: '*.e2e.js',
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: { baseURL: SITE, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { browserName: 'chromium', viewport: { width: 1440, height: 900 } } },
    { name: 'phone', use: { ...devices['iPhone 14'] } }, // WebKit, the engine of Safari
  ],
  webServer: [
    {
      name: 'API',
      command: 'npx prisma migrate deploy && node prisma/seed.js && node src/server.js',
      cwd: '..',
      url: `${API}/health`,
      env: {
        DATABASE_URL: databaseUrl,
        DATABASE_URL_UNPOOLED: databaseUrl,
        JWT_SECRET: 'only-for-tests',
        CORS_ORIGIN: SITE,
        REDIS_URL: '', // no Redis
        PORT: API_PORT,
      },
    },
    {
      name: 'Site',
      command: 'npm run build && npm run preview -- --port 4173 --strictPort',
      url: SITE,
      env: { VITE_API_URL: API },
    },
  ],
});
