import { test, expect } from '@playwright/test';
import { campaignWebOrigin } from '../adbuddy-new/env.js';

const DASHBOARD_API_RE = /\/qa-api\/v1\/agency\/dashboard\//;

test.describe('dashboard API error handling', () => {
  test.use({ storageState: 'auth-flower.json' });

  test('dashboard 랜딩 시 dashboard API 500 오류', async ({ page }) => {
    const failed = [];

    await page.route('**/*', async (route) => {
      const url = route.request().url();
      if (DASHBOARD_API_RE.test(url)) {
        failed.push(url);
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Injected test failure', message: 'Simulated server error' }),
        });
        return;
      }
      await route.continue();
    });

    await page.goto(`${campaignWebOrigin()}/dashboard`, { waitUntil: 'networkidle' });

    expect(failed.length).toBeGreaterThan(0);
    expect(failed.some((u) => u.includes('campaign-summary'))).toBeTruthy();
  });
});
