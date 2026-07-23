/**
 * Flower QA 애드버디 로그인 → auth-adbuddy-new.json
 */
import { test as setup } from '@playwright/test';
import { loginAdbuddy } from './login-helpers.js';

setup('adbuddy-new 로그인', async ({ page }) => {
  await loginAdbuddy(page);
  await page.context().storageState({ path: 'auth-adbuddy-new.json' });
});
