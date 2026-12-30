import { randomUUID } from 'node:crypto';
import { afterAll, expect, it } from 'vitest';
import prisma from '../../src/lib/prisma.js';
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
