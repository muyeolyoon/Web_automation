"""
[기능] flower-qa 로그인 후 관리 > 조직 메뉴로 이동
[대상] https://flower-qa-campaign-web.anypoint.tv
[플로우] 로그인 (구형 폼 #username/#password) → 관리 메뉴 클릭 → 조직 서브메뉴 클릭
"""
import time
from playwright.sync_api import sync_playwright


def main():
    with sync_playwright() as p:
        # 브라우저 실행 (창 최대화 + 시크릿 모드)
        browser = p.chromium.launch(
            headless=False,
            args=["--start-maximized", "--incognito"],
        )
        context = browser.new_context(no_viewport=True)
        page = context.new_page()

        # 로그인 페이지 접속 (flower-qa 구형 UI)
        page.goto("https://flower-qa-campaign-web.anypoint.tv/login")
        page.wait_for_load_state("networkidle")
        time.sleep(2)

        # [로그인] 구형 폼 (#username, #password) 사용
        page.locator("#username").fill("system")
        page.locator("#password").fill("emflaj14**")
        time.sleep(2)
        page.locator("xpath=/html/body/div/div[2]/div/form/button").click()
        time.sleep(5)

        # [관리 > 조직] 사이드바에서 관리(6번째) 메뉴 클릭 후 조직 서브메뉴 클릭
        page.locator("#sidebar-menu > .metismenu > li:nth-of-type(6) a").click()
        time.sleep(1)
        page.locator("#sidebar-menu > .metismenu > li:nth-of-type(6) .sub-menu li:nth-of-type(1) a").click()
        time.sleep(2)

        input("완료. Enter 키를 누르면 브라우저가 종료됩니다...")
        context.close()
        browser.close()


if __name__ == "__main__":
    main()
