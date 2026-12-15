"""Génère des pages statiques ; aucun appel réseau ni formulaire de droit.

Usage : python generer.py CHEMIN_SITE
Le fichier contenus.py constitue le registre éditorial ; conserver les deux
dans outils/aides pour une mise à jour datée puis régénération explicite.
"""
import html
import json
import math
import re
import sys
from datetime import date
from pathlib import Path
from contenus import AIDES, DATE, ETAPES, REGIONS, STATUTS, TYPES, VEILLE

MODIFIED = '2026-10-29'
COLLECTION_MODIFIED = '2026-12-15'
VEILLE_DATE = VEILLE['date']
PERSONNALISATION = json.loads((Path(__file__).parent / 'personnalisation.json').read_text(encoding='utf-8'))['fiches']
PERSONNALISATION.update({a['id']: a['personnalisation'] for a in VEILLE['ajouts']})
PAR_ID = {a['id']: a for a in AIDES}
assert set(PERSONNALISATION) == set(PAR_ID) - {'dja'}, 'Chaque fiche générée possède sa préparation spécifique.'

ROOT=Path(sys.argv[1]).resolve()
SELECTION = set(sys.argv[2].split(',')) if len(sys.argv) > 2 else None
if SELECTION: assert SELECTION <= set(PAR_ID), 'Sélection de fiches inconnue.'
AIDES.sort(key=lambda a:list(ETAPES).index(a['etape']))
def e(t): return html.escape(str(t),quote=True)
def read(p): return (ROOT/p).read_text(encoding='utf-8')
def write(p,s):
 p=ROOT/p
 p.parent.mkdir(parents=True,exist_ok=True)
 p.write_text(s,encoding='utf-8',newline='\n')
REG=dict((r[0],r[1]) for r in REGIONS)
def territoire(a):
 if a.get('territoire_libelle'): return a['territoire_libelle']
 if a['territoire']==['fr']: return 'France — conditions locales et statut à vérifier'
 if a['territoire']==['metropole']: return 'Métropole — cadre territorial à vérifier, Corse comprise selon dispositif'
 return ', '.join(REG[r] for r in a['territoire'])

def date_fr(value):
 d=date.fromisoformat(value)
 mois=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre']
 return f'{d.day} {mois[d.month-1]} {d.year}'

def revue(a):
 """Affiche la portée du contrôle, y compris si une source reste à confirmer."""
 if not a.get('revue_note'): return ''
 label = 'Contrôle partiel' if a.get('controle_partiel') else 'Revue du dispositif'
 return f'<p class="aide-reference"><strong>{label} du {date_fr(a["revue"])} :</strong> {e(a["revue_note"])}</p>'

# Ajouter une porte d'entrée à tous les footers, en conservant leur identité par langue.
for directory in ['', 'en', 'de', 'it', 'zh']:
 for p in (ROOT/directory).glob('*.html'):
  s=p.read_text(encoding='utf-8-sig')
  rel='../' if directory else ''
  link=f'<a href="{rel}aides-vignerons.html"'+(' lang="fr" hreflang="fr"' if directory else '')+'>Subventions et aides viticoles'+(' · France (FR)' if directory else '')+'</a>'
  def update_footer(m):
   f=m[0]
   if 'aides-vignerons.html' not in f:
    f=re.sub(r'(<a href="(?:\.\./)?(?:ressources|actualites-reglementaires).html">[^<]+</a>)',lambda x:x[0]+link,f,count=1)
   return f
  s=re.sub(r'<footer\b[^>]*>[\s\S]*?</footer>',update_footer,s)
  # Le menu existe aussi sur l'accueil, sans lien « S'installer ».
  # Le limiter au panneau Ressources évite de confondre header et métadonnées.
  if not directory:
   def update_ressources(m):
    if 'href="aides-vignerons.html"' in m[0]: return m[0]
    menu=re.sub(r'<a\b[^>]*href="aides-vignerons\.html"[^>]*>.*?</a>','',m[0],flags=re.S)
    courant=' aria-current="page"' if p.name=='aides-vignerons.html' else ''
    entree=f'<a href="aides-vignerons.html"{courant}>Subventions et aides viticoles</a>'
    return re.sub(r'(<a\b[^>]*href="ressources\.html"[^>]*>.*?</a>)',lambda x:x[0]+'\n          '+entree,menu,count=1,flags=re.S)
   s=re.sub(r'<nav\b[^>]*class="[^"]*hd__menu--ressources[^"]*"[^>]*>.*?</nav>',update_ressources,s,flags=re.S)
  p.write_text(s,encoding='utf-8',newline='\n')

template=read('s-installer-en-viticulture.html')
body_header=template[template.index('<body'):template.index('<main')]
footer=re.search(r'<footer\b[^>]*>[\s\S]*?</footer>',template)[0]
cta=re.search(r'<script\b[^>]*src="assets/js/cta-popup\.js[^\"]*"[^>]*></script>',template)[0]
scripts='<script src="assets/js/header.js"></script><script src="consent.js?v=20261124-gtm"></script>'+cta+'<script src="assets/js/documents-legaux.js?v=20261028-footer" defer></script>'

def page(slug,title,description,content,collection=False):
 seo=next((a.get('seo',{}) for a in AIDES if a['article']==slug),{})
 titre_seo=seo.get('titre',title)
 description=seo.get('description',description)
 header=re.sub(r' aria-current="page"','',body_header)
 header=header.replace(f'href="{slug}"',f'href="{slug}" aria-current="page"',1)
 image='assets/img/editorial/aides-viticoles-photo-2026.jpg' if collection else 'assets/img/pages/vigne-vendanges.jpg'
 image_alt='Illustration générée : dossier de financement et pièces en euros devant un vignoble' if collection else 'Vignes du domaine'
 schema={'@context':'https://schema.org','@type':'CollectionPage' if collection else 'Article','name':title,'headline':title,'description':description,'url':'https://monchai.fr/'+slug,'inLanguage':'fr','datePublished':DATE,'dateModified':MODIFIED,'author':{'@type':'Organization','name':'Mon Chai','url':'https://monchai.fr/./#apropos'},'publisher':{'@type':'Organization','name':'Mon Chai','url':'https://monchai.fr/','logo':{'@type':'ImageObject','url':'https://monchai.fr/assets/img/logo_mon_chai.png'}},'image':'https://monchai.fr/'+image,'mainEntityOfPage':'https://monchai.fr/'+slug}
 if collection: schema['dateModified']=COLLECTION_MODIFIED
 elif slug in {a['article'] for a in AIDES}:
  fiche=next(a for a in AIDES if a['article']==slug)
  schema.update(datePublished=fiche['publie'],dateModified=max(fiche['modifie'],seo.get('date',fiche['modifie'])))
 if collection:
  schema['mainEntity']={'@type':'ItemList','itemListElement':[{'@type':'ListItem','position':i+1,'name':a['titre'],'url':'https://monchai.fr/'+a['article']} for i,a in enumerate(AIDES)]}
 else: schema['wordCount']=len(re.sub('<[^>]+>',' ',content).split())
 head=f'''<!DOCTYPE html><html lang="fr"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{e(titre_seo)} | Mon Chai</title><meta name="description" content="{e(description)}">
<meta name="robots" content="index, follow, max-image-preview:large"><link rel="canonical" href="https://monchai.fr/{slug}">
<meta property="og:type" content="{'website' if collection else 'article'}"><meta property="og:title" content="{e(titre_seo)}"><meta property="og:description" content="{e(description)}"><meta property="og:url" content="https://monchai.fr/{slug}"><meta property="og:locale" content="fr_FR"><meta property="og:site_name" content="Mon Chai"><meta property="og:image" content="https://monchai.fr/{image}"><meta property="og:image:alt" content="{image_alt}">
<link rel="icon" type="image/png" href="assets/img/logo_mon_chai.png"><meta name="theme-color" content="#7B1E22">
<link rel="stylesheet" href="assets/css/polices.css"><link rel="stylesheet" href="assets/css/header.css"><link rel="stylesheet" href="assets/css/actus.css"><link rel="stylesheet" href="assets/css/couts-editorial.css"><link rel="stylesheet" href="assets/css/footer-commun.css?v=20261028-footer"><link rel="stylesheet" href="assets/css/aides.css?v={'20261118-parcours' if collection else '20261028'}">
<script type="application/ld+json">{json.dumps(schema,ensure_ascii=False).replace('</','< /')}</script>
<script type="application/ld+json">{json.dumps({'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'Accueil','item':'https://monchai.fr/'},{'@type':'ListItem','position':2,'name':'Subventions et aides viticoles','item':'https://monchai.fr/aides-vignerons.html'}]+([] if collection else [{'@type':'ListItem','position':3,'name':title,'item':'https://monchai.fr/'+slug}])},ensure_ascii=False)}</script></head>'''
 head=head.replace('</head>','<script src="assets/js/analytics.js?v=20261124-gtm"></script></head>')
 return head+header+content+footer+scripts+('<script src="assets/js/aides.js?v=20261118-parcours" defer></script>' if collection else '')+'</body></html>\n'

def source(a,index=0):
 nom,url=a['sources'][min(index,len(a['sources'])-1)]
 return f'<a href="{e(url)}">{e(nom)}</a>'

def detail(a):
 perso=PERSONNALISATION[a['id']]
 publie=a['publie']; modifie=a['modifie']
 sections=[(ident,titre,a[champ],reference) for (ident,champ,reference),titre in zip([('beneficiaires','beneficiaires',0),('soutien','soutien',0),('demarche','demarche',0),('vigilance','vigilance',None),('cas-domaine','exemple',None)],perso['titres'])]
 text=' '.join(a[k] for k in ('resume','beneficiaires','soutien','demarche','vigilance','exemple'))
 minutes=max(3,math.ceil((len(text.split())+180)/220))
 presentation=(' · Présentation mise à jour le '+date_fr(a['seo']['date'])) if a.get('seo') else ''
 c=f'''<main class="article article-couts aide-detail" id="contenu" tabindex="-1">
<nav class="article__ariane" aria-label="Fil d’Ariane"><a href="./">Accueil</a> › <a href="aides-vignerons.html">Subventions et aides viticoles</a> › {e(ETAPES[a['etape']][1])}</nav>
<p class="aide-kicker">{e(ETAPES[a['etape']][1])} · {e(TYPES[a['type']])}</p>
<h1>{e(a['titre'])}</h1><p class="aide-meta">Par <a href="./#apropos">Mon Chai</a> · Publié le <time datetime="{publie}">{date_fr(publie)}</time> · Mis à jour le <time datetime="{modifie}">{date_fr(modifie)}</time> · {minutes} min de lecture{presentation}</p><p class="article__chapo">{e(a['resume'])}</p>
<aside class="aide-repere" aria-label="Situation du dispositif"><p class="aide-statut aide-statut--{a['statut']}">{e(STATUTS[a['statut']])}</p><p><strong>Calendrier :</strong> {e(a['calendrier'])}</p><p><strong>Territoire :</strong> {e(territoire(a))}</p><p><strong>Financeur / gestionnaire :</strong> {e(a['financeur'])}</p><p>Repères du dispositif vérifiés le {date_fr(a['verifie'])}. Confirmez l’ouverture et les règles actuelles auprès de l’instructeur avant toute démarche. <a href="#sources">Lire les sources primaires</a>.</p>{revue(a)}</aside>
<nav class="article-sommaire" aria-label="Sommaire de la fiche"><strong>Dans cette fiche</strong><ol>'''+''.join(f'<li><a href="#{i}">{e(t)}</a></li>' for i,t,_,_ in sections)+'''<li><a href="#preparer">Les questions à emporter</a></li><li><a href="#sources">Sources et date de contrôle</a></li></ol></nav>'''
 for ident,titre,par,index in sections:
  c+=f'<section aria-labelledby="{ident}"><h2 id="{ident}">{e(titre)}</h2><p>{e(par)}</p>'
  if index is not None: c+=f'<p class="aide-reference">Source du dispositif : {source(a,index)}.</p>'
  elif ident=='vigilance': c+='<p class="aide-reference">Références de contrôle : '+ ' ; '.join(source(a,i) for i in range(len(a['sources'])))+'.</p>'
  else: c+='<p class="aide-reference">Application et préparation proposées par Mon Chai, à adapter au dossier.</p>'
  c+='</section>'
 c+='<section aria-labelledby="preparer"><h2 id="preparer">Les questions à poser pour ce dispositif</h2><ul>'+''.join('<li>'+e(q)+'</li>' for q in perso['questions'])+'</ul><p>Ces questions de préparation sont proposées par Mon Chai. Pour les vérifications communes de calendrier, de cumul et de trésorerie, consultez le <a href="aides-vignerons.html#mode-emploi">mode d’emploi des aides</a>.</p></section>'
 c+='<section aria-labelledby="comparer"><h2 id="comparer">À comparer selon votre projet</h2><p>Ces fiches répondent à des questions voisines ; leur rapprochement ne signifie pas que les soutiens sont cumulables.</p><ul>'+''.join(f'<li><a href="{e(PAR_ID[ident]["article"])}">{e(PAR_ID[ident]["titre"])}</a></li>' for ident in perso['liens'])+'</ul></section>'
 c+=f'<section class="article__sources" aria-labelledby="sources"><h2 id="sources">Sources et date de contrôle</h2><p>Repères du dispositif vérifiés le {date_fr(a["verifie"])} ; fiche mise à jour le {date_fr(modifie)}. Les dates et conditions peuvent évoluer ; les liens ci-dessous permettent de vérifier la version actuelle.</p><ul>'
 c+=''.join(f'<li><a href="{e(u)}">{e(n)}</a></li>' for n,u in a['sources'])
 c+='</ul><p>Cette fiche fournit des repères généraux pour une exploitation viticole. Elle ne constitue ni une simulation individuelle ni une garantie d’attribution. Les propositions de préparation et de gestion sont celles de Mon Chai.</p></section>'
 c+=f'<nav class="aide-suite" aria-label="Continuer le dossier"><a href="aides-vignerons.html#{a["etape"]}">← Revenir à l’étape « {e(ETAPES[a["etape"]][1])} »</a><a href="aides-vignerons.html#recherche">Rechercher une autre aide</a></nav></main>'
 return page(a['article'],a['titre'],a['resume'],c)

for a in AIDES:
 if a['id']!='dja' and (not SELECTION or a['id'] in SELECTION): write(a['article'],detail(a))

# Le guide DJA préexiste au catalogue : préserver son contenu long et lui
# ajouter la conclusion actuelle, sans fabriquer une nouvelle date de publication.
if not SELECTION or 'dja' in SELECTION:
 a=PAR_ID['dja']
 s=read(a['article'])
 s=re.sub(r'<aside id="revue-dja"[^>]*>.*?</aside>','',s,flags=re.S)
 encadre=f'<aside id="revue-dja" class="serie-carte"><h2>Installation : repères au {date_fr(a["revue"])}</h2><p>{e(a["calendrier"])}</p>{revue(a)}<p>Les exemples et montants régionaux du guide ne constituent pas une ouverture générale des campagnes 2027. <a href="aides-vignerons.html#installation">Consulter les aides à l’installation</a>.</p></aside>'
 s=re.sub(r'(<p class="article__chapo">.*?</p>)',lambda m:m[1]+encadre,s,count=1,flags=re.S)
 def actualiser_dja(m):
  data=json.loads(m[1])
  if data.get('@type')=='Article': data['dateModified']=a['modifie']
  return '<script type="application/ld+json">'+json.dumps(data,ensure_ascii=False)+'</script>'
 s=re.sub(r'<script type="application/ld\+json">(.*?)</script>',actualiser_dja,s,flags=re.S)
 s=re.sub(r'(<meta property="article:modified_time" content=")[^"]+("\s*>)',lambda m:m[1]+a['modifie']+m[2],s)
 write(a['article'],s)

def option(values): return ''.join(f'<option value="{e(k)}">{e(v)}</option>' for k,v in values)
n=len(AIDES)
content=f'''<main id="contenu" tabindex="-1" class="aides-catalogue">
<section class="aides-hero"><div class="aides-largeur"><nav class="article__ariane" aria-label="Fil d’Ariane"><a href="./">Accueil</a> › <a href="ressources.html">Ressources</a> › Subventions et aides viticoles</nav>
<p class="aide-kicker">Le financement, à chaque étape du domaine</p><h1>Subventions et aides à la viticulture :<br>quel financement pour votre projet ?</h1>
<div class="aides-hero__presentation"><p class="aides-chapo">Trouvez des pistes de subventions viticoles et de financements pour votre domaine : installation, plantation, matériel, chai ou transition bio. Ce dossier distingue les subventions, dotations, prêts, exonérations et indemnisations, avec leurs conditions et leurs sources officielles.</p><img class="aides-hero__illustration" src="assets/img/editorial/aides-viticoles-photo-2026.webp" width="1200" height="630" alt="Illustration générée : dossier de financement et pièces en euros devant un vignoble" decoding="async"></div>
<p class="aide-meta">Dossier publié le <time datetime="{DATE}">28 octobre 2026</time> · France entière · {n} fiches et portes d’entrée · Sources officielles<br>Présentation et recherche : <time datetime="{COLLECTION_MODIFIED}">{date_fr(COLLECTION_MODIFIED)}</time> · Dernière veille des dispositifs : <time datetime="{VEILLE_DATE}">{date_fr(VEILLE_DATE)}</time> · Date de vérification propre à chaque fiche</p>
<div class="aides-hero__actions"><a class="aides-action" href="#resultats" data-recherche>Trouver un financement <span aria-hidden="true">↓</span></a><a href="#mode-emploi">Préparer ma demande</a></div></div></section>
<section class="aides-recherche aides-largeur" id="recherche" aria-labelledby="titre-recherche" hidden><form id="form-aides" role="search" aria-label="Rechercher des subventions et financements viticoles">
<div class="aides-recherche__entete"><div><p class="aide-kicker">Partons de votre domaine</p><h2 id="titre-recherche">Votre projet, les bonnes pistes.</h2></div><p>Deux repères pour commencer. Tous les champs sont facultatifs.</p></div>
<div class="aides-projet">
<div class="aides-champ"><label for="etape-aides"><span>01</span> Que souhaitez-vous financer ?</label><select id="etape-aides" name="etape"><option value="">Explorer tous les projets</option>'''+option((k,v[1]) for k,v in ETAPES.items())+'''</select></div>
<div class="aides-champ"><label for="territoire-aides"><span>02</span> Où se trouve votre domaine ?</label><select id="territoire-aides" name="territoire" aria-describedby="territoire-conseil"><option value="">Toute la France</option><option value="national">Dispositifs nationaux uniquement</option>'''+option((k,v) for k,v,_ in REGIONS)+'''</select><p id="territoire-conseil" class="aides-indice">Votre région inclut les dispositifs nationaux compatibles.</p></div></div>
<div class="aides-champ aides-mot"><label for="q-aides">Un mot-clé pour préciser ? <span class="aides-facultatif">Facultatif</span></label><input type="search" id="q-aides" name="q" placeholder="Ex. : subvention chai, matériel, bio, DJA…" autocomplete="off" maxlength="160" aria-describedby="recherche-conseil"></div>
<div class="aides-exemples" role="group" aria-label="Exemples de recherche"><span>Pour commencer :</span><button type="button" data-exemple="subvention">Subventions</button><button type="button" data-exemple="chai">Investir au chai</button><button type="button" data-exemple="bio">Passer en bio</button><button type="button" data-exemple="dja">M’installer</button></div>
<details class="aides-filtres"><summary>Préciser le financement et le calendrier <span id="filtres-actifs"></span></summary><div class="aides-filtres__grille">
<div class="aides-champ"><label for="type-aides">Nature du financement</label><select id="type-aides" name="type"><option value="">Tous les types de soutien</option>'''+option(TYPES.items())+'''</select></div>
<div class="aides-champ"><label for="statut-aides">Situation à la date de vérification</label><select id="statut-aides" name="statut"><option value="">Toutes les situations</option>'''+option(STATUTS.items())+'''</select></div></div></details>
<div id="criteres-aides" class="aides-criteres" role="group" aria-label="Vos critères, cliquez pour en retirer un" hidden></div>
<div class="aides-recherche__actions"><button type="submit" class="aides-action">Voir les résultats <span id="nombre-action" aria-hidden="true"></span><span aria-hidden="true">↓</span></button><button type="reset" class="aides-effacer">Tout effacer</button></div>
<p id="recherche-conseil">Recherche privée, sur cette page. Les fiches sont des pistes de financement : vérifiez leur date de contrôle et l’ouverture du guichet auprès de l’organisme.</p></form></section>
<div class="aides-largeur aides-reperes"><p id="presentation-subventions-moteur">Pour prendre vos repères : <a href="subventions-viticulture.html">notre démarche sur les subventions viticoles et le mode d’emploi du moteur</a>.</p><p><strong>Et ensuite ?</strong> Ouvrez une fiche pour comprendre les conditions, puis consultez la source officielle avant de préparer votre demande de subvention. Mon Chai ne reçoit pas les dossiers.</p></div>
<noscript><p class="aides-largeur aide-repere">La recherche nécessite JavaScript. Toutes les fiches restent consultables ci-dessous par étape, ainsi que les portails régionaux.</p></noscript>
<div class="aides-resultats-barre aides-largeur"><h2 id="resultats" tabindex="-1">Les pistes pour votre domaine</h2><p class="aides-resultat" id="nombre-aides" role="status" aria-live="polite" aria-atomic="true"></p><a href="#recherche" id="modifier-recherche" hidden>Modifier ma recherche ↑</a></div>
<details class="aides-parcours-details aides-largeur"><summary>Parcourir toutes les fiches par étape</summary><p>Ces raccourcis affichent l’ensemble du catalogue et effacent les filtres.</p><nav class="aides-parcours" aria-label="Parcourir toutes les fiches par étape">'''+''.join(f'<a href="#{k}"><span>{v[0]}</span> {e(v[1])}</a>' for k,v in ETAPES.items())+''' </nav></details>
<div class="aides-largeur aides-liste"><div id="aides-vide" class="aide-repere" hidden><h2>Aucune fiche ne correspond à ces critères</h2><p>Retirez un critère ci-dessus, essayez un autre mot ou repartez de tous les financements. Les <a href="#territoires">portails régionaux</a> complètent ce panorama.</p><button type="reset" form="form-aides" class="aides-action">Revoir toutes les fiches</button></div>'''
for key,(num,title,desc) in ETAPES.items():
 content+=f'<section class="aides-etape" id="{key}" aria-labelledby="titre-{key}"><header class="aides-etape__titre"><span>{num}</span><div><h2 id="titre-{key}">{e(title)}</h2><p>{e(desc)}</p></div></header><div class="aides-cartes">'
 for a in (x for x in AIDES if x['etape']==key):
  data=' '.join(a[k] for k in ('titre','resume','mots','financeur','calendrier'))+' '+territoire(a)
  content+=f'''<article class="aide-carte" data-aide="{a['id']}" data-texte="{e(data)}" data-etape="{key}" data-territoire="{' '.join(a['territoire'])}" data-type="{a['type']}" data-statut="{a['statut']}"><p class="aide-type">{e(TYPES[a['type']])}</p><h3><a href="{a['article']}">{e(a['titre'])}</a></h3><p>{e(a['resume'])}</p><p class="aide-statut aide-statut--{a['statut']}">{e(STATUTS[a['statut']])}</p><p class="aide-calendrier">{e(a['calendrier'])}</p><p class="aide-territoire">{e(territoire(a))}</p><p class="aide-financeur">{e(a['financeur'])}</p><div class="aide-carte__bas"><a class="aide-lire" href="{a['article']}" aria-label="Lire la fiche : {e(a['titre'])}">Fiche détaillée →</a><a href="{e(a['sources'][0][1])}" class="aide-source">Source officielle ↗</a></div><p class="aide-date">Repères vérifiés le {date_fr(a['verifie'])}</p>{revue(a)}</article>'''
 content+='</div></section>'
content+='''</div><section class="aides-largeur aides-mode" aria-labelledby="questions-financement"><p class="aide-kicker">Comprendre les financements viticoles</p><h2 id="questions-financement">Quelle subvention pour votre domaine viticole ?</h2>
<div class="aides-regles"><section><h3>Subvention, prêt, exonération : quelle différence ?</h3><p>Une subvention ou une dotation soutient un projet sous conditions. Un prêt constitue un financement à rembourser ; une exonération réduit certaines charges ou certains impôts. Le moteur distingue ces formes de soutien : tous les financements publics ne sont pas des subventions.</p></section>
<section><h3>Comment chercher une subvention viticole ?</h3><p>Commencez par votre projet : installation, plantation, investissement au chai, matériel ou conversion bio. Choisissez ensuite la région du domaine et, si nécessaire, « Subvention / dotation ». Les fiches renvoient aux organismes financeurs et aux sources officielles.</p></section>
<section><h3>Où trouver les appels à projets régionaux ?</h3><p>Le catalogue réunit des dispositifs nationaux et des exemples territoriaux. Les <a href="#territoires">portails des régions</a> complètent cette recherche de subventions agricoles et de financements européens. Vérifiez le territoire et les dépenses réellement concernés par l’appel.</p></section>
<section><h3>Comment préparer une demande de subvention ?</h3><p>Lisez la fiche, vérifiez sa date de contrôle, puis consultez le règlement actuel auprès du financeur. Faites confirmer le calendrier avant d’engager des dépenses. Une piste de financement ne garantit ni votre éligibilité ni l’attribution d’une aide.</p></section></div></section>
<section class="aides-largeur aides-mode" id="mode-emploi" aria-labelledby="titre-mode"><p class="aide-kicker">Avant le dossier</p><h2 id="titre-mode">Quatre vérifications avant une demande de subvention ou d’aide</h2>
<div class="aides-regles"><section><h3>01 · Identifier le bon bénéficiaire</h3><p>Domaine, associé, propriétaire, CUMA, prestataire ou distillateur : celui qui bénéficie économiquement d’un soutien n’est pas toujours celui qui dépose. Vérifiez aussi le territoire, l’activité, la campagne et le statut.</p></section>
<section><h3>02 · Lire le calendrier réel</h3><p>Une date de paiement ne rouvre pas les candidatures. Vérifiez le début autorisé des dépenses avant de signer, de verser un acompte ou de commencer. Les exceptions et dates d’admissibilité sont propres au règlement concerné.</p></section>
<section><h3>03 · Contrôler les cumuls</h3><p>Les mêmes coûts ne doivent pas être financés deux fois. Pour le de minimis agricole, le plafond est de 50 000 € par entreprise unique sur trois ans glissants dans le cadre du règlement modifié. Toutes les aides ne relèvent pas du de minimis ; le régime général est distinct. <a href="https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:32024R3118">Règlement européen 2024/3118</a>.</p></section>
<section><h3>04 · Financer le reste et l’attente</h3><p>Assiette admissible, taux et montant versé sont différents. Prévoyez les dépenses exclues, la TVA selon votre régime, le coût du crédit et le délai de paiement. Conservez règlement, accusé de dépôt, décision, factures et preuves exigées.</p></section></div>
<p>Les fiches expliquent les engagements. Pour un dossier individuel, faites confirmer les réponses par l’organisme instructeur ; une simulation commerciale ou le cas d’un voisin ne vaut pas décision pour votre exploitation.</p></section>
<section class="aides-largeur aides-territoires" id="territoires" aria-labelledby="titre-territoires"><p class="aide-kicker">France entière</p><h2 id="titre-territoires">Les portes d’entrée des 18 régions</h2><p>Ces portails complètent les fiches et permettent de rechercher les appels locaux. Un portail européen peut réunir plusieurs fonds : sa présence ne prouve pas qu’un appel est ouvert à la vigne. Pour les aides agricoles, vérifiez aussi la Région, la DRAAF ou DAAF et la DDT(M). En Corse, rapprochez-vous de l’ODARC. À La Réunion, consultez également le <a href="https://www.departement974.fr/aides-feader">FEADER du Département</a>.</p><ul class="aides-portails">'''+''.join(f'<li><a href="{e(url)}">{e(name)} ↗</a></li>' for _,name,url in REGIONS)+'''</ul><p class="aide-reference">Références : <a href="https://france.representation.ec.europa.eu/collectivites-territoriales-programmes-europeens-2021-2027_fr">Commission européenne, programmes territoriaux</a> et <a href="https://agriculture.gouv.fr/les-aides-des-regions">ministère de l’Agriculture, répartition du FEADER</a>. Les soutiens FEAGA au secteur du vin, le FEADER et les fonds FEDER ne sont pas interchangeables.</p></section>
<section class="aides-largeur aides-veille" aria-labelledby="titre-veille"><p class="aide-kicker">Veille du 15 décembre 2026</p><h2 id="titre-veille">Échéances et changements à examiner</h2><ul>
<li><a href="aide-diversification-bfc-viticulture.html">Diversification à la ferme en Bourgogne-Franche-Comté</a> : clôture annoncée le 16 décembre ; <a href="aide-pam-filieres-viticulture.html">Plan Agriculture Méditerranée</a> : troisième relève le 18 décembre à 14 h, pour les porteurs et territoires admissibles.</li>
<li><a href="aide-distillation-crise-viticulture.html">Distillation de crise</a> : troisième période jusqu’au 13 janvier 2027 à midi ; dépôt sans droit acquis et contrats sous condition du cadre européen.</li>
<li><a href="aide-arrachage-viticulture.html">Arrachage : report pour les dossiers acceptés</a> : PARCEL avant le 30 avril 2027 et demande de paiement avant le 30 juin à midi. Aucune nouvelle candidature à l’AMI.</li>
<li><a href="aide-promotion-oenotourisme-viticulture.html">Promotion de l’œnotourisme</a> et <a href="aide-dephy-ferme-viticulture.html">DEPHY FERME</a> : échéance du 31 décembre 2026, bénéficiaires collectifs à distinguer du domaine.</li>
<li><a href="aide-pndv-2027-viticulture.html">Durabilité du vignoble 2027</a> : ouverture annoncée le 21 décembre ; <a href="aide-casdar-coinnovations-viticulture.html">Co-Innovations</a> et <a href="aide-casdar-demultiplication-viticulture.html">Démultiplication</a> : jusqu’au 15 janvier 2027.</li>
<li><a href="aide-iaa-bfc-viticulture.html">Investissements agroalimentaires en BFC</a> : appel du 15 décembre au 16 février ; <a href="aide-pve-nouvelle-aquitaine-viticulture.html">PVE+ Nouvelle-Aquitaine</a> : jusqu’au 29 janvier 2027, selon les dépenses admissibles.</li>
</ul><p>Les 64 fiches initiales ont fait l’objet d’une revue ; les nouvelles fiches complètent le panorama sans garantir l’exhaustivité locale. Les contrôles partiels et calendriers non confirmés sont signalés sur chaque carte et fiche. Les dates correspondent aux sources consultées, pas à une promesse de financement.</p></section>
<section class="aides-largeur aides-methodo" aria-labelledby="methode"><h2 id="methode">Périmètre et méthode</h2><p>Publication supplémentaire du 28 octobre 2026. Le dossier comprend des dispositifs, familles de soutiens et portes d’entrée utiles à la vie d’un domaine. Il conserve certains appels clos pour éviter de les présenter à tort comme disponibles et pour préparer une éventuelle campagne suivante, sans en promettre la reconduction.</p><p>Priorité aux règlements, notices, téléservices et pages des administrations ou organismes gestionnaires. En cas d’écart entre une ancienne présentation et un appel daté, le dossier précise la campagne retenue. Les rubriques « calendrier territorial à vérifier » ne sont pas déclarées ouvertes. Les méthodes de préparation sont proposées par Mon Chai ; elles ne remplacent pas l’instruction administrative.</p></section></main>'''
write('aides-vignerons.html',page('aides-vignerons.html','Subventions viticoles et aides aux vignerons',f'Subvention viticole, dotation, prêt ou exonération : explorez {n} fiches de financement pour votre domaine, par projet et région, avec sources officielles.',content,True))

# Mettre le dossier au premier plan des portes d'entrée existantes, une fois.
promo='<section class="serie-carte" id="dossier-aides"><p class="actu-date"><time datetime="2026-10-28">28 octobre 2026</time> · Nouveau dossier</p><h2><a href="aides-vignerons.html">Subventions et aides viticoles : de l’installation à l’arrachage</a></h2><p>'+str(n)+' fiches sourcées, classées par étape de vie du domaine. Recherchez par territoire, type de soutien et situation réelle du guichet.</p></section>'
for name in ['ressources.html','s-installer-en-viticulture.html','dja-installation-vigneron.html']:
 s=read(name)
 s=re.sub(r'(<section\b[^>]*id="dossier-aides"[^>]*>.*?</section>)',lambda m:re.sub(r'\b\d+ fiches',f'{n} fiches',m[0]),s,flags=re.S)
 write(name,s)
 if 'id="dossier-aides"' not in s:
  end=s.index('</p>',s.index('class="article__chapo"'))+4
  s=s[:end]+promo+s[end:]
  write(name,s)
name='actualites-reglementaires.html'
s=read(name)
image_carte='<img class="actu-fiche__img" src="assets/img/editorial/aides-viticoles-photo-2026.webp" alt="Illustration générée : dossier de financement et pièces en euros devant un vignoble" width="1200" height="630" decoding="async">'
if 'id="dossier-aides"' in s:
 s=re.sub(r'(<article\b[^>]*id="dossier-aides"[^>]*>)(?!\s*<img)',lambda m:m[1]+image_carte,s,count=1)
 s=re.sub(r'(<article\b[^>]*id="dossier-aides"[^>]*>.*?</article>)',lambda m:re.sub(r'\b\d+ fiches',f'{n} fiches',m[0]),s,flags=re.S)
 write(name,s)
if 'id="dossier-aides"' not in s:
 marker=re.search(r'<!-- FILE-ATTENTE : les nouvelles cartes[^>]*-->',s)[0]
 card=f'<article class="actu-fiche" id="dossier-aides" data-categorie="vigne-phyto"><div class="actu-fiche__corps"><p class="actu-date"><time datetime="2026-10-28">28 octobre 2026</time> · Dossier transversal</p><h2 class="actu-fiche__titre"><a href="aides-vignerons.html">Subventions et aides viticoles : de l’installation à l’arrachage</a></h2><p class="actu-fiche__resume">{n} fiches sourcées : installation, investissements, PAC, bio, emploi, risques et transmission. Recherche dédiée par étape et territoire.</p><a class="actu-fiche__lire" href="aides-vignerons.html">Explorer les aides →</a></div></article>'
 card=card.replace('<div class="actu-fiche__corps">',image_carte+'<div class="actu-fiche__corps">',1)
 write(name,s.replace(marker,marker+'\n'+card,1))
# Faire correspondre les données structurées des portes d'entrée au contenu visible.
for name in ['ressources.html','s-installer-en-viticulture.html','actualites-reglementaires.html']:
 def actualiser_collection(m):
  data=json.loads(m[1])
  if data.get('@type')!='CollectionPage': return m[0]
  data['dateModified']=COLLECTION_MODIFIED
  items=data.setdefault('mainEntity',{'@type':'ItemList','itemListElement':[]}).setdefault('itemListElement',[])
  if not any(x.get('url')=='https://monchai.fr/aides-vignerons.html' for x in items):
   items.insert(0,{'@type':'ListItem','position':1,'name':'Subventions et aides viticoles : de l’installation à l’arrachage','url':'https://monchai.fr/aides-vignerons.html'})
  for i,item in enumerate(items): item['position']=i+1
  return '<script type="application/ld+json">'+json.dumps(data,ensure_ascii=False)+'</script>'
 write(name,re.sub(r'<script type="application/ld\+json">([\s\S]*?)</script>',actualiser_collection,read(name)))
# Ajouter au sitemap sans dates de publication inventées pour les autres pages.
s=read('sitemap.xml')
for nom in ('ressources.html','s-installer-en-viticulture.html','actualites-reglementaires.html'):
 s=re.sub(r'(<url>\s*<loc>https://monchai.fr/'+re.escape(nom)+r'</loc>.*?<lastmod>)[^<]+(</lastmod>)',lambda m:m[1]+COLLECTION_MODIFIED+m[2],s,flags=re.S)
for slug in ['aides-vignerons.html']+[a['article'] for a in AIDES]:
 modifie=COLLECTION_MODIFIED if slug=='aides-vignerons.html' else next(max(a['modifie'],a.get('seo',{}).get('date',a['modifie'])) for a in AIDES if a['article']==slug)
 if 'https://monchai.fr/'+slug not in s:
  s=s.replace('</urlset>',f'<url><loc>https://monchai.fr/{slug}</loc><lastmod>{modifie}</lastmod><changefreq>monthly</changefreq><priority>0.7</priority></url>\n</urlset>')
 elif slug=='aides-vignerons.html' or not SELECTION or any(a['article']==slug and a['id'] in SELECTION for a in AIDES):
  s=re.sub(r'(<url>\s*<loc>https://monchai.fr/'+re.escape(slug)+r'</loc>.*?<lastmod>)[^<]+(</lastmod>)',lambda m:m[1]+modifie+m[2],s,flags=re.S)
write('sitemap.xml',s)
write('outils/aides/catalogue.json',json.dumps({'date':DATE,'derniere_veille':VEILLE_DATE,'perimetre':'France, principaux dispositifs et exemples territoriaux ; pas une garantie d’exhaustivité locale ni de droit','fiches':AIDES},ensure_ascii=False,indent=2)+'\n')
print(f'{n} fiches ; génération ciblée : {len(SELECTION) if SELECTION else n-1} articles ; catalogue, navigation et sitemap générés.')
