# Phase 2 — Figma 설계 대조 (상세)

구조·노출 대조. **픽셀 diff 아님** (Figma Export/MCP 없으면 텍스트·스크린샷 기반).

## 2-1. Figma 인벤토리

Playwright로 Figma URL 접근 → **Pages / Frames / Layers** 텍스트 수집.

- 좌측 페이지 목록 전부 나열
- 각 Page의 주요 프레임·레이어 이름 기록
- ClickUp/PRD와 scope 불일치 시 **제외** 표기

체크리스트 §0 "Figma Pages (전체)" 테이블로 정리.

## 2-2. QA 화면 캡처 + 구조 추출

Playwright + `.env.e2e` / `.env.e2e.qa` / `.env.e2e.qa-host` 로 QA 로그인.

페이지마다:
- `screenshot` → `screenshots/NN-*.png`
- DOM: tabs, filters, headings, toggle labels, error text
- `findings.json` 항목: `{ id, area, figma, qa, result, detail }`

판정: **PASS** / **GAP** / **미검증** / **제외**

### 참고 스크립트 (AM-29658 예시)

- 전체 대조: `.canvas/_compare_am29658_figma.mjs`
- GAP 보드: `.canvas/reviews/{ticket}/gap-compare/_build_gap_board.mjs`

새 티켓은 위 패턴을 복사해 URL·시드·체크 항목만 교체.

## 2-3. 체크리스트 작성

`figma-vs-qa-checklist.md` 템플릿:

```markdown
# Figma × QA 대조: {티켓명}

> Source Figma: {링크}
> ClickUp: {링크}
> QA: `{base URL}`
> 제한: 페이지·레이어 인벤토리 + QA 구조/노출 대조 (픽셀 diff 아님)

범례: **PASS** · **GAP** · **미검증** · **제외**

## 0. Figma Pages (전체)
| # | Figma Page | Layers | Scope |

## 1~N. 영역별 대조
| ID | 케이스 | Figma | QA 관찰 | 결과 |

## 종합 판정
| 구분 | 건수 |
### 일치하지 않는 핵심 (GAP)
### 일치하는 부분 (PASS)
### 한계
```

`findings.json` → 표 행으로 매핑. 수동 보완 필요 항목은 **미검증**.

## 2-4. GAP 비교 이미지 (실제 캡처)

**GenerateImage(와이어프레임) 사용 금지.** Figma·QA **실제 스크린샷**만.

1. GAP 항목마다 Figma 프레임 + QA 화면 캡처
2. `gap-compare/gap-board.html` — 좌 Figma / 우 QA, 행마다 GAP 설명
3. `_build_gap_board.mjs` — 캡처 주입 → HTML 렌더 → PNG

출력: `gap-compare/gap-figma-vs-qa-comparison.png`

PASS 항목은 이미지에 넣지 않음 (GAP만).

## 판정 주의

| 상황 | 판정 |
|------|------|
| 로드됐으나 데이터 없음 | Empty (Smoke) / 미검증 (Figma) |
| 모달·시드 없어 진입 불가 | 미검증 |
| 플랫폼 조건부 미노출 | 해당 플랫폼에서만 GAP/PASS |
| 후속 Epic·의도적 미적용 | 제외 또는 PASS(의도) |
