"""Recette de lecture de la série, sans envoi de formulaire ni appel d'API privée."""
import argparse
import functools
import json
import re
import threading
from datetime import datetime, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse
from xml.etree import ElementTree
from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright

PAGES = ['retour-vinitech-2026.html', 'pomme-flavescence-doree-vinitech.html']
WITHHELD = ['chouette-observation-vigne-api.html', 'onafis-suivi-chai-api.html',
            'weenat-meteo-vigne-api.html']
parser = argparse.ArgumentParser()
parser.add_argument('--sortie', type=Path, required=True)
parser.add_argument('--base', default='')
args = parser.parse_args()
args.sortie.mkdir(parents=True, exist_ok=True)
site = Path(__file__).resolve().parents[2]
report = {'views': [], 'checks': []}

def check(name, passed):
    report['checks'].append({'name':name, 'ok':bool(passed)})
    assert passed, name

class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

server = None
if args.base:
    base = args.base.rstrip('/') + '/'
else:
    server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(QuietHandler, directory=str(site)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{server.server_port}/'

try:
    sitemap = ElementTree.parse(site / 'sitemap.xml')
    urls = {e.text for e in sitemap.findall('.//{http://www.sitemaps.org/schemas/sitemap/0.9}loc')}
    published = [*site.glob('*.html'), *site.glob('*/index.html'), site/'sitemap.xml']
    for path in WITHHELD:
        check('withheld-source-'+path, not (site/path).exists())
        check('withheld-sitemap-'+path, 'https://monchai.fr/'+path not in urls)
    check('no-withheld-references', all(not re.search('chouette|onafis|weenat', p.read_text(encoding='utf-8'), re.I) for p in published))
    for path in PAGES:
        soup = BeautifulSoup((site/path).read_text(encoding='utf-8'), 'html.parser')
        check('sitemap-'+path, 'https://monchai.fr/'+path in urls)
        check('canonical-'+path, soup.select_one('link[rel=canonical]')['href'] == 'https://monchai.fr/'+path)
        schema = [json.loads(e.string) for e in soup.select('script[type="application/ld+json"]')]
        check('metadata-'+path, len(schema)==2 and schema[0]['datePublished']=='2026-12-05' and schema[0]['mainEntityOfPage']=='https://monchai.fr/'+path)
        check('body-'+path, len(soup.main.get_text(' ',strip=True).split()) >= (300 if path==PAGES[0] else 450))
        check('series-links-'+path, all(soup.main.select_one(f'a[href="{p}"]') for p in PAGES if p!=path))
        if path!=PAGES[0]:
            check('sources-and-status-'+path, soup.select_one('.article__sources a') and soup.select_one('.vinitech-statut'))
            check('credited-images-'+path, len(soup.select('figure.carnet-photo'))==2 and all(f.select_one('figcaption a[href*="creativecommons.org/licenses/"]') for f in soup.select('figure.carnet-photo')))
            check('useful-links-'+path, all(soup.main.select_one(f'a[href="{u}"]') for u in ['https://www.vinitech-sifel.com/visiter/2026-en-images','https://plateforme-de-formation-outil-pomme.my.canva.site/']))

    with sync_playwright() as p:
        browser = p.chromium.launch()
        for path in WITHHELD:
            response = browser.new_page()
            result = response.goto(base+path, wait_until='domcontentloaded')
            check('withheld-http-'+path, result.status==404)
            response.close()
        for width, height in [(320,568),(390,844),(768,1024),(1440,900)]:
            for path in PAGES:
                context=browser.new_context(viewport={'width':width,'height':height})
                requests=[]
                def route_handler(route):
                    host=urlparse(route.request.url).hostname
                    if host not in {urlparse(base).hostname}:
                        requests.append(route.request.url)
                        route.abort()
                    else:
                        route.continue_()
                context.route('**/*',route_handler)
                page=context.new_page()
                errors=[]
                page.on('pageerror',lambda e: errors.append(str(e)))
                page.clock.install(time=datetime(2026,12,5,12,tzinfo=timezone.utc))
                response=page.goto(base+path,wait_until='load')
                check(f'http-{width}-{path}',response.status==200)
                if page.locator('#cookieRefus').is_visible():
                    page.locator('#cookieRefus').click()
                page.evaluate('document.fonts.ready')
                for img in page.locator('main img').all():
                    img.scroll_into_view_if_needed()
                page.wait_for_function('Array.from(document.querySelectorAll("main img")).every(i=>i.complete&&i.naturalWidth>0)')
                page.locator('main img').evaluate_all('(imgs)=>Promise.all(imgs.map(img=>img.decode()))')
                page.clock.run_for(200)
                if path==PAGES[1] and width in [390,1440]:
                    page.screenshot(path=str(args.sortie/f'pomme-photo-terrain-{width}.png'))
                check(f'h1-{width}-{path}',page.locator('h1:visible').count()==1)
                check(f'overflow-{width}-{path}',page.evaluate('document.documentElement.scrollWidth <= innerWidth'))
                check(f'images-{width}-{path}',page.locator('main img').evaluate_all('(imgs)=>imgs.every(i=>i.complete&&i.naturalWidth>0)'))
                check(f'no-js-errors-{width}-{path}',not errors)
                check(f'no-trackers-{width}-{path}',not any(re.search('google-analytics|googletagmanager|hubspot',u) for u in requests))
                if (width==390) or (width==1440 and path in PAGES[:2]) or (width==320 and path==PAGES[0]):
                    page.evaluate('window.scrollTo(0,0)')
                    page.clock.run_for(200)
                    page.screenshot(path=str(args.sortie/f'{path[:-5]}-{width}.png'),full_page=True)
                    if (width==390 and path==PAGES[1]) or (width==1440 and path==PAGES[0]):
                        page.screenshot(path=str(args.sortie/f'{path[:-5]}-{width}-entete.png'))
                page.keyboard.press('Tab')
                page.locator('.news-skip').focus()
                page.keyboard.press('Enter')
                check(f'skip-link-{width}-{path}',page.locator('main').evaluate('(el)=>el===document.activeElement'))
                report['views'].append({'path':path,'viewport':[width,height]})
                context.close()

        context=browser.new_context(viewport={'width':390,'height':844},java_script_enabled=False)
        for path in PAGES:
            page=context.new_page()
            response=page.goto(base+path,wait_until='load')
            check('no-js-reading-'+path,response.status==200 and page.locator('main h1').is_visible() and page.locator('main a[href="contact.html?objet=autre#formulaire"]').count()==1)
            page.close()
        context.close()

        context=browser.new_context(viewport={'width':390,'height':844})
        page=context.new_page()
        page.goto(base,wait_until='load')
        if page.locator('#cookieRefus').is_visible():
            page.locator('#cookieRefus').click()
        page.locator('.mobile-news__card--salon h3 a').click()
        page.wait_for_url('**/'+PAGES[0])
        check('entry-from-home',page.locator('.vinitech-carte').count()==1)
        page.locator('.vinitech-carte h2 a').first.click()
        page.wait_for_url('**/'+PAGES[1])
        page.locator('.article-cta__btn').click()
        page.wait_for_url('**/contact.html?objet=autre#formulaire')
        check('contact-path',page.locator('#objet').input_value()=='autre')
        page.goto(base+'ressources.html',wait_until='load')
        page.locator('#retour-vinitech h2 a').click()
        page.wait_for_url('**/'+PAGES[0])
        check('entry-from-resources',page.locator('.vinitech-carte').count()==1)
        context.close()
        browser.close()
finally:
    if server:
        server.shutdown()
    (args.sortie/'verification.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps({'views':len(report['views']),'checks':len(report['checks']),'ok':all(c['ok'] for c in report['checks'])}))
