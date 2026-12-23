-- Techland (techlandbd.com) blocks automated crawls with Cloudflare 403 and was paused from crawl.yml in PR #56.
-- Marking it inactive stops false nightly health alerts and lets public.dk_prune_old_data() safely reclaim
-- its outdated listings on the Neon 512 MB free tier. Re-enable with active = true if access is restored.
insert into public.shops (slug, name, base_url, active)
values ('techland', 'Techland', 'https://www.techlandbd.com', false)
on conflict (slug) do update set active = false;
