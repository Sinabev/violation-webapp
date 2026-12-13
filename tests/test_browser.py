from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
# Embed the shipped scripts in the original document for a network-free browser test.
# This exercises the real DOM and JS; it does not exercise HTTP or service workers.
html = (root/'docs'/'index.html').read_text()
for filename in ('firebase-config.js','app.js'):
    html = html.replace(f'<script src="{filename}"></script>', '<script>'+ (root/'docs'/filename).read_text() +'</script>')

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=__import__('os').environ.get('CHROMIUM_PATH') or None, args=['--no-sandbox'])
    context = browser.new_context(viewport={'width':390,'height':844})
    page = context.new_page()
    errors=[]
    page.on('pageerror',lambda error: errors.append(str(error)))
    page.set_content(html, wait_until='load')
    assert page.locator('.error-box').count()==4
    assert '17:50:22' in page.locator('.error-box').first.inner_text()
    assert page.get_by_role('button',name='Support').count()==1
    assert page.get_by_text('Connect to Firebase',exact=True).count()==0
    page.screenshot(path=str(root/'media'/'original-layout-mobile.png'))
    page.locator('.menu-button').click()
    page.get_by_text('History of Logs',exact=True).click()
    assert page.locator('.date-header').count()==2
    assert page.locator('.error-box').count()==4
    page.screenshot(path=str(root/'media'/'original-layout-history.png'))
    page.locator('.menu-button').click()
    page.get_by_text('About Us',exact=True).click()
    assert 'DÜLDÜL Company Team Members' in page.locator('#content').inner_text()
    page.locator('.menu-button').click()
    page.get_by_text('Home',exact=True).click()
    assert page.locator('.error-box').count()==4
    page.set_viewport_size({'width':1280,'height':800})
    page.screenshot(path=str(root/'media'/'original-layout-desktop.png'))
    # Exercise the historical RTDB schema, without claiming a cloud connection.
    records=page.evaluate("fromDatabase({a:{timestamp:'2025-05-08T12:00:00Z',violation_duration:4.2},b:{timestamp:'bad'},c:{timestamp:'2025-05-09T12:00:00Z',violation_duration:0}})")
    assert len(records)==2 and records[0]['duration']=='4.20 sec' and records[1]['duration']=='0.00 sec'
    assert not errors,errors
    browser.close()
print('Browser checks passed: original cards, navigation, grouping, newest-first order, mobile/desktop, and RTDB schema in network-free DOM rendering.')

