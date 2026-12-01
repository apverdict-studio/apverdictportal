-- ============================================================================
-- APVerdict — statewide "reported" tallies entered in the Counting Room
-- (e.g. party-backed sarpanch winners per panchayat phase, from media reports).
-- Run once in Supabase → SQL Editor. Safe to re-run. Public = read-only.
-- ============================================================================

create table if not exists public.reported_tallies (
  id            text primary key,                 -- e.g. 'panchayat-2026-phase-3'
  election_type text not null check (election_type in ('panchayat', 'municipal', 'mptc_zptc')),
  year          integer not null,
  phase         smallint not null check (phase in (1, 2, 3)),
  polled_on     date not null,
  notified      integer not null check (notified > 0),
  counted       integer not null check (counted >= 0 and counted <= notified),
  won           jsonb not null,                   -- {"TDP": 1200, "YSRCP": 600, ...}
  sources       jsonb not null,                   -- [{"label": "...", "url": "https://..."}], at least one
  as_of         date not null,
  updated_at    timestamptz not null default now()
);

grant usage on schema public to anon, authenticated;
grant select on public.reported_tallies to anon, authenticated;
grant all on public.reported_tallies to service_role;

alter table public.reported_tallies enable row level security;
drop policy if exists "Public read reported_tallies" on public.reported_tallies;
create policy "Public read reported_tallies" on public.reported_tallies for select using (true);

-- Check
select id, phase, counted, notified, as_of from public.reported_tallies order by phase;
