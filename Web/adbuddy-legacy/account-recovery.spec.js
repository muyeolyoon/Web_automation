import { test, expect } from '@playwright/test';
import { adbuddyBaseUrl, userMy1 } from './env.js';

const BASE_URL = adbuddyBaseUrl();

async function gotoLogin(page) {
  await page.goto(`${BASE_URL}/`);
  await page.getByRole('link', { name: '로그인' }).click();
  await expect(page.getByRole('link', { name: '아이디 찾기' })).toBeVisible({ timeout: 10000 });
}

async function clickPrimaryAction(page) {
  const btn = page
    .getByRole('button', { name: /찾기|확인|다음|전송|요청|인증번호|메일|재설정|비밀번호/i })
    .first();
  await btn.click();
}

async function expectValidationShown(page) {
  // UI 텍스트 또는 aria-invalid 둘 중 하나라도 잡히면 OK
  const hasErrorText = await page
    .getByText(/필수|입력해|입력하|확인해|올바르|형식|유효|이메일/i)
    .first()
    .isVisible()
    .catch(() => false);

  const hasInvalidField = await page
    .locator('[aria-invalid="true"]')
    .first()
    .isVisible()
    .catch(() => false);

  expect(hasErrorText || hasInvalidField, '필수/형식 검증 결과(에러 텍스트 또는 aria-invalid)가 보여야 합니다.').toBe(true);
}

test.describe('계정 찾기(아이디/비번 찾기) - 가벼운 UI 검증', () => {
  test('아이디 찾기 - 빈값/형식 오류', async ({ page }) => {
    test.setTimeout(60000);

    await gotoLogin(page);
    await page.getByRole('link', { name: '아이디 찾기' }).click();
    await expect(page).toHaveURL(/forgot-id/i);

    const nameInput = page.getByRole('textbox', { name: '이름' });
    const emailInput = page.getByRole('textbox', { name: /이메일주소|이메일/i });

    // 1) 빈값 제출 → 필수 검증
    await clickPrimaryAction(page);
    await expectValidationShown(page);

    // 2) 이메일 형식 오류 제출 → 형식 검증
    await nameInput.fill('테스트');
    await emailInput.fill('not-an-email');
    await clickPrimaryAction(page);
    await expectValidationShown(page);
  });

  test('비밀번호 찾기 - 빈값/형식 오류', async ({ page }) => {
    test.setTimeout(60000);

    await gotoLogin(page);
    await page.getByRole('link', { name: '비밀번호 찾기' }).click();
    await expect(page).toHaveURL(/forgot-password/i);

    // 페이지마다 필드 구성이 달라질 수 있어, 존재하는 입력만 채워서 검증
    const idInput = page.getByRole('textbox', { name: /아이디/i }).first();
    const emailInput = page.getByRole('textbox', { name: /이메일주소|이메일/i }).first();

    // 1) 빈값 제출 → 필수 검증
    await clickPrimaryAction(page);
    await expectValidationShown(page);

    // 2) 이메일 형식 오류 제출 → 형식 검증(필드가 있을 때만)
    if (await idInput.isVisible().catch(() => false)) {
      await idInput.fill(userMy1());
    }
    if (await emailInput.isVisible().catch(() => false)) {
      await emailInput.fill('not-an-email');
    }
    await clickPrimaryAction(page);
    await expectValidationShown(page);
  });
});

