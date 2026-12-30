import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';

// axe finds missing names, too little contrast, wrong roles and more. It does
// not find everything: someone still has to try the pages with a keyboard and
// a screen reader.
export async function expectGoodPage(page) {
  // A colour in the middle of a transition is not the real one.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target).join(', ')}`)).toEqual([]);

  const tooWide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(tooWide, 'the page scrolls sideways').toBeLessThanOrEqual(0);
}

// A new card takes no press in its first moment, because of double clicks
// (FIRST_MOMENT_MS in ReviewCard.jsx).
export async function pressOnCard(button) {
  await expect(button).toBeVisible();
  await button.page().waitForTimeout(450);
  await button.click();
}

export async function signIn(page, email, password) {
  await page.goto('/sign-in');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('main').getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('link', { name: 'Account', exact: true })).toBeVisible();
}

export function openTab(page, name) {
  return page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name }).click();
}
