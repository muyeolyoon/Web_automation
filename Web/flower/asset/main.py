"""
[기능] 소재 생성 → 검색 → 삭제 (admin-ui-dev)
[대상] https://admin-ui-dev.anypoint.tv
[플로우] 로그인 → 소재탭 진입 → 새 소재 생성 → 파일 업로드 → 저장 → 검색 → 선택 → 삭제
"""
import time
from datetime import datetime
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

        # 로그인 페이지 접속
        page.goto("https://admin-ui-dev.anypoint.tv/app/v1_6_0#/login")
        page.wait_for_load_state("networkidle")
        time.sleep(2)

        # [로그인] 아이디/비밀번호 입력 후 로그인 버튼 클릭
        page.locator('.spectrum-Textfield > input[type="text"]').fill("my.yoon")
        page.locator('.spectrum-Textfield > input[type="password"]').fill("emflaj14**")
        time.sleep(2)
        page.locator("button.spectrum-Button--cta").click()
        time.sleep(2)

        # [소재탭 진입] 왼쪽 메뉴에서 소재 탭 클릭
        page.locator('xpath=//*[@id="theme-root"]/div[1]/div/div[1]/div[1]/div/div/div[3]/a[3]').click()
        time.sleep(2)

        # [새로만들기] 소재 생성 버튼 클릭
        page.locator('xpath=//*[@id="theme-root"]/div[1]/div/div[1]/div[2]/div/div/div/div/div/div[1]/div/div[3]/div/div[3]/div/div/div/div[1]/div/div[2]/div/div[1]/div/div[3]/button').click()
        time.sleep(2)

        # [파일 업로드] 소재 파일 선택 후 업로드 버튼 클릭
        page.locator("input[type='file']").set_input_files("D:\\SKBAsset\\소재1_15초.mp4")
        page.locator("#APM_UPLOAD_BTN").click()
        time.sleep(10)

        # [저장] 소재 이름 입력 후 저장 버튼 클릭
        today = datetime.today().strftime("%Y%m%d")
        page.locator("input[placeholder='Enter name...']").fill(f"{today}_QA_TEST")
        page.locator('xpath=//*[@id="theme-root"]/div[1]/div/div[3]/div[1]/div/div/div[2]/div/div/div/div[2]/div/div/div/div/div/div/div/div[3]/div/div[2]/button').click()
        time.sleep(30)

        # [검색] QA_TEST 검색어로 검색 실행
        page.locator("input[placeholder='Search name, ID, owner, added by...']").fill("QA_TEST")
        page.locator("input[placeholder='Search name, ID, owner, added by...']").press("Enter")
        time.sleep(10)

        # [소재 선택] 검색 결과 목록에서 첫 번째(최신) 소재 클릭
        page.locator('xpath=//*[@id="theme-root"]/div[1]/div/div[1]/div[2]/div/div/div/div/div/div[1]/div/div[3]/div/div[3]/div/div/div/div[2]/div/div[1]/div/div/div/div/div/div/div/div[1]/div/div[1]/div').click()
        time.sleep(10)

        # [삭제] 삭제 버튼 클릭 후 확인 다이얼로그에서 삭제 확정
        page.locator('xpath=//*[@id="theme-root"]/div[1]/div/div[1]/div[2]/div/div/div/div/div/div[1]/div/div[2]/div/div[2]/div/div/div/div[1]/div/div[1]/div/div[1]/div/div[2]/div/div[1]/button').click()
        time.sleep(5)
        page.locator('xpath=//*[@id="theme-root"]/div[1]/div/div[3]/div[11]/div/div/div[2]/div/div/div/div/div[1]/span/div/button').click()
        time.sleep(5)

        input("완료. Enter 키를 누르면 브라우저가 종료됩니다...")
        context.close()
        browser.close()


if __name__ == "__main__":
    main()
