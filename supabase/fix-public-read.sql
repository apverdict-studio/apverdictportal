-- ============================================================================
-- APVerdict — fix "permission denied for table election_races" (code 42501)
-- Run once in Supabase → SQL Editor. Safe to re-run.
--
-- Symptom: results saved from the Counting Room never appear on the public site,
-- because the public (anon) role has no SELECT privilege, so the site's read fails
-- and it silently shows built-in data only.
--
-- This grants READ-ONLY access. Row Level Security still blocks every write from
-- the public role; only the server (service_role key) can insert/update.
-- ============================================================================

grant usage on schema public to anon, authenticated;
grant select on public.election_races to anon, authenticated;
grant select on public.live_bulletins  to anon, authenticated;

alter table public.election_races enable row level security;
alter table public.live_bulletins  enable row level security;

drop policy if exists "Public read election_races" on public.election_races;
create policy "Public read election_races"
  on public.election_races for select using (true);

drop policy if exists "Public read live_bulletins" on public.live_bulletins;
create policy "Public read live_bulletins"
  on public.live_bulletins for select using (true);

-- Server-side writes (Counting Room, CSV upload, Sheet sync) use the service role.
grant all on public.election_races to service_role;
grant all on public.live_bulletins  to service_role;

-- Check: should list SELECT for anon.
select grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'public' and table_name = 'election_races'
order by grantee, privilege_type;
