"""Optional browser smoke test: start python -m http.server 8765 separately."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os

with sync_playwright() as p:
    args={'headless':True}
    if os.environ.get('CHROMIUM_EXECUTABLE'):
        args['executable_path']=os.environ['CHROMIUM_EXECUTABLE']
    browser=p.chromium.launch(**args)
    page=browser.new_page(viewport={'width':1280,'height':900},accept_downloads=True,service_workers='block')
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    pattern='https://trendscope-api.jameelbasha001.workers.dev/**'
    page.route(pattern,lambda r:r.fulfill(json={'ok':True,'geo':'IN','scope':'country','fetchedAt':'2026-12-27T22:51:35Z','trends':[{'topic':'Budget phones &amp; laptops','traffic':'500+','publishedAt':'2026-12-27T21:00:00Z'},{'topic':'<img src=x onerror=alert(1)>','traffic':'100+','publishedAt':'2026-12-27T20:00:00Z'}]},headers={'access-control-allow-origin':'*'}))
    page.goto(os.environ.get('TREND_URL','http://127.0.0.1:8765/'))
    page.get_by_text('LIVE FEED · INDIA',exact=True).wait_for()
    assert page.get_by_role('heading',name='Budget phones & laptops').count()==1
    assert page.get_by_role('heading',name='<img src=x onerror=alert(1)>').count()==1
    assert page.locator('#cards img').count()==0
    page.get_by_role('button',name='Example ideas').click()
    assert page.locator('article.card').count()==6
    page.locator('#search').fill('video editing')
    assert page.locator('article.card').count()==1
    page.get_by_role('button',name='Save topic: AI video editing tools').click()
    page.get_by_role('button',name='Saved topics').click()
    assert page.locator('article.card').count()==1
    page.reload()
    page.get_by_role('button',name='Saved topics').click()
    assert page.get_by_role('heading',name='AI video editing tools').count()==1
    with page.expect_download() as download:
        page.get_by_role('button',name='Export saved CSV').click()
    assert download.value.suggested_filename=='trendscope-watchlist.csv'
    assert 'AI video editing tools' in Path(download.value.path()).read_text(encoding='utf-8-sig')
    page.locator('#region').select_option('IN-TN')
    assert 'geo=IN-TN' in page.get_by_role('link',name='Google Trends ↗').get_attribute('href')
    page.get_by_role('button',name='Example ideas').click()
    if os.environ.get('SAVE_PREVIEWS'):
        page.screenshot(path='../TrendScope-dashboard-desktop.png',full_page=True)
    page.set_viewport_size({'width':390,'height':844})
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    if os.environ.get('SAVE_PREVIEWS'):
        page.screenshot(path='../TrendScope-dashboard-mobile.png',full_page=True)
    page.get_by_role('button',name='Import CSV').click()
    page.locator('#import-file').set_input_files({'name':'topics.csv','mimeType':'text/csv','buffer':b'Topic,Source\nTest topic,Local dataset\nTest topic,Duplicate\nAnother topic,Example only\n'})
    page.get_by_role('button',name='Import topics').click()
    page.get_by_text('Imported 2 topics.',exact=False).wait_for()
    assert page.locator('article.card').count()==2
    assert page.get_by_text('Source: Local dataset',exact=False).count()==1
    assert page.get_by_text('No measured traffic inferred',exact=False).count()==2
    page.get_by_role('button',name='Save topic: Test topic').click()
    page.get_by_role('button',name='Saved topics').click()
    assert page.get_by_role('heading',name='Test topic').count()==1
    with page.expect_download() as imported_download:
        page.get_by_role('button',name='Export saved CSV').click()
    assert 'Local dataset' in Path(imported_download.value.path()).read_text(encoding='utf-8-sig')
    page.get_by_role('button',name='Import CSV').click()
    page.locator('#import-file').set_input_files({'name':'malformed.csv','mimeType':'text/csv','buffer':b'Day,Interest\n2026-12-20,100\n'})
    page.get_by_role('button',name='Import topics').click()
    page.get_by_text('Use exactly one Topic, Query, or Trends column.',exact=False).wait_for()
    assert page.locator('article.card').count()==2
    page.get_by_role('button',name='India live feed').click()
    page.unroute(pattern)
    page.route(pattern,lambda r:r.abort())
    page.get_by_role('button',name='Refresh feed').click()
    page.get_by_text('FEED UNAVAILABLE',exact=True).wait_for()
    assert page.locator('article.card').count()==0
    assert not errors,errors
    print('PASS: rendered feed, safe text, search, sample labels, save/reload, CSV import/export, region link, mobile width, failure state, no JS errors.')
    browser.close()
