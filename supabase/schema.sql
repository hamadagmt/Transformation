-- Run this once in the Supabase SQL editor after you create a project.
-- The page then stores weigh-ins, food logs, and accepted macro targets
-- for the signed-in user only.

create table if not exists public.hub_days (
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  weight_kg numeric,
  day_type text,
  lift text,
  intervals boolean not null default false,
  foods jsonb not null default '[]'::jsonb,
  note text not null default '',
  updated_at timestamptz not null default now(),
  primary key (user_id, date)
);

create table if not exists public.hub_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  targets_by_week jsonb not null default '{}'::jsonb,
  decisions jsonb not null default '{}'::jsonb,
  notes text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.hub_days enable row level security;
alter table public.hub_state enable row level security;

drop policy if exists "own days" on public.hub_days;
create policy "own days" on public.hub_days
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "own state" on public.hub_state;
create policy "own state" on public.hub_state
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.hub_days to authenticated;
grant select, insert, update, delete on public.hub_state to authenticated;
