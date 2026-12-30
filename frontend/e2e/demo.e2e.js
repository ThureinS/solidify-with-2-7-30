import { expect, test } from '@playwright/test';
import { expectGoodPage, pressOnCard } from './helpers';

const PAGES = [
  ['/', 'Today'],
  ['/notes', 'All notes'],
  ['/notes/new', 'Add a note'],
  ['/calendar', 'Calendar'],
  ['/how-it-works', 'How it works'],
  ['/design-system', 'Design system'],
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

  await pressOnCard(show);
  await expectGoodPage(page);
  await pressOnCard(remembered);
  await expect(page.getByRole('button', { name: 'Undo' })).toBeVisible();

  while (await card.isVisible()) {
    // A note without a question shows its text and the two answers at once.
    if (await show.isVisible()) await pressOnCard(show);
    await pressOnCard(remembered);
  }
  await expect(page.getByRole('heading', { name: 'Done for today' })).toBeVisible();
  await expectGoodPage(page);
});

test('a double click turns the card but does not answer it', async ({ page }) => {
  await page.goto('/');
  const show = page.getByRole('button', { name: 'Show my note' });
  await expect(show).toBeVisible();
  await page.waitForTimeout(450);
  await show.dblclick();
  await expect(page.getByRole('button', { name: 'Remembered' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Undo' })).toBeHidden();
});

test('a sample note opens from the list', async ({ page }) => {
  await page.goto('/notes');
  await page.getByRole('main').getByRole('list').getByRole('link').first().click();
  await expect(page.getByRole('button', { name: 'Start over' })).toBeVisible();
  await expectGoodPage(page);
});

test('the label of a field moves onto the frame and back', async ({ page }) => {
  await page.goto('/notes/new');
  const field = page.getByLabel('What did you learn?');
  const label = page.getByText('What did you learn?');
  const distance = async () => (await label.boundingBox()).y - (await field.boundingBox()).y;

  await expect.poll(distance, 'empty: inside the field').toBeGreaterThan(5);
  await field.focus();
  await expect.poll(distance, 'focus: on the frame').toBeLessThan(0);
  await field.fill('Water boils at 100 degrees.');
  await page.getByLabel('The question it answers').focus();
  await expect.poll(distance, 'a text: still on the frame').toBeLessThan(0);
  await field.fill('');
  await field.blur();
  await expect.poll(distance, 'empty again: inside').toBeGreaterThan(5);
});

test('a wrong field says what is wrong and gets the focus', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Sign in' }).click();
  const email = page.getByLabel('Email');
  await email.fill('no address');
  await page.getByRole('main').getByRole('button', { name: 'Sign in' }).click();
  await expect(email).toBeFocused();
  await expect(email).toHaveAccessibleDescription(/^Enter an email address/);
  await expectGoodPage(page);
});
