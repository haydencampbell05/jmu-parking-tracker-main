-- Run the collector from inside Supabase (pg_cron + pg_net) instead of
-- GitHub Actions. GitHub's scheduler is best-effort with a 5-minute minimum
-- and, in practice, silently dropped nearly every tick for this repo.
-- pg_cron fires reliably every minute.
--
-- Prerequisite (NOT committed, because it holds secrets): two Vault entries,
--   select vault.create_secret('https://YOUR-APP.vercel.app', 'app_url');
--   select vault.create_secret('<CRON_SECRET>',             'cron_secret');
-- They are read at call time, so rotating a secret = vault.update_secret(...).
--
-- Times are UTC. The windows below are deliberately wider than Mon-Fri
-- 7am-9pm America/New_York (they cover both EST and EDT); /api/collect does
-- the authoritative, DST-aware window check and no-ops outside it.

create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

create or replace function trigger_collect() returns void
language plpgsql security definer set search_path = public, extensions as $$
declare
  base   text := (select decrypted_secret from vault.decrypted_secrets where name = 'app_url');
  secret text := (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret');
begin
  if base is null or secret is null then
    raise exception 'Vault secrets app_url / cron_secret are not set';
  end if;
  perform net.http_post(
    url := rtrim(base, '/') || '/api/collect',
    headers := jsonb_build_object('Authorization', 'Bearer ' || secret,
                                  'Content-Type', 'application/json'),
    body := '{}'::jsonb,
    timeout_milliseconds := 30000
  );
end;
$$;

revoke execute on function trigger_collect() from public, anon, authenticated;

-- Idempotent: drop any earlier versions of these jobs before scheduling.
select cron.unschedule(jobname) from cron.job
 where jobname in ('jmu-collect-day', 'jmu-collect-evening', 'jmu-refresh-stats');

select cron.schedule('jmu-collect-day',     '* 11-23 * * 1-5', 'select trigger_collect()');
select cron.schedule('jmu-collect-evening', '* 0-2 * * 2-6',   'select trigger_collect()');
-- The stats refresh runs entirely inside the database; no HTTP hop needed.
select cron.schedule('jmu-refresh-stats',   '*/15 * * * *',    'select refresh_deck_stats()');
