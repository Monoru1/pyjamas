import { test, expect } from '@playwright/test';

test('Christmas party visitors can contact the shop on desktop and mobile', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));

  await page.goto('/fete-de-noel');
  const party = page.locator('main');
  await expect(party.getByRole('heading', { name: 'La fête de Noël de La Maison des Pyjamas' })).toBeVisible();
  await expect(party.getByText('Dress code :', { exact: true })).toBeVisible();
  await expect(party.getByRole('link', { name: 'Écrire sur WhatsApp' }))
    .toHaveAttribute('href', /^https:\/\/wa\.me\/229\d{10}$/);
  await expect(party.locator('form')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});
