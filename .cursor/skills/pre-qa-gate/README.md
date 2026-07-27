# Pre-QA Gate — 동작 과정

본격 QA 들어가기 전에 **Smoke + Figma 설계 대조**를 한 번에 돌려
"착수해도 되는지"를 판별하는 스킬입니다.

스킬 정의: [SKILL.md](./SKILL.md)  
Phase 2 상세: [references/phase2-figma-compare.md](./references/phase2-figma-compare.md)

---

## 한 줄 요약

```
Figma 링크 + QA URL
  → Smoke (로드·에러)
  → Figma vs QA 구조 대조 (PASS/GAP/미검증)
  → GAP만 실제 캡처 side-by-side 이미지
  → Gate 판정 (착수 가능 / 이슈 선등록 / 재점검)
```

---

## 언제 쓰나

| 말했을 때 | 동작 |
|-----------|------|
| `QA 사전 점검`, `pre-qa`, `착수 전 확인` | 전체 게이트 실행 |
| `smoke + figma`, `설계 대조` | Phase 2 중심 |

**본격 TC / E2E / 지표 교차 전에** 돌리는 게 목적입니다.

---

## 입력

| 항목 | 필수 | 예시 |
|------|------|------|
| Figma 링크 | ✅ | `https://www.figma.com/design/...` |
| QA URL | — | `https://flower-qa-campaign-web.anypoint.tv` (기본) |
| ClickUp 티켓 | — | AM-29658 등 — 산출물 폴더명·체크리스트 링크에 사용 |
| 대상 페이지 | — | 없으면 Figma Pages 기준으로 자동 판별 |

환경: `.env.e2e` + `.env.e2e.qa` + `.env.e2e.qa-host`  
비밀번호는 스킬/문서에 저장하지 않음.

---

## 동작 과정 (3 Phase)

### Phase 1 — Smoke

대상 메뉴/페이지를 순회하며 **진입·로드·명백한 오류**만 봅니다.

1. QA 로그인 + 세션 확보
2. Figma Pages(또는 사용자 지정)에 해당하는 QA URL `goto`
3. 페이지마다 기록: URL, 제목, tabs, 필터, table 행 수, 콘솔/5xx/GENERAL_ERROR
4. 판정: **Pass** / **Fail** / **Empty**

Fail이 있으면 Phase 2 전에 사용자에게 보고하고 계속 여부 확인합니다.

참고 스킬: [flower-menu-smoke](../flower-menu-smoke/SKILL.md)

### Phase 2 — Figma × QA 설계 대조

픽셀 diff가 아니라 **구조·노출 대조**입니다. (Figma Export/MCP 없을 때 기준)

1. **Figma 인벤토리**  
   Playwright로 Figma 접속 → Pages / Frames / Layers 이름 수집 → 체크리스트 §0
2. **QA 캡처 + DOM**  
   동일 범위 QA 화면 스크린샷 + tabs/toggle/필터/에러 텍스트  
   → `findings.json`
3. **체크리스트**  
   `figma-vs-qa-checklist.md` — 항목별 PASS / GAP / 미검증 / 제외
4. **GAP 비교 이미지**  
   PASS는 빼고, GAP만 **실제 Figma·QA 스크린샷**을 좌우로 붙인 보드 생성  
   - 템플릿: `gap-compare/gap-board.html`  
   - 빌드: `gap-compare/_build_gap_board.mjs`  
   - ❌ AI 와이어프레임(GenerateImage) 사용 금지

### Phase 3 — Gate 판정

| 조건 | 결론 |
|------|------|
| Smoke Pass + GAP 0 | ✅ QA 착수 가능 |
| Smoke Fail | ❌ 환경/빌드 먼저 |
| GAP 있음 | ⚠️ 이슈 등록 후 착수 판단 |
| 미검증 다수 | ℹ️ 시드·진입 경로 확보 후 재점검 |

---

## 산출물 구조

```
.canvas/reviews/{ticket}/
├── figma-vs-qa-checklist.md          # 전체 대조 결과
├── findings.json                     # 원시 판정 데이터
├── smoke-summary.md                  # Smoke 요약
├── 01-*.png …                        # QA 화면 캡처
└── gap-compare/
    ├── gap-board.html                # GAP 보드 HTML
    ├── _build_gap_board.mjs          # 캡처 주입 → PNG
    ├── figma-gap*.png
    ├── qa-gap*.png
    └── gap-figma-vs-qa-comparison.png
```

### 실제 예시 (AM-29658)

```
.canvas/reviews/am-29658-figma-compare/
├── figma-vs-qa-checklist.md
├── findings.json
├── 01-products-view-device.png
├── 02-campaign-create-targeting.png
├── 03-inventory-1qa-device.png
├── 04-inventory-skb.png
├── …
└── gap-compare/
    ├── gap-board.html
    └── _build_gap_board.mjs
```

참고 스크립트: `.canvas/_compare_am29658_figma.mjs`

---

## 판정 범례

| 결과 | 의미 |
|------|------|
| **PASS** | Figma와 QA 일치 |
| **GAP** | 불일치 — 이슈 후보 (이미지는 GAP만) |
| **미검증** | 모달·시드·진입 부족으로 확인 못함 |
| **제외** | 후속 Epic / 의도적 미적용 |
| **Empty** (Smoke) | 로드는 되나 데이터 없음 — Fail과 구분 |

---

## 끝에서 하는 일

1. 체크리스트 + GAP PNG 경로를 사용자에게 안내
2. GAP이 있으면 [bug-report](../bug-report/SKILL.md)로 이슈 등록 제안
3. Gate 통과 후에만 본격 TC / smoke E2E / 지표 교차로 넘어감

---

## 하지 말 것

- Figma Export 안 된다고 픽셀 diff 억지 시도
- Empty / 미검증을 PASS·GAP으로 둔갑
- PASS 항목까지 GAP 보드에 넣기
- GenerateImage로 “가짜 Figma/QA” 만들기
- 비밀번호·토큰 커밋
