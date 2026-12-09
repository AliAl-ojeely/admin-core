import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
const defaults = ['total', 'active', 'inactive', 'administrators', 'joined', 'roles', 'activity'];
const order = (page: Page) =>
  page
    .locator('[data-widget-id]')
    .evaluateAll((elements) => elements.map((element) => element.getAttribute('data-widget-id')));
async function enter(page: Page, role: 'admin' | 'viewer' = 'admin') {
  await page.goto('/');
  await page
    .getByRole('button', {
      name: role === 'admin' ? /Administrator Full access/ : /Viewer Read-only/,
    })
    .click();
  await expect(page.getByTestId('joined-chart')).toBeVisible();
}
async function customize(page: Page) {
  await page.getByRole('button', { name: 'Customize dashboard', exact: true }).click();
}
const control = (page: Page, id: string) => page.getByTestId(`widget-control-${id}`);
async function painted(page: Page, id: string) {
  return page.getByTestId(id).evaluate((element) => {
    const canvas = element as HTMLCanvasElement;
    const ctx = canvas.getContext('2d');
    return (
      !!ctx &&
      canvas.width > 0 &&
      canvas.height > 0 &&
      ctx
        .getImageData(0, 0, canvas.width, canvas.height)
        .data.some((n, i) => i % 4 === 3 && n !== 0)
    );
  });
}
test('widget visibility and arrow ordering persist after saving and reloading', async ({
  page,
}) => {
  await enter(page);
  await expect.poll(() => order(page)).toEqual(defaults);
  await customize(page);
  await control(page, 'roles').getByRole('checkbox').uncheck();
  await expect(page.getByTestId('roles-chart')).toHaveCount(0);
  await control(page, 'active')
    .getByRole('button', { name: /Move earlier/ })
    .click();
  const expected = ['active', 'total', 'inactive', 'administrators', 'joined', 'activity'];
  await expect.poll(() => order(page)).toEqual(expected);
  await page.getByRole('button', { name: 'Save layout' }).click();
  await expect(page.getByTestId('drag-widget-total')).toHaveCount(0);
  await page.reload();
  await expect.poll(() => order(page)).toEqual(expected);
  await expect.poll(() => painted(page, 'joined-chart')).toBe(true);
});
test('drag handles reorder real dashboard widgets and cancel discards the draft', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1100 });
  await enter(page);
  await customize(page);
  await page.getByTestId('drag-widget-total').dragTo(page.getByTestId('drag-widget-active'));
  await expect
    .poll(() => order(page))
    .toEqual(['active', 'total', 'inactive', 'administrators', 'joined', 'roles', 'activity']);
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect.poll(() => order(page)).toEqual(defaults);
  await page.reload();
  await expect.poll(() => order(page)).toEqual(defaults);
});
test('all-hidden dashboard can be recovered and reset is saved only on confirmation', async ({
  page,
}) => {
  await enter(page);
  await customize(page);
  for (const id of defaults) await control(page, id).getByRole('checkbox').uncheck();
  await expect(page.getByText('No visible widgets', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Save layout' }).click();
  await page.reload();
  await expect(page.getByText('No visible widgets', { exact: true })).toBeVisible();
  await customize(page);
  await page.getByRole('button', { name: 'Reset layout' }).click();
  await expect.poll(() => order(page)).toEqual(defaults);
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page.getByText('No visible widgets', { exact: true })).toBeVisible();
  await customize(page);
  await page.getByRole('button', { name: 'Reset layout' }).click();
  await page.getByRole('button', { name: 'Save layout' }).click();
  await page.reload();
  await expect.poll(() => order(page)).toEqual(defaults);
  await expect.poll(() => painted(page, 'roles-chart')).toBe(true);
});
test('dashboard customization is per account and does not grant write permissions', async ({
  page,
}) => {
  await enter(page);
  await customize(page);
  await control(page, 'activity').getByRole('checkbox').uncheck();
  await page.getByRole('button', { name: 'Save layout' }).click();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.getByRole('button', { name: /Viewer Read-only/ }).click();
  await expect.poll(() => order(page)).toEqual(defaults);
  await customize(page);
  await control(page, 'joined').getByRole('checkbox').uncheck();
  await page.getByRole('button', { name: 'Save layout' }).click();
  await page.getByRole('link', { name: 'Users', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Add user' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.getByRole('button', { name: /Administrator Full access/ }).click();
  await expect.poll(() => order(page)).toEqual(defaults.filter((id) => id !== 'activity'));
});
test('RTL mobile editor supports keyboard ordering and reduced motion without horizontal overflow', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await enter(page);
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'العربية', exact: true }).click();
  await page.getByRole('button', { name: 'فتح التنقل' }).click();
  await page.getByRole('link', { name: 'نظرة عامة', exact: true }).click();
  await page.getByRole('button', { name: 'تخصيص لوحة التحكم', exact: true }).click();
  const button = control(page, 'active').getByRole('button', { name: /نقل للأعلى/ });
  await button.focus();
  await page.keyboard.press('Enter');
  await expect
    .poll(() => order(page))
    .toEqual(['active', 'total', 'inactive', 'administrators', 'joined', 'roles', 'activity']);
  await expect(page.locator('.widget-editor')).toHaveCSS('animation-name', 'none');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'حفظ التخطيط' }).click();
  await expect(page.getByTestId('joined-chart')).toHaveAttribute('data-motion', 'reduced');
});
