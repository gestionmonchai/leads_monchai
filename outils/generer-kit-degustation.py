"""Génère le PDF avec les aquarelles de l’application, sans modifier l’HTML."""
from pathlib import Path
from io import BytesIO
import json
from PIL import Image
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.utils import ImageReader

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "concours"
ART = OUT / "assets/kit/aquarelles"
DATA = json.loads((ROOT / "outils/kit-degustation/contenu.json").read_text(encoding="utf-8"))
ILLUSTRATIONS = json.loads((ROOT / "outils/kit-degustation/illustrations.json").read_text(encoding="utf-8"))
LICENCE = json.loads((ROOT / "outils/kit-degustation/licence.json").read_text(encoding="utf-8"))
W, H = A4
M = 16 * mm
CW = W - 2 * M
INK = HexColor("#491c29")
WINE = HexColor("#641f2b")
GREEN = HexColor("#506043")
PAPER = HexColor("#faf7f2")
SAGE = HexColor("#eef0e5")
ROSE = HexColor("#f5e9e5")
GOLD = HexColor("#8b5a31")
COPPER = HexColor("#bd834d")
LINE = HexColor("#dfd0c0")
MUTED = HexColor("#68564d")
WHITE = HexColor("#ffffff")
URL = "https://monchai.fr/concours/"
PDF = OUT / "kit-degustation-monchai.pdf"

def register(name, win, linux):
    for candidate in ["C:/Windows/Fonts/" + win, "/usr/share/fonts/truetype/dejavu/" + linux]:
        if Path(candidate).exists():
            pdfmetrics.registerFont(TTFont(name, candidate))
            return
    raise RuntimeError(f"Police introuvable : {name}")

register("MCBody", "arial.ttf", "DejaVuSans.ttf")
register("MCBold", "arialbd.ttf", "DejaVuSans-Bold.ttf")
register("MCSerif", "georgia.ttf", "DejaVuSerif.ttf")
register("MCItalic", "georgiai.ttf", "DejaVuSerif-Italic.ttf")
pdfmetrics.registerFontFamily("MCBody", normal="MCBody", bold="MCBold", italic="MCBody", boldItalic="MCBold")
pdfmetrics.registerFontFamily("MCSerif", normal="MCSerif", italic="MCItalic", bold="MCSerif", boldItalic="MCItalic")

c = canvas.Canvas(str(PDF), pagesize=A4, pageCompression=1, invariant=1)
c.setTitle("Le petit kit dégustation au domaine | Mon Chai")
c.setAuthor("Mon Chai")
c.setSubject("Un carnet de six pages illustré avec les aquarelles de l’application de dégustation Mon Chai.")
c.setCreator("Mon Chai | générateur ReportLab")
PAGE = 0

def para(text, x, y, width=CW, size=10.4, leading=15, font="MCBody", color=INK, max_h=None):
    p = Paragraph(text, ParagraphStyle("mc", fontName=font, fontSize=size, leading=leading, textColor=color))
    _, height = p.wrap(width, H)
    if max_h is not None and height > max_h + .1:
        raise ValueError(f"Texte trop haut ({height}/{max_h}) : {text[:60]}")
    if y-height < 24*mm:
        raise ValueError(f"Texte en pied de page : {text[:70]}")
    p.drawOn(c, x, y-height)
    return y-height

def label(text, x, y, color=GOLD, size=8):
    c.setFillColor(color)
    c.setFont("MCBold", size)
    c.drawString(x, y, text.upper())

def rule(x, y, width=CW, color=LINE, dash=None):
    c.setStrokeColor(color)
    c.setLineWidth(.6)
    c.setDash(dash or [])
    c.line(x, y, x+width, y)
    c.setDash([])

def panel(x, y, width, height, color=PAPER, stroke=None):
    c.setFillColor(color)
    c.setStrokeColor(stroke or color)
    c.setLineWidth(.6)
    c.rect(x, y, width, height, fill=1, stroke=bool(stroke))

IMAGE_CACHE = {}
DISPLAY_CROP = {
    # Franges issues des planches d’origine ; cadrage seulement, fichiers intacts.
    "pomme.webp": (.08, 0, 0, 0),
    "rose.webp": (.045, 0, 0, 0),
    "violette.webp": (0, .075, 0, 0),
    "cannelle.webp": (.035, 0, 0, 0),
    "noisette.webp": (.035, 0, 0, 0),
}
def image(name, x, y, width, height, cover=False):
    """Place un fichier original, sans déformation ; le recadrage reste une mise en page."""
    if name not in IMAGE_CACHE:
        im = Image.open(ART / name)
        # La grande scène RGB est encodée en JPEG dans le PDF pour le mobile.
        # Les fichiers WebP source et les petites aquarelles transparentes restent intacts.
        if name == "domaine.webp":
            encoded = BytesIO()
            im.save(encoded, format="JPEG", quality=90, optimize=True)
            encoded.seek(0)
            reader = ImageReader(encoded)
        else:
            reader = ImageReader(im)
        IMAGE_CACHE[name] = (reader, im.size)
    reader, (iw, ih) = IMAGE_CACHE[name]
    scale = max(width/iw, height/ih) if cover else min(width/iw, height/ih)
    dw, dh = iw*scale, ih*scale
    dx, dy = x+(width-dw)/2, y+(height-dh)/2
    c.saveState()
    if cover:
        clip = c.beginPath()
        clip.rect(x, y, width, height)
        c.clipPath(clip, stroke=0)
    if name in DISPLAY_CROP:
        left, bottom, right, top = DISPLAY_CROP[name]
        clip = c.beginPath()
        clip.rect(dx+left*dw, dy+bottom*dh, dw*(1-left-right), dh*(1-bottom-top))
        c.clipPath(clip, stroke=0)
    c.drawImage(reader, dx, dy, dw, dh, mask="auto")
    c.restoreState()

def bouquet(names, x, y, width, height):
    if len(names)==1:
        image(names[0], x, y, width, height, cover=names[0]=="domaine.webp")
    else:
        image(names[0], x, y, width*.56, height)
        image(names[1], x+width*.47, y+height*.03, width*.53, height*.91)

def footer():
    rule(M, 21*mm, color=COPPER)
    label("MON CHAI · LE PETIT KIT DÉGUSTATION", M, 15*mm, MUTED, 7)
    c.setFont("MCBody", 8)
    c.setFillColor(MUTED)
    c.drawRightString(W-M, 15*mm, f"{PAGE} / 6")
    c.setFont("MCBody", 6.8)
    visible_url = "monchai.fr/mentions-legales.html"
    url_width = pdfmetrics.stringWidth(visible_url, "MCBody", 6.8)
    url_x = W-M-36-url_width
    c.drawString(url_x, 15*mm, visible_url)
    c.linkURL(LICENCE["url"], (url_x, 13*mm, W-M-36, 18*mm), relative=0)
    c.setFont("MCBody", 7)
    c.drawString(M, 10*mm, LICENCE["pdf_footer"])
    c.linkURL(LICENCE["url"], (M, 8*mm, W-M, 13*mm), relative=0)

def page(tag, heading, intro):
    global PAGE
    PAGE += 1
    label("MON CHAI / À PARTAGER AU DOMAINE", M, H-20*mm)
    label(tag, M, H-33*mm)
    y = para(heading, M, H-38*mm, size=31, leading=36, font="MCSerif", color=WINE)
    y = para(intro, M, y-14, size=10.2, leading=14)
    footer()
    return y-23

def qr(x, y, size):
    c.drawImage(ImageReader(str(OUT / "qr-concours.png")), x, y, size, size)
    c.linkURL(URL, (x, y, x+size, y+size), relative=0)

# 1. Couverture : la scène aquarelle déjà utilisée dans l’application.
PAGE += 1
c.drawImage(ImageReader(str(ROOT / "assets/img/logo-header-344.webp")), M, H-27*mm, 40*mm, 13.5*mm, mask="auto", preserveAspectRatio=True)
label("À PARTAGER AU DOMAINE", M, H-38*mm)
para("Le petit kit<br/><i>dégustation.</i>", M, H-44*mm, 460, 44, 49, "MCSerif", WINE)
para("Moins de discours. Plus de découvertes.", M, H-81*mm, CW, 15, 19, "MCSerif", WINE)
scene_height = CW*991/1400
image("domaine.webp", M, 78*mm, CW, scene_height)
c.setStrokeColor(COPPER)
c.setLineWidth(.55)
c.rect(M, 78*mm, CW, scene_height, fill=0, stroke=1)
para("Un carnet pour préparer un moment convivial, laisser parler les sensations et raconter votre domaine avec simplicité.", M, 72*mm, CW, 10.2, 14)
for i, text in enumerate(["30 à 45 min · une trame souple pour vous guider", "2 fiches à remplir · 12 cartes d’arômes à découper", "1 invitation à personnaliser · 1 checklist pour le jour J"]):
    para(text, M, (55-i*6)*mm, 380, 9.4, 13)
qr(W-M-29*mm, 29*mm, 29*mm)
para("Si du vin est proposé, dégustation réservée aux adultes.<br/>Goûter reste facultatif. Eau, crachoirs et alternative sans alcool à prévoir.<br/>L’abus d’alcool est dangereux pour la santé. À consommer avec modération.", M, 35*mm, 350, 7.6, 10)
footer()
c.showPage()

# 2. Guide : chaque séquence a sa composition d’aquarelles.
y = page("LE GUIDE DE L’HÔTE", "Le bon rythme.", "Un exemple pour deux ou trois cuvées. Adaptez la durée au groupe : le plaisir de l’échange compte plus que le chronomètre.")
for i, (title, timing, body) in enumerate(DATA["steps"], 1):
    rule(M, y)
    c.setFillColor(PAPER)
    c.setStrokeColor(COPPER)
    c.circle(M+10, y-24, 10, fill=1, stroke=1)
    c.setFillColor(WINE)
    c.setFont("MCBold", 9)
    c.drawCentredString(M+10, y-27, str(i))
    para(title, M+33, y-10, CW-138, 18, 23, "MCSerif", WINE)
    c.setFont("MCBold", 8.5)
    c.setFillColor(GOLD)
    c.drawRightString(W-M, y-24, timing)
    bouquet(ILLUSTRATIONS["guide"][i-1], W-M-75, y-91, 75, 59)
    bottom = para(body, M+33, y-41, CW-125, 10.3, 15)
    y = min(bottom, y-88)-17
boxh = 105
panel(M, y-boxh, CW, boxh, PAPER, LINE)
label("À PRÉPARER", M+15, y-21)
para("Verres, eau, crachoirs, crayons, fiches et cartes imprimées. Deux ou trois cuvées autour d’un fil conducteur clair.", M+15, y-32, CW/2-29, 9.5, 13, max_h=65)
label("UNE PLACE POUR CHACUN", M+CW/2+8, y-21)
para("Sentir et commenter suffit ; goûter reste facultatif. Prévoyez une alternative sans alcool. Si du vin est proposé, dégustation réservée aux adultes.", M+CW/2+8, y-32, CW/2-25, 9.5, 13, max_h=78)
c.showPage()

# 3. Fiches : les illustrations restent dans le bandeau, hors des zones d’écriture.
y = page("LES FICHES À REMPLIR", "Mes mots, mon verre.", "Une fiche par cuvée. Quelques mots, un dessin ou une impression : il n’y a pas de réponse parfaite.")
for n in range(2):
    h = 240
    c.setStrokeColor(COPPER)
    c.setLineWidth(.6)
    c.rect(M, y-h, CW, h, fill=0, stroke=1)
    panel(M, y-29, CW, 29, PAPER)
    label("MA FICHE DE DÉGUSTATION", M+13, y-19, WINE)
    bouquet(["framboise.webp","fraise.webp"] if n==0 else ["citron.webp","pomme.webp"], W-M-82, y-28, 68, 27)
    label("CUVÉE", M+13, y-47, MUTED, 7.6)
    rule(M+55, y-49, CW-210)
    label("MILLÉSIME", W-M-125, y-47, MUTED, 7.6)
    rule(W-M-65, y-49, 52)
    for text, off, end in [("L’ŒIL · couleur, reflets, aspect", 73, 97), ("LE NEZ · mes premières évocations", 109, 133), ("LA BOUCHE · si je choisis de goûter", 145, 169), ("MES TROIS MOTS", 185, 199), ("LE MOMENT AUQUEL CE VIN ME FAIT PENSER", 217, 231)]:
        label(text, M+13, y-off, MUTED, 7.6)
        rule(M+13, y-end, CW-26)
    y -= h+19
    if n==0:
        rule(M, y+9, dash=[3, 4])
para("Un vocabulaire personnel suffit. Les cartes de la page suivante peuvent aider à trouver vos mots.", M, y+1, CW, 8.8, 12)
c.showPage()

# 4. Cartes : duos de fruits, fleurs et épices réellement présents dans l’application.
y = page("LES CARTES À DÉCOUPER", "Des mots au bout du nez.", "Choisissez une ou deux cartes pour raconter ce que vous ressentez. Ce sont des pistes d’association, pas une liste d’arômes à retrouver obligatoirement.")
gap = 8
card_w = (CW-2*gap)/3
card_h = 116
for i, (title, body) in enumerate(DATA["aromas"]):
    x = M+(i%3)*(card_w+gap)
    top = y-(i//3)*(card_h+gap)
    c.setLineWidth(.6)
    c.setStrokeColor(COPPER)
    c.setDash([2, 3])
    c.rect(x, top-card_h, card_w, card_h, fill=0, stroke=1)
    c.setDash([])
    bouquet(ILLUSTRATIONS["aromas"][i], x+card_w/2-57, top-65, 114, 59)
    para(title, x+10, top-70, card_w-20, 11.6, 14, "MCSerif", WINE, 16)
    para(body, x+10, top-90, card_w-20, 8.4, 11.3, max_h=25)
y -= 4*(card_h+gap)
para("Variante sans alcool : utilisez de vrais fruits, des épices ou des herbes pour un jeu de reconnaissance olfactive.", M, y-9, CW, 9.2, 13)
c.showPage()

# 5. Invitation : papier clair et bouquet d’aquarelles.
y = page("L’INVITATION À PERSONNALISER", "Donnez envie<br/>de venir vous voir.", "Copiez ce texte dans votre e-mail ou votre invitation. Remplacez les passages entre crochets par les informations du domaine.")
box_h = 393
panel(M, y-box_h, CW, box_h, WHITE, COPPER)
panel(M, y-3, CW, 3, PAPER)
bouquet(["rose.webp","romarin.webp"], M+CW/2-56, y-73, 112, 62)
yy = y-88
for text in DATA["invite"]:
    yy = para(text, M+22, yy, CW-44, 10.2, 14.4)-11
if yy < y-box_h+12:
    raise ValueError("Invitation trop longue pour son cadre")
y -= box_h+26
label("AVANT DE PARTAGER L’INVITATION", M, y)
for text in ["Tous les champs entre crochets sont remplacés.", "L’accès, la durée et les conditions d’accueil sont clairs.", "Le contact ou le lien de réservation a été vérifié."]:
    y -= 23
    c.setStrokeColor(GOLD)
    c.rect(M, y-2, 8, 8, fill=0, stroke=1)
    para(text, M+19, y+9, CW-19, 9.5, 13)
c.showPage()

# 6. Checklist : détails illustrés et lignes de notes entièrement dégagées.
y = page("LA CHECKLIST DU DOMAINE", "Le plaisir est<br/>dans les détails.", "Gardez cette page à portée de main. Une fois la visite terminée, notez ce qui a plu et ce que vous aimeriez ajuster.")
bouquet(["chene.webp","menthe.webp"], W-M-100, H-66*mm, 100, 72)
half = (CW-25)/2
bottoms = []
for index, (title, entries) in enumerate(DATA["checks"][:2]):
    x = M+index*(half+25)
    yy = para(title, x, y, half, 15, 19, "MCSerif", WINE)-13
    for text in entries:
        c.setStrokeColor(GOLD)
        c.rect(x, yy-9, 8, 8, fill=0, stroke=1)
        yy = para(text, x+19, yy+2, half-19, 9.6, 13.5)-10
    bottoms.append(yy)
y = min(bottoms)-13
title, entries = DATA["checks"][2]
y = para(title, M, y, CW, 15, 19, "MCSerif", WINE)-13
for text in entries:
    c.setStrokeColor(GOLD)
    c.rect(M, y-9, 8, 8, fill=0, stroke=1)
    y = para(text, M+19, y+2, CW-19, 9.6, 13.5)-8
y -= 12
for index, title in enumerate(["Ce que je garde", "Ce que j’ajuste"]):
    x = M+index*(half+25)
    panel(x, y-112, half, 112, PAPER, LINE)
    para(title, x+12, y-12, half-67, 15, 19, "MCSerif", WINE)
    image("acacia.webp" if index==0 else "romarin.webp", x+half-48, y-44, 35, 36)
    for off in [50, 68, 86, 104]:
        rule(x+12, y-off, half-24)
qr(W-M-27*mm, 29*mm, 27*mm)
para("À votre tour de créer<br/>un beau moment au domaine.", M, 54*mm, 345, 15, 21, "MCSerif", WINE)
para(LICENCE["pdf_note"], M, 34*mm, CW-92, 8.4, 11.5)
c.showPage()
c.save()
print(f"Kit PDF illustré avec les aquarelles de l’application : {PDF}")
