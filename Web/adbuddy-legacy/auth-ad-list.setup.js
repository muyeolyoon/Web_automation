/**
 * AdBuddy 광고 목록 테스트용 로그인 (my.yoon) → storage state 저장
 * ad-list 프로젝트에서 auth-ad-list.json 사용 시 로그인 생략
 */
import { test as setup } from '@playwright/test';
import { adbuddyOriginSlash, passMy, userMy } from './env.js';

setup('ad-list 로그인', async ({ page }) => {
  await page.goto(adbuddyOriginSlash());
  await page.getByRole('link', { name: '로그인' }).click();
  await page.getByRole('textbox', { name: '아이디' }).fill(userMy());
  await page.getByRole('textbox', { name: '비밀번호' }).fill(passMy());
  await page.getByRole('button', { name: '로그인' }).click();
  await page.waitForURL('**/', { timeout: 10000 });
  await page.context().storageState({ path: 'auth-ad-list.json' });
});
