/**
 * 회원가입 1회 실행 → storage state 저장 (signup.spec.js 2·3번에서 재사용)
 */
const path = require('path');
const fs = require('fs');
const { test: setup } = require('@playwright/test');
const { runSignupWithExtensions, SIGNUP_PASSWORD } = require('./signup-helpers');

setup('회원가입 1회 (공통 계정)', async ({ page }) => {
  const { signupId } = await runSignupWithExtensions(page, ['jpg']);
  await page.context().storageState({ path: 'auth-signup.json' });
  fs.writeFileSync(
    path.join(process.cwd(), 'signup_state.json'),
    JSON.stringify({ signupId, password: SIGNUP_PASSWORD })
  );
});
