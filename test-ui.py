"""Optional UI smoke test. Requires Python Playwright and Chrome."""
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=shutil.which("chromium") or shutil.which("google-chrome"),headless=True,timeout=10000)
    try:
        page=browser.new_page()
        page.set_default_timeout(4000)
        page.set_content(Path(__file__).with_name("demo.html").read_text("utf8"))
        assert page.locator(".card").count()==3
        page.locator(".card").nth(1).click()
        page.locator("aside button").first.click()
        assert page.locator(".night.quiet").count()==1
        page.locator("input").first.fill("My site")
        page.get_by_text("确认当前小样").click()
        assert "已确认样式：深夜科技" in page.locator("output").inner_text()
        page.get_by_text("暂时拿不准").click()
        assert "暂缓" in page.locator("output").inner_text()
        page.get_by_placeholder("试着说一句").fill("暖一点，字大点")
        page.get_by_text("按这句话改").click()
        assert page.locator(".sun.large").count()==1
        assert "尚未确认" in page.locator("output").inner_text()
        with page.expect_download() as dl:
            page.locator(".primary").click()
        assert "My site" in dl.value.path().read_text("utf8")
        page.set_viewport_size({"width":375,"height":760})
        assert page.evaluate("document.documentElement.scrollWidth<=375")
        print("UI OK")
    finally:
        browser.close()
