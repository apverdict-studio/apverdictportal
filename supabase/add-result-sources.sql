-- ============================================================================
-- APVerdict — result sources, phase / post, and "deferred" status
-- Run once in Supabase → SQL Editor (after fix-public-read.sql). Safe to re-run.
-- Adds columns only; existing rows are kept unchanged.
-- ============================================================================

alter table public.election_races
  add column if not exists phase        smallint,
  add column if not exists sub_type     text,
  add column if not exists source_kind  text,
  add column if not exists source_label text,
  add column if not exists source_url   text;

-- Value checks (drop-and-recreate so re-running is safe)
alter table public.election_races drop constraint if exists election_races_phase_check;
alter table public.election_races add constraint election_races_phase_check
  check (phase is null or phase in (1, 2, 3));

alter table public.election_races drop constraint if exists election_races_sub_type_check;
alter table public.election_races add constraint election_races_sub_type_check
  check (sub_type is null or sub_type in ('mayor', 'corporator', 'ward', 'zptc', 'mptc'));

alter table public.election_races drop constraint if exists election_races_source_kind_check;
alter table public.election_races add constraint election_races_source_kind_check
  check (source_kind is null or source_kind in ('official', 'media'));

alter table public.election_races drop constraint if exists election_races_source_url_check;
alter table public.election_races add constraint election_races_source_url_check
  check (source_url is null or source_url like 'https://%');

-- Allow the new "deferred" status. The original status check was created inline, so find it by definition.
do $$
declare c record;
begin
  for c in
    select con.conname
    from pg_constraint con
    join pg_class rel on rel.oid = con.conrelid
    join pg_namespace nsp on nsp.oid = rel.relnamespace
    where nsp.nspname = 'public' and rel.relname = 'election_races'
      and con.contype = 'c' and pg_get_constraintdef(con.oid) ilike '%status%'
  loop
    execute format('alter table public.election_races drop constraint %I', c.conname);
  end loop;
end $$;

alter table public.election_races add constraint election_races_status_check
  check (status in ('declared', 'leading', 'counting', 'unopposed', 'upcoming', 'deferred'));

create index if not exists idx_races_year_type on public.election_races (year, type);

-- Check: rows by source. Rows with source_kind = null are shown on the site with
-- "Source not recorded" and are NOT counted in totals until a source is added.
select year, type, coalesce(source_kind, '(none)') as source_kind, count(*)
from public.election_races
group by 1, 2, 3
order by 1, 2, 3;
