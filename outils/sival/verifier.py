"""Recette locale de l'invitation SIVAL, sans envoi ni réservation."""
import argparse
import functools
import json
import re
import threading
from datetime import datetime, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument('--sortie', type=Path, required=True)
args = parser.parse_args()
args.sortie.mkdir(parents=True, exist_ok=True)
site = Path(__file__).resolve().parents[2]

class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(QuietHandler, directory=str(site)))
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}/'
report = {'views': [], 'checks': []}

def check(name, passed):
    report['checks'].append({'name': name, 'ok': bool(passed)})
    assert passed, name

def open_page(browser, path='index.html', size=(1440, 900), expired=False, consent=True):
    context = browser.new_context(viewport={'width': size[0], 'height': size[1]}, device_scale_factor=1)
    context.route(re.compile(r'^https?://(?!127\.0\.0\.1:)'), lambda route: route.abort())
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.clock.install(time=datetime(2027, 1, 15, tzinfo=timezone.utc) if expired else datetime(2026, 12, 4, 12, tzinfo=timezone.utc))
    response = page.goto(base + path, wait_until='load')
    assert response.status == 200
    if consent and page.locator('#cookieRefus').is_visible():
        page.locator('#cookieRefus').click()
    page.locator('body').click(position={'x': 2, 'y': 2})
    return context, page, errors

try:
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for width, height, path in [(1440,900,'index.html'), (390,844,'index.html'), (320,568,'tarifs.html'), (768,1024,'ressources.html'), (844,390,'tarifs.html'), (390,844,'en/index.html'), (320,568,'de/tarifs.html'), (390,844,'it/index.html'), (390,844,'zh/index.html')]:
            context, page, errors = open_page(browser, path, (width,height))
            page.clock.run_for(15000)
            check(f'delay-{width}-{path}', page.locator('.mc-sival').count() == 0)
            page.clock.run_for(6500)
            card = page.locator('.mc-sival')
            card.wait_for(state='visible')
            page.evaluate('document.fonts.ready')
            page.wait_for_timeout(300)
            box = card.bounding_box()
            check(f'bounds-{width}-{height}-{path}', box['x'] >= 0 and box['y'] >= 0 and box['x'] + box['width'] <= width and box['y'] + box['height'] <= height)
            check(f'card-width-{width}-{path}', card.evaluate('(el) => el.scrollWidth <= el.clientWidth'))
            check(f'action-visible-{width}-{path}', page.locator('.mc-sival__contact').evaluate('(el) => {const r=el.getBoundingClientRect();return r.top>=0 && r.bottom<=innerHeight && r.height>=44}'))
            check(f'no-js-error-{width}-{path}', not errors)
            check(f'no-analytics-without-consent-{width}-{path}', page.evaluate("!(window.dataLayer||[]).some(e=>e.cta_campagne==='sival_2027')"))
            name = f'popup-{width}x{height}-' + path.replace('/', '-').replace('.html','') + '.png'
            page.screenshot(path=str(args.sortie / name))
            if width == 1440:
                card.screenshot(path=str(args.sortie / 'visuel-sival.png'))
            report['views'].append({'path':path,'viewport':[width,height],'bounds':box,'capture':name})
            page.locator('.mc-sival__contact').focus()
            page.keyboard.press('Escape')
            check(f'escape-focus-{width}-{path}', card.is_hidden() and not card.evaluate('(el) => el.contains(document.activeElement)'))
            page.reload(wait_until='load')
            page.clock.run_for(21500)
            check(f'once-per-session-{width}-{path}', page.locator('.mc-sival').count() == 0)
            context.close()

        context, page, _ = open_page(browser)
        page.clock.run_for(21500)
        page.locator('.mc-sival__contact').click()
        page.wait_for_url('**/contact.html?objet=autre#formulaire')
        check('contact-destination', page.locator('#objet').input_value() == 'autre' and page.locator('#formulaire').count() == 1)
        context.close()

        context, page, _ = open_page(browser, consent=False)
        page.clock.run_for(21500)
        check('cookies-priority', page.locator('.mc-sival').count() == 0)
        page.locator('#cookieRefus').click()
        page.locator('body').click(position={'x':2,'y':2})
        page.clock.run_for(1500)
        check('cookies-resume', page.locator('.mc-sival').is_visible())
        context.close()

        context, page, _ = open_page(browser, expired=True)
        page.clock.run_for(21500)
        check('campaign-expired', page.locator('.mc-sival').count() == 0)
        context.close()
        for path in ['contact.html', 'essai-gratuit.html', 'mentions-legales.html', 'visite-interactive/']:
            context, page, _ = open_page(browser, path)
            page.clock.run_for(21500)
            check('excluded-' + path, page.locator('.mc-sival').count() == 0)
            context.close()
        browser.close()
finally:
    server.shutdown()
    (args.sortie / 'verification.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')

print(json.dumps({'views':len(report['views']), 'checks':len(report['checks']), 'ok':all(c['ok'] for c in report['checks'])}))
