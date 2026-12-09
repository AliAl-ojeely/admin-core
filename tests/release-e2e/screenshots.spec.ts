import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

async function chartsReady(page: Page) {
  for (const id of ['joined-chart', 'roles-chart']) {
    const canvas = page.getByTestId(id);
    await expect(canvas).toBeVisible();
    await expect
      .poll(() =>
        canvas.evaluate((element) => {
          const node = element as HTMLCanvasElement;
          const ctx = node.getContext('2d');
          return (
            !!ctx &&
            node.width > 10 &&
            node.height > 10 &&
            ctx
              .getImageData(0, 0, node.width, node.height)
              .data.some((value, i) => i % 4 === 3 && value !== 0)
          );
        }),
      )
      .toBe(true);
  }
}

test('capture actual public-demo release screenshots', async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  const capture = async (name: string) => {
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await page.screenshot({
      path: testInfo.outputPath(name + '.png'),
      fullPage: true,
      animations: 'disabled',
    });
  };
  const link = (name: string) => page.getByRole('link', { name, exact: true });
  await page.goto('./');
  const admin = page.getByRole('button', { name: /Administrator Full access/ });
  await expect(admin).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await capture('login');
  await admin.click();
  await chartsReady(page);
  await capture('overview-dark');
  await link('Users').click();
  await expect(page.getByRole('table')).toBeVisible();
  await expect(page.getByText('amelia.hassan@example.test', { exact: true })).toBeVisible();
  await capture('users');
  await link('Activity log').click();
  await expect(page.getByRole('heading', { name: 'Activity log', exact: true })).toBeVisible();
  await expect(page.getByRole('table').locator('tbody tr')).toHaveCount(5);
  await expect(page.getByRole('table').getByText('Olivia Chen', { exact: true })).toBeVisible();
  await capture('activity');
  await link('Overview').click();
  await chartsReady(page);
  await page.getByRole('button', { name: 'Customize dashboard', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Save layout', exact: true })).toBeVisible();
  await capture('widget-editor');
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await link('Settings').click();
  await expect(page.getByRole('heading', { name: 'Branding', exact: true })).toBeVisible();
  await expect(page.getByText('2.0.0', { exact: true })).toBeVisible();
  await capture('settings');
  await page.getByRole('button', { name: 'Light', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await link('Overview').click();
  await chartsReady(page);
  await capture('overview-light');
  await link('Settings').click();
  await page.getByRole('button', { name: 'Dark', exact: true }).click();
  await page.getByRole('button', { name: 'العربية', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await link('نظرة عامة').click();
  await page.setViewportSize({ width: 390, height: 844 });
  await chartsReady(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await capture('overview-ar-mobile');
  expect(errors).toEqual([]);
});
