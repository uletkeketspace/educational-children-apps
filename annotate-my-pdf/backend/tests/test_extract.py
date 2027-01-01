import pypdfium2
import pytest

from app.pdf_extract import extract_pages
from app.text import normalise

from .conftest import FIXTURES


def pages(name):
    return list(extract_pages(FIXTURES / name))


def lines(page):
    result = {}
    for word in page.words:
        result.setdefault(word.line, []).append(word.text)
    return [" ".join(words) for words in result.values()]


def test_reading_order_and_sideways_text():
    first, second = pages("english.pdf")
    assert lines(first) == [
        "The bank of the river was quiet.",
        "She went to the bank to open a savings",
        "account before the bank closed.",
        "Sideways note",
    ]
    assert second.number == 2


@pytest.mark.parametrize("name", ["english.pdf", "rotated.pdf"])
def test_coordinates_agree_with_another_pdf_engine(name):
    """PDFium reads back the text inside each box, on every page rotation."""
    document = pypdfium2.PdfDocument(FIXTURES / name)
    for page in pages(name):
        text_page = document[page.number - 1].get_textpage()
        assert page.words
        for word in page.words:
            assert text_page.get_text_bounded(*word.box).strip() == word.text


def test_rotated_pages():
    found = pages("rotated.pdf")
    assert [p.rotation for p in found] == [0, 90, 180, 270]
    assert [(p.width, p.height) for p in found] == [(380, 460), (460, 380)] * 2
    assert all(lines(p) == lines(found[0]) for p in found)


def test_scanned_page_is_reported():
    (page,) = pages("scanned.pdf")
    assert page.text_source == "none"
    assert page.words == []


def test_arabic_stored_in_visual_order():
    (page,) = pages("arabic_visual.pdf")
    assert [normalise(line) for line in lines(page)] == [
        normalise("ذهب الطالب إلى المدرسة"),
        normalise("قرأ الطالب 25 صفحة"),
    ]


def test_arabic_with_harakat_and_mixed_directions():
    (page,) = pages("arabic_browser.pdf")
    assert lines(page) == [
        "عِلْمٌ نَافِعٌ وَعَمَلٌ صَالِحٌ",
        "طَلَبُ الْعِلْمِ فَرِيضَةٌ (Hadith 224) عَلَى كُلِّ مُسْلِمٍ",
        "Kata عِلْمٌ نَافِعٌ artinya ilmu",
    ]


def test_arabic_highlight_covers_the_harakat_above():
    (page,) = pages("arabic_browser.pdf")
    arabic, latin = page.words[0], next(w for w in page.words if w.text == "Kata")
    height = lambda w: w.box[3] - w.box[1]  # noqa: E731
    assert height(arabic) > height(latin) * 1.3
