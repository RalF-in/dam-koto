"""Nightly operations check for Dam Koto:
  1. Optional safe retention (--prune) to keep the Neon 512 MB free-tier database slim.
  2. Measure total database size + biggest tables and warn/alert before hitting 512 MB.
  3. Check every active shop for zero fresh products over the last 48 hours.
  4. Check nightly crawl/match workflow status and review-queue backlog.
  5. Emit a Markdown summary (for $GITHUB_STEP_SUMMARY) and optional JSON alert payload.

Usage: python scrapers/ops_check.py [--prune] [--crawl-result success] [--match-result success] [--alert-json /tmp/ops.json]
"""
import argparse, json, os
import db

NEON_LIMIT_MB = 512.0
WARN_PCT = 75.0   # ~384 MB
CRIT_PCT = 85.0   # ~435 MB

PRUNE_SNAPSHOTS_SQL = """
with ranked as (
  select id,
         row_number() over (partition by listing_id order by taken_at desc, id desc) as rn
  from price_snapshots
  where taken_at < now() - interval '365 days'
)
delete from price_snapshots ps
using ranked r
where ps.id = r.id and r.rn > 1
"""

PRUNE_REPORTS_SQL = """
delete from reports
where checked_at < now() - interval '30 days'
  and (reviewed_at is not null or outcome in ('changed', 'gone'))
"""


def prune_old_data(conn):
    """Safely trim old intermediate price history and closed reports without losing baselines."""
    snaps = conn.execute(PRUNE_SNAPSHOTS_SQL).rowcount
    reps = conn.execute(PRUNE_REPORTS_SQL).rowcount
    raws = conn.execute("update listings set raw = null where raw is not null").rowcount
    return {"pruned_snapshots": max(0, snaps), "pruned_reports": max(0, reps), "cleared_raw": max(0, raws)}


def evaluate_health(db_bytes, shops, crawl_result=None, match_result=None, review_matches=0, review_reports=0):
    """Pure health evaluator (unit-tested). Returns {db_mb, db_pct, alerts, warnings, stale_shops}."""
    db_mb = round(db_bytes / (1024 * 1024), 1)
    db_pct = round((db_mb / NEON_LIMIT_MB) * 100.0, 1)
    alerts, warnings = [], []

    if crawl_result and crawl_result not in ("success", "skipped"):
        alerts.append(f"Nightly shop crawl did not succeed (status: `{crawl_result}`).")
    if match_result and match_result not in ("success", "skipped"):
        alerts.append(f"Nightly product matching/refresh did not succeed (status: `{match_result}`).")

    if db_pct >= CRIT_PCT:
        alerts.append(f"Database storage is at **{db_mb} MB / {int(NEON_LIMIT_MB)} MB ({db_pct}%)** — close to the Neon free limit.")
    elif db_pct >= WARN_PCT:
        warnings.append(f"Database storage is at **{db_mb} MB / {int(NEON_LIMIT_MB)} MB ({db_pct}%)** — consider pruning or upgrading soon.")

    stale_shops = [s for s in shops if s["fresh_48h"] == 0]
    if stale_shops:
        names = ", ".join(f"{s['name']} (`{s['slug']}`)" for s in stale_shops)
        alerts.append(f"{len(stale_shops)} active shop(s) returned **0 fresh products in the last 48 hours**: {names}.")

    if review_reports >= 20:
        warnings.append(f"{review_reports} visitor reports are waiting for human review on `/admin`.")

    return {
        "db_mb": db_mb,
        "db_pct": db_pct,
        "alerts": alerts,
        "warnings": warnings,
        "stale_shops": stale_shops,
        "review_matches": review_matches,
        "review_reports": review_reports,
    }


def render_markdown(health, tables, pruned=None, run_url=None):
    lines = ["## Dam Koto nightly health report", ""]
    status = "ALERT" if health["alerts"] else ("WARNING" if health["warnings"] else "OK")
    lines.append(f"- **Status:** {status}")
    lines.append(f"- **Database size:** {health['db_mb']} MB / {int(NEON_LIMIT_MB)} MB ({health['db_pct']}%)")
    lines.append(f"- **Admin queue:** {health['review_matches']} matches to review, {health['review_reports']} visitor reports")
    if pruned:
        lines.append(
            f"- **Cleanup:** pruned {pruned['pruned_snapshots']} old snapshots, "
            f"{pruned['pruned_reports']} old reports, cleared {pruned['cleared_raw']} raw payloads"
        )
    if run_url:
        lines.append(f"- **Workflow run:** {run_url}")

    if health["alerts"]:
        lines += ["", "### Alerts (needs attention)"] + [f"- {a}" for a in health["alerts"]]
    if health["warnings"]:
        lines += ["", "### Warnings"] + [f"- {w}" for w in health["warnings"]]

    if tables:
        lines += ["", "### Largest tables", "", "| Table | Size (MB) |", "|---|---:|"]
        for name, mb in tables:
            lines.append(f"| `{name}` | {mb:.1f} |")

    if health["stale_shops"]:
        lines += ["", "### Shops with 0 updates in 48 hours", "", "| Shop | Total listings | Last seen (Dhaka) |", "|---|---:|---|"]
        for s in health["stale_shops"]:
            lines.append(f"| {s['name']} (`{s['slug']}`) | {s['total']} | {s['last_seen'] or 'never'} |")

    return "\n".join(lines) + "\n"


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--prune", action="store_true", help="Run safe old-data cleanup before measuring")
    ap.add_argument("--crawl-result", default=None)
    ap.add_argument("--match-result", default=None)
    ap.add_argument("--alert-json", default=None, help="Optional path to write JSON alert payload")
    args = ap.parse_args(argv)

    conn = db.connect()
    db.migrate(conn)

    pruned = prune_old_data(conn) if args.prune else None

    db_bytes = conn.execute("select pg_database_size(current_database())").fetchone()[0]
    tables = [
        (r[0], r[1] / (1024 * 1024))
        for r in conn.execute(
            """select relname, pg_total_relation_size(c.oid) as sz
               from pg_class c join pg_namespace n on n.oid = c.relnamespace
               where n.nspname = 'public' and c.relkind in ('r', 'm')
               order by sz desc limit 8"""
        )
    ]
    shops = [
        {"slug": r[0], "name": r[1], "total": r[2], "fresh_48h": r[3], "last_seen": r[4]}
        for r in conn.execute(
            """select s.slug, s.name,
                      count(l.id)::int as total,
                      count(l.id) filter (where l.last_seen >= now() - interval '48 hours')::int as fresh_48h,
                      to_char(max(l.last_seen) at time zone 'Asia/Dhaka', 'YYYY-MM-DD HH24:MI') as last_seen
               from shops s
               left join listings l on l.shop_id = s.id
               where s.active
               group by s.id, s.slug, s.name
               order by fresh_48h asc, s.name asc"""
        )
    ]
    review_matches, review_reports = conn.execute(
        """select
             (select count(*) from match_candidates where status = 'review'),
             (select count(*) from reports
              where reviewed_at is null
                and (checked_at is null or (outcome = 'same' and reason in ('product', 'other')) or outcome = 'error'))"""
    ).fetchone()

    health = evaluate_health(
        db_bytes=db_bytes,
        shops=shops,
        crawl_result=args.crawl_result,
        match_result=args.match_result,
        review_matches=review_matches,
        review_reports=review_reports,
    )
    run_url = None
    if os.environ.get("GITHUB_SERVER_URL") and os.environ.get("GITHUB_REPOSITORY") and os.environ.get("GITHUB_RUN_ID"):
        run_url = f"{os.environ['GITHUB_SERVER_URL']}/{os.environ['GITHUB_REPOSITORY']}/actions/runs/{os.environ['GITHUB_RUN_ID']}"

    summary_md = render_markdown(health, tables, pruned=pruned, run_url=run_url)
    print(summary_md, flush=True)

    summary_file = os.environ.get("GITHUB_STEP_SUMMARY")
    if summary_file:
        with open(summary_file, "a", encoding="utf-8") as f:
            f.write(summary_md)

    if args.alert_json:
        with open(args.alert_json, "w", encoding="utf-8") as f:
            json.dump({**health, "summary_md": summary_md}, f, indent=2)


if __name__ == "__main__":
    main()
