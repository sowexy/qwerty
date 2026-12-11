-- Additive migration: preserves all existing student and learning records.
alter table public.topics add column if not exists practical_activities text[] not null default '{}';

create table if not exists public.assessment_drafts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  draft jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.assessment_drafts enable row level security;
drop policy if exists "assessment draft owner all" on public.assessment_drafts;
create policy "assessment draft owner all" on public.assessment_drafts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
