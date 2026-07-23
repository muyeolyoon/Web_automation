/**
 * Flower QA 애드버디 — 로그인 후 smoke (auth.setup 사용)
 */
import { test, expect } from '@playwright/test';
import { adbuddyBaseUrl } from './env.js';

test.describe('로그인 후 smoke', () => {
  test('광고 목록 대시보드', async ({ page }) => {
    await page.goto(`${adbuddyBaseUrl()}/ad/list`);
    await expect(page).toHaveURL(/\/ad\/list/);
    await expect(page.getByRole('button', { name: '내 광고' })).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('광고 만들기').first()).toBeVisible();
  });

  test('광고 만들기 Step 1', async ({ page }) => {
    await page.goto(`${adbuddyBaseUrl()}/ad/create`);
    await expect(page).toHaveURL(/\/ad\/create/);
    await expect(page.getByText('광고 만들기').first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole('button', { name: '새 영상 업로드' })).toBeVisible();
    await expect(page.getByTestId('ad-create-wizard').getByRole('button', { name: '다음' })).toBeVisible();
  });
});
