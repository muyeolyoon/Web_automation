/**
 * Playwright 실행 전 환경 변수 로드 (2번 방식)
 * - DOTENV_CONFIG_PATH 지정 시: 해당 파일만 로드 (상대/절대 경로)
 * - 없으면 PLAYWRIGHT_ENV=qa|prod (기본 qa) → .env.qa / .env.prod
 * - 위 파일이 없으면 기존 .env (하위 호환)
 */
const path = require('path');
const fs = require('fs');

const root = process.cwd();

function loadPlaywrightEnv() {
  const explicit = process.env.DOTENV_CONFIG_PATH;
  if (explicit) {
    const p = path.isAbsolute(explicit) ? explicit : path.join(root, explicit);
    require('dotenv').config({ path: p });
    return;
  }

  const env = (process.env.PLAYWRIGHT_ENV || 'qa').toLowerCase();
  const fileName = env === 'prod' ? '.env.prod' : '.env.qa';
  const primary = path.join(root, fileName);
  if (fs.existsSync(primary)) {
    require('dotenv').config({ path: primary });
    return;
  }

  require('dotenv').config({ path: path.join(root, '.env') });
}

loadPlaywrightEnv();
