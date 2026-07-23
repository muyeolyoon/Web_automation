"""
[기능] flower 로그인 전용 스크립트
[대상] https://flower-qa-campaign-web.anypoint.tv
[플로우] 로그인 페이지 접속 → 아이디/비밀번호 입력 → Theme QA 선택 → 로그인 → 비밀번호 변경 모달 처리(있을 경우)
"""
import re
import time
from playwright.sync_api import sync_playwright


def main():
    with sync_playwright() as p:
        # 브라우저 실행 (창 최대화 + 시크릿 모드)
        browser = p.chromium.launch(headless=False, args=["--start-maximized", "--incognito"])
        context = browser.new_context(no_viewport=True)
        page = context.new_page()

        # 로그인 페이지 접속
        page.goto("https://flower-qa-campaign-web.anypoint.tv/login")

        # [로그인] 아이디 입력 (3초 대기)
        page.get_by_test_id("email-input").fill("my.yoon")
        time.sleep(3)
        # [로그인] 비밀번호 입력 (3초 대기)
        page.get_by_test_id("password-input").fill("emflaj14**")
        time.sleep(3)
        # [Theme 선택] 드롭다운 열기 (DEV 등 현재 선택된 버튼 클릭)
        page.get_by_role("button").filter(has_text=re.compile(r"^(DEV|QA|PROD)")).first.click()
        time.sleep(0.5)
        # QA 메뉴항목이 안 보이면 스크롤해서 찾은 뒤 클릭
        qa_item = page.get_by_role("menuitem", name="QA", exact=True)
        qa_item.scroll_into_view_if_needed()
        qa_item.click()
        time.sleep(1)
        # [로그인] 로그인 버튼 클릭
        page.get_by_test_id("login-button").click()

        # [모달 처리] 비밀번호 변경 권고 모달이 뜨면 OK 클릭
        try:
            if page.get_by_text("Password change advised").is_visible(timeout=3000):
                page.get_by_role("button", name="OK").click()
        except Exception:
            pass

        page.wait_for_load_state("networkidle")
        input("로그인 완료. Enter 키를 누르면 브라우저가 종료됩니다...")

        context.close()
        browser.close()


if __name__ == "__main__":
    main()
