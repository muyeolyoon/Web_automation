/**
 * 애드버디 온보딩(1-3) E2E — 회원가입 1회(setup) 후 같은 계정으로 1·2·3번 실행
 * - 1 확장자 7종 (마이페이지) / 2 사업자등록증 5개 제한 (마이페이지) / 3 온보딩(비밀번호·마이페이지 수정)
 */
import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';

const { BASE_URL, createTestFile, pick } = require('./signup-helpers');

const randomName = () => pick(['멋진', '예쁜', '귀여운', '맑은', '신선한', '밝은', '아름다운', '따뜻한']) + pick(['사과', '바나나', '고양이', '강아지', '하늘', '바다', '꽃', '나무', '호랑이', '토끼']);
const randomCompanyNameEn = () => {
  const adj = pick(['Big', 'Red', 'Blue', 'Quick', 'Smart', 'Fast', 'Cool', 'Bright']);
  const noun = pick(['Cat', 'Sun', 'Sky', 'Fox', 'Star', 'Bird', 'Fish', 'Tree']);
  return adj + noun;
};
/** 맨 앞자리 2~9 (0 아님, 112/119 등 관공서 번호 회피) */
const randomPhoneMp = () => {
  const first = Math.floor(2 + Math.random() * 8);
  const rest = Array.from({ length: 10 }, () => Math.floor(Math.random() * 10)).join('');
  return `${first}${rest.slice(0, 2)}-${rest.slice(2, 6)}-${rest.slice(6)}`;
};
const randomEmailMp = () => `mp${Date.now().toString(36).slice(-6)}@test.com`;

/** 로그인 상태로 마이페이지(업로드 섹션)까지 이동 */
async function gotoMypageUploadSection(page) {
  await page.goto(BASE_URL);
  await page.getByRole('button', { name: 'open profile' }).click();
  await page.getByRole('link', { name: '마이페이지' }).click();
  await page.waitForLoadState('networkidle');
  await expect(page.getByText(/사업자등록증|업로드된 파일/).first()).toBeVisible({ timeout: 10000 });
}

test('1. 확장자 7종 (4개 업로드 → 4삭제 → 3업로드)', async ({ page }) => {
  test.setTimeout(180000);
  await gotoMypageUploadSection(page);
  const uploadSection = page.getByText('사업자등록증 및 통장사본').locator('..').or(page.locator('div').filter({ hasText: /사업자등록증|업로드된 파일/ }).first());
  // setup에서 jpg 1개 있음 → 3개 더 올려 4개 만든 뒤 4삭제, 3개 추가
  for (const ext of ['png', 'pdf', 'doc']) {
    const fileChooserPromise = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: '업로드' }).click();
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles(await createTestFile(ext));
    await new Promise((r) => setTimeout(r, 1500));
  }
  for (let i = 0; i < 4; i++) {
    const deleteBtns = uploadSection.getByRole('button', { name: 'delete' });
    if ((await deleteBtns.count()) === 0) break;
    await deleteBtns.first().click();
    await page.getByRole('button', { name: '삭제' }).click();
    await new Promise((r) => setTimeout(r, 1000));
  }
  for (const ext of ['docx', 'xls', 'xlsx']) {
    const fileChooserPromise = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: '업로드' }).click();
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles(await createTestFile(ext));
    await new Promise((r) => setTimeout(r, 1500));
  }
  await expect(page.getByText(/업로드된 파일:/)).toBeVisible({ timeout: 5000 });
});

test('2. 사업자등록증 최대 5개 제한', async ({ page }) => {
  test.setTimeout(180000);
  const MAX_FILES = 5;
  await gotoMypageUploadSection(page);
  const uploadSection = page.locator('div').filter({ hasText: /사업자등록증|업로드된 파일/ }).first();
  const getFileCount = () => uploadSection.getByRole('button', { name: 'delete' }).count();
  const initialCount = await getFileCount();
  const toUpload = Math.max(0, MAX_FILES - initialCount);
  for (let i = 0; i < toUpload; i++) {
    const fileChooserPromise = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: '업로드' }).click();
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles(await createTestFile('pdf'));
    await new Promise((r) => setTimeout(r, 2000));
  }
  const count = await getFileCount();
  expect(count).toBe(MAX_FILES);
  const uploadBtn = page.getByRole('button', { name: '업로드' });
  const isDisabled = await uploadBtn.isDisabled().catch(() => false);
  if (isDisabled) {
    expect(count).toBe(MAX_FILES);
  } else {
    await uploadBtn.click();
    const fileChooser2 = await page.waitForEvent('filechooser', { timeout: 5000 }).catch(() => null);
    if (fileChooser2) {
      await fileChooser2.setFiles(await createTestFile('jpg'));
      await new Promise((r) => setTimeout(r, 2000));
    }
    const countAfter = await getFileCount();
    expect(countAfter).toBe(MAX_FILES);
  }
});

test('3. 온보딩: 비밀번호 변경 → 재로그인 → 마이페이지 일부 수정', async ({ page }) => {
  test.setTimeout(180000);
  const statePath = path.join(process.cwd(), 'signup_state.json');
  const { signupId, password: ORIGINAL_PW } = JSON.parse(fs.readFileSync(statePath, 'utf8'));
  const TEMP_PW = 'Emflaj14**';

  await page.goto(BASE_URL);
  await new Promise((r) => setTimeout(r, 2000));
  await page.getByRole('button', { name: 'open profile' }).click();
  await page.getByRole('link', { name: '마이페이지' }).click();
  await page.waitForLoadState('networkidle');

  await page.getByRole('button', { name: '비밀번호 변경' }).click();
  await page.getByRole('textbox', { name: '현재 비밀번호' }).fill(ORIGINAL_PW);
  await page.getByRole('textbox', { name: '새 비밀번호', exact: true }).fill(TEMP_PW);
  await page.getByRole('textbox', { name: '새 비밀번호 확인' }).fill(TEMP_PW);
  await page.getByRole('button', { name: '저장' }).click();

  await page.getByRole('button', { name: 'open profile' }).click();
  await page.getByRole('link', { name: '로그아웃' }).click();
  await page.waitForLoadState('load');
  if (!page.url().includes('/login')) {
    await page.getByRole('link', { name: '로그인' }).click();
  }
  const idInput = page.getByRole('textbox', { name: '아이디' });
  await expect(idInput).toBeVisible({ timeout: 10000 });
  await idInput.fill(signupId);
  await page.getByRole('textbox', { name: '비밀번호' }).fill(TEMP_PW);
  await page.getByRole('button', { name: '로그인' }).click();
  await expect(page.getByRole('link', { name: '광고', exact: true })).toBeVisible({ timeout: 10000 });

  await page.getByRole('button', { name: 'open profile' }).click();
  await page.getByRole('link', { name: '마이페이지' }).click();
  await page.getByRole('button', { name: '비밀번호 변경' }).click();
  await page.getByRole('textbox', { name: '현재 비밀번호' }).fill(TEMP_PW);
  await page.getByRole('textbox', { name: '새 비밀번호', exact: true }).fill(ORIGINAL_PW);
  await page.getByRole('textbox', { name: '새 비밀번호 확인' }).fill(ORIGINAL_PW);
  await page.getByRole('button', { name: '저장' }).click();

  await page.getByRole('button', { name: '변경' }).nth(1).click();
  await page.getByRole('textbox', { name: '이름' }).fill(randomName());
  await page.getByRole('button', { name: '저장' }).click();
  await page.getByRole('button', { name: '변경' }).nth(3).click();
  await page.getByRole('textbox', { name: '휴대폰번호' }).fill(randomPhoneMp());
  await page.getByRole('button', { name: '저장' }).click();
  await page.getByRole('button', { name: '변경' }).nth(4).click();
  await page.getByRole('textbox', { name: '상호명' }).fill(randomCompanyNameEn());
  await page.getByRole('button', { name: '저장' }).click();
  await page.getByRole('button', { name: '변경' }).nth(5).click();
  const taxModal = page.getByRole('dialog');
  const taxEmailInput = taxModal.getByRole('textbox').first();
  if (await taxEmailInput.isVisible().catch(() => false)) {
    await taxEmailInput.fill(randomEmailMp());
  }
  await page.getByRole('button', { name: '저장' }).click();
});