import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

async function login(page: Page) {
  await page.addInitScript(() => {
    if (!localStorage.getItem('general-admin.preferences.locale'))
      localStorage.setItem('general-admin.preferences.locale', 'en');
    if (!localStorage.getItem('general-admin.preferences.theme'))
      localStorage.setItem('general-admin.preferences.theme', 'dark');
  });
  await page.goto('/');
  await page.getByRole('button', { name: /Administrator Full access/ }).click();
  await expect(page.getByTestId('joined-chart')).toBeVisible();
}

test('page entrance, hover, press, and native modal entrance', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await login(page);
  await expect(page.locator('.route-view')).toHaveCSS('animation-name', 'gad-page-enter');
  await page.getByRole('link', { name: 'Users', exact: true }).click();
  const route = page.locator('.route-view');
  await expect(route).toHaveAttribute('data-route', '/users');
  await expect(route).toHaveCSS('animation-name', 'gad-page-enter');
  const add = page.getByRole('button', { name: 'Add user' });
  await add.hover();
  await expect
    .poll(() => add.evaluate((element) => getComputedStyle(element).transform))
    .not.toBe('none');
  await page.mouse.down();
  await expect
    .poll(() => add.evaluate((element) => new DOMMatrix(getComputedStyle(element).transform).a))
    .toBeLessThan(0.99);
  await page.mouse.up();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveCSS('animation-name', 'gad-modal-enter');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
});

test('sidebar and chart data disclosure animate with no layout overflow', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await login(page);
  const workspace = page.locator('.workspace');
  await expect(workspace).toHaveCSS('transition-property', 'grid-template-columns');
  await page.getByRole('button', { name: 'Collapse sidebar' }).click();
  await expect
    .poll(() =>
      page
        .locator('.sidebar')
        .evaluate((element) => Math.round(element.getBoundingClientRect().width)),
    )
    .toBe(74);
  await page.getByRole('button', { name: 'Expand sidebar' }).click();
  await expect
    .poll(() =>
      page
        .locator('.sidebar')
        .evaluate((element) => Math.round(element.getBoundingClientRect().width)),
    )
    .toBe(232);
  await page.getByText('View chart data', { exact: true }).click();
  await expect(page.locator('.chart-data-scroll')).toHaveCSS('animation-name', 'gad-page-enter');
  await expect(page.getByTestId('joined-chart')).toHaveAttribute('data-motion', 'full');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('reduced motion disables page, modal, and live Chart.js animations', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await login(page);
  await expect(page.locator('.route-view')).toHaveCSS('animation-name', 'none');
  await expect(page.getByTestId('joined-chart')).toHaveAttribute('data-motion', 'reduced');
  await expect(page.getByTestId('roles-chart')).toHaveAttribute('data-motion', 'reduced');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(page.getByTestId('joined-chart')).toHaveAttribute('data-motion', 'full');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.getByTestId('joined-chart')).toHaveAttribute('data-motion', 'reduced');
  await page.getByRole('link', { name: 'Users', exact: true }).click();
  await page.getByRole('button', { name: 'Add user' }).click();
  await expect(page.getByRole('dialog')).toHaveCSS('animation-name', 'none');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('mobile navigation opens from the correct side in LTR and RTL', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await login(page);
  await page.getByRole('button', { name: 'Open navigation' }).click();
  const sidebar = page.locator('.sidebar');
  await expect(sidebar).toHaveCSS('animation-name', 'gad-drawer-enter');
  await expect(sidebar).toHaveCSS('--drawer-offset', '-100%');
  await page.getByRole('link', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'العربية', exact: true }).click();
  await page.getByRole('button', { name: 'فتح التنقل' }).click();
  await expect(sidebar).toHaveCSS('--drawer-offset', '100%');
  await expect(sidebar).toHaveCSS('animation-name', 'gad-drawer-enter');
  await page.keyboard.press('Escape');
  await expect(sidebar).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
