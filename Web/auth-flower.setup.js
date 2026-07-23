/**
 * FLOWER (flower-qa-campaign-web) 로그인 → storage state 저장
 * 한 번 실행 후 auth-flower.json 사용 시 로그인 생략
 */
import { test as setup } from '@playwright/test';
import { campaignWebOrigin, passMy, userMy } from './adbuddy-new/env.js';

setup('flower 로그인', async ({ page }) => {
  await page.goto(`${campaignWebOrigin()}/login`);
  await page.getByTestId('email-input').fill(userMy());
  await page.getByTestId('password-input').fill(passMy());
  await page.getByRole('button', { name: 'DEV' }).click();
  await page.getByRole('menuitem', { name: 'QA', exact: true }).click();
  await page.getByTestId('login-button').click();
  await page.waitForURL('**/campaigns**', { timeout: 10000 });
  await page.context().storageState({ path: 'auth-flower.json' });
});
