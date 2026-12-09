import { expect, test } from '@playwright/test';
test('anonymous route redirects to login and admin CRUD persists', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/#/users');
  await expect(page.getByRole('heading', { name: 'Choose a demo account' })).toBeVisible();
  await page.getByRole('button', { name: /Administrator Full access/ }).click();
  await expect(page.getByRole('heading', { name: /Welcome back/ })).toBeVisible();
  await page.getByRole('link', { name: 'Users', exact: true }).click();
  await page.getByRole('button', { name: 'Add user' }).click();
  await page.getByLabel('Name', { exact: true }).fill('Test Person');
  await page.getByLabel('Email', { exact: true }).fill('test.person@example.test');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.getByRole('textbox', { name: 'Search users…' }).fill('test.person');
  await expect(page.getByText('test.person@example.test')).toBeVisible();
  await page.reload();
  await page.getByRole('textbox', { name: 'Search users…' }).fill('test.person');
  await page.getByRole('button', { name: 'Edit Test Person' }).click();
  await page.getByLabel('Name', { exact: true }).fill('Updated Person');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Updated Person', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Delete Updated Person' }).click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page.getByText('No matching users')).toBeVisible();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { name: 'Choose a demo account' })).toBeVisible();
  expect(errors).toEqual([]);
});
test('viewer cannot mutate records; settings support dark and RTL', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Viewer Read-only/ }).click();
  await page.getByRole('link', { name: 'Users', exact: true }).click();
  await expect(page.getByText('Read-only', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add user' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'Dark', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'العربية', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});
test('mobile navigation does not create document overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: /Administrator Full access/ }).click();
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page.getByRole('link', { name: 'Users', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Users', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Open navigation' })).toHaveAttribute(
    'aria-expanded',
    'false',
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
