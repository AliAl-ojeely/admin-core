import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
async function enter(page: Page, role: 'Administrator' | 'Viewer' = 'Administrator') {
  await page.goto('./#/users');
  await page
    .getByRole('button', {
      name: new RegExp(role + (role === 'Administrator' ? ' Full access' : ' Read-only')),
    })
    .click();
  await page.getByRole('link', { name: 'Users', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Users', exact: true })).toBeVisible();
}
async function add(page: Page) {
  await page.getByRole('button', { name: 'Add user' }).click();
  await page.getByLabel('Name', { exact: true }).fill('Public Example');
  await page.getByLabel('Email', { exact: true }).fill('public.example@example.test');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.getByRole('textbox', { name: 'Search users…' }).fill('public.example');
  await expect(page.getByText('public.example@example.test')).toBeVisible();
}
test('public artifact loads at a static subpath without REST or inherited deployment settings', async ({
  page,
}) => {
  const unexpected: string[] = [];
  const errors: string[] = [];
  page.on('request', (request) => {
    if (
      !request.url().startsWith('http://127.0.0.1:4177/admin-core/') ||
      request.resourceType() === 'fetch' ||
      request.resourceType() === 'xhr'
    )
      unexpected.push(request.url());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  await enter(page);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page).toHaveTitle('AdminCore');
  await expect(page.getByRole('link', { name: 'Access overview' })).toBeVisible();
  await page.getByRole('link', { name: 'Overview', exact: true }).click();
  await expect(page.getByTestId('joined-chart')).toBeVisible();
  await expect(page.getByTestId('roles-chart')).toBeVisible();
  expect(unexpected).toEqual([]);
  expect(errors).toEqual([]);
});
test('record changes survive reload but independently opened tabs are isolated; reset is confirmed', async ({
  page,
  context,
}) => {
  await enter(page);
  await add(page);
  await page.reload();
  await page.getByRole('textbox', { name: 'Search users…' }).fill('public.example');
  await expect(page.getByText('public.example@example.test')).toBeVisible();
  const other = await context.newPage();
  try {
    await enter(other);
    await other.getByRole('textbox', { name: 'Search users…' }).fill('public.example');
    await expect(other.getByText('No matching users')).toBeVisible();
    await page.getByRole('link', { name: 'Settings' }).click();
    await page.getByRole('button', { name: 'Reset sample data' }).click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Cancel', exact: true })
      .last()
      .click();
    await page.getByRole('link', { name: 'Users' }).click();
    await page.getByRole('textbox', { name: 'Search users…' }).fill('public.example');
    await expect(page.getByText('public.example@example.test')).toBeVisible();
    await page.getByRole('link', { name: 'Settings' }).click();
    await page.getByRole('button', { name: 'Reset sample data' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Reset sample data' }).click();
    await expect(page.getByText('Sample data restored.')).toBeVisible();
    await page.getByRole('link', { name: 'Users' }).click();
    await page.getByRole('textbox', { name: 'Search users…' }).fill('public.example');
    await expect(page.getByText('No matching users')).toBeVisible();
    expect(await page.evaluate(() => localStorage.length)).toBe(0);
  } finally {
    await other.close();
  }
});
test('viewer cannot reset or mutate sample records', async ({ page }) => {
  await enter(page, 'Viewer');
  await expect(page.getByRole('button', { name: 'Add user' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Settings' }).click();
  await expect(page.getByRole('heading', { name: 'Public demo' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Reset sample data' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Access overview' })).toHaveCount(0);
});
