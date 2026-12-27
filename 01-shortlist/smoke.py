"""Run with Python and Playwright after installing Chromium."""
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page()
    page.on('dialog', lambda dialog: dialog.accept())
    page.goto(Path(__file__).with_name('index.html').resolve().as_uri())
    page.wait_for_selector('article')
    assert page.locator('article').count() == 4
    page.click('#clear')
    page.click('#add')
    page.fill('[name=company]', 'Sample Co')
    page.fill('[name=role]', 'Developer')
    page.click('form .primary')
    page.reload()
    page.click('article button')
    page.select_option('[name=stage]', 'Interview')
    page.click('form .primary')
    page.select_option('#filter', 'Applied')
    assert page.locator('article').count() == 0
    page.select_option('#filter', 'Interview')
    page.fill('#search', 'unknown')
    assert page.locator('article').count() == 0
    page.fill('#search', 'sample')
    assert page.locator('article').count() == 1
    page.set_viewport_size({'width': 360, 'height': 740})
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.click('article button')
    page.click('#remove')
    page.reload()
    page.wait_for_selector('#jobs p')
    assert page.locator('article').count() == 0
    browser.close()
    print('Shortlist smoke test passed')
