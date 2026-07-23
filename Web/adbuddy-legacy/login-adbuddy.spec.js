/**
 * 애드버디 로그인 E2E 테스트
 * - 비밀번호 오류 시 UI 메시지 + API 응답 확인
 * - 정상 로그인 시 API 200 + 홈 화면 표시 확인
 */
import { test, expect } from '@playwright/test';
import { adbuddyBaseUrl, passMy, userMy } from './env.js';

const BASE_URL = adbuddyBaseUrl();
/** 로그인 API URL 패턴 (waitForResponse용) */
const LOGIN_API = /\/login|\/auth|signin/i;

test.describe('애드버디 로그인', () => {
  test('비밀번호 오류', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) => resp.request().method() === 'POST' && LOGIN_API.test(resp.url())
    );
    await page.goto(BASE_URL);
    await page.getByRole('link', { name: '로그인' }).click();
    await page.getByRole('textbox', { name: '아이디' }).fill(userMy());
    await page.getByRole('textbox', { name: '비밀번호' }).fill('wrongpassword');
    await page.getByRole('button', { name: '로그인' }).click();
    await responsePromise;
    await expect(page.getByText('비밀번호가 일치하지 않습니다.', { exact: true })).toBeVisible({ timeout: 5000 });
  });

  test('비밀번호 정상', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) => resp.request().method() === 'POST' && LOGIN_API.test(resp.url())
    );
    await page.goto(BASE_URL);
    await page.getByRole('link', { name: '로그인' }).click();
    await page.getByRole('textbox', { name: '아이디' }).fill(userMy());
    await page.getByRole('textbox', { name: '비밀번호' }).fill(passMy());
    await page.getByRole('button', { name: '로그인' }).click();
    const response = await responsePromise;
    expect(response.status()).toBe(200);
    await page.waitForURL('**/', { timeout: 10000 });
    await expect(page.getByRole('link', { name: '광고', exact: true })).toBeVisible();
  });
});
