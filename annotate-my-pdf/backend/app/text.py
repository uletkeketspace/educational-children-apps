"""Arabic-aware text helpers.

The original text is never modified for display or export. Only the
`normalised` copy, which is used for searching and matching, is simplified.
"""

import re
import unicodedata

# Alef with hamza/madda/wasla all become a plain alef.
_ALEF = str.maketrans({"أ": "ا", "إ": "ا", "آ": "ا", "ٱ": "ا"})
_TATWEEL = "\u0640"
_INVISIBLE = re.compile("[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff\u00ad]")
_EDGE_PUNCTUATION = re.compile(r"^[\W_]+|[\W_]+$")


def is_arabic_mark(char: str) -> bool:
    """True for harakat, Quranic marks and other combining marks."""
    return unicodedata.combining(char) != 0 or unicodedata.category(char) == "Mn"


def is_mark_text(text: str) -> bool:
    return bool(text) and all(is_arabic_mark(c) for c in text)


def is_rtl(text: str) -> bool:
    """True when the text contains a right-to-left letter."""
    return any(unicodedata.bidirectional(c) in ("R", "AL") for c in text)


def is_ltr(text: str) -> bool:
    """True when the text contains a left-to-right letter or a digit."""
    return any(unicodedata.bidirectional(c) in ("L", "EN", "AN") for c in text)


def normalise(text: str) -> str:
    """Simplify text for matching: no harakat, no tatweel, one form of alef."""
    text = unicodedata.normalize("NFKC", text)
    text = _INVISIBLE.sub("", text).replace(_TATWEEL, "").translate(_ALEF)
    # Only strip marks from Arabic words, so that "é" keeps its accent.
    if is_rtl(text):
        text = "".join(c for c in text if not is_arabic_mark(c))
    return _EDGE_PUNCTUATION.sub("", text.casefold())
