-- Learning Mode: progress, memorised expressions, review sentences and AI-generated sentence sets.
-- Safe to run more than once.

create table if not exists public.learning_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('unit', 'template', 'expression', 'sentence', 'generation')),
  item_id text not null check (char_length(item_id) between 1 and 200),
  completed boolean not null default false,
  memorized boolean not null default false,
  needs_review boolean not null default false,
  last_step integer not null default 0 check (last_step between 0 and 20),
  data jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, kind, item_id)
);

create index if not exists learning_items_user_idx on public.learning_items (user_id, kind, updated_at desc);

drop trigger if exists learning_items_touch on public.learning_items;
create trigger learning_items_touch before update on public.learning_items
  for each row execute function public.touch_updated_at();

alter table public.learning_items enable row level security;

drop policy if exists "own learning items" on public.learning_items;
create policy "own learning items" on public.learning_items
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.learning_items to authenticated, service_role;
