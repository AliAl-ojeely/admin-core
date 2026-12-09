import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
async function login(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: /Administrator Full access/ }).click();
  await expect(page.getByRole('link', { name: 'Overview', exact: true })).toBeVisible();
}
test('corrupt local sample data is reported, preserved, and recoverable after explicit removal', async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem('general-admin.demo.data.v1', '{damaged'));
  await login(page);
  await expect(page.getByRole('alert')).toContainText('Saved sample data is damaged');
  expect(await page.evaluate(() => localStorage.getItem('general-admin.demo.data.v1'))).toBe(
    '{damaged',
  );
  await page.evaluate(() => localStorage.removeItem('general-admin.demo.data.v1'));
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(page.getByTestId('joined-chart')).toBeVisible();
});
test('blocked optional preferences do not prevent login, navigation or theme changes', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const get = Storage.prototype.getItem,
      set = Storage.prototype.setItem;
    Storage.prototype.getItem = function (key) {
      if (key.startsWith('general-admin.preferences.'))
        throw new DOMException('Denied', 'SecurityError');
      return get.call(this, key);
    };
    Storage.prototype.setItem = function (key, value) {
      if (key.startsWith('general-admin.preferences.'))
        throw new DOMException('Denied', 'QuotaExceededError');
      set.call(this, key, value);
    };
  });
  await login(page);
  const theme = await page.locator('html').getAttribute('data-theme');
  await page.getByRole('button', { name: 'Toggle color theme' }).click();
  await expect(page.locator('html')).toHaveAttribute(
    'data-theme',
    theme === 'dark' ? 'light' : 'dark',
  );
  await page.getByRole('link', { name: 'Users', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Users', exact: true })).toBeVisible();
});
test('skip link moves keyboard focus to main without changing route', async ({ page }) => {
  await login(page);
  const hash = await page.evaluate(() => location.hash);
  const skip = page.getByRole('link', { name: 'Skip to main content' });
  await skip.focus();
  await expect(skip).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main-content')).toBeFocused();
  expect(await page.evaluate(() => location.hash)).toBe(hash);
});
test('closing mobile navigation with Escape returns focus to its trigger', async ({ page }) => {
  await login(page);
  await page.setViewportSize({ width: 390, height: 844 });
  const trigger = page.getByRole('button', { name: 'Open navigation' });
  await trigger.click();
  await page.getByRole('link', { name: 'Users', exact: true }).focus();
  await page.keyboard.press('Escape');
  await expect(page.locator('.sidebar')).toBeHidden();
  await expect(trigger).toBeFocused();
});
