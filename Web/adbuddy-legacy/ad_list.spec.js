/**
 * 애드버디 광고 목록 E2E 테스트
 * - UI + API + CSV 내보내기 검증 (상태 필터 일괄, 정렬, 광고 시작일)
 * - 테스트마다 my.yoon 로그인 후 /ad/list 이동
 */
import { test, expect } from '@playwright/test';
import { parse } from 'csv-parse/sync';
import * as fs from 'fs';
import { adbuddyBaseUrl, passMy, userMy } from './env.js';

const BASE_URL = adbuddyBaseUrl();
const AD_LIST_API = /\/ad|ads|advertisement/i;

/** UI 상태 텍스트 → 서버 status 코드 매핑 */
const statusMap = {
  '임시저장': 'TEMPORARY',
  '반려': 'REJECTED',
  '심사': 'REVIEW',
  '예정': 'READY',
  '진행': 'PUBLISHING',
  '종료': 'FINISHED',
};

/** CSV 파일 파싱 */
function parseCSV(path) {
  const content = fs.readFileSync(path, 'utf-8');
  return parse(content, { columns: true, skip_empty_lines: true, bom: true });
}

/** API 스트리밍 응답에서 campaigns 추출 */
function parseCampaignsFromResponse(text) {
  const lines = text.trim().split('\n');
  const lastLine = lines[lines.length - 1] ?? '';
  const jsonStr = lastLine.replace(/^\d+:/, '');
  const json = jsonStr ? JSON.parse(jsonStr) : {};
  return json?.data?.data ?? [];
}

/** 표시된 광고 카드가 선택한 상태와 일치하는지 검증 */
async function assertCardsMatchFilter(page, expectedStatus) {
  await page.waitForLoadState('networkidle');
  const cards = page.locator('.MuiPaper-root').filter({ has: page.getByRole('tab', { name: '요약' }) });
  const count = await cards.count();
  if (count > 0) {
    for (let i = 0; i < count; i++) {
      await expect(cards.nth(i)).toContainText(expectedStatus);
    }
  }
}

/** 상태 필터 선택 + API 응답 검증 + UI 검증 */
async function selectStatusAndVerify(page, status) {
  const responsePromise = page.waitForResponse(
    (resp) => resp.request().method() === 'GET' && AD_LIST_API.test(resp.url())
  );
  await page.getByRole('combobox').first().click();
  await page.getByRole('option', { name: status }).click();
  const response = await responsePromise;
  expect(response.status()).toBe(200);
  const campaigns = parseCampaignsFromResponse(await response.text());
  const expectedCode = statusMap[status];
  if (expectedCode && campaigns.length > 0) {
    campaigns.forEach((c) => expect(c.status).toBe(expectedCode));
  }
  await assertCardsMatchFilter(page, status);
}

/** 상태 필터 콤보에서 검증할 UI 라벨 순서 */
const STATUS_FILTER_OPTIONS = ['심사', '반려', '예정', '진행', '종료', '임시저장'];

/** 정렬 옵션 UI 텍스트 → API 필드·방향 매핑 */
const sortMap = {
  '등록일: 오래된 순': { field: 'createdAt', asc: true },
  '등록일: 최신순': { field: 'createdAt', asc: false },
  '광고 시작일: 최신순': { field: 'startAt', asc: false },
  '광고 시작일: 오래된 순': { field: 'startAt', asc: true },
  '결제 금액: 오름차순': { field: 'budget', asc: true },
  '결제 금액: 내림차순': { field: 'budget', asc: false },
};

/** 정렬 선택 + API 응답 순서 검증 */
async function selectSortAndVerify(page, sortCombobox, sortOption) {
  const { field, asc } = sortMap[sortOption] ?? {};
  const responsePromise = page.waitForResponse(
    (resp) => resp.request().method() === 'GET' && AD_LIST_API.test(resp.url()),
    { timeout: 15000 }
  );
  await sortCombobox.click();
  await page.getByRole('option', { name: sortOption }).click();
  const response = await responsePromise;
  expect(response.status()).toBe(200);
  const campaigns = parseCampaignsFromResponse(await response.text());
  if (field && campaigns.length > 1) {
    for (let i = 0; i < campaigns.length - 1; i++) {
      const a = campaigns[i][field];
      const b = campaigns[i + 1][field];
      const cmp = typeof a === 'string' ? a.localeCompare(b) : (a ?? 0) - (b ?? 0);
      expect(asc ? cmp <= 0 : cmp >= 0).toBe(true);
    }
  }
}

test.describe('광고 목록', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`${BASE_URL}/`);
    await page.getByRole('link', { name: '로그인' }).click();
    await page.getByRole('textbox', { name: '아이디' }).fill(userMy());
    await page.getByRole('textbox', { name: '비밀번호' }).fill(passMy());
    await page.getByRole('button', { name: '로그인' }).click();
    await page.waitForURL('**/', { timeout: 10000 });
    await page.goto(`${BASE_URL}/ad/list`);
  });
  test.setTimeout(180000);

  test('검색어 입력 필터', async ({ page }) => {
    await page.getByRole('textbox', { name: '광고 이름, ID, 광고주 업체명 검색' }).fill('테스트');
    await page.getByRole('textbox', { name: '광고 이름, ID, 광고주 업체명 검색' }).press('Enter');
    await page.waitForLoadState('networkidle');
    const cards = page.locator('.MuiPaper-root').filter({ has: page.getByRole('tab', { name: '요약' }) });
    if ((await cards.count()) > 0) {
      await expect(cards.first()).toContainText(/테스트|test/i);
    }
  });

  test('필터 초기화', async ({ page }) => {
    await page.getByRole('combobox').first().click();
    await page.getByRole('option', { name: '심사' }).click();
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: /필터 초기화|초기화/ }).click();
    await page.waitForLoadState('networkidle');
  });

  test('상태 필터 - 전체', async ({ page }) => {
    for (const status of STATUS_FILTER_OPTIONS) {
      await test.step(`상태: ${status}`, async () => {
        await selectStatusAndVerify(page, status);
      });
    }
  });

  test('정렬', async ({ page }) => {
    await page.getByRole('combobox').first().click();
    await page.getByRole('option', { name: '예정' }).click();
    await page.waitForLoadState('networkidle');
    const sortCombobox = page.getByRole('combobox').nth(1);
    await selectSortAndVerify(page, sortCombobox, '등록일: 오래된 순');
    await selectSortAndVerify(page, sortCombobox, '광고 시작일: 최신순');
    await selectSortAndVerify(page, sortCombobox, '결제 금액: 오름차순');
    await selectSortAndVerify(page, sortCombobox, '등록일: 최신순');
  });

  test('광고 시작일 필터', async ({ page }) => {
    const dateResponsePromise = page.waitForResponse(
      (resp) => resp.request().method() === 'GET' && AD_LIST_API.test(resp.url())
    );
    await page.getByRole('textbox', { name: '광고 시작일' }).click();
    await page.getByRole('button', { name: 'Choose date' }).first().click();
    await page.getByRole('gridcell', { name: '15' }).first().click();
    await dateResponsePromise;
  });

  test('필터 초기화 (내보내기 전)', async ({ page }) => {
    await page.getByRole('combobox').first().click();
    await page.getByRole('option', { name: '심사' }).click();
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: /필터 초기화|초기화/ }).click();
    await page.waitForLoadState('networkidle');
  });

  test('내보내기', async ({ page }) => {
    const cards = page.locator('.MuiPaper-root').filter({ has: page.getByRole('tab', { name: '요약' }) });
    const cardCount = await cards.count();
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('link', { name: '내보내기' }).click(),
    ]);
    const path = await download.path();
    const exported = parseCSV(path);
    expect(exported.length).toBe(cardCount);
    expect(exported.length).toBeGreaterThan(0);
    expect(exported[0]['광고 ID']).toBeTruthy();
    expect(exported[0]['광고 이름']).toBeTruthy();
    expect(exported[0]['상태']).toBeTruthy();
    expect(exported[0]['등록일']).toBeTruthy();
    const compareLimit = Math.min(5, cardCount);
    for (let i = 0; i < compareLimit; i++) {
      await expect(cards.nth(i)).toContainText(String(exported[i]['광고 ID']));
      await expect(cards.nth(i)).toContainText(exported[i]['광고 이름']);
    }
  });

  test('카드 확인', async ({ page }) => {
    await expect(page.getByRole('tab', { name: '요약' }).first()).toBeVisible({ timeout: 10000 });
    await page.getByRole('tab', { name: '상세' }).first().click();
    await expect(page.getByText(/\d{4}\.\d{2}\.\d{2}/).first()).toBeVisible();
  });
});
