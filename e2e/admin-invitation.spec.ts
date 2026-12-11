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

test('accepts the Supabase invitation token format on click', async ({ page }) => {
  const tokenHash = 'a'.repeat(56);
  const verifications: unknown[] = [];
  await page.route('**/auth/v1/verify', async route => {
    verifications.push(route.request().postDataJSON());
    await route.fulfill({ status: 400, json: { msg: 'Expired test fixture', error_code: 'otp_expired' } });
  });

  await page.goto(`/auth/invitation#token_hash=${tokenHash}`);
  const accept = page.getByRole('button', { name: 'Accepter l’invitation' });
  await expect(accept).toBeVisible();
  expect(verifications).toEqual([]);
  await accept.click();
  await expect(page.getByRole('alert').filter({ hasText: 'Invitation invalide ou expirée' })).toBeVisible();
  expect(verifications).toHaveLength(1);
  expect(verifications[0]).toMatchObject({ type: 'invite', token_hash: tokenHash });
});
