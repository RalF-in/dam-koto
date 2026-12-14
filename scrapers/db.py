"""Postgres access: apply migrations, upsert listings, append price snapshots."""
import os, re, json, glob
import psycopg
from psycopg.types.json import Jsonb

SHOPS = {
    "shajgoj": ("Shajgoj", "https://shop.shajgoj.com"),
    "beautybooth": ("Beautybooth BD", "https://beautybooth.com.bd"),
    "pixie": ("Pixie La Bella", "https://pixielabellabangladesh.com"),
    "koreanshop": ("Korean Shop BD", "https://koreanshopbd.com"),
    "rupchorcha": ("Rupchorcha", "https://rupchorcha.com"),
    "arogga": ("Arogga", "https://www.arogga.com"),
    "shwapno": ("Shwapno", "https://www.shwapno.com"),
    "yellow": ("Yellow", "https://www.yellowclothing.net"),
    "bata": ("Bata", "https://www.batabd.com"),
    "kaykraft": ("Kay Kraft", "https://www.kaykraft.com"),
    "lereve": ("Le Reve", "https://www.lerevecraze.com"),
    "dorjibari": ("Dorjibari", "https://dorjibari.com.bd"),
    "lottobd": ("Lotto", "https://www.lottobd.com"),
    "diamu": ("Diamu", "https://diamu.com.bd"),
    "smartbd": ("Smart Technologies", "https://smartbd.com"),
    "otobi": ("Otobi", "https://otobi.com"),
    "bigbasket": ("Big Basket BD", "https://bigbasket.com.bd"),
    "organiconline": ("Organic Online BD", "https://organiconline.com.bd"),
    "organicfarmingbd": ("Organic Farming BD", "https://organicfarmingbd.com"),
    "techland": ("Techland", "https://www.techlandbd.com"),
    "applegadgets": ("Apple Gadgets", "https://www.applegadgetsbd.com"),
    "ultratech": ("Ultra Technology", "https://www.ultratech.com.bd"),
    "binarylogic": ("Binary Logic", "https://www.binarylogic.com.bd"),
    "startech": ("Star Tech", "https://www.startech.com.bd"),
    "koreanmartbd": ("Korean Mart BD", "https://koreanmartbd.com"),
    "dazzle": ("Dazzle", "https://dazzle.com.bd"),
    "akhtar": ("Akhtar Furniture", "https://akhtar.com.bd"),
    "casio": ("Japan Timepiece (Casio)", "https://casio.com.bd"),
    "watchshop": ("Watch Shop BD", "https://watchshop.com.bd"),
    "hatil": ("Hatil", "https://hatil.com"),
    "transcom": ("Transcom Digital", "https://transcomdigital.com"),
    "ministerbd": ("Minister Hi-Tech", "https://ministerbd.com"),
    "ryans": ("Ryans Computers", "https://ryans.com"),
    "gulbhahar": ("Gulbhahar", "https://www.gulbhahar.com"),
    "nymistore": ("Nymi Store", "https://www.nymistore.com"),
}


def connect():
    return psycopg.connect(os.environ["DATABASE_URL"], autocommit=True)


def migrate(conn):
    # Matrix crawl jobs start together; one at a time applies the migrations, the rest wait for the lock.
    conn.execute("select pg_advisory_lock(727001)")
    try:
        _migrate(conn)
    finally:
        conn.execute("select pg_advisory_unlock(727001)")


def _migrate(conn):
    conn.execute("create table if not exists schema_migrations (name text primary key, applied_at timestamptz default now())")
    done = {r[0] for r in conn.execute("select name from schema_migrations")}
    for path in sorted(glob.glob(os.path.join(os.path.dirname(__file__), "..", "db", "migrations", "*.sql"))):
        name = os.path.basename(path)
        if name not in done:
            conn.execute(open(path).read())
            conn.execute("insert into schema_migrations(name) values (%s)", (name,))
            print("applied", name)
    for slug, (name, base) in SHOPS.items():
        conn.execute("insert into shops(slug,name,base_url) values (%s,%s,%s) on conflict (slug) do nothing", (slug, name, base))
    conn.execute("insert into categories(slug,name) values ('cosmetics','Cosmetics & Beauty') on conflict (slug) do nothing")
    conn.execute("insert into categories(slug,name) values ('clothing','Clothing, sarees & shoes') on conflict (slug) do nothing")
    for slug, name in (("electronics", "Electronics"), ("home", "Home & furniture"), ("books", "Books"), ("grocery", "Groceries")):
        conn.execute("insert into categories(slug,name) values (%s,%s) on conflict (slug) do nothing", (slug, name))


def shop_id(conn, slug):
    return conn.execute("select id from shops where slug=%s", (slug,)).fetchone()[0]


# Only attributes the site or a planned feature (ingredient check) can use. Descriptions and raw payloads are not kept.
KEEP_ATTRS = {"free_shipping", "shipping_fee", "ingredients", "size", "weight"}


_CLEANERS = re.compile(r"(cleaner|\bwash\b|brightener|hexin|flush)", re.I)
_FASHION_WATCH = re.compile(r"(analog|quartz|chronograph)|^(casio|titan|sonata|fastrack|timex|citizen|seiko|fossil|skmei|curren|naviforce|olevs|poedagar|g-shock|tommy|guess|daniel wellington)", re.I)
_NOT_FASHION_WATCH = re.compile(r"(smart|amoled|bluetooth|\bgps\b|fitness|apple|galaxy|strap only|watch (strap|band|case|charger|cable|glass|box))", re.I)


def reclass(rec):
    """Category slug for a record. Electronics shops (Minister, Apple Gadgets) also sell cleaners, cookware and fashion
    watches: send those to their proper existing category (same rules as migration 014)."""
    cat, title = rec.get("category", "cosmetics"), rec.get("title") or ""
    if cat == "electronics":
        if "ministerbd.com" in (rec.get("url") or ""):
            if _CLEANERS.search(title):
                return "grocery"
            if re.search(r"fry pan", title, re.I):
                return "home"
        if re.search(r"\bwatch\b", title, re.I) and _FASHION_WATCH.search(title) and not _NOT_FASHION_WATCH.search(title):
            return "clothing"
    return cat


def save(conn, sid, rec):
    """Upsert the listing and add a price snapshot only if price, sale price or stock changed since the last one.
    (last_seen says the listing was still there; the site fills the unchanged days in. Keeps the free database small.)
    The raw payload is not kept: nothing reads it and it was most of the database. Returns listing id."""
    cat = conn.execute("select id from categories where slug=%s", (reclass(rec),)).fetchone()[0]
    row = conn.execute(
        """insert into listings (shop_id,url,sku,title,brand,category_id,shop_category_path,image_url,description_excerpt,attributes,raw)
           values (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
           on conflict (url) do update set sku=excluded.sku,title=excluded.title,brand=excluded.brand,
             shop_category_path=excluded.shop_category_path,image_url=excluded.image_url,
             description_excerpt=excluded.description_excerpt,attributes=excluded.attributes,last_seen=now()
           returning id""",
        (sid, rec["url"], rec["sku"], rec["title"], rec["brand"], cat, rec["category_path"], rec["image_url"],
         None, Jsonb({k: v for k, v in rec["attributes"].items() if k in KEEP_ATTRS}), None),
    ).fetchone()
    conn.execute(
        """insert into price_snapshots(listing_id,regular_price,sale_price,in_stock)
           select %(l)s::bigint,%(r)s::int,%(s)s::int,%(i)s::boolean
           where not exists (select 1 from (select regular_price,sale_price,in_stock from price_snapshots
                                            where listing_id=%(l)s order by taken_at desc, id desc limit 1) last
                             where last.regular_price is not distinct from %(r)s::int
                               and last.sale_price is not distinct from %(s)s::int
                               and last.in_stock is not distinct from %(i)s::boolean)""",
        {"l": row[0], "r": rec["regular_price"], "s": rec["sale_price"], "i": rec["in_stock"]})
    return row[0]


def fresh_urls(conn, sid, hours=20):
    return {r[0] for r in conn.execute(
        "select url from listings where shop_id=%s and last_seen > now() - %s * interval '1 hour'", (sid, hours))}


def refresh_site(conn):
    """Rebuild the website's read models (db/refresh_site.sql) so the site shows tonight's prices."""
    path = os.path.join(os.path.dirname(__file__), "..", "db", "refresh_site.sql")
    conn.execute(open(path).read())
    print("refreshed site_listing and site_item")
