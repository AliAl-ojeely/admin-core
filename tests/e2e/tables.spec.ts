import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
async function enter(page: Page, viewer = false) {
  await page.addInitScript(() => {
    localStorage.setItem('general-admin.preferences.locale', 'en');
    localStorage.setItem('general-admin.preferences.theme', 'dark');
  });
  await page.goto('/#/users');
  await page
    .getByRole('button', { name: viewer ? /Viewer Read-only/ : /Administrator Full access/ })
    .click();
  await page.getByRole('link', { name: 'Users', exact: true }).click();
  await expect(page.getByRole('table')).toBeVisible();
}
test('reusable table sorts, changes page size, filters and clears filters', async ({ page }) => {
  await enter(page);
  const table = page.getByRole('table');
  await expect(table.locator('tbody tr')).toHaveCount(8);
  await expect(table.locator('tbody tr').first()).toContainText('Amelia Hassan');
  await page.getByRole('button', { name: 'Sort by Name', exact: true }).click();
  await expect(table.locator('tbody tr').first()).toContainText('Sophia Ahmed');
  await expect(table.getByRole('columnheader', { name: 'Sort by Name' })).toHaveAttribute(
    'aria-sort',
    'descending',
  );
  await page.getByRole('combobox', { name: 'rows per page', exact: true }).click();
  await page.getByRole('option', { name: '16 rows per page' }).click();
  await expect(table.locator('tbody tr')).toHaveCount(12);
  await page.getByRole('combobox', { name: 'Role', exact: true }).click();
  await page.getByRole('option', { name: 'Administrator', exact: true }).click();
  await expect(table.locator('tbody tr')).toHaveCount(3);
  await page.getByRole('combobox', { name: 'Status', exact: true }).click();
  await page.getByRole('option', { name: 'Inactive', exact: true }).click();
  await expect(page.getByText('No matching users')).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters', exact: true }).click();
  await expect(table.locator('tbody tr')).toHaveCount(12);
});
test('cross-page selection and visible columns control the real downloaded CSV', async ({
  page,
}) => {
  await enter(page);
  await page.getByRole('checkbox', { name: 'Select rows on this page' }).check();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByRole('checkbox', { name: 'Select rows on this page' }).check();
  await expect(page.locator('.gad-selection')).toContainText('12 selected');
  await page.getByRole('button', { name: 'Columns', exact: true }).click();
  await page
    .getByRole('group', { name: 'Columns' })
    .getByRole('checkbox', { name: 'Email', exact: true })
    .uncheck();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('columnheader', { name: 'Sort by Email' })).toHaveCount(0);
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export CSV', exact: true }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('users.csv');
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  const csv = Buffer.concat(chunks).toString('utf8');
  expect(csv.split('\r\n').filter(Boolean)).toHaveLength(13);
  expect(csv).toContain('"Name","Role","Status","Joined"');
  expect(csv).not.toContain('@example.test');
  await page.getByRole('button', { name: 'Clear selection', exact: true }).click();
  await expect(page.locator('.gad-selection')).toHaveCount(0);
});
test('animated dropdown supports keyboard selection and Escape inside form', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await enter(page);
  await page.getByRole('button', { name: 'Add user', exact: true }).click();
  const dialog = page.getByRole('dialog');
  const role = dialog.getByRole('combobox', { name: 'Role', exact: true });
  await role.focus();
  await role.press('Enter');
  await expect(dialog.getByRole('listbox', { name: 'Role' })).toHaveCSS(
    'animation-name',
    'gad-menu-up',
  );
  await role.press('ArrowDown');
  await role.press('Enter');
  await expect(role).toContainText('Administrator');
  await role.press('Enter');
  await role.press('Escape');
  await expect(dialog.getByRole('listbox')).toHaveCount(0);
  await expect(dialog).toBeVisible();
  await dialog.getByLabel('Name', { exact: true }).fill('Reusable Test');
  await dialog.getByLabel('Email', { exact: true }).fill('reusable@example.test');
  await dialog.getByRole('button', { name: 'Save changes', exact: true }).click();
  await page.getByRole('textbox', { name: 'Search users…' }).fill('Reusable Test');
  await expect(page.getByRole('table').locator('tbody tr')).toContainText('Administrator');
});
test('read-only viewer may filter and select but cannot mutate', async ({ page }) => {
  await enter(page, true);
  await expect(page.getByRole('button', { name: 'Add user', exact: true })).toHaveCount(0);
  await expect(page.getByRole('columnheader', { name: 'Actions', exact: true })).toHaveCount(0);
  await page.getByRole('checkbox', { name: 'Select rows on this page' }).check();
  await expect(page.locator('.gad-selection')).toContainText('8 selected');
  await expect(page.getByRole('button', { name: /Delete|Edit/ })).toHaveCount(0);
});
test('RTL mobile menus remain within viewport and reduced motion is respected', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    localStorage.setItem('general-admin.preferences.locale', 'ar');
    localStorage.setItem('general-admin.preferences.theme', 'dark');
  });
  await page.goto('/#/users');
  await page.getByRole('button', { name: /مسؤول/ }).click();
  await page.getByRole('button', { name: 'فتح التنقل' }).click();
  await page.getByRole('link', { name: 'المستخدمون', exact: true }).click();
  await expect(page.getByRole('table')).toBeVisible();
  await page.getByRole('combobox', { name: 'الدور', exact: true }).click();
  await expect(page.getByRole('listbox')).toHaveCSS('animation-name', 'none');
  const bounds = await page.getByRole('listbox').boundingBox();
  expect(bounds).not.toBeNull();
  expect(bounds!.x).toBeGreaterThanOrEqual(0);
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(391);
  await page.getByRole('option', { name: 'مسؤول', exact: true }).click();
  await expect(page.getByRole('table').locator('tbody tr')).toHaveCount(3);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('CSV export uses one selected row or every filtered row without selection', async ({
  page,
}) => {
  await enter(page);
  await page.getByRole('combobox', { name: 'Role', exact: true }).click();
  await page.getByRole('option', { name: 'Administrator', exact: true }).click();
  await page.getByRole('checkbox', { name: 'Select Charlotte Lee', exact: true }).check();
  async function csvLines() {
    const promise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export CSV', exact: true }).click();
    const file = await promise;
    const stream = await file.createReadStream();
    const chunks: Buffer[] = [];
    for await (const chunk of stream) chunks.push(Buffer.from(chunk));
    return Buffer.concat(chunks).toString('utf8').split('\r\n').filter(Boolean);
  }
  const selected = await csvLines();
  expect(selected).toHaveLength(2);
  expect(selected[1]).toContain('Charlotte Lee');
  await page.getByRole('button', { name: 'Clear selection', exact: true }).click();
  expect(await csvLines()).toHaveLength(4);
});
