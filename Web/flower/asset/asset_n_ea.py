"""
[기능] 소재 N개 일괄 생성 (admin-ui-dev)
[대상] https://admin-ui-dev.anypoint.tv
[플로우] 로그인 → 소재탭 진입 → 반복(새로만들기 → 파일 업로드 → 이름 입력 → 저장) → 검색
[설정] num_iterations: 생성할 소재 개수, file_base: 파일 경로 (소재1_15초.mp4, 소재2_15초.mp4, ...)
"""
import time
from datetime import datetime
from playwright.sync_api import sync_playwright


def main():
    # [설정] 반복 횟수 및 파일 경로
    today = datetime.today().strftime("%Y%m%d")
    base_name = f"{today}_QA_TEST"
    file_base = "D:\\SKBAsset\\소재"
    file_suffix = "_15초.mp4"
    start_number = 1
    num_iterations = 3  # 몇 개의 소재를 생성할지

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

        # [반복 생성] num_iterations 횟수만큼 소재 생성
        for i in range(num_iterations):
            # 새로만들기 버튼 클릭
            page.locator('xpath=//*[@id="theme-root"]/div[1]/div/div[1]/div[2]/div/div/div/div/div/div[1]/div/div[3]/div/div[3]/div/div/div/div[1]/div/div[2]/div/div[1]/div/div[3]/button').click()
            time.sleep(2)

            # 파일 업로드 (소재1_15초.mp4, 소재2_15초.mp4, ...)
            file_name = f"{file_base}{start_number + i}{file_suffix}"
            page.locator("input[type='file']").set_input_files(file_name)
            page.locator("#APM_UPLOAD_BTN").click()
            time.sleep(20)

            # 소재 이름 입력 후 저장
            page.locator("input[placeholder='Enter name...']").fill(f"{base_name}_{start_number + i}")
            time.sleep(10)
            page.locator('xpath=//*[@id="theme-root"]/div[1]/div/div[3]/div[1]/div/div/div[2]/div/div/div/div[2]/div/div/div/div/div/div/div/div[3]/div/div[2]/button').click()
            time.sleep(5)

        # [검색] QA_TEST로 검색하여 생성된 소재 확인
        page.locator("input[placeholder='Search name, ID, owner, added by...']").fill("QA_TEST")
        page.locator("input[placeholder='Search name, ID, owner, added by...']").press("Enter")
        time.sleep(10)

        input("완료. Enter 키를 누르면 브라우저가 종료됩니다...")
        context.close()
        browser.close()


if __name__ == "__main__":
    main()
