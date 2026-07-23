/**
 * 애드버디 마이페이지 (4-5: my1.yoon 계정)
 * - 1~3(회원가입 → 로그인 → 마이페이지 수정)은 signup.spec.js 온보딩 플로우에서 새 계정으로 실행 (A안)
 * - 4(광고 만들기), 5(광고 리스트)는 ad_create.spec.js, ad_list.spec.js에서 my1.yoon으로 실행
 * - 이 파일의 기존 테스트는 signup.spec.js로 통합됨. adbuddy-tests 프로젝트는 0 tests.
 */
import { test } from '@playwright/test';

test.skip('1-3 온보딩은 signup.spec.js에서 실행', () => {});
