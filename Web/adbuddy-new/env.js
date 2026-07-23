/**
 * Flower QA 애드버디 프론트 Playwright 환경 값
 * .env.qa / .env.prod — BASE_URL, ADBUDDY_USER, ADBUDDY_PASS 등
 */

export function adbuddyBaseUrl() {
  return (process.env.BASE_URL || 'https://flower-qa-adbuddy-frontend.anypoint.tv').replace(/\/$/, '');
}

export function adbuddyLoginUrl() {
  return `${adbuddyBaseUrl()}/login`;
}

export function user() {
  return process.env.ADBUDDY_USER || process.env.ADBUDDY_USER_MY || 'my.yoon.30';
}

export function pass() {
  return process.env.ADBUDDY_PASS || process.env.ADBUDDY_PASS_MY || 'emflaj14**';
}

/** FLOWER campaign-web (심사) — flower 테스트와 공유 */
export function campaignWebOrigin() {
  return (process.env.CAMPAIGN_WEB_BASE_URL || 'https://flower-qa-campaign-web.anypoint.tv').replace(
    /\/$/,
    ''
  );
}

export function userMy() {
  return process.env.ADBUDDY_USER_MY || 'my.yoon';
}

export function passMy() {
  return process.env.ADBUDDY_PASS_MY || 'emflaj14**';
}
