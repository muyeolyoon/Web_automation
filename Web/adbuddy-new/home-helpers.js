import { adbuddyBaseUrl } from './env.js';
import { loginAdbuddy } from './login-helpers.js';

export async function dismissOnboarding(page) {
  const dialog = page.getByRole('dialog', { name: '애드버디 온보딩' });
  if (!(await dialog.isVisible().catch(() => false))) return;

  const closeBtn = page.getByRole('button', { name: '온보딩 닫기' });
  if (await closeBtn.isVisible().catch(() => false)) {
    await closeBtn.click({ force: true });
  } else {
    await page.keyboard.press('Escape').catch(() => {});
  }
  await page.waitForTimeout(600);
}

export async function gotoHome(page, { authenticated = false } = {}) {
  if (authenticated) {
    await loginAdbuddy(page);
  }
  await page.goto(`${adbuddyBaseUrl()}/`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForTimeout(1500);
  await dismissOnboarding(page);
}

export async function assertNoHorizontalOverflow(page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth
  );
  return !overflow;
}

export async function clickBottomNav(page, label) {
  await dismissOnboarding(page);
  const btn = page.getByRole('button', { name: label, exact: true });
  await btn.click({ force: true });
  await page.waitForTimeout(1200);
}
