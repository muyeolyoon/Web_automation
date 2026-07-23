"""
[기능] 관리 > 조직 사이드 메뉴 이동 (재사용 함수)
[용도] 로그인된 page 객체를 받아 조직 페이지로 네비게이션
[대상] flower-qa 사이드바 (#sidebar-menu, .metismenu)
"""
import time
from playwright.sync_api import Page


def navigate_to_organizations(page: Page) -> None:
    """
    로그인된 페이지에서 관리 > 조직 메뉴로 이동
    - 관리(6번째 li) 메뉴 클릭
    - 조직 서브메뉴 클릭
    """
    page.locator("#sidebar-menu > .metismenu > li:nth-of-type(6) a").click()
    time.sleep(1)
    page.locator("#sidebar-menu > .metismenu > li:nth-of-type(6) .sub-menu li:nth-of-type(1) a").click()
    time.sleep(2)


if __name__ == "__main__":
    # 단독 실행 시: 로그인 후 조직 메뉴 이동
    from playwright.sync_api import sync_playwright

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=False, args=["--incognito"])
        context = browser.new_context()
        page = context.new_page()

        # 로그인
        page.goto("https://flower-qa-campaign-web.anypoint.tv/login")
        page.locator("#username").fill("system")
        page.locator("#password").fill("emflaj14**")
        page.locator("xpath=/html/body/div/div[2]/div/form/button").click()
        page.wait_for_load_state("networkidle")
        time.sleep(3)

        # 조직 메뉴 이동
        navigate_to_organizations(page)

        input("Enter로 종료...")
        context.close()
        browser.close()
