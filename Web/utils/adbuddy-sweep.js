const fs = require('fs');
const path = require('path');
require(path.join(__dirname, '..', '..', 'playwright.env.bootstrap.js'));
const { chromium } = require('playwright');

const _u = process.env.BASE_URL || 'https://qa.ad-buddy.net';
const BASE_URL = _u.endsWith('/') ? _u : `${_u}/`;

async function safeText(locator) {
  try {
    const t = await locator.textContent();
    return (t ?? '').replace(/\s+/g, ' ').trim();
  } catch {
    return '';
  }
}

async function collectVisibleAnchors(page) {
  const anchors = page.locator('a[href]');
  const count = await anchors.count();
  const results = [];
  for (let i = 0; i < count; i++) {
    const a = anchors.nth(i);
    const visible = await a.isVisible().catch(() => false);
    if (!visible) continue;
    const href = (await a.getAttribute('href').catch(() => null)) ?? '';
    const text = await safeText(a);
    if (!href) continue;
    results.push({ text, href });
  }
  return results;
}

function normalizeHref(href) {
  if (!href) return '';
  if (href.startsWith('http://') || href.startsWith('https://')) return href;
  if (href.startsWith('/')) return new URL(href, BASE_URL).toString();
  return href;
}

async function main() {
  const browser = await chromium.launch({ headless: false, slowMo: 200 });
  const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1600, height: 900 } });
  const page = await context.newPage();

  const sweep = {
    baseUrl: BASE_URL,
    startedAt: new Date().toISOString(),
    pages: [],
    anchors: [],
    notes: [],
  };

  // 1) Login
  await page.goto(BASE_URL, { waitUntil: 'load' });
  await page.getByRole('link', { name: '로그인' }).click();
  await page.getByRole('textbox', { name: '아이디' }).fill(process.env.ADBUDDY_USER_MY1 || 'my1.yoon');
  await page.getByRole('textbox', { name: '비밀번호' }).fill(process.env.ADBUDDY_PASS_MY1 || 'emflaj14**');
  await page.getByRole('button', { name: '로그인' }).click();
  await page.waitForURL('**/', { timeout: 15000 });
  sweep.pages.push({ label: 'home-after-login', url: page.url() });

  // 2) Collect anchors on home
  let anchors = await collectVisibleAnchors(page);
  sweep.anchors.push({ page: page.url(), items: anchors });

  // 3) Open profile menu (if exists) and collect anchors again
  const profileBtn = page.getByRole('button', { name: 'open profile' });
  if (await profileBtn.isVisible().catch(() => false)) {
    await profileBtn.click();
    await page.waitForTimeout(500);
    anchors = await collectVisibleAnchors(page);
    sweep.anchors.push({ page: `${page.url()}#profile-open`, items: anchors });
  } else {
    sweep.notes.push('profile button not visible');
  }

  // 4) Best-effort: visit a small set of known routes and collect anchors there
  const candidatePaths = ['/ad/list', '/advertisers', '/mypage'];
  for (const p of candidatePaths) {
    const url = new URL(p, BASE_URL).toString();
    await page.goto(url, { waitUntil: 'load' });
    await page.waitForTimeout(500);
    sweep.pages.push({ label: p, url: page.url() });
    anchors = await collectVisibleAnchors(page);
    sweep.anchors.push({ page: page.url(), items: anchors });
  }

  // 5) Flatten + unique normalize
  const flat = [];
  for (const group of sweep.anchors) {
    for (const item of group.items) {
      flat.push({
        from: group.page,
        text: item.text,
        href: item.href,
        url: normalizeHref(item.href),
      });
    }
  }
  const seen = new Set();
  sweep.flatUnique = flat.filter((x) => {
    const key = `${x.text}@@${x.url}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  const outPath = path.join(process.cwd(), 'adbuddy_sweep.json');
  fs.writeFileSync(outPath, JSON.stringify(sweep, null, 2));
  console.log(`Wrote ${outPath}`);

  await context.close();
  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

