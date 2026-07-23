import { test, expect } from '@playwright/test';
import { adbuddyOriginSlash, passMy1, userMy1 } from './env.js';

async function loginMy1Yoon(page) {
  await page.goto(adbuddyOriginSlash());
  await page.getByRole('link', { name: '로그인' }).click();
  await page.getByRole('textbox', { name: '아이디' }).fill(userMy1());
  await page.getByRole('textbox', { name: '비밀번호' }).fill(passMy1());
  await page.getByRole('button', { name: '로그인' }).click();
  await page.waitForURL('**/', { timeout: 15000 });
}

async function assertNoHorizontalOverflow(page) {
  const hasOverflow = await page.evaluate(() => {
    const el = document.documentElement;
    return el.scrollWidth > el.clientWidth;
  });
  expect(hasOverflow, '가로 스크롤(레이아웃 overflow-x)이 없어야 합니다.').toBe(false);
}

async function assertVisibleImagesWithinViewport(page) {
  const images = page.locator('img');
  const count = await images.count();
  const vp = page.viewportSize() ?? { width: 1920, height: 1080 };

  for (let i = 0; i < count; i++) {
    const img = images.nth(i);
    if (!(await img.isVisible().catch(() => false))) continue;
    const box = await img.boundingBox().catch(() => null);
    if (!box) continue;
    // 이미지가 화면 밖으로 튀어나오거나, 화면보다 넓어져 수평 스크롤을 유발하지 않아야 함
    expect(box.x, '이미지 시작 x는 0 이상').toBeGreaterThanOrEqual(-1);
    expect(box.width, '이미지 폭은 viewport 폭 이하여야 함').toBeLessThanOrEqual(vp.width + 1);
  }
}

function pickRandomIndex(n) {
  return Math.floor(Math.random() * n);
}

function pickRandomDistinct(arr, take) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, take);
}

async function getVisibleIndices(locator) {
  const n = await locator.count();
  const out = [];
  for (let i = 0; i < n; i++) {
    const el = locator.nth(i);
    if (await el.isVisible().catch(() => false)) out.push(i);
  }
  return out;
}

async function clickNoticeAndAssertOpened(page, button) {
  await button.scrollIntoViewIfNeeded().catch(() => {});
  const beforeUrl = page.url();
  const btnText = ((await button.textContent().catch(() => '')) ?? '').replace(/\s+/g, ' ').trim();
  await button.click();
  await page.waitForTimeout(600);

  const afterUrl = page.url();
  const urlChanged = afterUrl !== beforeUrl;
  const textVisible = btnText ? await page.getByText(btnText).first().isVisible().catch(() => false) : false;
  expect(urlChanged || textVisible, '공지 항목 클릭 후 화면 변화(URL 변경 또는 텍스트 노출)가 있어야 합니다.').toBe(true);
}

async function clickFaqAndAssertExpanded(page, button) {
  await button.scrollIntoViewIfNeeded().catch(() => {});
  const before = await button.getAttribute('aria-expanded').catch(() => null);
  const controls = await button.getAttribute('aria-controls').catch(() => null);
  const btnText = ((await button.textContent().catch(() => '')) ?? '').replace(/\s+/g, ' ').trim();

  await button.click();
  await page.waitForTimeout(400);

  const after = await button.getAttribute('aria-expanded').catch(() => null);
  if (before !== null || after !== null) {
    // aria-expanded가 있는 UI면 true로 바뀌는지 확인
    await expect(button).toHaveAttribute('aria-expanded', /true/i);
    if (controls) {
      await expect(page.locator(`#${controls}`)).toBeVisible({ timeout: 3000 });
    }
    return;
  }
  // aria 정보가 없으면: 해당 항목(근접 컨테이너)에 답변 텍스트/이미지가 나타나는지 확인
  const wrapper = button.locator('xpath=ancestor::*[self::li or self::div][1]');
  const wrapperText = await wrapper.textContent().catch(() => '');
  const normalized = (wrapperText ?? '').replace(/\s+/g, ' ').trim();
  expect(
    normalized.length,
    '클릭 후 답변 텍스트가 표시되어야 합니다.'
  ).toBeGreaterThan(btnText.length);
}

test.describe('FAQ / 공지사항', () => {
  test.beforeEach(async ({ page }) => {
    await loginMy1Yoon(page);
  });

  test('자주 묻는 질문 - 랜덤 항목 열기 + 이미지/레이아웃 확인', async ({ page }) => {
    test.setTimeout(60000);

    await page.getByRole('link', { name: '자주 묻는 질문' }).first().click();
    await expect(page).toHaveURL(/\/faq/);

    // FAQ 항목 버튼: 종종 '?' 또는 '.' 로 끝남
    const questionButtons = page.getByRole('button').filter({ hasText: /[?.]\s*$/ });

    const btnCount = await questionButtons.count();
    expect(btnCount, 'FAQ 항목 버튼이 최소 1개는 있어야 합니다.').toBeGreaterThan(0);

    const idx = pickRandomIndex(btnCount);
    const btn = questionButtons.nth(idx);
    const questionText = (await btn.textContent().catch(() => ''))?.trim();
    await clickFaqAndAssertExpanded(page, btn);

    // 펼쳐진 콘텐츠가 로딩/렌더 될 시간
    await page.waitForTimeout(500);

    // 최소한 질문 텍스트 주변의 내용이 존재하는지 가볍게 확인
    if (questionText) {
      await expect(page.getByText(questionText).first()).toBeVisible();
    }

    await assertNoHorizontalOverflow(page);
    await assertVisibleImagesWithinViewport(page);

    // 아래 리스트에서도 랜덤으로 5개 정도 추가 클릭
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(800);

    const visibleIndices = (await getVisibleIndices(questionButtons)).filter((i) => i !== idx);
    const toClick = Math.min(5, visibleIndices.length);
    const picked = pickRandomDistinct(visibleIndices, toClick);
    for (const i of picked) {
      const b = questionButtons.nth(i);
      await clickFaqAndAssertExpanded(page, b);
      await assertNoHorizontalOverflow(page);
      await assertVisibleImagesWithinViewport(page);
    }
  });

  test('공지사항 - 첫 공지 열기 + 이미지/레이아웃 확인', async ({ page }) => {
    test.setTimeout(60000);

    await page.getByRole('link', { name: '공지사항' }).click();
    await expect(page).toHaveURL(/\/notice/);

    // 공지 리스트에서 텍스트가 있는 버튼들을 후보로 잡고, 상단 1개 + 하단(스크롤 후) 5개 클릭
    const noticeButtons = page.getByRole('button').filter({ hasNotText: /^$/ });

    const firstNoticeBtn = noticeButtons.first();
    await clickNoticeAndAssertOpened(page, firstNoticeBtn);

    await page.waitForTimeout(500);

    await assertNoHorizontalOverflow(page);
    await assertVisibleImagesWithinViewport(page);

    // 아래에 있는 항목도 클릭
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(800);
    const visible = await getVisibleIndices(noticeButtons);
    const toClick = Math.min(5, visible.length);
    const picked = pickRandomDistinct(visible, toClick);
    for (const i of picked) {
      await clickNoticeAndAssertOpened(page, noticeButtons.nth(i));
      await assertNoHorizontalOverflow(page);
      await assertVisibleImagesWithinViewport(page);
    }
  });
});

