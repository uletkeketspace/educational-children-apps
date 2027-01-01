"""Rebuild the PDF fixtures. The results are committed, so this is rarely needed.

Needs: reportlab, arabic-reshaper, python-bidi, pillow, the Amiri font, and
Chromium (path in CHROMIUM) for arabic_browser.pdf.
"""

import os
import subprocess
import tempfile
from pathlib import Path

import arabic_reshaper
from bidi.algorithm import get_display
from PIL import Image, ImageDraw
from pypdf import PdfReader, PdfWriter
from pypdf.generic import RectangleObject
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

OUT = Path(__file__).parent / "fixtures"
AMIRI = "/usr/share/fonts/opentype/fonts-hosny-amiri/Amiri-Regular.ttf"
DEJAVU = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"


def english() -> None:
    """Repeated words, a wrapped phrase, and vertical text."""
    c = Canvas(str(OUT / "english.pdf"), pagesize=(400, 500))
    c.setFont("Helvetica", 16)
    for y, line in [
        (440, "The bank of the river was quiet."),
        (400, "She went to the bank to open a savings"),
        (376, "account before the bank closed."),
    ]:
        c.drawString(40, y, line)
    c.saveState()
    c.translate(370, 100)
    c.rotate(90)
    c.drawString(0, 0, "Sideways note")
    c.restoreState()
    c.showPage()
    c.setFont("Helvetica", 16)
    c.drawString(40, 440, "Halaman kedua: kata bank muncul lagi.")
    c.save()


def rotated() -> None:
    """The same text on pages with every /Rotate value and shifted boxes."""
    writer = PdfWriter()
    for rotation in (0, 90, 180, 270):
        page = PdfReader(OUT / "english.pdf").pages[0]
        page.mediabox = RectangleObject((-20, -30, 400, 500))
        page.cropbox = RectangleObject((10, 20, 390, 480))
        page = writer.add_page(page)
        page.rotate(rotation)
    writer.write(OUT / "rotated.pdf")


def scanned() -> None:
    image = Image.new("L", (800, 1000), 255)
    ImageDraw.Draw(image).text((80, 100), "Scanned text, no text layer", fill=0)
    c = Canvas(str(OUT / "scanned.pdf"), pagesize=(400, 500))
    c.drawImage(ImageReader(image), 0, 0, 400, 500)
    c.save()


def arabic_reportlab() -> None:
    """Visual-order presentation forms, as many older tools produce."""
    pdfmetrics.registerFont(TTFont("DejaVu", DEJAVU))
    c = Canvas(str(OUT / "arabic_visual.pdf"), pagesize=(400, 300))
    c.setFont("DejaVu", 18)
    for y, line in [(240, "ذهب الطالب إلى المدرسة"), (200, "قرأ الطالب 25 صفحة")]:
        c.drawRightString(360, y, get_display(arabic_reshaper.reshape(line)))
    c.save()


def arabic_browser() -> None:
    """Shaped glyphs with separately placed harakat, as browsers and Word produce."""
    html = f"""<!doctype html><meta charset=utf-8><style>
      @page {{ size: 400pt 300pt; margin: 30pt }}
      @font-face {{ font-family: A; src: url(file://{AMIRI}) }}
      p {{ font: 20pt A; margin: 0 0 8pt }}</style>
      <p dir=rtl>عِلْمٌ نَافِعٌ وَعَمَلٌ صَالِحٌ</p>
      <p dir=rtl>طَلَبُ الْعِلْمِ فَرِيضَةٌ (Hadith 224) عَلَى كُلِّ مُسْلِمٍ</p>
      <p>Kata عِلْمٌ نَافِعٌ artinya ilmu</p>"""
    with tempfile.TemporaryDirectory() as folder:
        source = Path(folder) / "a.html"
        source.write_text(html, encoding="utf-8")
        subprocess.run(
            [
                os.environ.get("CHROMIUM", "/opt/pw-browsers/chromium"),
                "--headless",
                "--no-sandbox",
                "--no-pdf-header-footer",
                f"--print-to-pdf={OUT / 'arabic_browser.pdf'}",
                source.as_uri(),
            ],
            check=True,
        )


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    english()
    rotated()
    scanned()
    arabic_reportlab()
    arabic_browser()
