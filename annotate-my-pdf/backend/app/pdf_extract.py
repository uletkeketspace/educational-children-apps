"""Extract words, in reading order, with coordinates in PDF user space.

Coordinates are stored in the page's own unrotated space, with the origin at
the bottom left. PDF.js and PDF annotations both use that space, so /Rotate,
CropBox and MediaBox offsets are dealt with here and nowhere else.
"""

import math
import unicodedata
from dataclasses import dataclass, field
from pathlib import Path
from typing import Iterator

import pdfplumber
from pdfminer.pdfinterp import PDFPageInterpreter
from pdfminer.utils import decode_text
from pdfplumber.page import PDFPageAggregatorWithMarkedContent
from pdfplumber.utils import extract_words

from .text import is_ltr, is_mark_text, is_rtl, normalise

_OPENING = {"(": ")", "[": "]", "{": "}", "«": "»"}
_CLOSING = {close: open_ for open_, close in _OPENING.items()}

Box = tuple[float, float, float, float]  # x0, y0, x1, y1


@dataclass
class Word:
    text: str
    normalised: str
    line: int
    box: Box


@dataclass
class ExtractedPage:
    number: int
    width: float  # as displayed, after rotation
    height: float
    rotation: int
    text_source: str  # "pdf", "none" (no text) or "broken" (unreadable encoding)
    words: list[Word] = field(default_factory=list)


def extract_pages(path: Path) -> Iterator[ExtractedPage]:
    with pdfplumber.open(path) as pdf:
        for page in pdf.pages:
            yield _extract_page(page)
            page.close()  # release pdfplumber's per-page cache


class _ActualTextDevice(PDFPageAggregatorWithMarkedContent):
    """Record /ActualText, which pdfplumber ignores.

    Browsers and LibreOffice use it to say which letters a shaped Arabic glyph
    (with its harakat) stands for. Without it those letters are lost. The value
    travels in the character's "tag" attribute, which pdfplumber passes through.
    """

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._spans: list[tuple[int, str] | None] = []
        self._count = 0

    def begin_tag(self, tag, props=None) -> None:
        super().begin_tag(tag, props)
        span = self._spans[-1] if self._spans else None
        actual = props.get("ActualText") if isinstance(props, dict) else None
        if isinstance(actual, bytes):
            text = decode_text(actual)
            if text and not any(c.isspace() for c in text):
                self._count += 1
                span = (self._count, text)
        self._spans.append(span)

    def end_tag(self) -> None:
        super().end_tag()
        if self._spans:
            self._spans.pop()

    def render_char(self, matrix, font, fontsize, *args, **kwargs) -> float:
        advance = super().render_char(matrix, font, fontsize, *args, **kwargs)
        # pdfminer makes every box one em tall. Arabic fonts are taller, so note
        # how far this font really rises above that box (within reason).
        extra = min(max(font.get_ascent() - font.get_descent() - 1, 0), 0.5)
        span = self._spans[-1] if self._spans else None
        self.cur_item._objs[-1].tag = (span, extra)
        return advance


def _read_chars(page) -> list[dict]:
    device = _ActualTextDevice(page.pdf.rsrcmgr, pageno=page.page_number, laparams=None)
    PDFPageInterpreter(page.pdf.rsrcmgr, device).process_page(page.page_obj)
    page._layout = device.get_result()  # pdfplumber builds page.chars from this

    chars: list[dict] = []
    spans: dict[int, list[dict]] = {}
    for char in page.chars:
        # Undo pdfplumber's MediaBox shift to get pdfminer's displayed space.
        shift = page.mediabox[0]
        char["shown"] = (char["x0"] - shift, char["y0"], char["x1"] - shift, char["y1"])
        span, char["extra_height"] = char["tag"]
        if span:
            glyphs = spans.setdefault(span[0], [])
            if not glyphs:
                chars.append(char)
            glyphs.append(char)
        else:
            chars.append(char)
    for glyphs in spans.values():
        # Harakat have no width, so the letter itself decides the box.
        wide = [g for g in glyphs if g["x1"] - g["x0"] > 0.01] or glyphs
        glyphs[0]["text"] = glyphs[0]["tag"][0][1]
        glyphs[0]["shown"] = _union([g["shown"] for g in wide])
    return chars


def _extract_page(page) -> ExtractedPage:
    raw = page.page_obj
    rotation = raw.rotate % 360
    media = _ordered(raw.mediabox)
    crop = _intersect(media, _ordered(raw.cropbox or media)) or media
    width, height = crop[2] - crop[0], crop[3] - crop[1]
    if rotation in (90, 270):
        width, height = height, width
    result = ExtractedPage(page.page_number, width, height, rotation, "none")

    chars = []
    for char in _read_chars(page):
        char["angle"] = _angle(char)
        box = _to_user_space(_full_height(char), media, rotation)
        if _centre_inside(box, crop):
            chars.append({**char, "user": box})

    visible = [c for c in chars if c["text"].strip()]
    if not visible:
        return result
    if sum(_is_unreadable(c["text"]) for c in visible) > 0.2 * len(visible):
        result.text_source = "broken"
        return result
    result.text_source = "pdf"

    # Text can be drawn at any angle. Handle each direction as if upright.
    groups: dict[int, list[dict]] = {}
    for char in chars:
        groups.setdefault(char["angle"], []).append(char)

    line = 0
    for angle, group in sorted(groups.items(), key=lambda g: -len(g[1])):
        for words in _lines([_upright(c, angle) for c in group]):
            for word in words:
                text = _logical_text(word["chars"])
                if text.strip():
                    box = _union([c["user"] for c in word["chars"]])
                    result.words.append(Word(text, normalise(text), line, box))
            line += 1
    return result


# --- geometry ---------------------------------------------------------------


def _ordered(box) -> Box:
    x0, y0, x1, y1 = (float(v) for v in box)
    return min(x0, x1), min(y0, y1), max(x0, x1), max(y0, y1)


def _intersect(a: Box, b: Box) -> Box | None:
    box = max(a[0], b[0]), max(a[1], b[1]), min(a[2], b[2]), min(a[3], b[3])
    return box if box[0] < box[2] and box[1] < box[3] else None


def _union(boxes: list[Box]) -> Box:
    return (
        min(b[0] for b in boxes),
        min(b[1] for b in boxes),
        max(b[2] for b in boxes),
        max(b[3] for b in boxes),
    )


def _centre_inside(box: Box, outer: Box) -> bool:
    x, y = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2
    return outer[0] <= x <= outer[2] and outer[1] <= y <= outer[3]


def _to_user_space(box: Box, media: Box, rotation: int) -> Box:
    """Inverse of the transform pdfminer applies for /Rotate."""
    x0, y0, x1, y1 = box
    if rotation == 90:
        return _ordered((media[2] - y0, x0 + media[1], media[2] - y1, x1 + media[1]))
    if rotation == 180:
        return _ordered((media[2] - x0, media[3] - y0, media[2] - x1, media[3] - y1))
    if rotation == 270:
        return _ordered((media[0] + y0, media[3] - x0, media[0] + y1, media[3] - x1))
    return _ordered((x0 + media[0], y0 + media[1], x1 + media[0], y1 + media[1]))


def _angle(char: dict) -> int:
    """Direction the text runs in, to the nearest quarter turn."""
    a, b = char["matrix"][:2]
    return round(math.degrees(math.atan2(b, a)) / 90) * 90 % 360


def _full_height(char: dict) -> Box:
    """The character's box, raised to cover harakat above Arabic letters."""
    x0, y0, x1, y1 = char["shown"]
    if not is_rtl(char["text"]):
        return x0, y0, x1, y1
    if char["angle"] in (90, 270):
        extra = (x1 - x0) * char["extra_height"]
        return (x0 - extra, y0, x1, y1) if char["angle"] == 90 else (x0, y0, x1 + extra, y1)
    extra = (y1 - y0) * char["extra_height"]
    return (x0, y0, x1, y1 + extra) if char["angle"] == 0 else (x0, y0 - extra, x1, y1)


def _upright(char: dict, angle: int) -> dict:
    """Give a character the coordinates it would have if its text were upright."""
    x0, y0, x1, y1 = char["shown"]
    if angle == 90:
        left, right, top, bottom = y0, y1, x0, x1
    elif angle == 180:
        left, right, top, bottom = -x1, -x0, y0, y1
    elif angle == 270:
        left, right, top, bottom = -y1, -y0, -x1, -x0
    else:
        left, right, top, bottom = x0, x1, -y1, -y0
    return {
        **char,
        "x0": left,
        "x1": right,
        "top": top,
        "bottom": bottom,
        "doctop": top,
        "upright": True,
    }


# --- words and lines --------------------------------------------------------


def _is_unreadable(text: str) -> bool:
    return text.startswith("(cid:") or any(
        c == "\ufffd" or unicodedata.category(c) in ("Cc", "Co", "Cn") for c in text
    )


def _lines(chars: list[dict]) -> list[list[dict]]:
    """Group characters into words, then lines, each in reading order."""
    # Harakat are drawn above or below the letters and would split words.
    marks = [c for c in chars if is_mark_text(c["text"])]
    words = extract_words(
        [c for c in chars if not is_mark_text(c["text"])],
        x_tolerance_ratio=0.15,
        return_chars=True,
    )
    _attach_marks(words, marks)

    lines: list[list[dict]] = []
    for word in sorted(words, key=lambda w: w["top"] + w["bottom"]):
        middle = (word["top"] + word["bottom"]) / 2
        if lines:
            last = lines[-1]
            line_middle = sum(w["top"] + w["bottom"] for w in last) / (2 * len(last))
            height = max(w["bottom"] - w["top"] for w in [*last, word])
            if middle - line_middle < height / 2:
                last.append(word)
                continue
        lines.append([word])
    return [_reading_order(line) for line in lines]


def _attach_marks(words: list[dict], marks: list[dict]) -> None:
    for word in words:
        for char in word["chars"]:
            char["marks"] = []
    for mark in marks:
        x = (mark["x0"] + mark["x1"]) / 2
        y = (mark["top"] + mark["bottom"]) / 2
        best, best_distance = None, None
        for word in words:
            size = word["bottom"] - word["top"]
            if not (word["x0"] - size / 2 <= x <= word["x1"] + size / 2):
                continue
            if not (word["top"] - size / 2 <= y <= word["bottom"] + size / 2):
                continue
            for char in word["chars"]:
                dx = max(char["x0"] - x, 0, x - char["x1"])
                dy = abs((char["top"] + char["bottom"]) / 2 - y)
                distance = (dx + dy * 0.25, abs((char["x0"] + char["x1"]) / 2 - x))
                if best_distance is None or distance < best_distance:
                    best, best_distance = char, distance
        if best is not None:
            best["marks"].append(mark["text"])


def _reading_order(line: list[dict]) -> list[dict]:
    """Order words on a line, including lines that mix Arabic and Latin text."""
    words = sorted(line, key=lambda w: w["x0"])
    rtl_letters = sum(len(w["text"]) for w in words if is_rtl(w["text"]))
    ltr_letters = sum(
        len(w["text"]) for w in words if not is_rtl(w["text"]) and any(c.isalpha() for c in w["text"])
    )
    if rtl_letters > ltr_letters:
        words.reverse()
        return _reverse_runs(words, lambda w: not is_rtl(w["text"]) and is_ltr(w["text"]))
    return _reverse_runs(words, lambda w: is_rtl(w["text"]))


def _logical_text(chars: list[dict]) -> str:
    """Join characters in the order they are read, not the order they are drawn."""
    chars = sorted(chars, key=lambda c: c["x0"])
    if any(is_rtl(c["text"]) for c in chars):
        chars.reverse()
        chars = _reverse_runs(chars, lambda c: is_ltr(c["text"]), lambda c: c["text"] in ".,/:-")
    text = "".join(c["text"] + "".join(c.get("marks", [])) for c in chars)
    # Brackets are mirrored in right-to-left text, and PDFs disagree on whether
    # they store the drawn shape or the meaning. A word can't open with ")".
    if text[0] in _CLOSING:
        text = _CLOSING[text[0]] + text[1:]
    if text[-1] in _OPENING:
        text = text[:-1] + _OPENING[text[-1]]
    return text


def _reverse_runs(items: list, in_run, joins_run=lambda item: False) -> list:
    """Reverse each run of matching items. Joiners stay only between two matches."""
    result: list = []
    i = 0
    while i < len(items):
        if not in_run(items[i]):
            result.append(items[i])
            i += 1
            continue
        end = i + 1
        scan = end
        while scan < len(items) and (in_run(items[scan]) or joins_run(items[scan])):
            scan += 1
            if in_run(items[scan - 1]):
                end = scan
        result.extend(reversed(items[i:end]))
        i = end
    return result
