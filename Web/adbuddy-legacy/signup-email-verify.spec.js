/**
 * 회원가입 플로우 중 이메일 인증 단계만 검증 (GMAIL_USER / GMAIL_APP_PASSWORD 필요)
 */
import { test, expect } from '@playwright/test';

const { BASE_URL, signupEmail, waitForVerificationCode } = require('./signup-helpers');

test.describe('이메일 인증', () => {
  test.beforeEach(() => {
    test.skip(
      !process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD,
      'GMAIL_USER / GMAIL_APP_PASSWORD 필요'
    );
  });

  test('인증번호 수신 및 확인 후 다음 단계 진입', async ({ page }) => {
    test.setTimeout(120000);
    const email = signupEmail();

    await page.goto(BASE_URL);
    await page.getByRole('link', { name: '회원가입' }).click();
    await page.getByRole('link', { name: '일반 회원가입' }).click();

    await page.getByRole('textbox', { name: '이름' }).fill('test');
    await page.getByRole('textbox', { name: '이메일주소' }).fill(email);
    await page.getByRole('button', { name: '인증번호 받기' }).click();
    await new Promise((r) => setTimeout(r, 10000));

    const code = await waitForVerificationCode();
    await page.getByRole('textbox', { name: '자리 인증번호' }).fill(code);
    await page.getByRole('button', { name: '확인' }).click();

    await expect(page.getByRole('textbox', { name: '휴대폰번호' })).toBeVisible({ timeout: 15000 });
  });
});
