/**
 * 광고주 관리 전용 설정 (레거시 UI) — Web/adbuddy-advertisers-legacy/
 * 예: npx playwright test --config=playwright.advertisers.config.js
 */
require('./playwright.env.bootstrap.js');
const { defineConfig } = require('@playwright/test');
const { execSync } = require('child_process');

function getWindowPositionArg() {
  // Windows: 모니터가 3개 이상이면 3번(인덱스 2), 2개면 2번(인덱스 1), 1개면 (0,0)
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
    // ignore and fallback
  }
  return '--window-position=0,0';
}

module.exports = defineConfig({
  testDir: './Web/adbuddy-advertisers-legacy',
  timeout: 60000,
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
    { name: 'ad-advertisers-setup', testMatch: /\.setup\.js$/ },
    {
      name: 'ad-advertisers',
      testMatch: /\.spec\.js$/,
      timeout: 90000,
      use: { storageState: 'auth-advertisers.json' },
      dependencies: ['ad-advertisers-setup'],
    },
  ],
});
