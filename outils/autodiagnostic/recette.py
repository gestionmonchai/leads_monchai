"""Recette V2, locale et sans envoi réel. --sortie DOSSIER [--chrome CHEMIN]."""
import argparse
import copy
import functools
import json
import threading
from datetime import datetime,timezone
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright,expect

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--sortie',type=Path,required=True)
parser.add_argument('--chrome',default=r'C:\Program Files\Google\Chrome\Application\chrome.exe')
args=parser.parse_args()
root=Path(__file__).resolve().parents[2]
args.sortie.mkdir(parents=True,exist_ok=True)
config=json.loads((root/'assets/data/autodiagnostic.json').read_text(encoding='utf-8'))
results=[]
success=False
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_):pass
    def copyfile(self,source,output):
        try:super().copyfile(source,output)
        except (ConnectionAbortedError,ConnectionResetError,BrokenPipeError):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/'
profile=dict(team=3,activities=['vines','stocks'],priority='stocks',flow='relay',tools=['paper','spreadsheet'],rhythm='daily',pains=['reentry','waiting'],case='uncertain')
order=['team','activities','priority','flow','tools','rhythm','pains','case']

def open_page(browser,path='autodiagnostic.html',width=1440,height=1000,override=None,blocked=False,accepted=False,ads=False):
    ctx=browser.new_context(viewport={'width':width,'height':height},reduced_motion='reduce')
    ctx.route('**/*',lambda route:route.continue_() if route.request.url.startswith((base,'data:','blob:')) else route.abort())
    if override is not None:ctx.route('**/assets/data/autodiagnostic.json',lambda route:route.fulfill(json=override))
    if blocked:ctx.add_init_script("Object.defineProperty(window,'sessionStorage',{get(){throw new Error('blocked')}});Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked')}})")
    if accepted:ctx.add_init_script("localStorage.setItem('monchai_cookie_consent',JSON.stringify({audience:true,tiers:true,ts:Date.now(),version:'2026-11-24-gtm'}))")
    ctx.add_init_script("window.__mails=[];window.emailjs={init:()=>{},send:(...args)=>{window.__mails.push(args);return Promise.resolve({status:200})}}")
    page=ctx.new_page();errors=[];posts=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:posts.append(r.url) if r.method=='POST' else None)
    page.clock.install(time=datetime(2026,12,8,12,tzinfo=timezone.utc))
    page.goto(base+path,wait_until='networkidle')
    if page.locator('#cookieRefus').is_visible():page.locator('#cookieRefus').click()
    if ads:page.add_style_tag(path=str(root/'outils/autodiagnostic/conflits-publicitaires.css'))
    return ctx,page,errors,posts

def answer(page,key,value):
    if key=='team':page.locator('input[name=team]').fill(str(value))
    else:
        for v in value if isinstance(value,list) else [value]:page.locator(f'input[name="{key}"][value="{v}"]').check()
    page.get_by_role('button',name='Découvrir mon bilan' if key=='case' else 'Continuer',exact=True).click()

def complete(page,values=None):
    a=values or profile
    page.get_by_role('button',name='Faire le point sur mon domaine',exact=True).click()
    for key in order:answer(page,key,a[key])
    expect(page.locator('.mc-diagnostic-result-title')).to_be_visible()

def events(page):return page.evaluate("(window.dataLayer||[]).filter(e=>e.event?.startsWith('autodiagnostic_'))")
def no_overflow(page):assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
def remember_keys(page):return page.evaluate("Object.keys(sessionStorage).filter(k=>k.includes('partage'))")

try:
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=args.chrome,headless=True,args=['--disable-gpu'])
        for width in [320,390,768,1440]:
            ctx,page,errors,posts=open_page(browser,width=width)
            no_overflow(page)
            if width in [390,1440]:page.screenshot(path=str(args.sortie/f'introduction-{width}.png'),full_page=True)
            page.get_by_role('button',name='Faire le point sur mon domaine',exact=True).click()
            expect(page.get_by_role('button',name='Continuer',exact=True)).to_be_disabled()
            answer(page,'team',3)
            expect(page.locator('progress')).to_have_attribute('value','1')
            answer(page,'activities',['vines','stocks'])
            answer(page,'priority','stocks')
            page.locator('input[name=flow][value=relay]').check()
            page.locator('.mc-diagnostic-optional summary').click()
            page.locator('input[name=roles]').fill('Équipe terrain puis responsable du suivi')
            page.get_by_role('button',name='Continuer',exact=True).click()
            answer(page,'tools',['paper','spreadsheet'])
            answer(page,'rhythm','daily')
            page.locator('input[name=pains][value=reentry]').check()
            page.locator('input[name=pains][value=waiting]').check()
            no_overflow(page)
            if width in [390,1440]:page.screenshot(path=str(args.sortie/f'question-{width}.png'),full_page=True)
            page.get_by_role('button',name='Continuer',exact=True).click()
            answer(page,'case','uncertain')
            expect(page.locator('.mc-diagnostic-result-title')).to_contain_text('repasse par vous')
            assert page.locator('.mc-diagnostic-recommendation').count()==3
            expect(page.locator('#mc-diagnostic-app')).to_contain_text('3 personnes')
            expect(page.locator('#mc-diagnostic-app')).to_contain_text('Équipe terrain puis responsable du suivi')
            assert not events(page) and not posts
            assert not remember_keys(page)
            no_overflow(page)
            if width in [390,1440]:
                page.evaluate('scrollTo(0,0)')
                page.screenshot(path=str(args.sortie/f'bilan-{width}.png'),full_page=True)
                page.screenshot(path=str(args.sortie/f'bilan-premier-ecran-{width}.png'))
            expect(page.locator('#mc-diagnostic-app')).to_contain_text('Votre compte rendu d’organisation')
            assert page.get_by_role('button',name='Télécharger mon bilan',exact=True).count()==0
            assert page.locator('#mc-diagnostic-app a[download]').count()==0
            for title in ['Votre fonctionnement, tel que vous le décrivez','Vos premières pistes de simplification','Et concrètement, avec Mon Chai ?','Un premier pas que vous pouvez faire tout de suite']:
                expect(page.get_by_role('heading',name=title,exact=True)).to_be_visible()
            expect(page.locator('#mc-diagnostic-app')).to_contain_text(config['focus']['stocks']['boundary'])
            expect(page.locator('#mc-diagnostic-app')).to_contain_text('quantités réservées')
            page.get_by_text('Relire les huit réponses',exact=True).click()
            assert page.locator('.mc-diagnostic-answers dt').count()==8
            assert page.locator('.mc-diagnostic-answers dd').count()==8
            expect(page.locator('.mc-diagnostic-answers')).to_contain_text('3 personne(s)')
            page.get_by_text('Relire les huit réponses',exact=True).click()
            page.get_by_role('button',name='Partager avec Mon Chai',exact=True).click()
            expect(page.locator('.mc-diagnostic-share-dialog')).to_be_visible()
            assert not remember_keys(page) and not posts
            assert page.locator('.mc-diagnostic-share-dialog textarea').input_value().strip()
            page.get_by_role('button',name='Fermer le partage',exact=True).click()
            expect(page.get_by_role('button',name='Partager avec Mon Chai',exact=True)).to_be_focused()
            page.get_by_role('button',name='Modifier mes réponses',exact=True).click()
            expect(page.locator('input[name=team]')).to_have_value('3')
            expect(page.locator('progress')).to_have_attribute('value','8')
            answer(page,'team',1)
            page.get_by_role('button',name='Continuer',exact=True).click()
            page.locator('input[name=priority][value=economy]').check()
            page.get_by_role('button',name='Continuer',exact=True).click()
            assert not page.locator('input[name=flow][value=relay]').count()
            expect(page.get_by_role('button',name='Continuer',exact=True)).to_be_disabled()
            for key,val in [('flow','self'),('tools',['paper']),('rhythm','live'),('pains',['none']),('case','partial')]:answer(page,key,val)
            expect(page.locator('#mc-diagnostic-app')).to_contain_text('Un coût plus lisible')
            assert not errors and not posts
            results.append({'scenario':'compte rendu sur site, notes et modification dépendante','width':width,'passed':True})
            ctx.close()

        for width in [390,1440]:
            ctx,page,errors,posts=open_page(browser,width=width,ads=True,accepted=True)
            a={**profile,'team':1,'activities':['management'],'priority':'none','flow':'self','tools':['paper'],'rhythm':'live','pains':['none'],'case':'roles'}
            complete(page,a)
            assert page.locator('.mc-diagnostic-recommendation').count()==0
            expect(page.locator('#mc-diagnostic-app')).to_contain_text('Ce qui mérite d’être préservé')
            assert not page.locator('.mc-diagnostic-comparison').count()
            allowed={'event','diagnostic_version','diagnostic_variante','diagnostic_question','diagnostic_destination'}
            assert all(set(event)<=allowed for event in events(page))
            assert not errors and not posts
            results.append({'scenario':'profil satisfait et filtres publicitaires, sans besoin imposé','width':width,'passed':True});ctx.close()

        # Tous les cas métier réels, y compris les activités non concernées.
        for priority,case,activities in [('economy','partial',['management']),('vines','na',['vines']),('production','notebook',['cave']),('commercial','history',['commercial']),('regulatory','advisor',['management']),('organisation','uncertain',['management'])]:
            ctx,page,errors,posts=open_page(browser,width=390)
            complete(page,{**profile,'priority':priority,'case':case,'activities':activities})
            expect(page.locator('.mc-diagnostic-comparison')).to_contain_text(config['focus'][priority]['title'])
            assert not errors and not posts;no_overflow(page)
            results.append({'scenario':'cas métier '+priority,'passed':True});ctx.close()

        # Partage relu, ajout au formulaire et envoi strictement simulé.
        ctx,page,errors,posts=open_page(browser,width=390)
        complete(page)
        page.get_by_role('button',name='Partager avec Mon Chai',exact=True).click()
        area=page.locator('.mc-diagnostic-share-dialog textarea')
        original=area.input_value();assert len(original)<=1900 and 'Équipe : 3' in original
        edited=original+'\nJe souhaite commencer par mon suivi de stocks.'
        area.fill(edited)
        assert not remember_keys(page)
        page.get_by_role('button',name='Continuer vers le formulaire',exact=True).click()
        page.wait_for_url('**/contact.html?objet=autre&bilan=organisation#formulaire')
        expect(page.locator('#message')).to_have_value(edited)
        assert not remember_keys(page)
        assert page.locator('#objet').input_value()=='autre'
        assert not page.locator('#newsletter').is_checked() and not page.locator('#consent').is_checked()
        assert page.evaluate('window.__mails.length')==0 and not posts
        expect(page.locator('.mc-diagnostic-contact-note')).to_contain_text('Rien ne sera envoyé')
        assert urlsplit(page.url).query=='objet=autre&bilan=organisation'
        page.clock.run_for(3000)
        page.locator('#prenom').fill('Test');page.locator('#nom').fill('Diagnostic');page.locator('#email').fill('test@example.org');page.locator('#consent').check()
        trap=page.locator('input[data-honeypot]').first;trap.evaluate("e=>e.value='robot'")
        page.locator('#contact-form').dispatch_event('submit');assert page.evaluate('window.__mails.length')==0
        trap.evaluate("e=>e.value=''")
        page.get_by_role('button',name='Envoyer',exact=True).click()
        page.wait_for_function('window.__mails.length===1')
        assert page.evaluate('window.__mails[0][2].message')==edited
        assert not posts and not errors
        results.append({'scenario':'partage relu, transfert unique, protections existantes et envoi simulé','passed':True});ctx.close()

        ctx,page,errors,posts=open_page(browser,blocked=True,width=390)
        complete(page)
        page.get_by_role('button',name='Partager avec Mon Chai',exact=True).click()
        page.get_by_role('button',name='Continuer vers le formulaire',exact=True).click()
        expect(page.locator('.mc-diagnostic-share-status')).to_contain_text('indisponible')
        expect(page.get_by_role('link',name='Ouvrir le formulaire pour y copier le texte',exact=True)).to_be_visible()
        assert page.url==base+'autodiagnostic.html' and not posts and not errors
        page.get_by_role('button',name='Fermer le partage',exact=True).click()
        page.locator('.mc-diagnostic-remember input').click()
        expect(page.locator('#mc-diagnostic-app')).to_contain_text('ne permet pas de mémoriser')
        results.append({'scenario':'stockage bloqué : bilan accessible et copie manuelle de partage','passed':True});ctx.close()

        # Expiration et message déjà existant : rien n’est écrasé.
        for existing in [False,True]:
            ctx,page,errors,posts=open_page(browser)
            payload={'version':2,'createdAt':page.evaluate('Date.now()')-(16*60000 if not existing else 0),'text':'Bilan relu par le visiteur.'}
            page.evaluate("(data)=>sessionStorage.setItem('monchai_diagnostic_partage_v2',JSON.stringify(data))",payload)
            if existing:
                def draft(route):
                    response=route.fetch()
                    body=response.text().replace('Dites-nous ce dont vous avez besoin, en quelques lignes."></textarea>','Dites-nous ce dont vous avez besoin, en quelques lignes.">Mon brouillon déjà présent.</textarea>')
                    route.fulfill(response=response,body=body)
                ctx.route('**/contact.html?objet=autre&bilan=organisation',draft)
            page.goto(base+'contact.html?objet=autre&bilan=organisation',wait_until='networkidle')
            if existing:
                expect(page.locator('#message')).to_have_value('Mon brouillon déjà présent.')
                expect(page.locator('.mc-diagnostic-contact-note')).to_contain_text('Votre message déjà présent est conservé')
                expect(page.locator('.mc-diagnostic-contact-note textarea')).to_have_value(payload['text'])
            else:
                expect(page.locator('.mc-diagnostic-contact-note')).to_contain_text('n’est plus disponible')
                expect(page.locator('#message')).to_have_value('')
            assert not posts and not errors
            results.append({'scenario':'transfert expiré' if not existing else 'brouillon préservé','passed':True});ctx.close()

        # Pas d’interprétation HTML des précisions facultatives.
        ctx,page,errors,posts=open_page(browser)
        page.get_by_role('button',name='Faire le point sur mon domaine',exact=True).click()
        for key in order:
            if key=='flow':
                page.locator('input[name=flow][value=relay]').check();page.locator('.mc-diagnostic-optional summary').click()
                page.locator('input[name=roles]').fill('<img src=x onerror=alert(1)>')
                page.get_by_role('button',name='Continuer',exact=True).click()
            else:answer(page,key,profile[key])
        expect(page.locator('#mc-diagnostic-app')).to_contain_text('<img src=x onerror=alert(1)>')
        assert not page.locator('img[src=x]').count() and not errors and not posts
        results.append({'scenario':'précision affichée comme texte, sans injection','passed':True});ctx.close()

        for width,height in [(320,568),(390,844),(768,1024),(1440,1000),(844,390)]:
            ctx,page,errors,posts=open_page(browser,'index.html',width,height,ads=True,accepted=True)
            page.wait_for_function("typeof window.monchaiStartDiagnosticPopup==='function'")
            page.clock.run_for(15000);assert not page.locator('.mc-diagnostic-popup').count()
            page.clock.run_for(12000);popup=page.locator('.mc-diagnostic-popup');expect(popup).to_be_visible()
            box=popup.bounding_box();assert box['x']>=0 and box['y']>=0 and box['x']+box['width']<=width and box['y']+box['height']<=height
            popup.locator('.mc-diagnostic-popup__content').evaluate('e=>e.scrollTop=e.scrollHeight')
            close=popup.get_by_role('button',name='Fermer cette invitation',exact=True);box=close.bounding_box();assert box['y']>=0 and box['y']+box['height']<=height
            popup.locator('.mc-diagnostic-popup__content').evaluate('e=>e.scrollTop=0')
            if width in [390,1440]:page.screenshot(path=str(args.sortie/f'invitation-{width}.png'))
            close.focus();page.keyboard.press('Escape');expect(popup).to_be_hidden()
            page.reload(wait_until='networkidle');page.clock.run_for(27000);assert not page.locator('.mc-diagnostic-popup').count()
            assert not errors and not posts;no_overflow(page)
            results.append({'scenario':'invitation différée, dimensions, filtres, Échap et pause','width':width,'height':height,'passed':True});ctx.close()

        ctx,page,errors,posts=open_page(browser,'index.html',width=390)
        page.evaluate('scrollTo(0,document.documentElement.scrollHeight)')
        page.clock.run_for(7000);assert not page.locator('.mc-diagnostic-popup').count()
        page.clock.run_for(2500);expect(page.locator('.mc-diagnostic-popup')).to_be_visible()
        assert not errors and not posts
        results.append({'scenario':'défilement : seuil minimal avant invitation','passed':True});ctx.close()

        ctx,page,errors,posts=open_page(browser,'index.html',width=390)
        page.evaluate("document.querySelector('#cookieBanner').hidden=false;document.querySelector('#cookieBanner').style.display='block'")
        page.clock.run_for(27000);assert not page.locator('.mc-diagnostic-popup').count()
        page.locator('#cookieRefus').click();page.clock.run_for(2000)
        expect(page.locator('.mc-diagnostic-popup')).to_be_visible()
        assert not errors and not posts
        results.append({'scenario':'aucune invitation avant fermeture du bandeau de cookies','passed':True});ctx.close()

        for path in ['contact.html','essai-gratuit.html','autodiagnostic.html','concours/','politique-confidentialite.html']:
            ctx,page,errors,posts=open_page(browser,path,width=390);page.clock.run_for(27000)
            assert not page.locator('.mc-diagnostic-popup,.mc-sival').count()
            assert not errors and not posts
            results.append({'scenario':'exclusion '+path,'passed':True});ctx.close()
        disabled={'enabled':False}
        ctx,page,errors,posts=open_page(browser,override=disabled)
        expect(page.locator('#mc-diagnostic-app')).to_contain_text('en pause')
        assert not errors;results.append({'scenario':'désactivation globale','passed':True});ctx.close()
        ctx,page,errors,posts=open_page(browser,'index.html',override=disabled)
        page.clock.run_for(22000);expect(page.locator('.mc-sival')).to_be_visible()
        assert not errors;results.append({'scenario':'désactivation : campagne historique conservée','passed':True});ctx.close()
        off=copy.deepcopy(config);off['popup']['enabled']=False
        ctx,page,errors,posts=open_page(browser,'index.html',override=off);page.clock.run_for(27000)
        assert not page.locator('.mc-diagnostic-popup,.mc-sival').count()
        results.append({'scenario':'accès direct sans invitation','passed':True});ctx.close()
        ctx,page,errors,posts=open_page(browser,override={'enabled':True})
        expect(page.locator('#mc-diagnostic-app')).to_contain_text('ne peut pas être préparé')
        ctx.unroute('**/assets/data/autodiagnostic.json')
        page.get_by_role('button',name='Réessayer',exact=True).click()
        expect(page.get_by_role('button',name='Faire le point sur mon domaine',exact=True)).to_be_visible()
        assert not errors;results.append({'scenario':'configuration invalide et récupération','passed':True});ctx.close()
        ctx,page,errors,posts=open_page(browser,'en/index.html',width=390)
        page.clock.run_for(22000);expect(page.locator('.mc-sival')).to_be_visible()
        assert not page.locator('.mc-diagnostic-popup').count() and not errors
        results.append({'scenario':'campagne étrangère conservée','passed':True});ctx.close()

        ctx=browser.new_context(java_script_enabled=False,viewport={'width':390,'height':844})
        ctx.route('**/*',lambda route:route.continue_() if route.request.url.startswith(base) else route.abort())
        page=ctx.new_page();page.goto(base+'autodiagnostic.html')
        expect(page.locator('#mc-diagnostic-app')).to_contain_text('nécessite JavaScript')
        no_overflow(page);results.append({'scenario':'alternative sans JavaScript','passed':True});ctx.close()
        browser.close();success=True
finally:
    server.shutdown();server.server_close()
    (args.sortie/'verification-navigateur.json').write_text(json.dumps({'all_passed':success,'scenarios':results,'count':len(results)},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps({'all_passed':True,'count':len(results)}))
