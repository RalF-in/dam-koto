"""Pure functions: parse size/unit and clean titles for matching. No network, no database."""
import re

# unit spellings -> (canonical unit, multiplier to that unit)
_UNITS = {
    "ml": ("ml", 1), "mls": ("ml", 1), "l": ("ml", 1000), "ltr": ("ml", 1000), "litre": ("ml", 1000), "liter": ("ml", 1000),
    "g": ("g", 1), "gm": ("g", 1), "gms": ("g", 1), "gr": ("g", 1), "gram": ("g", 1), "grams": ("g", 1),
    "kg": ("g", 1000), "kgs": ("g", 1000),
    "pcs": ("pcs", 1), "pc": ("pcs", 1), "piece": ("pcs", 1), "pieces": ("pcs", 1), "pads": ("pcs", 1), "pad": ("pcs", 1),
    "sheets": ("pcs", 1), "sheet": ("pcs", 1), "count": ("pcs", 1), "ct": ("pcs", 1), "capsules": ("pcs", 1), "tablets": ("pcs", 1),
}
_UNIT_RE = "|".join(sorted(_UNITS, key=len, reverse=True))
_NUM = r"(\d+(?:[.,]\d+)?)"
_MULT = re.compile(rf"\b{_NUM}\s*[x×*]\s*{_NUM}\s*({_UNIT_RE})\b", re.I)          # 2 x 50g
_SIZE = re.compile(rf"(?<![\w.]){_NUM}\s*({_UNIT_RE})\b", re.I)                      # 30ml, 23 gm
_PACK = re.compile(r"\b(?:pack of|bundle of|set of)\s*(\d+)\b", re.I)


def _f(s):
    return float(s.replace(",", "."))


def parse_size(text):
    """Return (value, unit) with value in canonical units (ml, g, pcs), or (None, None).
    '2 x 50g' -> (100.0, 'g'); '1.5 L' -> (1500.0, 'ml'); 'Pack of 3' alone is not a size."""
    if not text:
        return None, None
    m = _MULT.search(text)
    if m:
        unit, k = _UNITS[m.group(3).lower()]
        return round(_f(m.group(1)) * _f(m.group(2)) * k, 3), unit
    for m in _SIZE.finditer(text):
        unit, k = _UNITS[m.group(2).lower()]
        val = _f(m.group(1)) * k
        if val > 0:
            return round(val, 3), unit
    return None, None


def pack_count(text):
    m = _PACK.search(text or "")
    return int(m.group(1)) if m else 1


_STOP = {"buy", "get", "free", "original", "authentic", "official", "price", "bd", "bangladesh", "in", "best", "the", "and", "for", "with", "of", "new"}


def clean_title(title, brand=None):
    """Lowercase, drop sizes, brand, promo words and punctuation. Keeps numbers (shade codes, strengths)."""
    t = (title or "").lower().replace("&#8217;", "'")
    t = _MULT.sub(" ", t)
    t = _SIZE.sub(" ", t)
    if brand:
        t = t.replace(brand.lower(), " ")
    t = re.sub(r"[^a-z0-9ঀ-৿%+ ]", " ", t)
    return " ".join(w for w in t.split() if w not in _STOP)


def number_tokens(clean):
    """Numbers in a cleaned title. Two products with different number sets (shade 403 vs 404) must not match."""
    return frozenset(re.findall(r"\d+(?:\.\d+)?%?", clean))


def norm_brand(b):
    return re.sub(r"[^a-z0-9]", "", (b or "").lower())
