import { execSync } from 'node:child_process';

// Runs once before all database tests. It creates the database when it does
// not exist yet and applies every migration.
export default function migrate({ config }) {
  execSync('npx prisma migrate deploy', { env: { ...process.env, ...config.env }, stdio: 'pipe' });
}
