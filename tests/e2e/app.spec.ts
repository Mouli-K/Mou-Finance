import { expect, test } from '@playwright/test';

test('can create a local profile and land on accounts', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Full name').fill('Mouli');
  await page.getByLabel('Email').fill('mouli@example.com');
  await page.getByLabel('Password').fill('secret123');
  await page.getByRole('button', { name: 'Create local profile' }).click();

  await expect(page.getByRole('heading', { name: 'Accounts Hub' })).toBeVisible();
  await expect(page.getByText('Account sanctuary')).toBeVisible();
});
