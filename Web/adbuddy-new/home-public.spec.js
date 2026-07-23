/**
 * Flower QA 애드버디 — 홈(/) 비로그인 E2E
 */
import { test, expect } from '@playwright/test';
import { homePublicCases } from './home-cases.js';
import { assertNoHorizontalOverflow, gotoHome } from './home-helpers.js';

test.describe('홈 — 비로그인', () => {
  test.beforeEach(async ({ page }) => {
    await gotoHome(page, { authenticated: false });
  });

  for (const tc of homePublicCases) {
    test(`${tc.id} ${tc.title}`, async ({ page }) => {
      if (tc.expectText) {
        await expect(page.getByText(tc.expectText, { exact: false }).first()).toBeVisible({
          timeout: 10000,
        });
      }
      if (tc.expectRole) {
        const { role, name, exact = true } = tc.expectRole;
        await expect(
          page.getByRole(role, { name, exact }).first()
        ).toBeVisible({ timeout: 10000 });
      }
    });
  }

  test('HOME-015 가로 overflow 없음', async ({ page }) => {
    expect(await assertNoHorizontalOverflow(page)).toBe(true);
  });
});
