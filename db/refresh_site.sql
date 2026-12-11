-- Rebuild the website's read models after a crawl and match (scrapers/match.py runs this).
refresh materialized view site_listing;
refresh materialized view site_item;
