import { expect, test } from '@playwright/test';
import { expectGoodPage } from './helpers';

const PAGES = [
  ['/', 'Today'],
  ['/notes', 'All notes'],
  ['/notes/new', 'Add a note'],
  ['/calendar', 'Calendar'],
  ['/how-it-works', 'How it works'],
  ['/create-account', 'Create an account'],
  ['/sign-in', 'Sign in'],
];

for (const [path, name] of PAGES) {
  test(`demo page: ${name}`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expectGoodPage(page);
  });
}

test('a visitor answers all sample notes without an account', async ({ page }) => {
  await page.goto('/');
  const card = page.getByRole('region', { name: 'Review' });
  const show = card.getByRole('button', { name: 'Show my note' });
  const remembered = card.getByRole('button', { name: 'Remembered' });

  await show.click();
  await expectGoodPage(page);
  await remembered.click();
  await expect(page.getByRole('button', { name: 'Undo' })).toBeVisible();

  while (await card.isVisible()) {
    // A note without a question shows its text and the two answers at once.
    if (await show.isVisible()) await show.click();
    await remembered.click();
  }
  await expect(page.getByRole('heading', { name: 'Done for today' })).toBeVisible();
  await expectGoodPage(page);
});

test('a sample note opens from the list', async ({ page }) => {
  await page.goto('/notes');
  await page.getByRole('main').getByRole('list').getByRole('link').first().click();
  await expect(page.getByRole('button', { name: 'Start over' })).toBeVisible();
  await expectGoodPage(page);
});
