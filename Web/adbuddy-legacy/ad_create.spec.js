/**
 * 애드버디 광고 생성 + 심사 E2E (한 흐름)
 * - 1. 광고 생성 (애드버디 로그인 → 업체·영상·서류·일정·지역·광고비 → 등록)
 * - 2. 심사 (FLOWER campaign-web 로그인 → Campaign/Creatives Approve)
 * - 3. 애드버디 광고 목록에서 예정 상태 확인
 */
import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { adbuddyBaseUrl, adbuddyOriginSlash, campaignWebOrigin, passMy, passMy1, userMy, userMy1 } from './env.js';

/** 오늘 날짜 + counter로 고유 광고 이름 생성 (ad_create_counter.json) */
function getNextAdName() {
  const today = new Date();
  const todayStr = today.getFullYear() + String(today.getMonth() + 1).padStart(2, '0') + String(today.getDate()).padStart(2, '0');
  const counterPath = path.join(process.cwd(), 'ad_create_counter.json');
  let x = 1;
  try {
    const data = fs.readFileSync(counterPath, 'utf8');
    x = parseInt(data, 10) || 1;
  } catch {
    // 파일 없으면 1부터 시작
  }
  const adName = `${todayStr}_test_${x}`;
  fs.writeFileSync(counterPath, String(x + 1));
  return adName;
}

/** 날짜에 영업일(일~토 제외) N일 추가 */
function addBusinessDays(date, days) {
  const result = new Date(date);
  let added = 0;
  while (added < days) {
    result.setDate(result.getDate() + 1);
    const d = result.getDay();
    if (d !== 0 && d !== 6) added++;
  }
  return result;
}

/** 허용 광고 길이 (초) */
const VALID_DURATIONS = [15, 20, 30, 45, 60];

/** 폴더에서 mp4 선택, 파일명에서 "N초" 추출해 duration 반환 */
function getRandomVideoFromFolder(folderPath) {
  const files = fs.readdirSync(folderPath).filter((f) => f.toLowerCase().endsWith('.mp4'));
  if (files.length === 0) throw new Error(`No mp4 files in ${folderPath}`);
  const fileName = files[Math.floor(Math.random() * files.length)];
  const fullPath = path.join(folderPath, fileName);
  const match = fileName.match(/(\d+)\s*초/);
  const durationSec = match ? parseInt(match[1], 10) : 30;
  const duration = VALID_DURATIONS.includes(durationSec)
    ? durationSec
    : VALID_DURATIONS.reduce((a, b) => (Math.abs(b - durationSec) < Math.abs(a - durationSec) ? b : a));
  return { path: fullPath, fileName, duration };
}

test('광고 만들기 및 심사', async ({ page }) => {
  test.setTimeout(300000); // create + review 통합이라 5분
  let adName = '';
  let videoFileName = '';

  await test.step('1. 광고 생성', async () => {
    await page.goto(adbuddyOriginSlash());
    await page.getByRole('link', { name: '로그인' }).click();
    await page.getByRole('textbox', { name: '아이디' }).fill(userMy1());
    await page.getByRole('textbox', { name: '비밀번호' }).fill(passMy1());
    await page.getByRole('button', { name: '로그인' }).click();
    await page.waitForURL('**/', { timeout: 10000 });

    await page.getByRole('link', { name: '광고', exact: true }).click();
    await page.getByRole('link', { name: '광고 만들기' }).click();
    await page.getByRole('combobox', { name: '업체명' }).click();
    await page.getByRole('option', { name: 'Test01' }).waitFor({ state: 'visible', timeout: 10000 });
    await page.getByRole('option', { name: 'Test01' }).click();
    await page.getByRole('button', { name: '다음' }).click();

    const fileChooserPromise = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: '새 영상 업로드' }).click();
    const fileChooser = await fileChooserPromise;
    const videoFolder = 'D:\\SKBAsset';
    const { path: videoPath, fileName: vfn, duration } = getRandomVideoFromFolder(videoFolder);
    videoFileName = vfn;
    await fileChooser.setFiles(videoPath);
    await page.getByRole('button', { name: `${duration} seconds` }).click();
    const fileChooser2Promise = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: '서류 업로드' }).click();
    const fileChooser2 = await fileChooser2Promise;
    await fileChooser2.setFiles('D:\\gPark.jpg');
    await page.getByRole('button', { name: '다음' }).click();

    await page.locator('.MuiInputBase-root').first().click();
    adName = getNextAdName();
    await page.getByRole('textbox', { name: '광고 이름' }).fill(adName);

    const today = new Date();
    const startDate = addBusinessDays(today, 3);
    const startDay = startDate.getDate();
    await page.getByRole('textbox', { name: '시작일' }).click();
    await page.getByRole('button', { name: 'Choose date' }).first().click();
    await page.getByRole('gridcell', { name: String(startDay), exact: true }).click();
    const endDate = new Date(startDate);
    endDate.setMonth(endDate.getMonth() + 1);
    const endDay = endDate.getDate();
    await page.getByRole('button', { name: 'Choose date' }).nth(1).click({ timeout: 10000 });
    await page.getByRole('button', { name: 'Next month' }).click();
    await page.getByRole('gridcell', { name: String(endDay), exact: true }).click();
    await page.getByText('광고 지역지역 검색선택된 지역:지역을 선택해주세요').click();
    await page.getByRole('button', { name: '지역 검색' }).click();
    await page.getByRole('textbox', { name: '법정동 검색' }).click();
    await page.getByRole('textbox', { name: '법정동 검색' }).fill('강남');
    await page.getByRole('textbox', { name: '법정동 검색' }).press('Enter');
    await page.getByText('구 대치동').click();
    await page.getByText('서울특별시 강남구 세곡동').click();
    await page.locator('div').filter({ hasText: /^서울특별시 강남구 압구정동$/ }).click();
    await page.getByRole('button', { name: '선택 완료' }).click();
    await page.getByRole('textbox', { name: '광고비 (원)' }).click();
    await page.getByRole('textbox', { name: '광고비 (원)' }).fill('10,0000');
    await page.getByRole('button', { name: '다음' }).click();
    await page.getByRole('button', { name: '등록' }).click();
    await page.getByRole('button', { name: '확인' }).click();

    fs.writeFileSync(path.join(process.cwd(), 'ad_create_state.json'), JSON.stringify({ adName, videoFileName }));
  });

  await test.step('2. 심사 - campaign-web 로그인 및 Campaign 승인', async () => {
    await page.goto(`${campaignWebOrigin()}/login`);
    await page.getByRole('button', { name: 'DEV' }).click();
    await page.getByRole('menuitem', { name: 'QA', exact: true }).click();
    await page.getByTestId('email-input').click();
    await page.getByTestId('email-input').fill(userMy());
    await page.getByTestId('email-input').press('Tab');
    await page.getByTestId('password-input').fill(passMy());
    await page.getByTestId('login-button').click();
    await page.waitForURL('**/campaigns**', { timeout: 10000 });

    await page.getByRole('link', { name: 'Review' }).click();
    await page.getByRole('link', { name: 'Campaigns' }).click();

    const campaignCardAnypoint = page.getByText(adName).locator('xpath=ancestor::*[.//button[contains(., "Approve")]][1]');
    await campaignCardAnypoint.getByRole('button', { name: 'Approve' }).click();
    await page.getByRole('button', { name: 'Accept' }).click();

    await page.getByRole('button', { name: 'anypointMedia' }).click();
    await page.getByRole('textbox', { name: 'Search...' }).fill('skb');
    await page.getByRole('menuitem', { name: 'SKB' }).click();
    const campaignCardSKB = page.getByText(adName).locator('xpath=ancestor::*[.//button[contains(., "Approve")]][1]');
    await campaignCardSKB.getByRole('button', { name: 'Approve' }).click();
    await page.getByRole('button', { name: 'Accept' }).click();
  });

  await test.step('3. 심사 - Creatives(Direct) 승인', async () => {
    await page.getByRole('link', { name: 'Creatives(Direct)' }).click();
    const creativeCardAnypoint = page.locator('div').filter({ hasText: videoFileName }).filter({ has: page.getByRole('button', { name: 'Accept all' }) }).first();
    await creativeCardAnypoint.getByRole('button', { name: 'Accept all' }).first().click();
    await page.getByRole('dialog').getByRole('button', { name: 'Approve' }).click();

    await page.getByRole('button', { name: 'anypointMedia' }).click();
    await page.getByRole('textbox', { name: 'Search...' }).fill('skb');
    await page.getByRole('menuitem', { name: 'SKB' }).click();
    const creativeCardSKB = page.locator('div').filter({ hasText: videoFileName }).filter({ has: page.getByRole('button', { name: 'Accept all' }) }).first();
    await creativeCardSKB.getByRole('button', { name: 'Accept all' }).first().click();
    await page.getByRole('dialog').getByRole('button', { name: 'Approve' }).click();
  });

  await test.step('4. 애드버디 광고 목록에서 예정 상태 확인', async () => {
    await page.goto(adbuddyOriginSlash());
    if (await page.getByRole('link', { name: '로그인' }).isVisible()) {
      await page.getByRole('link', { name: '로그인' }).click();
      await page.getByRole('textbox', { name: '아이디' }).fill(userMy1());
      await page.getByRole('textbox', { name: '비밀번호' }).fill(passMy1());
      await page.getByRole('button', { name: '로그인' }).click();
      await page.waitForURL('**/', { timeout: 10000 });
    }
    await page.goto(`${adbuddyBaseUrl()}/ad/list`);
    const adRow = page.locator('tr, [role="row"], div').filter({ hasText: adName }).filter({ hasText: '예정' }).first();
    await expect(adRow).toBeVisible();
  });
});
