"""Nightly operations check for Dam Koto:
  1. Optional safe retention (--prune) to keep the Neon 512 MB free-tier database slim.
  2. Measure total database size + biggest tables and warn/alert before hitting 512 MB.
  3. Check every active shop for zero fresh products over the last 48 hours.
  4. Check nightly crawl/match workflow status and review-queue backlog.
  5. Emit a Markdown summary (for $GITHUB_STEP_SUMMARY) and optional JSON alert payload.

Usage: python scrapers/ops_check.py [--prune] [--crawl-result success] [--match-result success] [--alert-json /tmp/ops.json]
"""
import argparse, json, os
from datetime import datetime, timedelta, timezone
import db

try:
    from zoneinfo import ZoneInfo
    DHAKA_TZ = ZoneInfo("Asia/Dhaka")
except Exception:
    DHAKA_TZ = timezone(timedelta(hours=6))

NEON_LIMIT_MB = 512.0
WARN_PCT = 75.0   # ~384 MB
CRIT_PCT = 85.0   # ~435 MB
COMPACT_HEADROOM_MB = 32.0  # keep peak <= 480 MB during compaction
WEEKLY_COMPACT_DAY = 6      # Sunday in Asia/Dhaka

MAINTAINED_TABLES = (
    "match_candidates",
    "reports",
    "matches",
    "products",
    "price_alerts",
    "alert_subscribers",
    "price_snapshots",
    "listings",
)


def prune_old_data(conn, snapshot_days=365, stale_listing_days=60, report_days=30, unsubscribed_alert_days=30):
    """Run public.dk_prune_old_data(...) to remove dead listings, orphan products, old snapshots, reports, alerts, and raw payloads."""
    row = conn.execute(
        """select pruned_listings, pruned_products, pruned_candidates,
                  pruned_snapshots, pruned_reports, pruned_alerts, cleared_raw
           from public.dk_prune_old_data(%s, %s, %s, %s)""",
        (snapshot_days, stale_listing_days, report_days, unsubscribed_alert_days),
    ).fetchone()
    keys = (
        "pruned_listings",
        "pruned_products",
        "pruned_candidates",
        "pruned_snapshots",
        "pruned_reports",
        "pruned_alerts",
        "cleared_raw",
    )
    return {k: max(0, int(v or 0)) for k, v in zip(keys, row)}


def vacuum_analyze_tables(conn, tables=MAINTAINED_TABLES):
    """Run online VACUUM (ANALYZE) one standalone statement per whitelisted table (requires autocommit)."""
    done = []
    for name in tables:
        if name not in MAINTAINED_TABLES:
            raise ValueError(f"Table not in MAINTAINED_TABLES whitelist: {name}")
        conn.execute(f"vacuum (analyze) public.{name}")
        done.append(name)
    return done


def should_run_compaction(compact_flag, compact_weekly_flag, db_pct, now_utc=None):
    """Decide whether table compaction should run and return (should_run, reason)."""
    if compact_flag:
        return (True, "requested")
    if compact_weekly_flag:
        now = now_utc or datetime.now(timezone.utc)
        if now.tzinfo is None:
            now = now.replace(tzinfo=timezone.utc)
        dhaka_now = now.astimezone(DHAKA_TZ)
        if dhaka_now.weekday() == WEEKLY_COMPACT_DAY:
            return (True, "weekly Sunday schedule (Dhaka)")
        if db_pct >= WARN_PCT:
            return (True, f"DB usage {db_pct}% >= {WARN_PCT}% threshold")
    return (False, None)


def plan_table_compaction(db_mb, stat, deleted_rows=0, force=False):
    """Pure compaction planner (unit-tested). Returns (action, reason)."""
    heap_mb = float(stat["heap_mb"])
    index_mb = float(stat["index_mb"])
    total_mb = float(stat["total_mb"])
    est_rows = int(stat["est_rows"])
    avg_row_width = float(stat["avg_row_width"])
    fillfactor = max(float(stat["fillfactor"]), 50.0)

    est_live_heap_mb = (
        (est_rows * (avg_row_width + 32.0) / (fillfactor / 100.0)) / (1024 * 1024)
        if est_rows > 0
        else 0.0
    )
    heap_bloated = (heap_mb >= 2.0 and est_rows == 0) or (
        heap_mb - est_live_heap_mb >= 2.0 and heap_mb >= est_live_heap_mb * 1.20
    )
    index_bloated = (
        index_mb >= 5.0 and heap_mb > 0 and index_mb >= max(heap_mb, est_live_heap_mb) * 0.9
    )
    heavily_pruned = deleted_rows >= 500
    force_eligible = bool(force) and total_mb >= 2.0

    ceiling = NEON_LIMIT_MB - COMPACT_HEADROOM_MB
    if not (heap_bloated or heavily_pruned or force_eligible):
        if index_bloated and db_mb + index_mb * 0.6 <= ceiling:
            return ("reindex_concurrently", "index bloat")
        return ("skip", "healthy")

    est_copy_mb = max(est_live_heap_mb, 1.0) * 1.1 + index_mb
    if db_mb + est_copy_mb <= ceiling:
        reason = "heap bloat" if heap_bloated else ("heavy prune" if heavily_pruned else "forced")
        return ("vacuum_full", reason)
    if index_mb >= 2.0 and db_mb + index_mb * 0.6 <= ceiling:
        return ("reindex_concurrently", "low headroom fallback")
    return ("skip", "insufficient headroom")


def get_table_stats(conn, tables=MAINTAINED_TABLES):
    """Collect heap/index sizes and planner statistics for whitelisted tables."""
    rows = conn.execute(
        """select
             c.relname as name,
             pg_table_size(c.oid) as heap_bytes,
             pg_indexes_size(c.oid) as index_bytes,
             pg_total_relation_size(c.oid) as total_bytes,
             greatest(c.reltuples, 0)::bigint as est_rows,
             coalesce((select sum(s.avg_width) from pg_stats s where s.schemaname = 'public' and s.tablename = c.relname), 64)::int as avg_row_width,
             coalesce(
               (select split_part(opt, '=', 2)::int
                from unnest(coalesce(c.reloptions, '{}'::text[])) opt
                where opt like 'fillfactor=%%'
                limit 1),
               100
             ) as fillfactor
           from pg_class c
           join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'public'
             and c.relkind = 'r'
             and c.relname = any(%s)""",
        (list(tables),),
    ).fetchall()
    return [
        {
            "name": r[0],
            "heap_mb": r[1] / (1024 * 1024),
            "index_mb": r[2] / (1024 * 1024),
            "total_mb": r[3] / (1024 * 1024),
            "est_rows": int(r[4]),
            "avg_row_width": int(r[5]),
            "fillfactor": int(r[6]),
        }
        for r in rows
    ]


def compact_tables(conn, pruned=None, force=False, trigger_reason=None):
    """Compact bloated tables smallest-first while guarding Neon's 512 MB headroom."""
    before_db_mb = conn.execute("select pg_database_size(current_database())").fetchone()[0] / (1024 * 1024)
    deleted_map = {
        "listings": pruned.get("pruned_listings", 0) if pruned else 0,
        "price_snapshots": pruned.get("pruned_snapshots", 0) if pruned else 0,
        "match_candidates": pruned.get("pruned_candidates", 0) if pruned else 0,
        "products": pruned.get("pruned_products", 0) if pruned else 0,
        "reports": pruned.get("pruned_reports", 0) if pruned else 0,
        "price_alerts": pruned.get("pruned_alerts", 0) if pruned else 0,
    }
    stats = sorted(get_table_stats(conn), key=lambda s: s["total_mb"])
    actions = []
    for stat in stats:
        name = stat["name"]
        if name not in MAINTAINED_TABLES:
            raise ValueError(f"Table not in MAINTAINED_TABLES whitelist: {name}")
        cur_db_mb = conn.execute("select pg_database_size(current_database())").fetchone()[0] / (1024 * 1024)
        action, reason = plan_table_compaction(
            cur_db_mb,
            stat,
            deleted_rows=deleted_map.get(name, 0),
            force=force,
        )
        before_mb = float(stat["total_mb"])
        if action == "skip":
            if reason != "healthy":
                actions.append(
                    {
                        "table": name,
                        "action": "skipped",
                        "reason": reason,
                        "before_mb": round(before_mb, 1),
                        "after_mb": round(before_mb, 1),
                        "saved_mb": 0.0,
                    }
                )
            continue

        if action == "vacuum_full":
            conn.execute("set lock_timeout = '5s'")
            try:
                conn.execute(f"vacuum (full, analyze) public.{name}")
                final_action = "vacuum_full"
            except db.psycopg.errors.LockNotAvailable:
                final_action = "skipped_lock"
                conn.execute("reset lock_timeout")
                conn.execute(f"vacuum (analyze) public.{name}")
            finally:
                conn.execute("reset lock_timeout")
        elif action == "reindex_concurrently":
            conn.execute(f"reindex table concurrently public.{name}")
            conn.execute(f"analyze public.{name}")
            final_action = "reindex_concurrently"
        else:
            continue

        after_mb = conn.execute(
            "select pg_total_relation_size(%s::regclass)", (f"public.{name}",)
        ).fetchone()[0] / (1024 * 1024)
        actions.append(
            {
                "table": name,
                "action": final_action,
                "reason": reason,
                "before_mb": round(before_mb, 1),
                "after_mb": round(after_mb, 1),
                "saved_mb": round(before_mb - after_mb, 1),
            }
        )

    after_db_mb = conn.execute("select pg_database_size(current_database())").fetchone()[0] / (1024 * 1024)
    return {
        "trigger_reason": trigger_reason,
        "before_db_mb": round(before_db_mb, 1),
        "after_db_mb": round(after_db_mb, 1),
        "saved_db_mb": round(before_db_mb - after_db_mb, 1),
        "actions": actions,
    }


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


def render_markdown(health, tables, pruned=None, run_url=None, maintenance=None):
    lines = ["## Dam Koto nightly health report", ""]
    status = "ALERT" if health["alerts"] else ("WARNING" if health["warnings"] else "OK")
    lines.append(f"- **Status:** {status}")
    lines.append(f"- **Database size:** {health['db_mb']} MB / {int(NEON_LIMIT_MB)} MB ({health['db_pct']}%)")
    lines.append(f"- **Admin queue:** {health['review_matches']} matches to review, {health['review_reports']} visitor reports")
    if pruned:
        lines.append(
            f"- **Cleanup:** pruned {pruned.get('pruned_listings', 0)} dead listings, "
            f"{pruned.get('pruned_products', 0)} orphan products, "
            f"{pruned.get('pruned_candidates', 0)} candidates, "
            f"{pruned.get('pruned_snapshots', 0)} old snapshots, "
            f"{pruned.get('pruned_reports', 0)} old reports, "
            f"{pruned.get('pruned_alerts', 0)} old alerts, "
            f"cleared {pruned.get('cleared_raw', 0)} raw payloads"
        )
    if maintenance:
        vac_count = len(maintenance.get("vacuumed") or [])
        comp = maintenance.get("compaction")
        if comp:
            actions = comp.get("actions") or []
            parts = [f"vacuum-analyzed {vac_count} tables"]
            if actions:
                detail = ", ".join(
                    f"{a['table']}:{a['action']}" + (f" ({a['saved_mb']:.1f} MB)" if a["saved_mb"] > 0 else "")
                    for a in actions
                )
                parts.append(
                    f"compaction ({comp.get('trigger_reason') or 'run'}): {detail}; "
                    f"reclaimed {comp.get('saved_db_mb', 0.0):.1f} MB "
                    f"({comp.get('before_db_mb', 0.0):.1f} -> {comp.get('after_db_mb', 0.0):.1f} MB)"
                )
            else:
                parts.append(f"compaction ({comp.get('trigger_reason') or 'run'}): no bloated tables")
            lines.append(f"- **Maintenance:** {'; '.join(parts)}")
        else:
            lines.append(f"- **Maintenance:** vacuum-analyzed {vac_count} tables")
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
    ap.add_argument("--compact", action="store_true", help="Compact bloated tables now (brief lock per table)")
    ap.add_argument("--compact-weekly", action="store_true", help="Run smart compaction automatically on Sunday (Dhaka) or at >= 75%% DB usage")
    ap.add_argument("--snapshot-days", type=int, default=365)
    ap.add_argument("--stale-listing-days", type=int, default=60)
    ap.add_argument("--crawl-result", default=None)
    ap.add_argument("--match-result", default=None)
    ap.add_argument("--alert-json", default=None, help="Optional path to write JSON alert payload")
    args = ap.parse_args(argv)

    conn = db.connect()
    db.migrate(conn)

    pruned = None
    vacuumed = []
    compaction = None
    if args.prune:
        pruned = prune_old_data(
            conn,
            snapshot_days=args.snapshot_days,
            stale_listing_days=args.stale_listing_days,
        )
        vacuumed = vacuum_analyze_tables(conn)

    mid_db_bytes = conn.execute("select pg_database_size(current_database())").fetchone()[0]
    mid_db_pct = round(((mid_db_bytes / (1024 * 1024)) / NEON_LIMIT_MB) * 100.0, 1)
    run_compact, compact_reason = should_run_compaction(args.compact, args.compact_weekly, mid_db_pct)
    if run_compact:
        if not vacuumed:
            vacuumed = vacuum_analyze_tables(conn)
        compaction = compact_tables(conn, pruned=pruned, force=args.compact, trigger_reason=compact_reason)

    maintenance = {"vacuumed": vacuumed, "compaction": compaction} if (vacuumed or compaction) else None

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

    summary_md = render_markdown(health, tables, pruned=pruned, run_url=run_url, maintenance=maintenance)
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
