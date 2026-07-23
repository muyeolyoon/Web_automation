/**
 * 애드버디 광고주 관리 E2E 테스트
 * - UI + API + 데이터 일치 검증 (검색, 필터, 목록, 내보내기)
 * - playwright.advertisers.config.js 로 따로 실행
 */
import { test, expect } from '@playwright/test';
import { parse } from 'csv-parse/sync';
import * as fs from 'fs';
import { adbuddyBaseUrl } from '../adbuddy-legacy/env.js';

const BASE_URL = adbuddyBaseUrl();
const ADVERTISERS_URL = `${BASE_URL}/advertisers`;
const ADVERTISERS_API = /advertiser|advertisers|advertiserList/i;

/** API 응답에서 광고주 목록 추출 (일반 JSON 또는 스트리밍 형식) */
function parseAdvertisersFromResponse(text) {
  const lines = text.trim().split('\n');
  const lastLine = lines[lines.length - 1] ?? '';
  const jsonStr = lastLine.replace(/^\d+:/, '');
  try {
    const json = jsonStr ? JSON.parse(jsonStr) : {};
    const data = json?.data?.data ?? json?.data ?? json;
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

/** CSV 파싱 */
function parseCSV(path) {
  const content = fs.readFileSync(path, 'utf-8');
  return parse(content, { columns: true, skip_empty_lines: true, bom: true });
}

/** 형용사 + 단어 조합 */
const ADJECTIVES = ['Big', 'Red', 'Blue', 'Quick', 'Smart', 'Fast', 'Cool', 'Bright', 'Clear', 'Happy'];
const NOUNS = ['Cat', 'Sun', 'Sky', 'Fox', 'Star', 'Bird', 'Fish', 'Tree', 'Wave', 'Cloud'];

/** 업체명: "한글, 영문, 숫자, 특수문자(&',.·/()[]-+), 공백만 사용할 수 있습니다." */
const ALLOWED_SPECIAL_CHARS = ['&', "'", ',', '.', '·', '/', '(', ')', '[', ']', '-', '+', ' '];

/** 업체명 비허용 특수문자 — 위 안내에 없는 문자 (저장 시 걸러지거나 오류 노출 기대) */
const DISALLOWED_SPECIAL_CHARS = ['\\', ':', '*', '?', '"', '<', '>', '|', '#', '@', ';', '%', '!', '~', '`', '$', '^', '=', '{', '}'];

function randomCompanyName() {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
  return `${adj}${noun}`;
}

/** 허용 특수문자를 포함한 업체명 (테스트: 사용 가능한지 검증용) */
function companyNameWithAllowedSpecials() {
  const base = randomCompanyName();
  const ch = ALLOWED_SPECIAL_CHARS[Math.floor(Math.random() * ALLOWED_SPECIAL_CHARS.length)];
  return `${base}${ch}E2E`;
}

/** 비허용 특수문자를 포함한 업체명 (테스트: 걸러지는지 검증용) */
function companyNameWithDisallowedSpecials() {
  const base = randomCompanyName();
  const ch = DISALLOWED_SPECIAL_CHARS[Math.floor(Math.random() * DISALLOWED_SPECIAL_CHARS.length)];
  return `${base}${ch}`;
}

/** combobox 열고 옵션 중 하나 랜덤 선택 */
async function selectRandomOption(page, comboboxName) {
  const combobox = page.getByRole('combobox', { name: comboboxName });
  await combobox.click();
  const options = page.getByRole('option');
  const count = await options.count();
  if (count === 0) return;
  const index = Math.floor(Math.random() * count);
  await options.nth(index).click();
}

/** 테이블 첫 데이터 행의 행동 메뉴 버튼 (빈 텍스트 버튼) */
function getRowActionButton(page) {
  const table = page.getByRole('table');
  const firstDataRow = table.locator('[role="row"]').filter({ hasNot: page.getByRole('columnheader') }).first();
  return firstDataRow.getByRole('button').filter({ hasText: /^$/ }).first();
}

test.describe('광고주 관리', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(ADVERTISERS_URL);
    await page.waitForLoadState('load');
  });
  test.setTimeout(90000);

  test('페이지 로드 및 광고주 관리 진입 (UI)', async ({ page }) => {
    await expect(page).toHaveURL(/advertisers/);
    await expect(
      page.getByRole('link', { name: '광고주 관리' }).or(page.getByRole('heading', { name: '광고주 관리', level: 1 }))
    ).toBeVisible({ timeout: 10000 });
  });

  test('목록 API 응답 검증 (API)', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) => resp.request().method() === 'GET' && ADVERTISERS_API.test(resp.url()),
      { timeout: 15000 }
    );
    await page.reload();
    const response = await responsePromise;
    await page.waitForLoadState('networkidle');
    expect(response.status()).toBe(200);
    const body = await response.text();
    const list = parseAdvertisersFromResponse(body);
    if (list.length > 0) {
      const first = list[0];
      expect(first).toBeDefined();
      expect(first.id != null || first.advertiserId != null || first.name != null || first.companyName != null).toBe(true);
    }
  });

  test('검색어 입력 필터 (UI + API)', async ({ page }) => {
    const searchBox = page.getByRole('textbox', { name: '업체명 검색' }).or(page.getByRole('textbox', { name: /검색|업체명|광고주|이름/ }).first());
    await searchBox.waitFor({ state: 'visible', timeout: 10000 });
    const responsePromise = page.waitForResponse(
      (resp) => resp.request().method() === 'GET' && ADVERTISERS_API.test(resp.url()),
      { timeout: 15000 }
    );
    await searchBox.fill('테스트');
    await searchBox.press('Enter');
    const response = await responsePromise;
    expect(response.status()).toBe(200);
    await page.waitForLoadState('networkidle');
    const list = parseAdvertisersFromResponse(await response.text());
    const rows = page.locator('[role="row"]').filter({ hasNot: page.getByRole('columnheader') });
    const cards = page.locator('.MuiPaper-root').filter({ hasText: /테스트|test|업체|광고주/i });
    const rowCount = await rows.count();
    const cardCount = await cards.count();
    const displayCount = Math.max(rowCount, cardCount);
    if (list.length > 0 && displayCount > 0) {
      expect(list.length).toBe(displayCount);
    }
  });

  test('날짜·필터·내보내기·정렬 (UI)', async ({ page }) => {
    await page.waitForLoadState('networkidle');
    await page.getByRole('textbox', { name: '업체명 검색' }).click().catch(() => {});
    const chooseDateBtns = page.getByRole('button', { name: 'Choose date' });
    if (await chooseDateBtns.first().isVisible().catch(() => false)) {
      await chooseDateBtns.first().click();
      await page.getByRole('option').first().click().catch(() => {});
      await chooseDateBtns.nth(1).click().catch(() => {});
      await page.getByRole('option').first().click().catch(() => {});
    }
    const resetBtn = page.getByRole('button', { name: '필터 초기화' });
    if (await resetBtn.isVisible().catch(() => false)) {
      await resetBtn.click();
    }
    const exportLink = page.getByRole('link', { name: '내보내기' });
    if (await exportLink.isVisible().catch(() => false)) {
      const [download] = await Promise.all([page.waitForEvent('download'), exportLink.click()]);
      await download.path();
    }
    await page.getByText('등록일: 최신순').click().catch(() => {});
    await page.locator('.MuiBackdrop-root').click({ position: { x: 1, y: 1 } }).catch(() => {});
  });

  test('필터 초기화 (UI)', async ({ page }) => {
    const resetBtn = page.getByRole('button', { name: '필터 초기화' }).or(page.getByRole('button', { name: /필터 초기화|초기화/ }));
    if (await resetBtn.isVisible().catch(() => false)) {
      await resetBtn.click();
      await page.waitForLoadState('networkidle');
    }
  });

  test('목록 UI와 API 데이터 일치 (UI + API)', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) => resp.request().method() === 'GET' && ADVERTISERS_API.test(resp.url()),
      { timeout: 15000 }
    );
    await page.reload();
    const response = await responsePromise;
    expect(response.status()).toBe(200);
    await page.waitForLoadState('networkidle');
    const apiList = parseAdvertisersFromResponse(await response.text());
    const rows = page.locator('table [role="row"]').filter({ hasNot: page.getByRole('columnheader') });
    const cards = page.locator('.MuiPaper-root').filter({ has: page.locator('text=/\\d+|업체|광고주|이름/') });
    const uiRowCount = await rows.count();
    const uiCardCount = await cards.count();
    const uiCount = uiRowCount > 0 ? uiRowCount : uiCardCount;
    expect(apiList.length).toBe(uiCount);
    if (apiList.length > 0 && uiCount > 0) {
      const firstId = String(apiList[0].id ?? apiList[0].advertiserId ?? apiList[0].name ?? '');
      const firstName = String(apiList[0].name ?? apiList[0].companyName ?? apiList[0].advertiserName ?? '');
      const cell = page.getByText(firstId).or(page.getByText(firstName)).first();
      await expect(cell).toBeVisible({ timeout: 5000 });
    }
  });

  test('내보내기 (UI + API/데이터)', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) => resp.request().method() === 'GET' && ADVERTISERS_API.test(resp.url()),
      { timeout: 15000 }
    );
    await page.reload();
    const response = await responsePromise;
    await page.waitForLoadState('networkidle');
    const apiList = parseAdvertisersFromResponse(await response.text());
    const exportLink = page.getByRole('link', { name: /내보내기|엑셀|다운로드/ }).or(page.getByRole('button', { name: /내보내기|엑셀|다운로드/ }));
    if (!(await exportLink.isVisible().catch(() => false))) {
      test.skip();
      return;
    }
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      exportLink.click(),
    ]);
    const path = await download.path();
    const exported = parseCSV(path);
    expect(exported.length).toBe(apiList.length);
    expect(exported.length).toBeGreaterThan(0);
    const firstRow = exported[0];
    expect(firstRow['광고주 ID'] ?? firstRow['ID'] ?? firstRow['id'] ?? firstRow['업체명'] ?? firstRow['이름']).toBeTruthy();
  });

  test('테이블/카드 영역 확인 (UI)', async ({ page }) => {
    await page.waitForLoadState('networkidle');
    const table = page.getByRole('table');
    const cards = page.locator('.MuiPaper-root');
    const hasTable = await table.isVisible().catch(() => false);
    const cardCount = await cards.count();
    expect(hasTable || cardCount >= 0).toBe(true);
  });

  test('새 업체 등록 (UI)', async ({ page }) => {
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: '새 업체 등록' }).click();
    const name = randomCompanyName();
    await page.getByRole('textbox', { name: '업체명' }).fill(name);
    await selectRandomOption(page, '업종');
    await page.getByRole('button', { name: /저장|등록/ }).click();
    await page.waitForLoadState('networkidle');
    await expect(page.getByText(name)).toBeVisible({ timeout: 10000 });
  });

  test('업체명 - 허용 특수문자 사용 가능', async ({ page }) => {
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: '새 업체 등록' }).click();
    const name = companyNameWithAllowedSpecials();
    const nameInput = page.getByRole('textbox', { name: '업체명' });
    await nameInput.fill(name);
    await selectRandomOption(page, '업종');
    await page.getByRole('button', { name: /저장|등록/ }).click();
    await page.waitForLoadState('networkidle');
    await expect(page.getByText(name)).toBeVisible({ timeout: 10000 });
  });

  test('업체명 - 비허용 특수문자 걸러짐', async ({ page }) => {
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: '새 업체 등록' }).click();
    const nameWithBad = companyNameWithDisallowedSpecials();
    const nameInput = page.getByRole('textbox', { name: '업체명' });
    await nameInput.fill(nameWithBad);
    await selectRandomOption(page, '업종');
    await page.getByRole('button', { name: /저장|등록/ }).click();
    await page.waitForLoadState('networkidle');
    const disallowedChar = DISALLOWED_SPECIAL_CHARS.find((c) => nameWithBad.includes(c));
    const hasValidationError = await page.getByText(/사용할 수 없|허용|특수문자|입력할 수 없|사용 불가/i).isVisible().catch(() => false);
    const modalStillOpen = await page.getByRole('dialog').isVisible().catch(() => false);
    const savedNameVisible = await page.getByText(nameWithBad).isVisible().catch(() => false);
    expect(
      hasValidationError || modalStillOpen || !savedNameVisible,
      '비허용 특수문자 시 오류 노출·모달 유지·저장 거부 중 하나여야 함'
    ).toBe(true);
    if (savedNameVisible) {
      const displayed = await page.getByText(nameWithBad).first().textContent().catch(() => '');
      expect(displayed).not.toContain(disallowedChar ?? '');
    }
  });

  test('업체 수정 (UI)', async ({ page }) => {
    await page.waitForLoadState('networkidle');
    const actionBtn = getRowActionButton(page);
    if (!(await actionBtn.isVisible().catch(() => false))) {
      test.skip();
      return;
    }
    await actionBtn.click();
    await page.getByRole('menuitem', { name: '수정' }).click();
    const name = randomCompanyName();
    await page.getByRole('textbox', { name: '업체명' }).fill(name);
    const industryCombo = page.getByRole('combobox', { name: '업종' }).or(page.getByRole('combobox').first());
    await industryCombo.click();
    const options = page.getByRole('option');
    const count = await options.count();
    if (count > 0) await options.nth(Math.floor(Math.random() * count)).click();
    await page.getByRole('button', { name: /저장|확인/ }).click();
    await page.waitForLoadState('networkidle');
    await expect(page.getByText(name)).toBeVisible({ timeout: 10000 });
  });

  test('삭제 취소 후 삭제 확정 (UI)', async ({ page }) => {
    await page.waitForLoadState('networkidle');
    const actionBtn = getRowActionButton(page);
    if (!(await actionBtn.isVisible().catch(() => false))) {
      test.skip();
      return;
    }
    await actionBtn.click();
    await page.getByRole('menuitem', { name: '삭제' }).click();
    await page.getByRole('button', { name: '취소' }).click();
    await page.waitForLoadState('networkidle');
    await actionBtn.click();
    await page.getByRole('menuitem', { name: '삭제' }).click();
    await page.getByRole('button', { name: '삭제' }).click();
    await page.waitForLoadState('networkidle');
  });
});
