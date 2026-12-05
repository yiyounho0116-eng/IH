-- OPIc IH Master initial schema
-- All user data is protected by RLS: each row belongs to auth.uid().

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  target_grade text not null default 'IH'
    check (target_grade in ('IM1', 'IM2', 'IM3', 'IH', 'AL')),
  exam_date date,
  survey_topics text[] not null default '{}',
  daily_goal_minutes integer not null default 20
    check (daily_goal_minutes between 5 and 240),
  self_assessment_level integer not null default 4
    check (self_assessment_level between 1 and 6),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.mock_tests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  difficulty integer not null check (difficulty between 1 and 6),
  survey_topics text[] not null default '{}',
  questions jsonb not null,
  status text not null default 'in_progress'
    check (status in ('in_progress', 'submitted', 'evaluating', 'completed', 'failed')),
  report jsonb,
  error_message text,
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  completed_at timestamptz
);
create index mock_tests_user_idx on public.mock_tests (user_id, started_at desc);

create table public.answers (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  mode text not null default 'practice' check (mode in ('practice', 'mock')),
  mock_test_id uuid references public.mock_tests (id) on delete cascade,
  question_index integer,
  question_id text not null,
  question_type text not null,
  question_text text not null,
  audio_path text,
  mime_type text,
  size_bytes integer,
  duration_sec numeric(6, 1),
  speech_metrics jsonb,
  transcript text,
  transcript_edited boolean not null default false,
  status text not null default 'uploaded'
    check (status in ('uploaded', 'transcribing', 'transcribed', 'stt_failed',
                      'evaluating', 'evaluated', 'eval_failed')),
  error_message text,
  retry_of uuid references public.answers (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index answers_user_idx on public.answers (user_id, created_at desc);
create index answers_mock_idx on public.answers (mock_test_id, question_index);

create table public.evaluations (
  id uuid primary key default gen_random_uuid(),
  answer_id uuid not null unique references public.answers (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  question_type text not null,
  model text not null,
  schema_version integer not null,
  total_score integer not null check (total_score between 0 and 100),
  fluency integer not null check (fluency between 0 and 20),
  grammar integer not null check (grammar between 0 and 20),
  vocabulary integer not null check (vocabulary between 0 and 15),
  coherence integer not null check (coherence between 0 and 20),
  content_development integer not null check (content_development between 0 and 25),
  confidence text not null check (confidence in ('low', 'medium', 'high')),
  weakness_tags text[] not null default '{}',
  result jsonb not null,
  created_at timestamptz not null default now()
);
create index evaluations_user_idx on public.evaluations (user_id, created_at desc);

-- updated_at triggers
create function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();
create trigger answers_touch before update on public.answers
  for each row execute function public.touch_updated_at();

-- Create a profile row for every new user
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- RLS
alter table public.profiles enable row level security;
alter table public.mock_tests enable row level security;
alter table public.answers enable row level security;
alter table public.evaluations enable row level security;

create policy "own profile" on public.profiles
  for all to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "own mock tests" on public.mock_tests
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own answers" on public.answers
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own evaluations" on public.evaluations
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Storage: private bucket, files under {user_id}/...
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('recordings', 'recordings', false, 10485760,
        array['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'audio/wav', 'audio/x-m4a', 'audio/aac'])
on conflict (id) do nothing;

create policy "own recordings read" on storage.objects
  for select to authenticated
  using (bucket_id = 'recordings' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own recordings insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'recordings' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own recordings update" on storage.objects
  for update to authenticated
  using (bucket_id = 'recordings' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own recordings delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'recordings' and (storage.foldername(name))[1] = (select auth.uid())::text);
