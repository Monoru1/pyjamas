import { test, expect } from '@playwright/test';

test('admin invitation requires an explicit action and refuses a malformed token', async ({ page }) => {
  const verifications: string[] = [];
  page.on('request', request => {
    if (new URL(request.url()).pathname === '/auth/v1/verify') verifications.push(request.method());
  });
  const response = await page.goto('/auth/invitation#token_hash=expired-test');
  expect(response?.headers()['referrer-policy']).toBe('no-referrer');
  const accept = page.getByRole('button', { name: 'Accepter l’invitation' });
  await expect(accept).toBeVisible();
  expect(verifications).toEqual([]);
  await accept.click();
  await expect(page.getByRole('alert').filter({ hasText: 'Invitation invalide ou expirée' })).toBeVisible();
  expect(verifications).toEqual([]);
});
