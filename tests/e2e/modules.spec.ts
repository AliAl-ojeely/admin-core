import { expect, test } from '@playwright/test';

test('activity module uses the existing provider, reusable table, real filter and CSV download', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Administrator Full access/ }).click();
  await page.getByRole('link', { name: 'Users', exact: true }).click();
  await page.getByRole('button', { name: 'Add user', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Name', { exact: true }).fill('Module Event');
  await dialog.getByLabel('Email', { exact: true }).fill('module.event@example.test');
  await dialog.getByRole('button', { name: 'Save changes', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await page.getByRole('link', { name: 'Activity log', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Activity log', exact: true })).toBeVisible();
  await expect(page.getByRole('table').locator('tbody tr').first()).toContainText('Module Event');
  await expect(page.getByRole('columnheader', { name: 'Sort by Date and time' })).toHaveAttribute(
    'aria-sort',
    'descending',
  );
  await page.getByRole('textbox', { name: 'Search activity…' }).fill('Module Event');
  await expect(page.getByRole('table').locator('tbody tr')).toHaveCount(1);
  await page.getByRole('combobox', { name: 'Action', exact: true }).click();
  await page.getByRole('option', { name: 'Deleted', exact: true }).click();
  await expect(page.getByText('No activity yet.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export CSV', exact: true }).click();
  const download = await pending;
  expect(download.suggestedFilename()).toBe('activity.csv');
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  expect(Buffer.concat(chunks).toString('utf8')).toContain('Module Event');
});

test('default opt-in access route remains disabled and unknown routes recover', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Administrator Full access/ }).click();
  await expect(page.getByRole('link', { name: 'Access overview', exact: true })).toHaveCount(0);
  await page.goto('/#/access');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to workspace' }).click();
  await expect(page.getByRole('heading', { name: /Welcome back/ })).toBeVisible();
  await page.goto('/#/not-a-module');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
});

test('activity navigation is available in RTL and retains mobile overflow safety', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: /Viewer Read-only/ }).click();
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'العربية', exact: true }).click();
  await page.getByRole('button', { name: 'فتح التنقل' }).click();
  await page.getByRole('link', { name: 'سجل الأنشطة', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'سجل الأنشطة', exact: true })).toBeVisible();
  await expect(page.getByRole('table')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
