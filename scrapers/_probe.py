import os, psycopg
conn = psycopg.connect(os.environ["DATABASE_URL"], autocommit=False)
conn.execute(open("db/migrations/012_xtype_round2.sql").read())
rows = conn.execute("""select c.slug, dk_xtype(c.slug, l.title, l.shop_category_path) t, count(*) n, (array_agg(l.title order by l.id))[1] a, (array_agg(l.title order by l.id desc))[1] b
  from listings l join categories c on c.id=l.category_id where c.slug in ('electronics','home','grocery','books')
  group by 1,2 order by 1, 3 desc""").fetchall()
for r in rows: print("DIST", r[0], r[1], r[2], "|", r[3][:50], "|", r[4][:50])
conn.rollback()
print("DIST done (rolled back)")
