"""Optional UI smoke test. Requires Python Playwright and Chrome."""
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    browser=p.chromium.launch(channel="chrome",headless=True,timeout=10000)
    try:
        page=browser.new_page()
        page.set_default_timeout(4000)
        page.goto(Path(__file__).with_name("demo.html").resolve().as_uri())
        assert page.locator(".card").count()==3
        page.locator(".card").nth(1).click()
        page.locator("aside button").first.click()
        assert page.locator(".night.quiet").count()==1
        page.locator("input").first.fill("My site")
        with page.expect_download() as dl:
            page.locator(".primary").click()
        assert "My site" in dl.value.path().read_text("utf8")
        page.set_viewport_size({"width":375,"height":760})
        assert page.evaluate("document.documentElement.scrollWidth<=375")
        print("UI OK")
    finally:
        browser.close()
