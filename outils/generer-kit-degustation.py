"""Génère le carnet PDF et ses illustrations vectorielles, sans toucher à l’HTML."""
from pathlib import Path
import json
import math
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.utils import ImageReader
from reportlab.graphics import renderPDF, renderSVG
from reportlab.graphics.shapes import Drawing, Group, Path as GPath, Circle, Ellipse, Line, Rect, Polygon

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "concours"
ASSETS = OUT / "assets/kit"
ASSETS.mkdir(parents=True, exist_ok=True)
DATA = json.loads((ROOT / "outils/kit-degustation/contenu.json").read_text(encoding="utf-8"))
W, H = A4
M = 16 * mm
CW = W - 2 * M
INK = HexColor("#302a2b")
WINE = HexColor("#54263b")
GREEN = HexColor("#3e5744")
SAGE = HexColor("#e8ecdf")
ROSE = HexColor("#f5e9e7")
GOLD = HexColor("#936331")
LINE = HexColor("#d9d5cd")
MUTED = HexColor("#655f59")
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
register("MCHand", "segoepr.ttf", "DejaVuSans-Oblique.ttf")
pdfmetrics.registerFontFamily("MCBody", normal="MCBody", bold="MCBold", italic="MCBody", boldItalic="MCBold")
pdfmetrics.registerFontFamily("MCSerif", normal="MCSerif", italic="MCItalic", bold="MCSerif", boldItalic="MCItalic")

def path(commands, fill=None, stroke=WINE, sw=1.6):
    p = GPath(fillColor=fill, strokeColor=stroke, strokeWidth=sw, strokeLineCap=1, strokeLineJoin=1)
    for name, args in commands:
        getattr(p, name)(*args)
    return p

def leaf(x, y, angle=0, scale=1, fill=SAGE):
    g = Group()
    g.add(path([("moveTo", (0, 0)), ("curveTo", (-22, 13, -17, 38, 0, 48)), ("curveTo", (17, 31, 16, 11, 0, 0)), ("closePath", ())], fill, GREEN, 1.4))
    g.add(Line(0, 0, 0, 37, strokeColor=GREEN, strokeWidth=1.1))
    rad = math.radians(angle)
    g.transform = (scale*math.cos(rad), scale*math.sin(rad), -scale*math.sin(rad), scale*math.cos(rad), x, y)
    return g

def aroma(index):
    d = Drawing(100, 100)
    if index == 0:
        for x, y in [(33, 29), (67, 25)]:
            d.add(Circle(x, y, 16, fillColor=ROSE, strokeColor=WINE, strokeWidth=1.8))
            d.add(path([("moveTo", (x, y+16)), ("curveTo", (x, 65, 50, 66, 54, 82))]))
        d.add(leaf(54, 75, -65, .48))
    elif index == 1:
        for row, count in [(0, 2), (1, 3), (2, 4), (3, 3)]:
            for col in range(count):
                d.add(Circle(50 + (col-(count-1)/2)*15, 22+row*14, 9.5, fillColor=ROSE, strokeColor=WINE, strokeWidth=1.5))
        d.add(leaf(48, 69, -40, .42))
        d.add(leaf(53, 69, 45, .35))
    elif index == 2:
        d.add(path([("moveTo", (48, 77)), ("curveTo", (32, 75, 38, 58, 24, 43)), ("curveTo", (1, 12, 82, 6, 79, 37)), ("curveTo", (78, 56, 61, 58, 59, 73)), ("curveTo", (57, 78, 53, 80, 48, 77)), ("closePath", ())], SAGE, GREEN, 1.8))
        d.add(path([("moveTo", (53, 77)), ("curveTo", (52, 86, 57, 88, 59, 93))], stroke=GOLD))
        d.add(leaf(56, 79, -65, .42))
        d.add(path([("moveTo", (31, 31)), ("curveTo", (27, 38, 30, 43, 33, 47))], stroke=WHITE, sw=2.8))
    elif index == 3:
        d.add(Circle(50, 49, 33, fillColor=HexColor("#f5e9cf"), strokeColor=GOLD, strokeWidth=1.8))
        d.add(Circle(50, 49, 27, fillColor=None, strokeColor=GOLD, strokeWidth=1))
        for n in range(8):
            a = n*math.pi/4
            d.add(Line(50+6*math.cos(a), 49+6*math.sin(a), 50+25*math.cos(a), 49+25*math.sin(a), strokeColor=GOLD, strokeWidth=1))
        d.add(leaf(68, 77, -65, .39))
    elif index == 4:
        d.add(path([("moveTo", (46, 13)), ("curveTo", (43, 31, 59, 44, 51, 59))], stroke=GREEN))
        d.add(leaf(46, 22, -55, .55))
        for n in range(5):
            a = n*2*math.pi/5
            d.add(Ellipse(51+17*math.sin(a), 64+17*math.cos(a), 12, 13, fillColor=ROSE, strokeColor=WINE, strokeWidth=1.2))
        d.add(Circle(51, 64, 8, fillColor=HexColor("#ead9aa"), strokeColor=GOLD, strokeWidth=1.2))
    elif index == 5:
        d.add(path([("moveTo", (48, 9)), ("curveTo", (49, 29, 47, 66, 54, 88))], stroke=GREEN))
        for x, y, a, s in [(49, 24, 55, .68), (48, 38, -55, .67), (50, 53, 45, .57), (51, 67, -38, .44)]:
            d.add(leaf(x, y, a, s))
    elif index == 6:
        for n in range(8):
            a = n*math.pi/4
            g = Group()
            g.add(path([("moveTo", (0, 0)), ("curveTo", (-11, 12, -9, 26, 0, 36)), ("curveTo", (10, 25, 10, 10, 0, 0)), ("closePath", ())], HexColor("#f2e4d7"), GOLD, 1.6))
            g.add(Line(0, 8, 0, 25, strokeColor=GOLD, strokeWidth=1))
            g.transform = (math.cos(a), math.sin(a), -math.sin(a), math.cos(a), 50, 50)
            d.add(g)
        d.add(Circle(50, 50, 6, fillColor=GOLD, strokeColor=None))
    elif index == 7:
        d.add(Polygon([22, 20, 72, 39, 82, 72, 33, 57], fillColor=HexColor("#f2e4d7"), strokeColor=GOLD, strokeWidth=1.8))
        d.add(Ellipse(28, 40, 16, 22, fillColor=HexColor("#faf2df"), strokeColor=GOLD, strokeWidth=1.8))
        for rx, ry in [(10, 16), (5, 9)]:
            d.add(Ellipse(28, 40, rx, ry, fillColor=None, strokeColor=GOLD, strokeWidth=1))
        d.add(Line(44, 38, 76, 52, strokeColor=GOLD, strokeWidth=1))
        d.add(Line(42, 49, 78, 63, strokeColor=GOLD, strokeWidth=1))
    elif index == 8:
        for x, y, angle in [(33, 55, -28), (66, 36, 25)]:
            g = Group()
            g.add(Ellipse(0, 0, 17, 24, fillColor=HexColor("#f2e4d7"), strokeColor=GOLD, strokeWidth=1.8))
            g.add(path([("moveTo", (0, -19)), ("curveTo", (-10, -5, 11, 6, 0, 19))], stroke=GOLD))
            a = math.radians(angle)
            g.transform = (math.cos(a), math.sin(a), -math.sin(a), math.cos(a), x, y)
            d.add(g)
    elif index == 9:
        d.add(path([("moveTo", (34, 15)), ("curveTo", (5, 43, 23, 72, 42, 85)), ("curveTo", (72, 50, 57, 28, 34, 15)), ("closePath", ())], HexColor("#f2e4d7"), GOLD, 1.6))
        d.add(path([("moveTo", (34, 24)), ("curveTo", (30, 43, 41, 58, 41, 75))], stroke=GOLD))
        d.add(Circle(72, 30, 15, fillColor=HexColor("#ead9aa"), strokeColor=GOLD, strokeWidth=1.6))
        d.add(path([("moveTo", (57, 39)), ("curveTo", (69, 50, 81, 46, 88, 39))], stroke=GREEN, sw=3))
    elif index == 10:
        d.add(Rect(24, 17, 52, 51, rx=8, ry=8, fillColor=HexColor("#f5e9cf"), strokeColor=GOLD, strokeWidth=1.6))
        d.add(Rect(22, 68, 56, 9, rx=2, ry=2, fillColor=SAGE, strokeColor=GREEN, strokeWidth=1.4))
        d.add(Rect(32, 29, 36, 25, fillColor=WHITE, strokeColor=GOLD, strokeWidth=1))
        d.add(path([("moveTo", (50, 49)), ("curveTo", (35, 36, 50, 30, 55, 37)), ("curveTo", (59, 40, 51, 47, 50, 49)), ("closePath", ())], HexColor("#ead9aa"), GOLD, 1))
    else:
        d.add(Rect(15, 23, 70, 53, rx=2, ry=2, fillColor=ROSE, strokeColor=WINE, strokeWidth=1.6))
        d.add(Polygon([15, 76, 50, 46, 85, 76], fillColor=WHITE, strokeColor=WINE, strokeWidth=1.4))
        d.add(Line(15, 23, 37, 45, strokeColor=WINE, strokeWidth=1))
        d.add(Line(85, 23, 63, 45, strokeColor=WINE, strokeWidth=1))
        d.add(path([("moveTo", (50, 49)), ("curveTo", (30, 62, 42, 73, 50, 63)), ("curveTo", (59, 73, 71, 62, 50, 49)), ("closePath", ())], ROSE, WINE, 1.2))
    return d

def cover():
    d = Drawing(360, 420)
    d.add(Ellipse(179, 193, 145, 172, fillColor=SAGE, strokeColor=None))
    d.add(path([("moveTo", (130, 58)), ("lineTo", (130, 220)), ("curveTo", (129, 240, 145, 245, 153, 262)), ("lineTo", (153, 322)), ("lineTo", (178, 322)), ("lineTo", (178, 262)), ("curveTo", (186, 245, 201, 240, 201, 220)), ("lineTo", (201, 58)), ("curveTo", (201, 48, 130, 48, 130, 58)), ("closePath", ())], WHITE, GREEN, 2.4))
    d.add(Rect(151, 313, 29, 21, fillColor=WINE, strokeColor=WINE, strokeWidth=1.5))
    d.add(Rect(136, 122, 59, 70, fillColor=ROSE, strokeColor=None))
    d.add(leaf(166, 140, 0, .8))
    d.add(Line(145, 133, 186, 133, strokeColor=GOLD, strokeWidth=1))
    for x, y, s in [(92, 83, 1), (250, 69, 1.12)]:
        g = Group()
        g.add(path([("moveTo", (-31, 93)), ("curveTo", (-40, 44, -30, 21, 0, 21)), ("curveTo", (30, 21, 40, 44, 31, 93)), ("closePath", ())], WHITE, WINE, 1.9))
        g.add(path([("moveTo", (-31, 62)), ("curveTo", (-32, 30, -20, 24, 0, 24)), ("curveTo", (20, 24, 32, 30, 31, 62)), ("closePath", ())], ROSE, None))
        g.add(Line(0, 21, 0, -33, strokeColor=WINE, strokeWidth=1.9))
        g.add(path([("moveTo", (-24, -39)), ("curveTo", (-18, -30, 18, -30, 24, -39)), ("closePath", ())], WHITE, WINE, 1.6))
        g.transform = (s, 0, 0, s, x, y)
        d.add(g)
    d.add(path([("moveTo", (30, 23)), ("curveTo", (81, 3, 140, 20, 166, 43))], stroke=GREEN, sw=1.5))
    for args in [(61, 16, 50, .7), (93, 17, -25, .6), (119, 26, 38, .6), (277, 300, -45, .8), (284, 324, 25, .63), (275, 348, -42, .55)]:
        d.add(leaf(*args))
    for x, y in [(290, 223), (308, 220), (283, 206), (300, 203), (316, 205), (292, 187), (309, 187), (300, 171)]:
        d.add(Circle(x, y, 10, fillColor=ROSE, strokeColor=WINE, strokeWidth=1.5))
    for x, y in [(70, 298), (227, 351), (327, 119)]:
        d.add(Line(x-6, y, x+6, y, strokeColor=GOLD, strokeWidth=1.3))
        d.add(Line(x, y-6, x, y+6, strokeColor=GOLD, strokeWidth=1.3))
    return d

ICONS = [aroma(i) for i in range(12)]
COVER = cover()
renderSVG.drawToFile(COVER, str(ASSETS / "cover.svg"))
for i, icon in enumerate(ICONS, 1):
    renderSVG.drawToFile(icon, str(ASSETS / f"aroma-{i:02}.svg"))

c = canvas.Canvas(str(PDF), pagesize=A4, pageCompression=1, invariant=1)
c.setTitle("Le petit kit dégustation au domaine | Mon Chai")
c.setAuthor("Mon Chai")
c.setSubject("Un carnet illustré de six pages pour préparer et animer une dégustation conviviale au domaine.")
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

def panel(x, y, width, height, color=SAGE, stroke=None):
    c.setFillColor(color)
    c.setStrokeColor(stroke or color)
    c.setLineWidth(.6)
    c.rect(x, y, width, height, fill=1, stroke=bool(stroke))

def draw(d, x, y, width):
    c.saveState()
    c.translate(x, y)
    c.scale(width/d.width, width/d.width)
    renderPDF.draw(d, c, 0, 0)
    c.restoreState()

def footer():
    rule(M, 21*mm)
    label("MON CHAI · LE PETIT KIT DÉGUSTATION", M, 15*mm, MUTED, 7)
    c.setFont("MCBody", 8)
    c.setFillColor(MUTED)
    c.drawRightString(W-M, 15*mm, f"{PAGE} / 6")
    c.setFont("MCBody", 7)
    c.drawString(M, 10*mm, "monchai.fr/concours/kit-degustation.html")
    c.linkURL(URL+"kit-degustation.html", (M, 8*mm, M+65*mm, 13*mm), relative=0)

def page(tag, heading, intro):
    global PAGE
    PAGE += 1
    label("MON CHAI / À PARTAGER AU DOMAINE", M, H-20*mm, GREEN)
    label(tag, M, H-33*mm)
    y = para(heading, M, H-38*mm, size=31, leading=36, font="MCSerif", color=WINE)
    y = para(intro, M, y-14, size=10.2, leading=14)
    footer()
    return y-23

def qr(x, y, size):
    c.drawImage(ImageReader(str(OUT / "qr-concours.png")), x, y, size, size)
    c.linkURL(URL, (x, y, x+size, y+size), relative=0)

# Couverture éditoriale sur papier blanc.
PAGE += 1
c.drawImage(ImageReader(str(ROOT / "assets/img/logo-header-344.webp")), M, H-31*mm, 43*mm, 14.5*mm, mask="auto", preserveAspectRatio=True)
label("À PARTAGER AU DOMAINE", M, H-44*mm, GREEN)
para("Le petit kit<br/><i>dégustation.</i>", M, H-53*mm, 460, 49, 55, "MCSerif", WINE)
para("Moins de discours.<br/>Plus de découvertes.", M, H-100*mm, 245, 20, 25, "MCSerif", WINE)
para("Un carnet pour préparer un moment convivial, laisser parler les sensations et raconter votre domaine avec simplicité.", M, H-126*mm, 230, 11, 16)
draw(COVER, W-118*mm, 83*mm, 112*mm)
para("À vous de jouer.", M, 100*mm, 250, 16, 23, "MCHand", GREEN)
rule(M, 86*mm)
for i, text in enumerate(["30 à 45 min · une trame souple pour vous guider", "2 fiches à remplir · 12 cartes d’arômes à découper", "1 invitation à personnaliser · 1 checklist pour le jour J"]):
    para(text, M, 80*mm-i*17, 355, 10, 14)
para("Pour les curieux, les débutants et ceux qui aiment transmettre.<br/>Imprimez les pages utiles, prenez un crayon, partagez.", M, 52*mm, 345, 9.6, 14)
qr(W-M-29*mm, 29*mm, 29*mm)
para("Si du vin est proposé, dégustation réservée aux adultes.<br/>Goûter reste facultatif. Eau, crachoirs et alternative sans alcool à prévoir.<br/>L’abus d’alcool est dangereux pour la santé. À consommer avec modération.", M, 35*mm, 350, 7.6, 10)
footer()
c.showPage()

# Guide de l’hôte.
y = page("LE GUIDE DE L’HÔTE", "Le bon rythme.", "Un exemple pour deux ou trois cuvées. Adaptez la durée au groupe : le plaisir de l’échange compte plus que le chronomètre.")
for i, (title, timing, body) in enumerate(DATA["steps"], 1):
    rule(M, y)
    c.setFillColor(SAGE if i%2 else ROSE)
    c.circle(M+11, y-24, 11, fill=1, stroke=0)
    c.setFillColor(GREEN if i%2 else WINE)
    c.setFont("MCBold", 9)
    c.drawCentredString(M+11, y-27, str(i))
    para(title, M+38, y-10, CW-138, 18, 23, "MCSerif", WINE)
    c.setFont("MCBold", 8.5)
    c.setFillColor(GOLD)
    c.drawRightString(W-M, y-26, timing)
    y = para(body, M+38, y-41, CW-38, 10.3, 15)-23
boxh = 111
panel(M, y-boxh, CW, boxh)
label("À PRÉPARER", M+15, y-21, GREEN)
para("Verres, eau, crachoirs, crayons, fiches et cartes imprimées. Deux ou trois cuvées autour d’un fil conducteur clair.", M+15, y-32, CW/2-29, 9.5, 13, max_h=65)
label("UNE PLACE POUR CHACUN", M+CW/2+8, y-21, GREEN)
para("Sentir et commenter suffit ; goûter reste facultatif. Prévoyez une alternative sans alcool. Si du vin est proposé, dégustation réservée aux adultes.", M+CW/2+8, y-32, CW/2-25, 9.5, 13, max_h=78)
c.showPage()

# Deux fiches à garder en souvenir.
y = page("LES FICHES À REMPLIR", "Mes mots, mon verre.", "Une fiche par cuvée. Quelques mots, un dessin ou une impression : il n’y a pas de réponse parfaite.")
for n in range(2):
    h = 240
    c.setStrokeColor(LINE)
    c.rect(M, y-h, CW, h, fill=0, stroke=1)
    panel(M, y-27, CW, 27, SAGE if n==0 else ROSE)
    label("MA FICHE DE DÉGUSTATION", M+13, y-18, GREEN if n==0 else WINE)
    label("CUVÉE", M+13, y-46, MUTED, 7.6)
    rule(M+55, y-48, CW-210)
    label("MILLÉSIME", W-M-125, y-46, MUTED, 7.6)
    rule(W-M-65, y-48, 52)
    for text, off, end in [("L’ŒIL · couleur, reflets, aspect", 72, 96), ("LE NEZ · mes premières évocations", 108, 132), ("LA BOUCHE · si je choisis de goûter", 144, 168), ("MES TROIS MOTS", 184, 198), ("LE MOMENT AUQUEL CE VIN ME FAIT PENSER", 216, 230)]:
        label(text, M+13, y-off, MUTED, 7.6)
        rule(M+13, y-end, CW-26)
    y -= h+19
    if n==0:
        rule(M, y+9, dash=[3, 4])
para("Un vocabulaire personnel suffit. Les cartes de la page suivante peuvent aider à trouver vos mots.", M, y+1, CW, 8.8, 12)
c.showPage()

# Douze cartes illustrées.
y = page("LES CARTES À DÉCOUPER", "Des mots au bout du nez.", "Choisissez une ou deux cartes pour raconter ce que vous ressentez. Ce sont des pistes d’association, pas une liste d’arômes à retrouver obligatoirement.")
gap = 8
card_w = (CW-2*gap)/3
card_h = 111
for i, (title, body) in enumerate(DATA["aromas"]):
    x = M+(i%3)*(card_w+gap)
    top = y-(i//3)*(card_h+gap)
    c.setLineWidth(.6)
    c.setStrokeColor(LINE)
    c.setDash([2, 3])
    c.rect(x, top-card_h, card_w, card_h, fill=0, stroke=1)
    c.setDash([])
    c.setFillColor(SAGE if i%3==1 else ROSE if i%3==0 else HexColor("#f6eddc"))
    c.ellipse(x+card_w/2-25, top-54, x+card_w/2+25, top-6, fill=1, stroke=0)
    draw(ICONS[i], x+card_w/2-26, top-55, 52)
    para(title, x+10, top-61, card_w-20, 11.6, 14, "MCSerif", WINE, 16)
    para(body, x+10, top-81, card_w-20, 8.4, 11.3, max_h=25)
y -= 4*(card_h+gap)
para("Variante sans alcool : utilisez de vrais fruits, des épices ou des herbes pour un jeu de reconnaissance olfactive.", M, y-9, CW, 9.2, 13)
c.showPage()

# Invitation prête à adapter.
y = page("L’INVITATION À PERSONNALISER", "Donnez envie<br/>de venir vous voir.", "Copiez ce texte dans votre e-mail ou votre invitation. Remplacez les passages entre crochets par les informations du domaine.")
box_h = 345
panel(M, y-box_h, CW, box_h, WHITE, LINE)
panel(M, y-4, CW, 4, GREEN)
yy = y-24
for text in DATA["invite"]:
    yy = para(text, M+22, yy, CW-44, 10.2, 14.4)-11
if yy < y-box_h+12:
    raise ValueError("Invitation trop longue pour son cadre")
y -= box_h+26
label("AVANT DE PARTAGER L’INVITATION", M, y, GREEN)
for text in ["Tous les champs entre crochets sont remplacés.", "L’accès, la durée et les conditions d’accueil sont clairs.", "Le contact ou le lien de réservation a été vérifié."]:
    y -= 23
    c.setStrokeColor(GREEN)
    c.rect(M, y-2, 8, 8, fill=0, stroke=1)
    para(text, M+19, y+9, CW-19, 9.5, 13)
c.showPage()

# Checklist et retour d’expérience.
y = page("LA CHECKLIST DU DOMAINE", "Le plaisir est<br/>dans les détails.", "Gardez cette page à portée de main. Une fois la visite terminée, notez ce qui a plu et ce que vous aimeriez ajuster.")
half = (CW-25)/2
bottoms = []
for index, (title, entries) in enumerate(DATA["checks"][:2]):
    x = M+index*(half+25)
    yy = para(title, x, y, half, 15, 19, "MCSerif", WINE)-13
    for text in entries:
        c.setStrokeColor(GREEN)
        c.rect(x, yy-9, 8, 8, fill=0, stroke=1)
        yy = para(text, x+19, yy+2, half-19, 9.6, 13.5)-10
    bottoms.append(yy)
y = min(bottoms)-13
title, entries = DATA["checks"][2]
y = para(title, M, y, CW, 15, 19, "MCSerif", WINE)-13
for text in entries:
    c.setStrokeColor(GREEN)
    c.rect(M, y-9, 8, 8, fill=0, stroke=1)
    y = para(text, M+19, y+2, CW-19, 9.6, 13.5)-8
y -= 12
for index, title in enumerate(["Ce que je garde", "Ce que j’ajuste"]):
    x = M+index*(half+25)
    panel(x, y-112, half, 112, SAGE if index==0 else ROSE)
    para(title, x+12, y-12, half-24, 15, 19, "MCSerif", GREEN if index==0 else WINE)
    for off in [50, 68, 86, 104]:
        rule(x+12, y-off, half-24)
qr(W-M-27*mm, 29*mm, 27*mm)
para("À votre tour de créer<br/>un beau moment au domaine.", M, 54*mm, 345, 15, 21, "MCSerif", WINE)
para("Imprimez en A4, à taille réelle. Les cartes et les fiches se découpent.<br/>Les fonds clairs gardent la place aux mots et facilitent l’impression.", M, 34*mm, 345, 8.4, 11.5)
c.showPage()
c.save()
print(f"Kit PDF et 13 illustrations générés : {PDF}")
