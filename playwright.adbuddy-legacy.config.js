/**
 * 구 qa.ad-buddy.net UI Playwright (레거시)
 * 예: npx playwright test --config=playwright.adbuddy-legacy.config.js
 */
require('./playwright.env.bootstrap.js');
const { defineConfig } = require('@playwright/test');
const { execSync } = require('child_process');

function getWindowPositionArg() {
  try {
    const ps = [
      'Add-Type -AssemblyName System.Windows.Forms;',
      '$screens = [System.Windows.Forms.Screen]::AllScreens;',
      '$idx = if ($screens.Count -ge 3) { 2 } elseif ($screens.Count -ge 2) { 1 } else { 0 };',
      '$b = $screens[$idx].Bounds;',
      '"{0},{1}" -f $b.X, $b.Y',
    ].join(' ');
    const out = execSync(`powershell -NoProfile -Command "${ps}"`, { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
    if (/^-?\d+,-?\d+$/.test(out)) return `--window-position=${out}`;
  } catch {
    // ignore
  }
  return '--window-position=0,0';
}

module.exports = defineConfig({
  testDir: './Web/adbuddy-legacy',
  timeout: 30000,
  workers: 1,
  use: {
    ignoreHTTPSErrors: true,
    headless: false,
    viewport: { width: 1920, height: 1080 },
    launchOptions: {
      slowMo: 1500,
      args: ['--window-size=1920,1080', getWindowPositionArg()],
    },
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'signup-setup', testMatch: /auth-signup\.setup\.js/, timeout: 180000 },
    {
      name: 'signup',
      testMatch: /signup\.spec\.js/,
      timeout: 180000,
      use: { storageState: 'auth-signup.json' },
      dependencies: ['signup-setup'],
    },
    { name: 'signup-email-verify', testMatch: /signup-email-verify\.spec\.js/, timeout: 120000 },
    { name: 'ad-create-full', testMatch: /ad_create\.spec\.js/, timeout: 300000 },
    { name: 'ad-list', testMatch: /ad_list\.spec\.js/, timeout: 90000 },
    { name: 'adbuddy-tests', testMatch: /mypage_edit\.spec\.js/, timeout: 90000 },
    { name: 'adbuddy-login', testMatch: /login-adbuddy\.spec\.js/ },
    { name: 'adbuddy-faq-notice', testMatch: /faq-notice\.spec\.js/, timeout: 60000 },
    { name: 'adbuddy-account-recovery', testMatch: /account-recovery\.spec\.js/, timeout: 60000 },
  ],
});
