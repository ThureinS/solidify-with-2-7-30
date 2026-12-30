import { expect, test } from '@playwright/test';
import { expectGoodPage, openTab, pressOnCard, signIn } from './helpers';

// The two accounts of prisma/seed.js.
const SEEDED = ['demo@example.com', 'Demo1234'];
const ADMIN = ['admin@example.com', 'Admin1234'];

test('a new account: add a note, answer it, undo, delete, sign out', async ({ page }, { project }) => {
  await page.goto('/create-account');
  await page.getByLabel('Email').fill(`${project.name}-${Date.now()}@example.com`);
  await page.getByLabel('Password').fill('Test1234');
  await page.getByRole('main').getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('heading', { name: 'Add your first note' })).toBeVisible();
  await expectGoodPage(page);

  await page.getByRole('link', { name: 'Add a note' }).click();
  await page.getByLabel('What did you learn?').fill('Water boils at 100 degrees at sea level.');
  await page.getByLabel('The question it answers').fill('When does water boil?');
  await page.getByRole('main').getByRole('button', { name: 'Add' }).first().click();
  await expect(page.getByText(/^Added for/)).toBeVisible();
  await expectGoodPage(page);

  await openTab(page, 'All notes');
  await page.getByRole('link', { name: 'When does water boil?' }).click();
  // With adaptive dates a note waits for its first answer today.
  await page.getByRole('button', { name: 'Use adaptive dates' }).click();
  await page.getByRole('button', { name: 'Answer it now' }).click();
  await pressOnCard(page.getByRole('button', { name: 'Show my note' }));
  await pressOnCard(page.getByRole('button', { name: 'Remembered' }));
  await expect(page.getByRole('heading', { name: 'Done for today' })).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('button', { name: 'Remembered' })).toBeVisible();
  await pressOnCard(page.getByRole('button', { name: 'Remembered' }));
  await expect(page.getByRole('heading', { name: 'Done for today' })).toBeVisible();

  // After a refresh everything comes from the server.
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Done for today' })).toBeVisible();
  await openTab(page, 'All notes');
  await page.getByRole('link', { name: 'When does water boil?' }).click();
  await expect(page.getByRole('heading', { name: 'Chance that you remember it' })).toBeVisible();
  await expectGoodPage(page);

  await page.getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByRole('heading', { name: 'This note is gone' })).toBeVisible();

  await page.getByRole('link', { name: 'Account', exact: true }).click();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('link', { name: /Create account|Sign up/ })).toBeVisible();
});

test('every page of an account with a history', async ({ page }) => {
  await signIn(page, ...SEEDED);
  await expect(page.getByRole('region', { name: 'Review' })).toBeVisible();
  await expectGoodPage(page);

  await openTab(page, 'All notes');
  await expect(page.getByRole('main').getByRole('list').getByRole('link').first()).toBeVisible();
  await expectGoodPage(page);

  await openTab(page, 'Calendar');
  await expect(page.getByRole('heading', { name: 'Calendar' })).toBeVisible();
  await expectGoodPage(page);

  await page.getByRole('link', { name: 'Account', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Account' })).toBeVisible();
  await expectGoodPage(page);

  await page.getByLabel('Current password').fill('Wrong1234');
  await page.getByLabel('New password', { exact: true }).fill('Test5678');
  await page.getByLabel('New password again').fill('Test5678');
  await page.getByRole('button', { name: 'Change password' }).click();
  await expect(page.getByLabel('Current password')).toHaveAccessibleDescription('Current password is incorrect.');
  await expect(page.getByLabel('Current password')).toBeFocused();

  await page.getByRole('link', { name: 'Statistics' }).click();
  await page.getByText('All weeks as a table').click();
  await expect(page.getByRole('table')).toBeVisible();
  await expectGoodPage(page);
});

test('an admin sees the users and is asked before a suspend', async ({ page }) => {
  await signIn(page, ...ADMIN);
  await page.getByRole('link', { name: 'Account', exact: true }).click();
  await page.getByRole('link', { name: 'Users' }).click();
  await page.getByLabel('Search by email').fill('nobody');
  await expect(page.getByText('No account matches.')).toBeVisible();
  await page.getByLabel('Search by email').fill('ALICE');
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(1);
  await page.getByRole('button', { name: 'Suspend alice@example.com' }).click();
  await expect(page.getByRole('dialog', { name: 'Suspend this account?' })).toBeVisible();
  await expectGoodPage(page);
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expectGoodPage(page);
});

test('when the session ends by itself, the page says so', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('token', 'too.old.now'));
  await page.goto('/notes');
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  await expect(page.getByText(/^Your session has ended/)).toBeVisible();
  await page.getByRole('link', { name: 'Keep using the demo' }).click();
  await expect(page.getByRole('region', { name: 'Review' })).toBeVisible();
});
