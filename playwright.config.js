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
  testDir: './Web',
  timeout: 30000,
  workers: 1,
  use: {
    ignoreHTTPSErrors: true,
    headless: false,
    viewport: { width: 1920, height: 1080 },
    launchOptions: {
      slowMo: 1500,
      args: [
        '--window-size=1920,1080',
        getWindowPositionArg(),
      ],
    },
    trace: 'retain-on-failure',
  },
  projects: [
    // ========== Flower QA 애드버디 프론트 (신 UI) ==========
    {
      name: 'adbuddy-new-setup',
      testMatch: /adbuddy-new\/auth\.setup\.js/,
      timeout: 60000,
    },
    {
      name: 'adbuddy-new-smoke',
      testMatch: /adbuddy-new\/smoke\.spec\.js/,
      timeout: 90000,
      use: { storageState: 'auth-adbuddy-new.json' },
      dependencies: ['adbuddy-new-setup'],
    },
    {
      name: 'adbuddy-new-public',
      testMatch: /adbuddy-new\/public\.spec\.js/,
      timeout: 90000,
    },
    {
      name: 'adbuddy-new-home-public',
      testMatch: /adbuddy-new\/home-public\.spec\.js/,
      timeout: 120000,
    },
    {
      name: 'adbuddy-new-home-auth',
      testMatch: /adbuddy-new\/home-auth\.spec\.js/,
      timeout: 120000,
      use: { storageState: 'auth-adbuddy-new.json' },
      dependencies: ['adbuddy-new-setup'],
    },
    // FLOWER(campaign-web) — 레거시 adbuddy와 분리
    { name: 'flower', testMatch: /flower\/.*\.spec\.js/ },
  ],
});
