-- ============================================================================
-- APVerdict.com (ప్రజాతీర్పు) — Free Supabase PostgreSQL Schema
-- Run this in Supabase SQL Editor (Free tier: 500MB DB + Realtime included)
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Core Races Table (Villages/Panchayats, Municipalities, MPTC/ZPTC, Assembly, Lok Sabha)
create table if not exists public.election_races (
  id text primary key,
  slug text unique not null,
  type text not null check (type in ('panchayat', 'municipal', 'mptc_zptc', 'assembly', 'loksabha')),
  year integer not null,
  title_en text not null,
  title_te text not null,
  subtitle_en text not null,
  subtitle_te text not null,
  district_slug text not null,
  district_en text not null,
  district_te text not null,
  mandal_en text,
  mandal_te text,
  village_en text,
  village_te text,
  total_voters integer not null default 0,
  votes_polled integer not null default 0,
  turnout numeric(5,2) not null default 0,
  status text not null default 'counting' check (status in ('declared', 'leading', 'counting', 'unopposed', 'upcoming', 'deferred')),
  phase smallint check (phase is null or phase in (1, 2, 3)),
  sub_type text check (sub_type is null or sub_type in ('mayor', 'corporator', 'ward', 'zptc', 'mptc')),
  source_kind text check (source_kind is null or source_kind in ('official', 'media')),
  source_label text,
  source_url text check (source_url is null or source_url like 'https://%'),
  rounds_counted integer,
  total_rounds integer,
  is_sample_data boolean not null default false,
  candidates jsonb not null default '[]'::jsonb,
  previous jsonb,
  highlights_en jsonb default '[]'::jsonb,
  highlights_te jsonb default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

-- Fast search & filtering indexes
create index if not exists idx_races_type on public.election_races (type);
create index if not exists idx_races_district on public.election_races (district_slug);
create index if not exists idx_races_status on public.election_races (status);
create index if not exists idx_races_updated on public.election_races (updated_at desc);

-- 2. Live Breaking Ticker Updates
create table if not exists public.live_bulletins (
  id uuid primary key default gen_random_uuid(),
  text_en text not null,
  text_te text not null,
  race_slug text,
  created_at timestamptz not null default now()
);

-- 3. Explicit Role Grants + Row Level Security (Public read-only; write via service role)
grant usage on schema public to anon, authenticated, service_role;
grant select on public.election_races to anon, authenticated;
grant select on public.live_bulletins to anon, authenticated;
grant all on public.election_races to service_role;
grant all on public.live_bulletins to service_role;

alter table public.election_races enable row level security;
alter table public.live_bulletins enable row level security;

drop policy if exists "Public read election_races" on public.election_races;
create policy "Public read election_races"
  on public.election_races for select
  using (true);

drop policy if exists "Public read live_bulletins" on public.live_bulletins;
create policy "Public read live_bulletins"
  on public.live_bulletins for select
  using (true);

-- 4. Enable Realtime (idempotent)
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'election_races'
  ) then
    alter publication supabase_realtime add table public.election_races;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'live_bulletins'
  ) then
    alter publication supabase_realtime add table public.live_bulletins;
  end if;
end $$;
