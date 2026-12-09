import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

async function enter(page: Page) {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('button', { name: /Administrator Full access/ }).click();
  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Branding', exact: true })).toBeVisible();
}

test('accent selection recolors real Chart.js canvas, persists and resets', async ({ page }) => {
  await enter(page);
  await page.getByRole('button', { name: 'Rose', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-accent', 'rose');
  await expect(page.getByRole('button', { name: 'Rose', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(0, 0, 0)');
  await page.getByRole('link', { name: 'Overview', exact: true }).click();
  // Check actual doughnut pixels for the rose palette, not merely a CSS variable.
  await expect
    .poll(() =>
      page.getByTestId('roles-chart').evaluate((canvas: HTMLCanvasElement) => {
        const ctx = canvas.getContext('2d');
        if (!ctx || !canvas.width || !canvas.height) return false;
        const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        for (let i = 0; i < pixels.length; i += 4)
          if (
            pixels[i] === 253 &&
            pixels[i + 1] === 164 &&
            pixels[i + 2] === 175 &&
            pixels[i + 3] === 255
          )
            return true;
        return false;
      }),
    )
    .toBe(true);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-accent', 'rose');
  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'Reset accent' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-accent', 'indigo');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Indigo', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('branding controls retain keyboard focus, RTL, mobile fit and reduced motion', async ({
  page,
}) => {
  await enter(page);
  await page.getByRole('button', { name: 'العربية', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await page.setViewportSize({ width: 320, height: 800 });
  const teal = page.getByRole('button', { name: 'تركوازي', exact: true });
  await teal.focus();
  await page.keyboard.press('Space');
  await expect(teal).toBeFocused();
  await expect(teal).toHaveAttribute('aria-pressed', 'true');
  await expect(teal).toHaveCSS('animation-name', 'none');
  await expect(page.locator('html')).toHaveAttribute('data-accent', 'teal');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('corrupt accent preference falls back safely without losing other settings', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'general-admin.preferences.accent.v1:' +
        encodeURIComponent(JSON.stringify(['AdminCore', 'demo', ''])),
      '__proto__',
    );
    localStorage.setItem('general-admin.preferences.theme', 'light');
  });
  await enter(page);
  await expect(page.locator('html')).toHaveAttribute('data-accent', 'indigo');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.getByRole('button', { name: 'Indigo', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});
