/**
 * 애드버디 Playwright 테스트용 환경 값 (process.env는 playwright.config 로드 후 주입)
 * .env.qa / .env.prod 에 BASE_URL, ADBUDDY_* 를 두고 사용
 */

export function adbuddyBaseUrl() {
  return (process.env.BASE_URL || 'https://qa.ad-buddy.net').replace(/\/$/, '');
}

export function adbuddyOriginSlash() {
  return `${adbuddyBaseUrl()}/`;
}

export function userMy1() {
  return process.env.ADBUDDY_USER_MY1 || 'my1.yoon';
}

export function passMy1() {
  return process.env.ADBUDDY_PASS_MY1 || 'emflaj14**';
}

export function userMy() {
  return process.env.ADBUDDY_USER_MY || 'my.yoon';
}

export function passMy() {
  return process.env.ADBUDDY_PASS_MY || 'emflaj14**';
}

/** 광고 심사(campaign-web) 베이스 URL */
export function campaignWebOrigin() {
  return (process.env.CAMPAIGN_WEB_BASE_URL || 'https://flower-qa-campaign-web.anypoint.tv').replace(/\/$/, '');
}
