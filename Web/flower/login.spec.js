import { test, expect } from '@playwright/test';
import { campaignWebOrigin, passMy, userMy } from '../adbuddy-new/env.js';

test('campaign-web(FLOWER) 로그인', async ({ page }) => {
  await page.goto(`${campaignWebOrigin()}/login`);
  await page.getByTestId('email-input').click();
  await page.getByTestId('email-input').fill(userMy());
  await page.getByTestId('email-input').press('Tab');
  await page.getByTestId('password-input').fill(passMy());
  await page.getByRole('button', { name: 'DEV' }).click();
  await page.getByRole('menuitem', { name: 'QA', exact: true }).click();
  await page.getByTestId('login-button').click();
  await page.waitForURL('**/campaigns**', { timeout: 10000 });
  await expect(page).toHaveURL(/\/campaigns/);
});
