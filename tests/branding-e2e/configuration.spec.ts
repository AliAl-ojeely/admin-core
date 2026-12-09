import { expect, test } from '@playwright/test';

test('deployment brand, public logo, favicon, default theme and locked accent reach login and workspace', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'general-admin.preferences.accent.v1:' +
        encodeURIComponent(JSON.stringify(['Atlas Operations', 'demo', ''])),
      'rose',
    );
  });
  await page.goto('/');
  await expect(page).toHaveTitle('Atlas Operations');
  await expect(page.locator('.hero-brand')).toContainText('Atlas Operations');
  const logo = page.getByTestId('brand-mark').locator('img');
  await expect(logo).toBeVisible();
  await expect
    .poll(() =>
      logo.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0),
    )
    .toBe(true);
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', /logo\.svg$/);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('html')).toHaveAttribute('data-accent', 'teal');
  await page.getByRole('button', { name: /Administrator Full access/ }).click();
  await expect(page.locator('.brand-copy')).toHaveText('Atlas Operations');
  await expect(page.getByTestId('joined-chart')).toBeVisible();
  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  await expect(
    page.getByText('Accent color is managed by the application configuration.'),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Rose', exact: true })).toHaveCount(0);
});

test('a missing local logo recovers to configured initials on login and workspace', async ({
  page,
}) => {
  await page.route('**/logo.svg', (route) => route.fulfill({ status: 404, body: 'Not found' }));
  await page.goto('/');
  await expect(page.getByTestId('brand-mark')).toHaveText('AO');
  await page.getByRole('button', { name: /Administrator Full access/ }).click();
  await expect(page.getByTestId('brand-mark')).toHaveText('AO');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByTestId('brand-mark')).toHaveText('AO');
});
