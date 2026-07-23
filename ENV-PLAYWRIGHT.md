# Playwright 환경 변수 (.env.qa / .env.prod)

`playwright.config.js` / `playwright.advertisers.config.js` 로드 시 `playwright.env.bootstrap.js`가 다음 순서로 환경 파일을 읽습니다.

1. `DOTENV_CONFIG_PATH`가 있으면 해당 파일만
2. 없으면 `PLAYWRIGHT_ENV`(기본 `qa`)에 따라 `.env.qa` 또는 `.env.prod`
3. 위 파일이 없으면 기존 `.env` (하위 호환)

## 준비

- `.env.qa.example` → 복사 후 `.env.qa`로 저장하고 값 입력
- 상용: `.env.prod.example` → `.env.prod`

## 실행 예시

```bash
# QA (기본)
npx playwright test Web/adbuddy-new

# QA 명시
npm run test:adbuddy:qa

# 구 UI (qa.ad-buddy.net)
npm run test:adbuddy:legacy
```

## 주요 변수

| 변수 | 설명 |
|------|------|
| `BASE_URL` | Flower QA 애드버디 프론트 (기본 `flower-qa-adbuddy-frontend.anypoint.tv`) |
| `ADBUDDY_USER` / `ADBUDDY_PASS` | 신 UI smoke 로그인 (adbuddy-new) |
| `ADBUDDY_USER_MY1` / `ADBUDDY_PASS_MY1` | 레거시·광고 만들기 등 |
| `ADBUDDY_USER_MY` / `ADBUDDY_PASS_MY` | campaign-web(FLOWER) 등 |
| `CAMPAIGN_WEB_BASE_URL` | 심사용 campaign-web |
| `ADBUDDY_SIGNUP_PASSWORD` | 회원가입 플로우 비밀번호 (signup-helpers) |
| `GMAIL_USER` / `GMAIL_APP_PASSWORD` | 이메일 인증 테스트 |

특정 파일만 지정하려면:

```bash
set DOTENV_CONFIG_PATH=.env.prod
npx playwright test Web/adbuddy-new
```
