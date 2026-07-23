/**
 * Flower QA 애드버디 — 홈(/) 로그인 후 E2E (auth.setup 세션 사용)
 */
import { test, expect } from '@playwright/test';
import { homeAuthCases, homeNavCases } from './home-cases.js';
import { assertNoHorizontalOverflow, clickBottomNav, dismissOnboarding } from './home-helpers.js';
import { adbuddyBaseUrl } from './env.js';

test.describe('홈 — 로그인 후', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`${adbuddyBaseUrl()}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1500);
    await dismissOnboarding(page);
  });

  for (const tc of homeAuthCases) {
    test(`${tc.id} ${tc.title}`, async ({ page }) => {
      await expect(
        page.getByRole(tc.expectRole.role, { name: tc.expectRole.name, exact: true }).first()
      ).toBeVisible({ timeout: 10000 });
    });
  }

  for (const tc of homeNavCases) {
    test(`${tc.id} ${tc.label} 탭 이동`, async ({ page }) => {
      await clickBottomNav(page, tc.label);
      await expect(page).toHaveURL(tc.urlPattern);
    });
  }

  test('HOME-A05 홈 탭 복귀', async ({ page }) => {
    await clickBottomNav(page, '내 광고');
    await expect(page).toHaveURL(/\/ad\/list/);
    await clickBottomNav(page, '홈');
    await expect(page).toHaveURL(new RegExp(`${adbuddyBaseUrl().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/?$`));
    await expect(page.getByText('우리 가게를 알리는', { exact: false }).first()).toBeVisible();
  });

  test('HOME-A06 가로 overflow 없음', async ({ page }) => {
    expect(await assertNoHorizontalOverflow(page)).toBe(true);
  });
});
