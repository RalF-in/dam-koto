import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "scrapers"))
from normalize import parse_size, pack_count, clean_title, number_tokens, norm_brand


def test_sizes():
    assert parse_size("Cosrx Advanced Snail 96 Mucin Power Essence (30ml)") == (30.0, "ml")
    assert parse_size("Medicube Zero Pore Cooling Mask (27gm)") == (27.0, "g")
    assert parse_size("Lifebuoy Handwash Care Refill 170ml (Bundle of 3)") == (170.0, "ml")
    assert parse_size("Shampoo 1.5 L") == (1500.0, "ml")
    assert parse_size("Rice powder 2 x 50g") == (100.0, "g")
    assert parse_size("Rice powder 3x30ml") == (90.0, "ml")
    assert parse_size("Senora Heavy Flow 290mm - 16 Pads") == (16.0, "pcs")
    assert parse_size("Flour 0.5kg") == (500.0, "g")
    assert parse_size("Alix Avien Matte Lipstick 403 Caramel Nude") == (None, None)


def test_shade_not_size():
    # '290mm' is a length, not a volume or weight
    assert parse_size("pad 290mm")[0] is None


def test_pack():
    assert pack_count("Handwash (Bundle of 3)") == 3
    assert pack_count("Handwash") == 1


def test_clean_and_numbers():
    c = clean_title("The Ordinary Niacinamide 10% + Zinc 1% (30ml)", brand="The Ordinary")
    assert "30" not in c and "niacinamide" in c
    assert number_tokens(clean_title("Alix Avien Matte Lipstick 403")) != number_tokens(clean_title("Alix Avien Matte Lipstick 404"))
    assert number_tokens(clean_title("Anua Serum 50ml")) == frozenset()


def test_brand():
    assert norm_brand("BEAUTY OF JOSEON") == norm_brand("Beauty of Joseon")
