/**
 * 광고주 관리 테스트용 로그인 (my1.yoon) → storage state 저장
 * playwright.advertisers.config.js 로 따로 실행 시 사용
 */
import { test as setup } from '@playwright/test';
import { adbuddyOriginSlash, passMy1, userMy1 } from '../adbuddy-legacy/env.js';

setup('광고주 관리 로그인', async ({ page }) => {
  await page.goto(adbuddyOriginSlash());
  await page.getByRole('link', { name: '로그인' }).click();
  await page.getByRole('textbox', { name: '아이디' }).fill(userMy1());
  await page.getByRole('textbox', { name: '비밀번호' }).fill(passMy1());
  await page.getByRole('button', { name: '로그인' }).click();
  await page.waitForURL('**/', { timeout: 10000 });
  await page.context().storageState({ path: 'auth-advertisers.json' });
});
