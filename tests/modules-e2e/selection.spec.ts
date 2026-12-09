import { expect, test } from '@playwright/test';

test('explicit enabled modules determine navigation, home and direct routes for admin', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Administrator Full access/ }).click();
  await expect(page).toHaveURL(/#\/activity$/);
  await expect(page.getByRole('heading', { name: 'Activity log', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Overview', exact: true })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Users', exact: true })).toHaveCount(0);
  await page.getByRole('link', { name: 'Access overview', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Access overview', exact: true })).toBeVisible();
  const row = page.getByRole('row').filter({ hasText: 'Manage users' });
  await expect(row.getByRole('cell').nth(0)).toHaveText('Allowed');
  await expect(row.getByRole('cell').nth(1)).toHaveText('Not allowed');
  await page.goto('/#/users');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to workspace' }).click();
  await expect(page).toHaveURL(/#\/activity$/);
});

test('viewer cannot access enabled admin module directly or via navigation', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Viewer Read-only/ }).click();
  await expect(page).toHaveURL(/#\/activity$/);
  await expect(page.getByRole('link', { name: 'Access overview', exact: true })).toHaveCount(0);
  await page.goto('/#/access');
  await expect(page.getByRole('heading', { name: 'Access denied', exact: true })).toBeVisible();
  await expect(page.getByRole('table')).toHaveCount(0);
  await page.getByRole('link', { name: 'Back to workspace' }).click();
  await expect(page).toHaveURL(/#\/activity$/);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Activity log', exact: true })).toBeVisible();
});
