import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const admin = {
  id: 'fixture-admin',
  name: 'API Admin',
  email: 'admin@example.test',
  role: 'admin',
};
const viewer = {
  id: 'fixture-viewer',
  name: 'API Viewer',
  email: 'viewer@example.test',
  role: 'viewer',
};
const initialRecord = { ...admin, status: 'active', createdAt: '2026-12-01T12:00:00Z' };

async function fixture(page: Page) {
  let session: typeof admin | null = null;
  let unavailable = false;
  let users = [initialRecord];
  let logins = 0;
  const calls: string[] = [];
  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const method = request.method();
    calls.push(`${method} ${path}`);
    if (unavailable) return route.fulfill({ status: 503, json: {} });
    if (method !== 'GET' && request.headers()['x-csrf-token'] !== 'fixture-csrf')
      return route.fulfill({ status: 419, json: {} });
    if (path === '/api/auth/session')
      return route.fulfill({ status: session ? 200 : 401, json: session ?? {} });
    if (path === '/api/auth/csrf') return route.fulfill({ json: { token: 'fixture-csrf' } });
    if (path === '/api/auth/login' && method === 'POST') {
      logins += 1;
      const body = request.postDataJSON();
      if (body.password !== 'fixture-password') return route.fulfill({ status: 401, json: {} });
      session = body.email === viewer.email ? viewer : admin;
      return route.fulfill({ json: session });
    }
    if (path === '/api/auth/logout' && method === 'POST') {
      session = null;
      return route.fulfill({ status: 204, body: '' });
    }
    if (!session) return route.fulfill({ status: 401, json: {} });
    if (path === '/api/users' && method === 'GET') return route.fulfill({ json: users });
    if (path === '/api/activity' && method === 'GET') return route.fulfill({ json: [] });
    if (session.role !== 'admin') return route.fulfill({ status: 403, json: {} });
    if (path === '/api/users' && method === 'POST') {
      const body = request.postDataJSON();
      const user = { ...body, id: 'fixture-new', createdAt: new Date().toISOString() };
      users = [...users, user];
      return route.fulfill({ status: 201, json: user });
    }
    return route.fulfill({ status: 404, json: {} });
  });
  return {
    calls,
    expire: () => {
      session = null;
    },
    setUnavailable: (value: boolean) => {
      unavailable = value;
    },
    loginCount: () => logins,
  };
}
async function signIn(page: Page, email = admin.email, password = 'fixture-password') {
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}

test('REST login rejects incorrect credentials, restores session and logs out without demo storage', async ({
  page,
}) => {
  const api = await fixture(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Sign in', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /Administrator Full access/ })).toHaveCount(0);
  await signIn(page, admin.email, 'wrong');
  await expect(page.getByRole('alert')).toContainText('Incorrect email or password');
  await expect(page.getByLabel('Password', { exact: true })).toHaveValue('');
  await signIn(page);
  await expect(page.getByRole('heading', { name: /Welcome back/ })).toBeVisible();
  await expect(page.getByTestId('joined-chart')).toBeVisible();
  await expect(page.locator('.footer')).toContainText('Connected through the REST data provider.');
  await page.reload();
  await expect(page.getByRole('heading', { name: /Welcome back/ })).toBeVisible();
  expect(api.loginCount()).toBe(2);
  expect(
    await page.evaluate(() => [
      localStorage.getItem('general-admin.demo.data.v1'),
      sessionStorage.getItem('general-admin.demo.session.v1'),
    ]),
  ).toEqual([null, null]);
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Sign in', exact: true })).toBeVisible();
  expect(api.calls).toContain('POST /api/auth/logout');
});
test('server session expiry redirects to credential login and does not disclose stale records', async ({
  page,
}) => {
  const api = await fixture(page);
  await page.goto('/');
  await signIn(page);
  await expect(page.getByTestId('joined-chart')).toBeVisible();
  api.expire();
  await page.getByRole('link', { name: 'Users', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Sign in', exact: true })).toBeVisible();
  await expect(page.getByRole('alert')).toContainText('Your session has expired');
  await expect(page.getByText('API Admin', { exact: true })).toHaveCount(0);
  expect(api.calls).toContain('GET /api/users');
});
test('REST connection failure can be retried and never falls back to demo accounts', async ({
  page,
}) => {
  const api = await fixture(page);
  api.setUnavailable(true);
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('The server is temporarily unavailable');
  await expect(page.getByRole('button', { name: /Administrator Full access/ })).toHaveCount(0);
  api.setUnavailable(false);
  await page.getByRole('button', { name: 'Retry', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Sign in', exact: true })).toBeVisible();
  await expect(page.getByLabel('Email', { exact: true })).toBeVisible();
});
test('server-backed users use the existing CRUD UI and viewer remains read-only', async ({
  page,
}) => {
  const api = await fixture(page);
  await page.goto('/');
  await signIn(page);
  await page.getByRole('link', { name: 'Users', exact: true }).click();
  await expect(page.getByRole('table').getByText('API Admin', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Add user', exact: true }).click();
  await page.getByRole('dialog').getByLabel('Name', { exact: true }).fill('API New User');
  await page.getByRole('dialog').getByLabel('Email', { exact: true }).fill('new@example.test');
  await page.getByRole('button', { name: 'Save changes', exact: true }).click();
  await expect(page.getByRole('table').getByText('API New User', { exact: true })).toBeVisible();
  expect(api.calls).toContain('POST /api/users');
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await signIn(page, viewer.email);
  await page.getByRole('link', { name: 'Users', exact: true }).click();
  await expect(page.getByText('Read-only', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add user', exact: true })).toHaveCount(0);
});

test('activity module reads the REST provider and refreshes without demo storage', async ({
  page,
}) => {
  const api = await fixture(page);
  await page.goto('/');
  await signIn(page, viewer.email);
  await expect(page.getByTestId('joined-chart')).toBeVisible();
  const requests = () => api.calls.filter((call) => call === 'GET /api/activity').length;
  const baseline = requests();
  await page.getByRole('link', { name: 'Activity log', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Activity log', exact: true })).toBeVisible();
  await expect(page.getByText('No activity yet.', { exact: true })).toBeVisible();
  expect(requests()).toBeGreaterThan(baseline);
  const beforeRefresh = requests();
  await page.getByRole('button', { name: 'Refresh activity', exact: true }).click();
  await expect.poll(requests).toBeGreaterThan(beforeRefresh);
  await expect(page.getByText('No activity yet.', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('general-admin.demo.data.v1'))).toBeNull();
});
