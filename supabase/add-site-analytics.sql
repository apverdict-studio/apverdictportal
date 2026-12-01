-- ============================================================================
-- ManaElectionResults.com — Lightweight Privacy-First Site Visits & Clicks
-- Run once in Supabase SQL Editor (Free tier safe: aggregates per day/key,
-- so even millions of visits use < 2 MB of storage; stores ZERO personal data).
-- ============================================================================

create table if not exists public.site_analytics_daily (
  day date not null default (now() at time zone 'Asia/Kolkata')::date,
  kind text not null check (kind in ('view', 'click')),
  metric_key text not null,
  hits bigint not null default 0,
  updated_at timestamptz not null default now(),
  primary key (day, kind, metric_key)
);

create index if not exists idx_site_analytics_day on public.site_analytics_daily (day desc);

create or replace function public.increment_site_metric(p_kind text, p_key text)
returns void
language plpgsql
security definer
as $$
declare
  v_day date := (now() at time zone 'Asia/Kolkata')::date;
begin
  if p_kind not in ('view', 'click') then
    return;
  end if;
  insert into public.site_analytics_daily (day, kind, metric_key, hits, updated_at)
  values (v_day, p_kind, left(p_key, 120), 1, now())
  on conflict (day, kind, metric_key)
  do update set
    hits = public.site_analytics_daily.hits + 1,
    updated_at = now();
end;
$$;

grant usage on schema public to anon, authenticated, service_role;
grant select on public.site_analytics_daily to anon, authenticated, service_role;
grant all on public.site_analytics_daily to service_role;
grant execute on function public.increment_site_metric(text, text) to service_role;

alter table public.site_analytics_daily enable row level security;

drop policy if exists "Public read site_analytics_daily" on public.site_analytics_daily;
create policy "Public read site_analytics_daily"
  on public.site_analytics_daily for select
  using (true);
