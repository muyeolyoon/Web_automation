/**
 * AdBuddy (flower-qa-adbuddy-frontend) 로그인 → storage state 저장
 * 한 번 실행 후 auth-adbuddy.json 사용 시 로그인 생략
 */
import { test as setup } from '@playwright/test';
import { adbuddyOriginSlash, passMy1, userMy1 } from './env.js';

setup('adbuddy 로그인', async ({ page }) => {
  await page.goto(adbuddyOriginSlash());
  await page.getByRole('link', { name: '로그인' }).click();
  await page.getByRole('textbox', { name: '아이디' }).fill(userMy1());
  await page.getByRole('textbox', { name: '비밀번호' }).fill(passMy1());
  await page.getByRole('button', { name: '로그인' }).click();
  await page.waitForURL('**/', { timeout: 10000 });
  await page.context().storageState({ path: 'auth-adbuddy.json' });
});
