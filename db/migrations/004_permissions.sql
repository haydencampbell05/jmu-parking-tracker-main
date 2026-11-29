-- Permissions for projects created with "Grant API access to new tables
-- automatically" OFF and "Enable RLS on new tables automatically" ON.
-- Only the server-side service_role key may touch these objects; the public
-- anon key gets nothing.

alter table parking_decks        enable row level security;
alter table parking_observations enable row level security;
alter table collection_runs      enable row level security;
alter table deck_latest          enable row level security;

grant usage on schema public to service_role;
grant select, insert, update, delete on
  parking_decks, parking_observations, collection_runs, deck_latest
  to service_role;
grant usage, select on all sequences in schema public to service_role;
grant select on deck_weekday_minute_stats, deck_weekday_coverage to service_role;

revoke all on
  parking_decks, parking_observations, collection_runs, deck_latest,
  deck_weekday_minute_stats, deck_weekday_coverage
  from anon, authenticated;

-- REFRESH MATERIALIZED VIEW requires ownership, so run the refresh as the
-- function owner (postgres) rather than the calling service_role.
alter function refresh_deck_stats() security definer set search_path = public;

revoke execute on function refresh_deck_stats() from public, anon, authenticated;
revoke execute on function days_of_history()   from public, anon, authenticated;
grant  execute on function refresh_deck_stats() to service_role;
grant  execute on function days_of_history()   to service_role;
