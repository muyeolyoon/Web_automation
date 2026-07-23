/**
 * 회원가입 공통 헬퍼 (auth-signup.setup.js, signup.spec.js에서 사용)
 */
const fs = require('fs');
const path = require('path');

const { getGmailVerificationCode } = require('../utils/gmail-verification');
const { createTestFile } = require('../utils/test-files');

const _base = process.env.BASE_URL || 'https://qa.ad-buddy.net';
const BASE_URL = _base.endsWith('/') ? _base : `${_base}/`;
const SIGNUP_PASSWORD = process.env.ADBUDDY_SIGNUP_PASSWORD || 'emflaj14**';
const SIGNUP_ID_PREFIX = process.env.ADBUDDY_SIGNUP_ID_PREFIX || 'my.yoon';

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

function getNextSignupId() {
  const counterPath = path.join(process.cwd(), 'signup_counter.json');
  let x = 1;
  try {
    const data = fs.readFileSync(counterPath, 'utf8');
    x = parseInt(data, 10) || 1;
  } catch {}
  fs.writeFileSync(counterPath, String(x + 1));
  return `${SIGNUP_ID_PREFIX}.${x}`;
}

const ADJECTIVES = ['Big', 'Red', 'Blue', 'Quick', 'Smart', 'Fast', 'Cool', 'Bright', 'Clear', 'Happy'];
const NOUNS = ['Cat', 'Sun', 'Sky', 'Fox', 'Star', 'Bird', 'Fish', 'Tree', 'Wave', 'Cloud'];

function signupEmail() {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
  return `${adj}${noun}@test.com`;
}

/** 맨 앞자리 2~9 (0 아님, 112/119 등 관공서 번호 회피) */
function randomPhone() {
  const first = Math.floor(2 + Math.random() * 8);
  const rest = Array.from({ length: 10 }, () => Math.floor(Math.random() * 10)).join('');
  return `${first}${rest.slice(0, 2)}-${rest.slice(2, 6)}-${rest.slice(6)}`;
}

function randomBusinessNumber() {
  return Array.from({ length: 10 }, () => Math.floor(Math.random() * 10)).join('');
}

function randomCompanyName() {
  return 'test' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/** 인증코드 수신: .env의 GMAIL_USER(my.yoon@anypointmedia.com), GMAIL_APP_PASSWORD(16자) 사용 */
async function waitForVerificationCode() {
  for (let i = 0; i < 24; i++) {
    try {
      return await getGmailVerificationCode({
        timeout: 15000,
        from: 'master@anypointmedia.com',
        box: ['01.사이트', 'INBOX'],
      });
    } catch {
      if (i < 23) await new Promise((r) => setTimeout(r, 3000));
      else throw new Error('인증 메일을 2분 내에 받지 못했습니다.');
    }
  }
}

/** 회원가입 완료 + 마이페이지까지 이동 후 { signupId } 반환 */
async function runSignupWithExtensions(page, extensions) {
  const email = signupEmail();
  const phone = randomPhone();
  const signupId = getNextSignupId();
  const businessNumber = randomBusinessNumber();
  const companyName = randomCompanyName();

  await page.goto(BASE_URL);
  await page.getByRole('link', { name: '회원가입' }).click();
  await page.getByRole('link', { name: '일반 회원가입' }).click();

  await page.getByRole('textbox', { name: '이름' }).fill('test');
  await page.getByRole('textbox', { name: '이메일주소' }).fill(email);
  await page.getByRole('button', { name: '인증번호 받기' }).click();
  await new Promise((r) => setTimeout(r, 10000));
  const code = await waitForVerificationCode();
  await page.getByRole('textbox', { name: '자리 인증번호' }).fill(code);
  await page.getByRole('button', { name: '확인' }).click();

  await page.getByRole('textbox', { name: '휴대폰번호' }).fill(phone);
  await page.getByRole('textbox', { name: '아이디' }).fill(signupId);
  await page.getByRole('textbox', { name: '비밀번호', exact: true }).fill(SIGNUP_PASSWORD);
  await page.getByRole('textbox', { name: '비밀번호 확인' }).fill(SIGNUP_PASSWORD);

  await page.locator('div').filter({ hasText: '개인정보 및 약관2업체 유형3' }).nth(2).click();
  await page.getByText('전체 동의').click();
  await page.getByRole('button', { name: '다음' }).click();

  await page.getByText('대행사광고주 고객들의 광고 업무를 대행해주는 대행사 직원').first().click();
  await page.getByRole('button', { name: '다음' }).click();

  await page.getByRole('textbox', { name: '사업자등록번호' }).fill(businessNumber);
  await page.getByRole('textbox', { name: '상호명' }).fill(companyName);

  for (const ext of extensions) {
    const fileChooserPromise = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: '업로드' }).click();
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles(await createTestFile(ext));
    await new Promise((r) => setTimeout(r, 1500));
  }

  await page.getByRole('button', { name: '회원가입' }).click();
  await page.getByRole('link', { name: '홈으로' }).click();
  await page.getByRole('button', { name: 'open profile' }).click();
  await page.getByRole('link', { name: '마이페이지' }).click();
  await new Promise((r) => setTimeout(r, 5000));
  return { signupId };
}

module.exports = {
  BASE_URL,
  SIGNUP_PASSWORD,
  pick,
  getNextSignupId,
  signupEmail,
  randomPhone,
  randomBusinessNumber,
  randomCompanyName,
  waitForVerificationCode,
  runSignupWithExtensions,
  createTestFile,
};
