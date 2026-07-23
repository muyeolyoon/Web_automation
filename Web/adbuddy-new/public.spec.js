/**
 * Flower QA 애드버디 — 공개 페이지 smoke
 */
import { test, expect } from '@playwright/test';
import { adbuddyBaseUrl, adbuddyLoginUrl } from './env.js';
import { loginAdbuddy } from './login-helpers.js';

test.describe('공개 페이지', () => {
  test('로그인 페이지', async ({ page }) => {
    await page.goto(adbuddyLoginUrl());
    await expect(page.locator('#id-login')).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole('button', { name: '로그인', exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: '일반 회원가입' })).toBeVisible();
  });

  test('로그인 → 광고 목록', async ({ page }) => {
    await loginAdbuddy(page);
    await expect(page).toHaveURL(/\/ad\/list/);
    await expect(page.getByRole('button', { name: '내 광고' })).toBeVisible({ timeout: 10000 });
  });

  test('FAQ', async ({ page }) => {
    await page.goto(`${adbuddyBaseUrl()}/faq`);
    await expect(page.getByText('자주 묻는 질문').first()).toBeVisible({ timeout: 10000 });
  });

  test('공지사항', async ({ page }) => {
    await page.goto(`${adbuddyBaseUrl()}/notice`);
    await expect(page.getByText('공지사항').first()).toBeVisible({ timeout: 10000 });
  });
});
