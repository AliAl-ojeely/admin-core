import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

async function hasPaintedPixels(locator: Locator) {
  return locator.evaluate((element) => {
    const canvas = element as HTMLCanvasElement;
    const context = canvas.getContext('2d');
    if (!context || canvas.width < 10 || canvas.height < 10) return false;
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    for (let index = 3; index < pixels.length; index += 4) if (pixels[index] !== 0) return true;
    return false;
  });
}
async function enterDemo(page: Page) {
  await page.addInitScript(() => {
    if (!localStorage.getItem('general-admin.preferences.locale'))
      localStorage.setItem('general-admin.preferences.locale', 'en');
    if (!localStorage.getItem('general-admin.preferences.theme'))
      localStorage.setItem('general-admin.preferences.theme', 'dark');
  });
  await page.clock.install({ time: new Date('2026-12-09T12:00:00Z') });
  await page.goto('/');
  await page.getByRole('button', { name: /Administrator Full access/ }).click();
  await expect(page.getByRole('heading', { name: /Welcome back/ })).toBeVisible();
  await expect(page.getByTestId('joined-chart')).toBeVisible();
}

test('pitch-black surfaces, real Chart.js pixels, and date filter', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 1000 });
  await enterDemo(page);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  for (const selector of ['body', '.sidebar', '.topbar']) {
    await expect(page.locator(selector)).toHaveCSS('background-color', 'rgb(0, 0, 0)');
  }
  await expect(page.locator('.nav-caption, .eyebrow, .demo-indicator')).toHaveCount(0);
  await expect(page.locator('.stat small')).toHaveCount(0);
  await expect(page.getByTestId('joined-total')).toHaveText('12');
  await expect.poll(() => hasPaintedPixels(page.getByTestId('joined-chart'))).toBe(true);
  await expect.poll(() => hasPaintedPixels(page.getByTestId('roles-chart'))).toBe(true);
  await page.getByRole('button', { name: '7 days', exact: true }).click();
  await expect(page.getByTestId('joined-total')).toHaveText('4');
  await expect(page.getByRole('button', { name: '7 days', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.getByText('View chart data', { exact: true }).click();
  await expect(
    page.getByRole('table', { name: 'Accounts by join date' }).locator('tbody tr'),
  ).toHaveCount(7);
  await page.getByText('View chart data', { exact: true }).click();
  await page.getByRole('button', { name: '30 days', exact: true }).click();
  await expect(page.getByTestId('joined-total')).toHaveText('12');
  await page.screenshot({ path: testInfo.outputPath('dashboard-black-en.png'), fullPage: true });
  expect(errors).toEqual([]);
});

test('icon-only sidebar persists, chart resizes and RTL/theme redraw works', async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 1000 });
  await enterDemo(page);
  const chart = page.getByTestId('joined-chart');
  const widthBefore = (await chart.boundingBox())?.width ?? 0;
  const collapse = page.getByRole('button', { name: 'Collapse sidebar' });
  await expect(collapse).toHaveText('');
  await collapse.click();
  await expect(page.locator('.workspace')).toHaveClass(/collapsed/);
  await expect(page.getByRole('button', { name: 'Expand sidebar' })).toHaveAttribute(
    'aria-expanded',
    'false',
  );
  await expect
    .poll(async () => (await chart.boundingBox())?.width ?? 0)
    .toBeGreaterThan(widthBefore);
  await page.reload();
  await expect(page.locator('.workspace')).toHaveClass(/collapsed/);
  await page.getByRole('button', { name: 'Expand sidebar' }).click();
  await page.getByRole('link', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Light', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.getByRole('button', { name: 'العربية', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await page.getByRole('link', { name: 'نظرة عامة', exact: true }).click();
  await expect.poll(() => hasPaintedPixels(page.getByTestId('joined-chart'))).toBe(true);
  await page.getByRole('button', { name: 'تبديل المظهر' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect.poll(() => hasPaintedPixels(page.getByTestId('roles-chart'))).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('dashboard-black-ar.png'), fullPage: true });
  expect(errors).toEqual([]);
});

test('charts remain usable in narrow mobile layouts', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await enterDemo(page);
  await expect.poll(() => hasPaintedPixels(page.getByTestId('joined-chart'))).toBe(true);
  await expect(page.getByRole('button', { name: 'Collapse sidebar' })).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page.getByRole('link', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'العربية', exact: true }).click();
  await page.getByRole('button', { name: 'فتح التنقل' }).click();
  await page.getByRole('link', { name: 'نظرة عامة', exact: true }).click();
  await expect(page.getByRole('button', { name: 'فتح التنقل' })).toHaveAttribute(
    'aria-expanded',
    'false',
  );
  await expect.poll(() => hasPaintedPixels(page.getByTestId('roles-chart'))).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({
    path: testInfo.outputPath('dashboard-black-ar-mobile.png'),
    fullPage: true,
  });
});
