"""Recette locale sans collecte externe, soumission ou déploiement.
Usage : python outils/autodiagnostic/recette.py --sortie DOSSIER [--chrome CHEMIN]
"""
import argparse
import copy
import functools
import json
import re
import threading
from datetime import datetime, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--sortie', type=Path, required=True)
parser.add_argument('--chrome', default=r'C:\Program Files\Google\Chrome\Application\chrome.exe')
args = parser.parse_args()
site = Path(__file__).resolve().parents[2]
args.sortie.mkdir(parents=True, exist_ok=True)
config = json.loads((site / 'assets/data/autodiagnostic.json').read_text(encoding='utf-8'))
results = []
success = False


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(QuietHandler, directory=str(site)))
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}/'


def open_page(browser, path='autodiagnostic.html', width=1440, height=1000, override=None, blocked=False, existing_consent=False):
    context = browser.new_context(viewport={'width': width, 'height': height}, reduced_motion='reduce')
    context.route('**/*', lambda route: route.continue_() if route.request.url.startswith((base, 'data:')) else route.abort())
    if override is not None:
        context.route('**/assets/data/autodiagnostic.json', lambda route: route.fulfill(json=override))
    if blocked:
        context.add_init_script("Object.defineProperty(window, 'localStorage', {get(){throw new Error('blocked')}})")
    if existing_consent:
        context.add_init_script("localStorage.setItem('monchai_cookie_consent',JSON.stringify({audience:true,tiers:true,ts:Date.now(),version:'2026-11-24-gtm'}))")
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.clock.install(time=datetime(2026, 12, 7, 12, tzinfo=timezone.utc))
    page.goto(base + path, wait_until='networkidle')
    if page.locator('#cookieRefus').is_visible():
        page.locator('#cookieRefus').click()
    return context, page, errors


def events(page):
    return page.evaluate("(window.dataLayer||[]).filter(e=>e.event?.startsWith('autodiagnostic_'))")


def begin(page):
    page.get_by_role('button', name='Commencer mon autodiagnostic', exact=True).click()


def answer(page, number, value):
    q = config['questions'][number]
    page.locator(f'input[name="{q["id"]}"][value="{value}"]').check()
    name = 'Découvrir mon bilan' if number == 7 else 'Continuer'
    page.get_by_role('button', name=name, exact=True).click()


def complete(page, values):
    begin(page)
    for i, value in enumerate(values):
        answer(page, i, value)
    expect(page.get_by_role('heading', name='Votre bilan, à partir de vos réponses', exact=True)).to_be_visible()


def no_overflow(page):
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')


try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chrome, headless=True, args=['--disable-gpu'])
        for width in (320, 390, 768, 1440):
            context, page, errors = open_page(browser, width=width)
            requests = []
            page.on('request', lambda request: requests.append(request.url))
            begin(page)
            expect(page.get_by_role('button', name='Continuer', exact=True)).to_be_disabled()
            # Radios natifs : les flèches changent la sélection sans avancer.
            radio = page.locator('.mc-diagnostic-options input').first
            radio.focus(); radio.press('ArrowDown')
            expect(page.locator('.mc-diagnostic-question legend')).to_contain_text('coût de revient')
            expect(page.locator('.mc-diagnostic-options input').nth(1)).to_be_checked()
            expect(page.get_by_role('button', name='Continuer', exact=True)).to_be_enabled()
            no_overflow(page)
            if width in (390, 1440):
                page.evaluate('scrollTo(0,0)')
                page.screenshot(path=str(args.sortie / f'question-{width}.png'), full_page=True)
            page.get_by_role('button', name='Continuer', exact=True).click()
            expect(page.locator('progress')).to_have_attribute('value', '1')
            page.get_by_role('button', name='Précédent', exact=True).click()
            expect(page.locator('input[value="estimate"]')).to_be_checked()
            expect(page.locator('progress')).to_have_attribute('value', '1')
            for i, value in enumerate(['unknown','difficult','uncertain','rebuild','no','often','mixed','economy']):
                answer(page, i, value)
            assert page.locator('#mc-diagnostic-recommendations .mc-diagnostic-card').count() == 3
            expect(page.locator('progress')).to_have_attribute('value', '8')
            no_overflow(page)
            if width in (390, 1440):
                page.evaluate('scrollTo(0,0)')
                page.screenshot(path=str(args.sortie / f'bilan-{width}.png'), full_page=True)
            assert not events(page), 'Mesure malgré le refus'
            assert not any('/api/' in url or 'unknown' in url or 'difficult' in url for url in requests)
            for anchor in page.locator('#mc-diagnostic-app a').all():
                href = anchor.get_attribute('href')
                assert (site / href.split('?')[0].split('#')[0]).exists(), href
            page.get_by_role('button', name='Modifier mes réponses', exact=True).click()
            expect(page.locator('input[value="unknown"]')).to_be_checked()
            expect(page.locator('progress')).to_have_attribute('value', '8')
            page.locator('input[value="precise"]').check()
            expect(page.locator('progress')).to_have_attribute('value', '7')
            for i in range(8):
                page.get_by_role('button', name='Continuer' if i < 7 else 'Découvrir mon bilan', exact=True).click()
            assert page.locator('#mc-diagnostic-app .mc-diagnostic-card--strength').count() == 1
            assert not errors, errors
            results.append({'scenario':'réponses, retour, modification et bilan', 'width':width, 'passed':True})
            context.close()

        for values, expected_strengths, text in [
            (['precise','quick','live','central','clicks','never','mixed','none'],6,'Aucun besoin majeur'),
            (['na','na','na','delegate','na','never','many','none'],1,'Sujets non évalués'),
            (['precise','quick','live','several','clicks','never','many','commercial'],5,'Votre priorité : les ventes')]:
            context,page,errors=open_page(browser,width=390)
            complete(page,values)
            assert page.locator('.mc-diagnostic-card--strength').count() == expected_strengths
            assert page.locator('#mc-diagnostic-recommendations .mc-diagnostic-card').count() == 0
            expect(page.locator('#mc-diagnostic-app')).to_contain_text(text)
            assert not errors
            results.append({'scenario':text,'passed':True});context.close()

        # Consentement : événements sans réponses ni identité, arrêt après retrait.
        context,page,errors=open_page(browser)
        page.evaluate("window.monchaiConsent={audience:true}")
        complete(page,['estimate','minutes','checks','central','research','sometimes','few','production'])
        page.locator('#mc-diagnostic-recommendations').scroll_into_view_if_needed()
        page.wait_for_timeout(100)
        ev=events(page)
        assert len([e for e in ev if e['event']=='autodiagnostic_demarre']) == 1
        assert len([e for e in ev if e['event']=='autodiagnostic_progression']) == 8
        assert len([e for e in ev if e['event']=='autodiagnostic_termine']) == 1
        assert any(e['event']=='autodiagnostic_recommandations_vues' for e in ev)
        allowed={'event','diagnostic_version','diagnostic_variante','diagnostic_question','diagnostic_destination'}
        assert all(set(e) <= allowed for e in ev)
        # Vérifier les clics sans quitter le bilan ni soumettre de formulaire.
        page.locator('#mc-diagnostic-app').evaluate("el=>el.addEventListener('click',e=>{if(e.target.closest('a'))e.preventDefault()})")
        page.get_by_role('link',name='Demander une démonstration personnalisée',exact=True).click()
        page.get_by_role('link',name='Découvrir l’essai gratuit',exact=True).click()
        page.locator('#mc-diagnostic-recommendations a').first.click()
        assert {'autodiagnostic_demonstration','autodiagnostic_inscription','autodiagnostic_fonctionnalite'} <= {e['event'] for e in events(page)}
        n=len(events(page));page.evaluate("window.monchaiConsent={audience:false}")
        page.get_by_role('link',name='Découvrir l’essai gratuit',exact=True).click()
        assert len(events(page))==n
        page.locator('.mc-diagnostic-check input').check()
        assert page.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('monchai_autodiagnostic_'))") == ['monchai_autodiagnostic_completed']
        page.reload(wait_until='networkidle');expect(page.get_by_role('button',name='Commencer mon autodiagnostic',exact=True)).to_be_visible()
        page.goto(base+'index.html',wait_until='networkidle');page.clock.run_for(27000)
        assert not page.locator('.mc-diagnostic-popup').count()
        page.goto(base+'autodiagnostic.html',wait_until='networkidle');page.locator('#mc-diagnostic-forget').click()
        assert not page.evaluate("Object.keys(localStorage).some(k=>k.startsWith('monchai_autodiagnostic_'))")
        assert not errors;results.append({'scenario':'consentement, événements, retrait et mémorisation volontaire','passed':True});context.close()

        context,page,errors=open_page(browser,blocked=True)
        complete(page,['na','na','na','na','na','never','one','none'])
        page.locator('.mc-diagnostic-check input').click()
        expect(page.locator('.mc-diagnostic-check input')).not_to_be_checked()
        expect(page.locator('#mc-diagnostic-app')).to_contain_text('ne permet pas de mémoriser')
        assert not errors;results.append({'scenario':'stockage bloqué, bilan toujours accessible','passed':True});context.close()

        # Délai réel et fermeture clavier ; le test fait avancer le temps du navigateur seulement.
        for width,height in [(320,568),(390,844),(768,1024),(1440,1000),(844,390)]:
            context,page,errors=open_page(browser,'index.html',width,height)
            page.wait_for_function("typeof window.monchaiStartDiagnosticPopup === 'function'")
            page.clock.run_for(15000);assert not page.locator('.mc-diagnostic-popup').count()
            page.clock.run_for(12000);expect(page.locator('.mc-diagnostic-popup')).to_be_visible()
            card=page.locator('.mc-diagnostic-popup');box=card.bounding_box()
            assert box['x']>=0 and box['y']>=0 and box['x']+box['width']<=width and box['y']+box['height']<=height
            assert card.evaluate('el=>el.scrollWidth<=el.clientWidth')
            card.locator('.mc-diagnostic-popup__content').evaluate('el=>el.scrollTop=el.scrollHeight')
            close_box=card.get_by_role('button',name='Fermer cette invitation',exact=True).bounding_box()
            assert close_box['y']>=0 and close_box['y']+close_box['height']<=height
            card.locator('.mc-diagnostic-popup__content').evaluate('el=>el.scrollTop=0')
            no_overflow(page)
            assert not page.locator('.mc-sival').count()
            if width in (390,1440):page.screenshot(path=str(args.sortie/f'invitation-{width}.png'))
            card.locator('input').check();card.get_by_role('button',name='Fermer cette invitation',exact=True).focus();page.keyboard.press('Escape')
            expect(card).to_be_hidden()
            page.reload(wait_until='networkidle');page.clock.run_for(27000);assert not page.locator('.mc-diagnostic-popup').count()
            assert not events(page) and not errors
            results.append({'scenario':'invitation différée, dimensions, Échap et pause volontaire','width':width,'height':height,'passed':True});context.close()

        context,page,errors=open_page(browser,'tarifs.html',width=390)
        page.wait_for_function("typeof window.monchaiStartDiagnosticPopup === 'function'")
        page.evaluate('scrollTo(0,document.documentElement.scrollHeight)')
        page.clock.run_for(5000);assert not page.locator('.mc-diagnostic-popup').count()
        page.clock.run_for(4500);expect(page.locator('.mc-diagnostic-popup')).to_be_visible()
        assert not errors;results.append({'scenario':'défilement à 50 % avec minimum temporel','passed':True});context.close()

        context,page,errors=open_page(browser,'index.html')
        page.wait_for_function("typeof window.monchaiStartDiagnosticPopup === 'function'")
        # Rouvrir le bandeau : aucune invitation ne passe par-dessus.
        page.evaluate("document.getElementById('cookieBanner').hidden=false")
        page.clock.run_for(27000);assert not page.locator('.mc-diagnostic-popup').count()
        page.locator('#cookieRefus').click();page.clock.run_for(1200);expect(page.locator('.mc-diagnostic-popup')).to_be_visible()
        assert not errors;results.append({'scenario':'attente pendant le choix de cookies','passed':True});context.close()

        for path in ['contact.html','essai-gratuit.html','autodiagnostic.html','concours/','politique-confidentialite.html']:
            context,page,errors=open_page(browser,path,width=390)
            page.clock.run_for(27000);assert not page.locator('.mc-diagnostic-popup,.mc-sival').count()
            assert not errors, (path,errors)
            results.append({'scenario':'exclusion '+path,'passed':True});context.close()

        disabled=copy.deepcopy(config);disabled['enabled']=False
        for path in ['autodiagnostic.html','index.html']:
            context,page,errors=open_page(browser,path,override=disabled)
            if path=='autodiagnostic.html':expect(page.locator('#mc-diagnostic-app')).to_contain_text('expérimentation est en pause')
            else:
                page.clock.run_for(22000);expect(page.locator('.mc-sival')).to_be_visible()
            assert not page.locator('.mc-diagnostic-popup').count() and not errors
            results.append({'scenario':'désactivation '+path,'passed':True});context.close()
        popup_off=copy.deepcopy(config);popup_off['popup']['enabled']=False
        context,page,errors=open_page(browser,'index.html',override=popup_off)
        page.clock.run_for(27000);assert not page.locator('.mc-diagnostic-popup,.mc-sival').count()
        assert not errors;results.append({'scenario':'accès direct sans invitation','passed':True});context.close()

        context,page,errors=open_page(browser,override={'enabled':True})
        expect(page.locator('#mc-diagnostic-app')).to_contain_text('ne peut pas être chargé')
        context.unroute('**/assets/data/autodiagnostic.json')
        page.get_by_role('button',name='Réessayer',exact=True).click()
        expect(page.get_by_role('button',name='Commencer mon autodiagnostic',exact=True)).to_be_visible()
        assert not errors;results.append({'scenario':'configuration invalide puis récupération','passed':True});context.close()

        context,page,errors=open_page(browser)
        page.evaluate("window.monchaiConsent={audience:true}")
        begin(page);answer(page,0,'precise')
        page.evaluate("dispatchEvent(new PageTransitionEvent('pagehide'))")
        assert len([e for e in events(page) if e['event']=='autodiagnostic_abandon'])==1
        page.evaluate("dispatchEvent(new PageTransitionEvent('pagehide'))")
        assert len([e for e in events(page) if e['event']=='autodiagnostic_abandon'])==1
        # Le choix en mémoire doit correspondre au refus réellement enregistré.
        page.evaluate("window.monchaiConsent={audience:false,tiers:false}")
        page.evaluate("dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}))")
        expect(page.locator('.mc-diagnostic-question legend')).to_contain_text('interventions')
        assert not errors;results.append({'scenario':'abandon unique et reprise de page','passed':True});context.close()

        context,page,errors=open_page(browser)
        page.locator('.mc-diagnostic-privacy [data-cookies]').click()
        page.locator('#optAudience').check();page.locator('#cookieEnregistrer').click()
        begin(page);answer(page,0,'precise')
        assert any(e['event']=='autodiagnostic_progression' for e in events(page))
        page.locator('.mc-diagnostic-privacy [data-cookies]').click()
        page.locator('#optAudience').uncheck();page.locator('#cookieEnregistrer').click()
        page.wait_for_load_state('networkidle')
        expect(page.get_by_role('button',name='Commencer mon autodiagnostic',exact=True)).to_be_visible()
        assert page.evaluate('window.monchaiConsent.audience') is False
        assert not events(page) and not errors
        results.append({'scenario':'retrait réel via le panneau de cookies, rechargement sans réponses','passed':True});context.close()

        context,page,errors=open_page(browser,'index.html')
        page.clock.run_for(27000)
        page.get_by_role('button',name='Fermer cette invitation',exact=True).click()
        page.reload(wait_until='networkidle');page.clock.run_for(27000)
        assert not page.locator('.mc-diagnostic-popup').count()
        assert page.evaluate("!!sessionStorage.getItem('monchai_autodiagnostic_closed')")
        assert not page.evaluate("localStorage.getItem('monchai_autodiagnostic_closed')")
        assert not errors;results.append({'scenario':'fermeture sans choix durable : pause pour la session','passed':True});context.close()

        context=browser.new_context(java_script_enabled=False,viewport={'width':390,'height':844})
        context.route('**/*',lambda route:route.continue_() if route.request.url.startswith(base) else route.abort())
        page=context.new_page();page.goto(base+'autodiagnostic.html')
        expect(page.locator('#mc-diagnostic-app')).to_be_visible()
        expect(page.get_by_text('Ce questionnaire calcule le bilan dans votre navigateur et nécessite JavaScript.',exact=False)).to_be_visible()
        no_overflow(page);results.append({'scenario':'repli lisible sans JavaScript','passed':True});context.close()

        # Langue étrangère et pages historiques : campagne existante et composants conservés.
        context,page,errors=open_page(browser,'en/index.html',width=390)
        page.clock.run_for(22000);expect(page.locator('.mc-sival')).to_be_visible()
        assert not page.locator('.mc-diagnostic-popup').count() and not errors
        results.append({'scenario':'campagne historique anglaise conservée','passed':True});context.close()

        for width in (390,1440):
            context,page,errors=open_page(browser,width=width,existing_consent=True)
            page.add_style_tag(path=str(site/'outils/autodiagnostic/conflits-publicitaires.css'))
            expect(page.locator('#mc-diagnostic-app')).to_be_visible()
            complete(page,['precise','quick','live','central','clicks','never','mixed','none'])
            expect(page.locator('#mc-diagnostic-app')).to_contain_text('Aucun besoin majeur')
            assert not errors
            results.append({'scenario':'filtres publicitaires : questionnaire et bilan restent visibles, accord déjà enregistré','width':width,'passed':True})
            context.close()
            context,page,errors=open_page(browser,'index.html',width=width,existing_consent=True)
            page.add_style_tag(path=str(site/'outils/autodiagnostic/conflits-publicitaires.css'))
            page.wait_for_function("typeof window.monchaiStartDiagnosticPopup === 'function'")
            page.clock.run_for(27000)
            expect(page.locator('.mc-diagnostic-popup')).to_be_visible()
            assert not errors
            results.append({'scenario':'filtres publicitaires : invitation visible avec accord déjà enregistré','width':width,'passed':True})
            context.close()
        browser.close()
        success = True
finally:
    server.shutdown();server.server_close()
    (args.sortie/'verification-navigateur.json').write_text(json.dumps({'all_passed':success,'scenarios':results,'count':len(results)},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps({'count':len(results),'all_passed':True}))
