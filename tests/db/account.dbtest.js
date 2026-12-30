import { randomUUID } from 'node:crypto';
import { afterAll, expect, it } from 'vitest';
import prisma from '../../src/lib/prisma.js';
import { listUsers } from '../../src/services/admin.service.js';
import authService from '../../src/services/auth.service.js';

const password = 'Test1234';

afterAll(async () => {
  await prisma.$disconnect();
});

it('an email with capitals is the same account as in small letters', async () => {
  const name = randomUUID();
  await authService.registerUser({ email: `Name.${name}@Example.com`, password });
  await expect(authService.loginUser({ email: `name.${name}@example.com`, password })).resolves.toBeTruthy();
  await expect(authService.loginUser({ email: `NAME.${name}@example.com`, password })).resolves.toBeTruthy();
  await expect(authService.registerUser({ email: `name.${name}@example.com`, password })).rejects.toMatchObject({
    code: 'P2002',
  });
});

it('an old account that was saved with capitals still signs in', async () => {
  const email = `Old.${randomUUID()}@Example.com`;
  const { passwordHash } = await authService.registerUser({ email: `${randomUUID()}@example.com`, password });
  await prisma.user.create({ data: { email, passwordHash } });
  await expect(authService.loginUser({ email, password })).resolves.toBeTruthy();
});

it('an admin finds an account by a part of its email', async () => {
  const name = randomUUID();
  await prisma.user.create({ data: { email: `Find_${name}@Example.com`, passwordHash: 'x' } });
  const search = async (q) => (await listUsers({ q, page: 1, limit: 20 })).total;
  expect(await search(`find_${name}`)).toBe(1);
  expect(await search(`%${name}`)).toBe(0); // % is a normal letter
});
