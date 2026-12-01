"""Affiche A4 Mon Chai : promesse du kit offert et QR canonique de 10 cm."""
from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import Paragraph
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.utils import ImageReader

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "concours/affiche-concours-a4.pdf"
W, H = A4
CREAM = HexColor("#faf6ed")
WINE = HexColor("#60243b")
INK = HexColor("#35232d")
GOLD = HexColor("#935d29")
URL = "https://monchai.fr/concours/"

def font(name, files):
    for f in files:
        if Path(f).exists():
            pdfmetrics.registerFont(TTFont(name, str(f)))
            return
    raise RuntimeError(f"Police introuvable : {name}")

font("PosterBody", ["C:/Windows/Fonts/arial.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"])
font("PosterBold", ["C:/Windows/Fonts/arialbd.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"])
font("PosterTitle", ["C:/Windows/Fonts/georgia.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf"])
c = canvas.Canvas(str(OUT), pagesize=A4, pageCompression=1, invariant=1)
c.setTitle("Un kit dégustation au domaine offert | Mon Chai")
c.setAuthor("Mon Chai")
c.setSubject("Affiche A4 à imprimer, QR code canonique du concours Mon Chai")
c.setCreator("Mon Chai | générateur ReportLab")
c.setFillColor(CREAM)
c.rect(0, 0, W, H, fill=1, stroke=0)
c.drawImage(ImageReader(str(ROOT / "assets/img/logo-header-344.webp")), 18 * mm, 264 * mm,
            width=48 * mm, height=16.2 * mm, mask="auto", preserveAspectRatio=True)
c.setFillColor(GOLD)
c.setFont("PosterBold", 9)
c.drawRightString(W - 18 * mm, 274 * mm, "LA VIGNE NOUS RASSEMBLE")

def centered(text, top, size, leading, family="PosterBody", color=INK, width=174 * mm):
    p = Paragraph(text, ParagraphStyle("poster", fontName=family, fontSize=size,
                                       leading=leading, textColor=color, alignment=1))
    pw, ph = p.wrap(width, H)
    p.drawOn(c, (W - width) / 2, top - ph)
    return top - ph

centered("LE CONCOURS MON CHAI", 251 * mm, 9, 12, "PosterBold", GOLD)
centered("Un kit dégustation<br/>au domaine offert.", 241 * mm, 31, 37, "PosterTitle", WINE)
centered("Scannez. Inscrivez-vous.<br/>Éclaircissez la vigne.", 207 * mm, 13.5, 19)

# Une plage blanche protège les modules du QR et facilite l'impression.
card = 108 * mm
card_x, card_y = (W - card) / 2, 83 * mm
c.setFillColor(HexColor("#ffffff"))
c.roundRect(card_x, card_y, card, card, 9, fill=1, stroke=0)
qr_size = 100 * mm
c.drawImage(ImageReader(str(ROOT / "concours/qr-concours.png")),
            (W - qr_size) / 2, card_y + 4 * mm, qr_size, qr_size, mask="auto")
c.linkURL(URL, (card_x, card_y, card_x + card, card_y + card), relative=0)

centered("monchai.fr/concours/", 77 * mm, 18, 22, "PosterBold", WINE)
c.linkURL(URL, (27 * mm, 67 * mm, W - 27 * mm, 79 * mm), relative=0)
centered("Téléchargement immédiat.<br/>Envoi par e-mail à votre demande.", 63 * mm, 11.5, 16)
c.setStrokeColor(HexColor("#d7cabc"))
c.setLineWidth(.7)
c.line(18 * mm, 42 * mm, W - 18 * mm, 42 * mm)
centered("DES SURPRISES EN PLUS PENDANT VINITECH", 37 * mm, 9, 12, "PosterBold", GOLD)
centered("Bonus par instant gagnant du 1er au 3 décembre 2026, de 8 h 30 à 18 h.<br/>"
         "Lots bonus réservés aux adultes, sans obligation d’achat.<br/>"
         "Une participation par e-mail. Sous réserve de stock. Aucun lot lié au score.",
         29 * mm, 8.5, 12, width=174 * mm)
c.showPage()
c.save()
print(f"Affiche générée : {OUT}")
