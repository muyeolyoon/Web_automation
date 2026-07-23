/**
 * 홈(/) 화면 테스트 케이스
 * 출처: Google Sheet A9:H102 (gid=66428581) — 시트 비공개 시 탐색 기반으로 작성
 * 시트 공유 후 이 파일을 TC ID·기대결과에 맞게 갱신하세요.
 */

/** 비로그인 — 홈 랜딩 노출/콘텐츠 */
export const homePublicCases = [
  {
    id: 'HOME-001',
    title: '지역 시뮬레이터 헤더 노출',
    expectText: '어느 지역에 광고하시나요?',
  },
  {
    id: 'HOME-002',
    title: '예산 프리셋 노출',
    expectText: '10만',
  },
  {
    id: 'HOME-003',
    title: '지역 선택 CTA',
    expectText: '지역을 선택해 주세요',
  },
  {
    id: 'HOME-004',
    title: '메인 CTA — 바로 시작하기',
    expectText: '바로 시작하기',
  },
  {
    id: 'HOME-005',
    title: '타겟팅 섹션',
    expectText: '동단위 지역 타켓팅',
  },
  {
    id: 'HOME-006',
    title: '광고 등록 섹션',
    expectText: '쉽고 간편한 광고 등록',
  },
  {
    id: 'HOME-007',
    title: '무료 영상 제작 섹션',
    expectText: '무료로 제작해',
  },
  {
    id: 'HOME-008',
    title: '무료 제작 신청 CTA',
    expectText: '무료 제작 신청하기',
  },
  {
    id: 'HOME-009',
    title: '제작 문의 CTA',
    expectText: '제작 문의하기',
  },
  {
    id: 'HOME-010',
    title: '카톡 문의 링크',
    expectRole: { role: 'link', name: '카톡 문의', exact: false },
  },
  {
    id: 'HOME-011',
    title: '대행사용 AdBuddy 링크',
    expectRole: { role: 'link', name: '대행사용 AdBuddy' },
  },
  {
    id: 'HOME-012',
    title: '약관 — 개인정보처리방침',
    expectRole: { role: 'button', name: '개인정보처리방침' },
  },
  {
    id: 'HOME-013',
    title: '약관 — 서비스 이용약관',
    expectRole: { role: 'button', name: '서비스 이용약관' },
  },
  {
    id: 'HOME-014',
    title: '약관 — 회원 이용약관',
    expectRole: { role: 'button', name: '회원 이용약관' },
  },
];

/** 로그인 후 — 하단 네비게이션 */
export const homeNavCases = [
  { id: 'HOME-N01', label: '홈', urlPattern: /\/$/ },
  { id: 'HOME-N02', label: '내 광고', urlPattern: /\/ad\/list/ },
  { id: 'HOME-N03', label: '리포트', urlPattern: /\/ad\/report/ },
  { id: 'HOME-N04', label: '더보기', urlPattern: /\/more/ },
];

/** 로그인 후 — 홈 고유 UI */
export const homeAuthCases = [
  {
    id: 'HOME-A01',
    title: '하단 네비 — 홈 탭',
    expectRole: { role: 'button', name: '홈' },
  },
  {
    id: 'HOME-A02',
    title: '하단 네비 — 내 광고 탭',
    expectRole: { role: 'button', name: '내 광고' },
  },
  {
    id: 'HOME-A03',
    title: '하단 네비 — 리포트 탭',
    expectRole: { role: 'button', name: '리포트' },
  },
  {
    id: 'HOME-A04',
    title: '하단 네비 — 더보기 탭',
    expectRole: { role: 'button', name: '더보기' },
  },
];
