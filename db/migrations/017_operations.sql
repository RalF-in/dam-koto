-- Phase 3 operations: human review tracking on reports + fast indexes for the /admin queue.
alter table reports
  add column if not exists reviewed_at timestamptz;

create index if not exists match_candidates_review_idx
  on match_candidates (score desc)
  where status = 'review';

create index if not exists reports_human_review_idx
  on reports (last_at desc)
  where reviewed_at is null;
