import { expect, test } from '@playwright/test';

test('/api/health responde 200 com payload esperado', async ({ request }) => {
  const res = await request.get('/api/health');
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body).toMatchObject({ status: 'ok' });
  expect(body.time).toBeDefined();
  expect(body.version).toBeDefined();
});

test('rota raiz mostra landing', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('FOTIVA')).toBeVisible();
  await expect(page.getByRole('link', { name: /trial/i })).toBeVisible();
});

test('/dashboard redireciona para /sign-in quando sem sessão', async ({ page }) => {
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/sign-in/);
});
