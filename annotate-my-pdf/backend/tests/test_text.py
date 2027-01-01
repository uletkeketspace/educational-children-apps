import pytest

from app.text import normalise


@pytest.mark.parametrize(
    ("original", "expected"),
    [
        ("عِلْمٌ", "علم"),
        ("أحمد", "احمد"),
        ("إلى", "الى"),
        ("آمن", "امن"),
        ("ٱلرَّحْمَٰنِ", "الرحمن"),
        ("كتـــاب", "كتاب"),
        ("ﺍﻟﻄﺎﻟﺐ", "الطالب"),  # presentation forms
        ("(Hadith", "hadith"),
        ("Café,", "café"),  # accents matter outside Arabic
        ("—", ""),
    ],
)
def test_normalise(original, expected):
    assert normalise(original) == expected


def test_ya_and_ta_marbuta_stay_distinct():
    # These are weaker matches, so they must not silently become equal.
    assert normalise("على") != normalise("علي")
    assert normalise("مدرسة") != normalise("مدرسه")
