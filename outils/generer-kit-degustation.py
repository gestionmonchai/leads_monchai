"""Génère le kit original Mon Chai : PDF A4 et page HTML accessible, sans réseau."""
from pathlib import Path
import html
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor, Color
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.utils import ImageReader

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "concours"
W, H = A4
M = 18 * mm
CW = W - 2 * M
INK = HexColor("#35232d")
WINE = HexColor("#60243b")
CREAM = HexColor("#faf6ed")
GOLD = HexColor("#935d29")
LINE = HexColor("#d7cabc")
GREEN = HexColor("#476443")
PDF = "kit-degustation-monchai.pdf"
PAGE = "kit-degustation.html"
URL = "https://monchai.fr/concours/"
HTML_URL = URL + PAGE
LOGO = ROOT / "assets/img/logo-header-344.webp"
QR = OUT / "qr-concours.png"

def register(name, candidates):
    for path in candidates:
        if Path(path).exists():
            pdfmetrics.registerFont(TTFont(name, str(path)))
            return
    raise RuntimeError(f"Police introuvable : {name}")

register("MCBody", ["C:/Windows/Fonts/arial.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"])
register("MCBold", ["C:/Windows/Fonts/arialbd.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"])
register("MCSerif", ["C:/Windows/Fonts/georgia.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf"])
register("MCItalic", ["C:/Windows/Fonts/georgiai.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Italic.ttf"])
pdfmetrics.registerFontFamily("MCBody", normal="MCBody", bold="MCBold", italic="MCBody", boldItalic="MCBold")

c = canvas.Canvas(str(OUT / PDF), pagesize=A4, pageCompression=1, invariant=1)
c.setTitle("Le petit kit dégustation au domaine | Mon Chai")
c.setAuthor("Mon Chai")
c.setSubject("Six pages originales pour préparer et animer une dégustation conviviale au domaine.")
c.setCreator("Mon Chai | générateur ReportLab")

def para(text, x, y, width=CW, size=10.5, leading=15, color=INK, font="MCBody", max_h=None):
    style = ParagraphStyle("mc", fontName=font, fontSize=size, leading=leading, textColor=color, spaceAfter=0)
    p = Paragraph(text, style)
    pw, ph = p.wrap(width, H)
    if max_h is not None and ph > max_h + .1:
        raise ValueError(f"Texte trop haut ({ph}/{max_h}) : {text[:60]}")
    if y - ph < 24 * mm:
        raise ValueError(f"Texte en pied de page : {text[:70]}")
    p.drawOn(c, x, y - ph)
    return y - ph

def label(text, x, y, color=GOLD):
    c.setFillColor(color)
    c.setFont("MCBold", 8.5)
    c.drawString(x, y, text.upper())

def title(text, x, y, size=28, color=WINE):
    return para(text, x, y, size=size, leading=size * 1.17, font="MCSerif", color=color)

def line(x, y, width, color=LINE, dash=None):
    c.setStrokeColor(color)
    c.setLineWidth(.7)
    c.setDash(*(dash or []))
    c.line(x, y, x + width, y)
    c.setDash()

def box(x, y, width, height, fill=HexColor("#ffffff"), stroke=None):
    c.setFillColor(fill)
    c.setStrokeColor(stroke or fill)
    c.roundRect(x, y - height, width, height, 9, fill=1, stroke=bool(stroke))

def footer(number):
    line(M, 21 * mm, CW)
    c.setFillColor(INK)
    c.setFont("MCBody", 8)
    c.drawString(M, 15 * mm, "MON CHAI  ·  LE PETIT KIT DÉGUSTATION AU DOMAINE")
    c.drawRightString(W - M, 15 * mm, f"{number} / 6")
    c.setFont("MCBody", 7.5)
    c.setFillColor(WINE)
    c.drawString(M, 10 * mm, "Version numérique accessible : monchai.fr/concours/kit-degustation.html")
    c.linkURL(HTML_URL, (M, 8 * mm, W - M, 13 * mm), relative=0)

def start(number, eyebrow, heading, intro=None):
    c.setFillColor(CREAM)
    c.rect(0, 0, W, H, fill=1, stroke=0)
    c.drawImage(ImageReader(str(LOGO)), M, H - 31 * mm, width=43 * mm, height=14.5 * mm, mask="auto", preserveAspectRatio=True)
    label(eyebrow, M, H - 42 * mm)
    y = title(heading, M, H - 47 * mm)
    if intro:
        y = para(intro, M, y - 11, size=11, leading=16)
    footer(number)
    return y

def end():
    c.showPage()

def bullet(text, x, y, width=CW):
    c.setFillColor(GOLD)
    c.circle(x + 2, y - 5, 2, fill=1, stroke=0)
    return para(text, x + 13, y, width - 13) - 7

def blank(label_text, x, y, width):
    label(label_text, x, y)
    line(x, y - 22, width)
    return y - 34

# 1. Un vrai petit objet à conserver, et un mode d'emploi immédiat.
y = start(1, "Un cadeau pour les moments au domaine", "Le petit kit<br/>dégustation.",
          "Des fiches à imprimer, un jeu de mots et un déroulé à adapter pour partager vos vins avec simplicité.")
box(M, y - 20, CW, 67 * mm, WINE)
para("Moins de discours.<br/>Plus de découvertes.", M + 16, y - 36, CW - 32, 23, 29, CREAM, "MCSerif")
para("Une animation proposée de 30 à 45 minutes, à ajuster au groupe et à votre domaine. Aucun niveau de dégustation requis.",
     M + 16, y - 117, CW - 32, 11, 16, CREAM, max_h=55)
y -= 67 * mm + 42
label("Votre kit, prêt à utiliser", M, y)
y -= 17
for text in ["Un déroulé pour l’animateur et une liste de matériel.", "Deux fiches de dégustation à photocopier librement.",
             "Douze cartes d’évocations pour faire parler tout le monde.", "Une invitation à personnaliser et une checklist pour le jour J."]:
    y = bullet(text, M, y)
y -= 9
para("<b>Pour commencer :</b> choisissez quelques cuvées, imprimez les pages 3 et 4, puis adaptez le déroulé de la page 2.", M, y)
para("Si du vin est proposé : réservé aux adultes, dégustation facultative.<br/>L’abus d’alcool est dangereux pour la santé, à consommer avec modération.", M, 82 * mm, size=9, leading=13)
c.drawImage(ImageReader(str(QR)), W - M - 33 * mm, 29 * mm, 33 * mm, 33 * mm)
para("Retrouvez le jeu Mon Chai<br/>et la version numérique du kit.", M, 55 * mm, CW - 45 * mm, 10, 15)
para("<b>monchai.fr/concours/</b>", M, 40 * mm, CW - 45 * mm, 10, 15, WINE)
c.linkURL(URL, (M, 29 * mm, W - M, 62 * mm), relative=0)
end()

# 2. Déroulé, matériel, et attitude d'accueil.
y = start(2, "Le guide de l’animateur", "Préparer. Faire découvrir.<br/>Laisser raconter.",
          "Un exemple de déroulé pour deux ou trois cuvées. Les temps ci-dessous sont des repères d’animation, pas un objectif à tenir.")
y -= 20
steps = [
    ("Accueillir", "5 min", "Présentez le lieu et le fil conducteur : une parcelle, un cépage ou une intention de vinification. Invitez chacun à décrire ses impressions avec ses propres mots."),
    ("Observer et sentir", "10 min", "Présentez la première cuvée. Laissez un moment d’observation et de découverte. Utilisez une fiche, sans chercher une réponse parfaite."),
    ("Comparer et échanger", "10 à 15 min", "Proposez une autre cuvée. Qu’est-ce qui semble différent ? Choisissez une ou deux cartes de la page 4 et expliquez ce qu’elles évoquent."),
    ("Relier au domaine", "5 à 10 min", "Racontez un choix concret derrière les cuvées. Terminez par une question libre et laissez chacun garder sa fiche en souvenir."),
]
for heading, timing, body in steps:
    line(M, y, CW)
    y -= 17
    label(timing, W - M - 22 * mm, y)
    para(heading, M, y + 3, CW - 30 * mm, 14, 18, WINE, "MCBold")
    y = para(body, M, y - 20, size=10, leading=14) - 17
box(M, y - 2, CW, 45 * mm, HexColor("#ede7db"))
yy = y - 18
label("À poser sur la table", M + 12, yy)
para("Verres, eau, crachoirs, fiches, crayons, cartes découpées et cuvées identifiées. Prévoyez un espace où poser les verres et une alternative sans alcool.", M + 12, yy - 14, CW - 24, 10, 14)
para("<b>Un accueil ouvert :</b> sentir et commenter suffit pour participer. La dégustation est facultative. Si du vin est proposé, réservez cette partie aux adultes.", M + 12, yy - 69, CW - 24, 9.5, 13)
end()

# 3. Deux fiches vierges suffisamment grandes pour être réellement utilisées.
y = start(3, "À photocopier · une fiche par cuvée", "Ce que ce verre<br/>vous évoque.")
y -= 19
for n in range(2):
    card_h = 86 * mm
    box(M, y, CW, card_h, HexColor("#ffffff"), LINE)
    x = M + 13
    yy = y - 18
    label("Ma fiche de dégustation", x, yy)
    yy -= 23
    para("Cuvée / millésime :", x, yy + 4, 37 * mm, 9.5, 13)
    line(x + 38 * mm, yy - 7, CW - 38 * mm - 26)
    yy -= 26
    para("À l’œil, je remarque…", x, yy + 4, CW - 26, 9.5, 13)
    line(x, yy - 16, CW - 26)
    yy -= 34
    para("Au nez, cela m’évoque…", x, yy + 4, CW - 26, 9.5, 13)
    line(x, yy - 16, CW - 26)
    yy -= 34
    para("En bouche, mon impression… <font color='#65584f'>(si je souhaite goûter)</font>", x, yy + 4, CW - 26, 9.5, 13)
    line(x, yy - 16, CW - 26)
    yy -= 34
    para("Trois mots à garder :", x, yy + 4, 36 * mm, 9.5, 13)
    line(x + 37 * mm, yy - 7, CW - 37 * mm - 26)
    yy -= 28
    para("Un moment, un plat ou un souvenir associé :", x, yy + 4, CW - 26, 9.5, 13)
    line(x, yy - 16, CW - 26)
    y -= card_h + 14
    if n == 0:
        line(M + 8, y + 7, CW - 16, LINE, [2, 3])
para("Il n’y a pas de vocabulaire imposé. Une couleur, une sensation, un souvenir ou une comparaison sont de bons points de départ.", M, y - 4, size=9.5, leading=14)
end()

# 4. Cartes d'évocations, jeu subjectif plutôt que pseudo-évaluation technique.
y = start(4, "À découper · un jeu de conversation", "Douze cartes.<br/>Autant d’évocations.",
          "Étalez les cartes. Chacun en choisit une et complète : « Cela m’évoque… ». On peut aussi choisir un souvenir absent des cartes. Aucune bonne réponse n’est imposée.")
y -= 18
aromas = [
    ("Fruits rouges", "Fraise · cerise · framboise"), ("Fruits noirs", "Cassis · mûre · myrtille"),
    ("Fruits du verger", "Pomme · poire · pêche"), ("Agrumes", "Citron · orange · pamplemousse"),
    ("Fleurs", "Rose · violette · fleurs blanches"), ("Herbes", "Menthe · thym · herbe fraîche"),
    ("Épices", "Poivre · cannelle · girofle"), ("Notes boisées", "Bois · vanille · cèdre"),
    ("Notes grillées", "Pain grillé · café · cacao"), ("Fruits secs", "Noisette · amande · noix"),
    ("Notes gourmandes", "Miel · brioche · fruits confits"), ("Mon souvenir", "Un lieu, une saison, une émotion…"),
]
gap = 9
card_w = (CW - 2 * gap) / 3
card_h = 38 * mm
for i, (heading, text) in enumerate(aromas):
    row, col = divmod(i, 3)
    xx, yy = M + col * (card_w + gap), y - row * (card_h + gap)
    box(xx, yy, card_w, card_h, HexColor("#ffffff"), LINE)
    c.setFillColor(GOLD)
    c.circle(xx + 12, yy - 13, 2, fill=1, stroke=0)
    para(heading, xx + 10, yy - 28, card_w - 20, 12, 15, WINE, "MCBold", max_h=34)
    para(text, xx + 10, yy - 71, card_w - 20, 9, 13, INK, max_h=32)
y -= 4 * (card_h + gap)
para("<b>Variante :</b> utilisez le même jeu avec une boisson sans alcool. Ces cartes sont des pistes de discussion ; elles ne certifient ni la composition ni la qualité d’une cuvée.", M, y - 6, size=9.5, leading=14)
end()

# 5. Un modèle que le domaine peut réellement recopier.
y = start(5, "L’invitation à personnaliser", "Donnez envie<br/>de venir vous voir.",
          "Copiez ce texte, remplacez les éléments entre crochets et adaptez le ton à votre domaine. Les coordonnées restent les vôtres.")
y -= 20
invite = [
    "<b>Objet :</b> Un moment de découverte au [nom du domaine]",
    "Bonjour,",
    "Nous vous proposons un moment convivial au [nom du domaine], le [date] à [heure], autour de [votre fil conducteur : parcelle, cépage, millésime…].",
    "Au programme : découvrir le domaine, observer et échanger autour de [nombre] cuvées, à votre rythme. Sentir et commenter suffit pour participer ; goûter reste facultatif.",
    "[Précisez ici l’alternative sans alcool, les conditions d’accueil, le tarif éventuel et la durée prévue.] Si du vin est proposé, cette dégustation est réservée aux adultes.",
    "Adresse : [lieu et accès].<br/>Pour réserver ou poser une question : [votre contact ou lien].",
    "Au plaisir de vous accueillir,<br/>[signature du domaine]",
]
box(M, y, CW, 143 * mm, HexColor("#ffffff"), LINE)
yy = y - 17
for text in invite:
    yy = para(text, M + 14, yy, CW - 28, 10.5, 15) - 13
y -= 143 * mm + 22
label("Avant de partager l’invitation", M, y)
y -= 16
for text in ["Renseignez toutes les zones entre crochets.", "Annoncez clairement le lieu, la réservation et le prix éventuel.", "Précisez l’accueil prévu et la possibilité de participer sans goûter."]:
    y = bullet(text, M, y)
end()

# 6. Une checklist exploitable et une page de notes.
y = start(6, "La checklist du jour J", "Le plaisir se prépare<br/>dans les détails.")
y -= 20
checks = [
    ("Avant l’accueil", ["Cuvées et fil conducteur choisis.", "Verres, eau, crachoirs et alternative sans alcool prêts.", "Fiches imprimées, crayons et cartes à portée de main.", "Lieu, durée et conditions d’accueil annoncés."]),
    ("Pendant le moment partagé", ["Chacun peut observer et commenter sans goûter.", "Les impressions personnelles sont accueillies sans correction imposée.", "Le groupe a le temps de poser ses questions."]),
    ("Après la visite", ["Les participants peuvent repartir avec leurs notes.", "Le matériel et l’espace sont remis en ordre.", "Un détail à garder et un détail à changer sont notés ci-dessous."]),
]
for heading, items in checks:
    label(heading, M, y, WINE)
    y -= 17
    for text in items:
        c.setStrokeColor(GOLD)
        c.rect(M + 1, y - 10, 8, 8, fill=0, stroke=1)
        y = para(text, M + 18, y + 1, CW - 18, 10, 14) - 9
    y -= 10
y = blank("À garder pour la prochaine fois", M, y - 1, CW)
y = blank("À améliorer", M, y - 4, CW)
c.drawImage(ImageReader(str(QR)), W - M - 32 * mm, 30 * mm, 32 * mm, 32 * mm)
para("Un cadeau de Mon Chai.<br/><b>Votre domaine, simplement.</b>", M, 57 * mm, CW - 42 * mm, 13, 19, WINE, "MCSerif")
para("À imprimer et à utiliser au domaine.<br/>Kit original Mon Chai · monchai.fr/concours/", M, 39 * mm, CW - 42 * mm, 9, 13)
c.linkURL(URL, (M, 29 * mm, W - M, 62 * mm), relative=0)
end()
c.save()

def e(s):
    return html.escape(s)

cards = "".join(f'<li><h3>{e(h)}</h3><p>{e(t)}</p></li>' for h, t in aromas)
schedule = "".join(f'<li><div><h3>{e(h)}</h3><span>{e(t)}</span></div><p>{e(b)}</p></li>' for h, t, b in steps)
check_html = "".join(f'<section><h3>{e(h)}</h3><ul class="checklist">'+"".join(f'<li>{e(i)}</li>' for i in items)+'</ul></section>' for h, items in checks)
invite_html = "".join(f'<p>{p}</p>' for p in invite)
content = f'''<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Le petit kit dégustation au domaine · Mon Chai</title><meta name="description" content="Un kit original Mon Chai offert : déroulé, fiches à imprimer, cartes d’évocations et invitation pour animer une dégustation au domaine."><link rel="icon" href="../assets/img/favicon-mon-chai-96.png"><link rel="stylesheet" href="kit-degustation.css?v=1"></head>
<body><a class="skip" href="#contenu">Aller au contenu</a><header><a href="../" aria-label="Mon Chai, accueil"><img src="../assets/img/logo-header-344.webp" width="172" height="58" alt="Mon Chai"></a><a class="back" href="./">Retour au concours</a></header>
<main id="contenu"><section class="hero"><p class="eyebrow">VOTRE CADEAU MON CHAI</p><h1>Le petit kit<br/><em>dégustation au domaine.</em></h1><p class="lead">Des fiches à imprimer, un jeu de mots et un déroulé à adapter pour partager vos vins avec simplicité.</p><a class="primary" href="{PDF}" download="{PDF}">Télécharger le kit PDF</a><p class="format">6 pages A4 · version originale Mon Chai · à conserver et à imprimer</p></section>
<nav aria-label="Dans le kit"><a href="#commencer">Pour commencer</a><a href="#deroule">Le déroulé</a><a href="#fiches">Les fiches</a><a href="#cartes">Les cartes</a><a href="#invitation">L’invitation</a><a href="#checklist">La checklist</a></nav>
<section id="commencer" class="sheet"><p class="eyebrow">UN MOMENT À PARTAGER</p><h2>Moins de discours.<br/>Plus de découvertes.</h2><p>Une animation proposée de <strong>30 à 45 minutes</strong>, à ajuster au groupe et à votre domaine. Aucun niveau de dégustation requis.</p><p>Pour commencer : choisissez quelques cuvées, imprimez les fiches et les cartes du PDF, puis adaptez le déroulé ci-dessous.</p><aside><strong>Un accueil ouvert</strong><p>Sentir et commenter suffit pour participer. La dégustation est facultative. Si du vin est proposé, réservez cette partie aux adultes. Prévoyez de l’eau, des crachoirs et une alternative sans alcool.</p></aside></section>
<section id="deroule" class="sheet"><p class="eyebrow">LE GUIDE DE L’ANIMATEUR</p><h2>Préparer. Faire découvrir.<br/>Laisser raconter.</h2><p>Un exemple pour deux ou trois cuvées. Les temps sont des repères d’animation, pas un objectif à tenir.</p><ol class="schedule">{schedule}</ol><aside><strong>À poser sur la table</strong><p>Verres, eau, crachoirs, fiches, crayons, cartes découpées et cuvées identifiées. Prévoyez un espace où poser les verres et une alternative sans alcool.</p></aside></section>
<section id="fiches" class="sheet"><p class="eyebrow">À IMPRIMER POUR CHAQUE CUVÉE</p><h2>Ce que ce verre<br/>vous évoque.</h2><p>La page 3 du PDF contient deux fiches à photocopier. Vous pouvez aussi reprendre ces questions sur votre carnet.</p><article class="tasting-card"><h3>Ma fiche de dégustation</h3><dl><dt>Cuvée / millésime</dt><dd>À compléter</dd><dt>À l’œil, je remarque…</dt><dd>Vos observations</dd><dt>Au nez, cela m’évoque…</dt><dd>Vos évocations</dd><dt>En bouche, mon impression…</dt><dd>Si je souhaite goûter</dd><dt>Trois mots à garder</dt><dd>Vos propres mots</dd><dt>Un moment, un plat ou un souvenir associé</dt><dd>Votre association personnelle</dd></dl></article><p>Il n’y a pas de vocabulaire imposé. Une couleur, une sensation, un souvenir ou une comparaison sont de bons points de départ.</p></section>
<section id="cartes" class="sheet"><p class="eyebrow">UN JEU DE CONVERSATION</p><h2>Douze cartes.<br/>Autant d’évocations.</h2><p>Étalez les cartes imprimées. Chacun en choisit une et complète : <strong>« Cela m’évoque… »</strong> On peut aussi choisir un souvenir absent des cartes. Aucune bonne réponse n’est imposée.</p><ul class="aroma-grid">{cards}</ul><p><strong>Variante :</strong> utilisez le même jeu avec une boisson sans alcool. Ces cartes sont des pistes de discussion ; elles ne certifient ni la composition ni la qualité d’une cuvée.</p></section>
<section id="invitation" class="sheet"><p class="eyebrow">LE TEXTE À PERSONNALISER</p><h2>Donnez envie<br/>de venir vous voir.</h2><p>Copiez ce texte, remplacez les éléments entre crochets et adaptez le ton à votre domaine. Les coordonnées restent les vôtres.</p><article class="invitation" aria-label="Modèle d’invitation à personnaliser">{invite_html}</article><ul><li>Renseignez toutes les zones entre crochets.</li><li>Annoncez clairement le lieu, la réservation et le prix éventuel.</li><li>Précisez l’accueil prévu et la possibilité de participer sans goûter.</li></ul></section>
<section id="checklist" class="sheet"><p class="eyebrow">LE JOUR J</p><h2>Le plaisir se prépare<br/>dans les détails.</h2><div class="check-sections">{check_html}</div><aside><strong>Le petit bilan</strong><p>À garder pour la prochaine fois : ____________________</p><p>À améliorer : ____________________</p></aside></section>
<section class="closing"><h2>Un cadeau de Mon Chai.</h2><p>Votre domaine, simplement.</p><a class="primary" href="{PDF}" download="{PDF}">Télécharger le kit PDF</a><a class="back" href="./">Revenir aux jeux</a></section></main>
<footer><p>© Mon Chai · Kit original à imprimer et à utiliser au domaine.</p><p>Si du vin est proposé : réservé aux adultes. L’abus d’alcool est dangereux pour la santé, à consommer avec modération.</p><a href="../politique-confidentialite.html#concours-vinitech">Confidentialité</a></footer></body></html>'''
(OUT / PAGE).write_bytes(content.encode("utf-8"))
print(f"Kit créé : {OUT / PDF} et {OUT / PAGE}")
