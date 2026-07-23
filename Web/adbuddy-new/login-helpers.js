import { adbuddyLoginUrl, pass, user } from './env.js';

/**
 * /login 에서 로그인 (온보딩 모달이 있어도 Enter 제출)
 */
export async function loginAdbuddy(page, account = user(), password = pass()) {
  await page.goto(adbuddyLoginUrl(), { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForTimeout(1500);
  await page.locator('#id-login').fill(account, { force: true });
  await page.locator('input[name="password"]').fill(password, { force: true });
  await page.locator('input[name="password"]').press('Enter');
  await page.waitForURL('**/ad/list**', { timeout: 20000 });
}
